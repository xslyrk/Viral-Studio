@echo off
cd /d "%~dp0"
title Viral Studio - Antigravity Motion and Video Studio
echo ========================================================
echo   VIRAL STUDIO - Antigravity Motion and Video Studio
echo ========================================================
echo.
echo Iniciando servidor local en http://localhost:3001 ...
echo.

set "PATH=%LOCALAPPDATA%\Programs\Python\Python312\Scripts;%LOCALAPPDATA%\Programs\Python\Python312;%LOCALAPPDATA%\Programs\Python\Launcher;%LOCALAPPDATA%\Microsoft\WindowsApps;%APPDATA%\npm;C:\Program Files\nodejs;%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin;%LOCALAPPDATA%\Microsoft\WinGet\Packages\yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe;%PATH%"
set "PYTHONIOENCODING=utf-8"
set "PYTHONUTF8=1"

start "" http://localhost:3001
node studio/server/src/server.js
pause
