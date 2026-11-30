"""Local development launcher and static HTTP server for SZARKK.

Avoids hijacking or opening unrelated services on port 8000 by verifying whether
an active port is actually serving this SZARKK folder, falling back to the next
available port when port 8000 is occupied by another application.
"""

from __future__ import annotations

import argparse
import ctypes
import functools
import http.client
import os
import socket
import subprocess
import sys
import time
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT_START = 8000
DEFAULT_PORT_END = 8099
ROOT_HEADER = "X-SZARKK-Root"


def normalize_dir(path: str) -> str:
    return os.path.normcase(os.path.realpath(path))


def is_port_free(host: str, port: int) -> bool:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        sock.bind((host, port))
        return True
    except OSError:
        return False
    finally:
        sock.close()


def find_ephemeral_port(host: str) -> int:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.bind((host, 0))
        return int(sock.getsockname()[1])
    finally:
        sock.close()


def is_szarkk_server(host: str, port: int, root_dir: str, timeout: float = 0.5) -> bool:
    conn = http.client.HTTPConnection(host, port, timeout=timeout)
    try:
        conn.request("GET", "/")
        resp = conn.getresponse()
        body = resp.read(4096)
        if resp.status != 200:
            return False

        header_root = resp.getheader(ROOT_HEADER)
        if header_root:
            return normalize_dir(header_root) == normalize_dir(root_dir)

        return b"<title>szarkk" in body.lower()
    except (OSError, http.client.HTTPException):
        return False
    finally:
        conn.close()


class SZARKKRequestHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".wasm": "application/wasm",
    }

    def end_headers(self) -> None:
        self.send_header(ROOT_HEADER, os.path.realpath(self.directory))
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class ExclusiveThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = False

    def server_bind(self) -> None:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def set_console_title(title: str) -> None:
    if sys.platform == "win32":
        try:
            ctypes.windll.kernel32.SetConsoleTitleW(title)
        except Exception:
            pass


def open_browser(url: str) -> None:
    if sys.platform == "win32":
        try:
            os.startfile(url)
            return
        except OSError:
            pass
    webbrowser.open(url)


def serve(host: str, port: int, root_dir: str) -> int:
    root_dir = os.path.realpath(root_dir)
    url = f"http://{host}:{port}/"
    set_console_title(f"SZARKK Local Server - {url}")

    handler = functools.partial(SZARKKRequestHandler, directory=root_dir)
    try:
        httpd = ExclusiveThreadingHTTPServer((host, port), handler)
    except OSError as exc:
        print(f"Could not bind {url}: {exc}", file=sys.stderr, flush=True)
        return 1

    print("SZARKK Local Server", flush=True)
    print(f"URL:    {url}", flush=True)
    print(f"Folder: {root_dir}", flush=True)
    print("Keep this window open while playing. Close it (or press Ctrl+C) to stop.\n", flush=True)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
    return 0


def launch(
    host: str,
    port_start: int,
    port_end: int,
    root_dir: str,
    open_url: bool = True,
    explicit_port: int | None = None,
) -> int:
    root_dir = os.path.realpath(root_dir)
    index_path = os.path.join(root_dir, "index.html")
    if not os.path.isfile(index_path):
        print(f"Could not find index.html in {root_dir}", file=sys.stderr)
        return 1

    ports = [explicit_port] if explicit_port is not None else list(range(port_start, port_end + 1))
    first_free: int | None = None

    for port in ports:
        if is_port_free(host, port):
            if first_free is None:
                first_free = port
        elif is_szarkk_server(host, port, root_dir):
            url = f"http://{host}:{port}/"
            print(f"SZARKK is already running at {url}")
            if open_url:
                open_browser(url)
            return 0

    if first_free is None:
        if explicit_port is not None:
            print(
                f"Port {explicit_port} is already in use by another application.",
                file=sys.stderr,
            )
            return 1
        port = find_ephemeral_port(host)
    else:
        port = first_free

    url = f"http://{host}:{port}/"
    cmd = [
        sys.executable,
        os.path.abspath(__file__),
        "--serve",
        "--host",
        host,
        "--port",
        str(port),
        "--root",
        root_dir,
    ]

    if sys.platform == "win32":
        startupinfo = subprocess.STARTUPINFO()
        startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        startupinfo.wShowWindow = 7  # SW_SHOWMINNOACTIVE
        startupinfo.lpTitle = f"SZARKK Local Server - {url}"
        proc = subprocess.Popen(
            cmd,
            cwd=root_dir,
            startupinfo=startupinfo,
            creationflags=subprocess.CREATE_NEW_CONSOLE | subprocess.CREATE_NEW_PROCESS_GROUP,
            close_fds=True,
        )
    else:
        proc = subprocess.Popen(
            cmd,
            cwd=root_dir,
            start_new_session=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            close_fds=True,
        )

    deadline = time.monotonic() + 10.0
    while time.monotonic() < deadline:
        if is_szarkk_server(host, port, root_dir, timeout=0.5):
            print(f"SZARKK started at {url}")
            if open_url:
                open_browser(url)
            return 0
        exit_code = proc.poll()
        if exit_code is not None:
            if is_szarkk_server(host, port, root_dir, timeout=0.5):
                print(f"SZARKK is already running at {url}")
                if open_url:
                    open_browser(url)
                return 0
            print(
                f"Local server exited unexpectedly (code {exit_code}) while starting on {url}.",
                file=sys.stderr,
            )
            return 1
        time.sleep(0.1)

    print(f"Timed out waiting for SZARKK local server on {url}.", file=sys.stderr)
    return 1


def main(argv: list[str] | None = None) -> int:
    default_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    parser = argparse.ArgumentParser(description="SZARKK local HTTP server and launcher.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--launch", action="store_true", help="Reuse or start background server and open browser.")
    mode.add_argument("--serve", action="store_true", help="Run the HTTP server in the foreground.")
    parser.add_argument("--host", default=DEFAULT_HOST, help=f"Bind host (default: {DEFAULT_HOST}).")
    parser.add_argument("--port", type=int, default=None, help="Explicit port to use.")
    parser.add_argument("--root", default=default_root, help="Game root directory to serve.")
    parser.add_argument("--no-open", action="store_true", help="Do not open the browser after launching.")
    args = parser.parse_args(argv)

    if args.launch:
        return launch(
            host=args.host,
            port_start=DEFAULT_PORT_START,
            port_end=DEFAULT_PORT_END,
            root_dir=args.root,
            open_url=not args.no_open,
            explicit_port=args.port,
        )

    port = args.port if args.port is not None else DEFAULT_PORT_START
    return serve(host=args.host, port=port, root_dir=args.root)


if __name__ == "__main__":
    raise SystemExit(main())
