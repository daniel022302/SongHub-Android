@echo off
setlocal
cd /d "%~dp0..\..\work"
set "URL=http://127.0.0.1:8796/"
curl.exe -fs -o NUL --max-time 2 "%URL%"
if errorlevel 1 (
  start "SongHub laptop rehearsal" /min "kit\jdk-17.0.21.1+2\bin\java.exe" -cp "roomtest;roomtest/json.jar;roomclasses;compileonly" local.song.Preview
  timeout /t 2 /nobreak >NUL
)
start "" "%URL%"
