@echo off
setlocal
cd /d "%~dp0"

set "PY_CMD="
python -c "import sys; sys.exit(0 if sys.version_info[0] >= 3 else 1)" >nul 2>&1
if not errorlevel 1 (
  set "PY_CMD=python"
  goto :have_python
)

py -3 -c "import sys; sys.exit(0 if sys.version_info[0] >= 3 else 1)" >nul 2>&1
if not errorlevel 1 (
  set "PY_CMD=py -3"
  goto :have_python
)

echo Python 3 was not found on PATH.
echo Please install Python 3 from https://www.python.org/downloads/ to run SZARKK locally.
echo.
pause
exit /b 1

:have_python
%PY_CMD% "%~dp0tools\local_server.py" --launch %*
if errorlevel 1 (
  echo.
  echo Failed to start the SZARKK local server.
  pause
  exit /b 1
)

exit /b 0
