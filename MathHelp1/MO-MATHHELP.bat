@echo off
chcp 65001 >nul
cd /d "%~dp0"
title MathHelp
where node >nul 2>nul
if errorlevel 1 (
  echo Chua cai Node.js. Hay tai ban LTS tai https://nodejs.org/ , cai dat roi mo lai tep nay.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Lan dau chay: dang tai thu vien, can co mang, co the mat vai phut...
  call npm ci
  if errorlevel 1 (
    echo Tai thu vien that bai. Kiem tra mang roi mo lai tep nay.
    pause
    exit /b 1
  )
)
node scripts\quickstart.js
pause
