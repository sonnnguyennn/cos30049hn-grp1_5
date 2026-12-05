@echo off
setlocal
pushd "%~dp0" || exit /b 1
py -3 -c "import sys; sys.exit(sys.version_info < (3, 12))" >nul 2>&1
if not errorlevel 1 (
    py -3 "scripts\start_windows.py"
    goto done
)
python -c "import sys; sys.exit(sys.version_info < (3, 12))" >nul 2>&1
if not errorlevel 1 (
    python "scripts\start_windows.py"
    goto done
)
echo IoTGuard requires Python 3.12 or newer. Install Python and open this file again.
cmd /c exit 1
:done
set "result=%errorlevel%"
popd
if not "%result%"=="0" pause
exit /b %result%
