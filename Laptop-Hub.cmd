@echo off
setlocal
cd /d "%~dp0..\..\work"
curl.exe -fs -o NUL --max-time 2 http://127.0.0.1:8796/
if errorlevel 1 start "SongHub search" /min "kit\jdk-17.0.21.1+2\bin\java.exe" -cp "roomtest;roomtest/json.jar;roomclasses;compileonly" local.song.Preview
curl.exe -fs -o NUL --max-time 2 http://127.0.0.1:8797/
if errorlevel 1 start "SongHub laptop host" /min "node.exe" "..\outputs\SongHub-edit\hub.cjs"
for /l %%i in (1,1,12) do (
 curl.exe -fs -o NUL --max-time 1 http://127.0.0.1:8797/
 if not errorlevel 1 goto open
 timeout /t 1 /nobreak >NUL
)
echo Host unavailable. Check your home Wi-Fi and the SongHub laptop host window.
pause
exit /b 1
:open
start "" "http://127.0.0.1:8797/"

