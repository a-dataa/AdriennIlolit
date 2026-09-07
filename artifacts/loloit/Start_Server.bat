@echo off
title ILOLIT Piactér Szerver Indítása...
echo ====================================================
echo  ILOLIT Complex Marketplace - Szerver Inditasa
echo ====================================================
echo.
echo Szerver inditasa a http://localhost:3000/ cimen...
start "" "http://localhost:3000/"
node "%~dp0server.js"
pause
