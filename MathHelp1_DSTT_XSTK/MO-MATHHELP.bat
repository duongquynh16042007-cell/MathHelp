@echo off
rem Mo MathHelp bang mot lan nhap dup. Tep chi dung ky tu ASCII de cmd doc dung tren moi may.
setlocal
title MathHelp
cd /d "%~dp0"

rem Phai trung voi cong ghi o cuoi server.cjs.
set "PORT=8781"
set "URL=http://localhost:%PORT%/"

if not exist server.cjs goto no_server
where node >nul 2>nul || set "PATH=%PATH%;%ProgramFiles%\nodejs"
where node >nul 2>nul || goto no_node
node --no-warnings -e "require('node:sqlite');if(!require('node:util').parseEnv)process.exit(1)" 2>nul
if errorlevel 1 goto old_node

rem 0: MathHelp cua thu muc nay dang chay. 1: cong con trong. 2: chuong trinh khac dang giu cong.
node -e "const q=require('http').get({host:'127.0.0.1',port:%PORT%,path:'/js/course-registry.js',agent:false,timeout:3000},r=>{const c=[];r.on('data',d=>c.push(d));r.on('end',()=>{process.exitCode=Buffer.concat(c).equals(require('fs').readFileSync('js/course-registry.js'))?0:2})});q.on('timeout',()=>q.destroy(new Error('timeout')));q.on('error',e=>{process.exitCode=e.code==='ECONNREFUSED'?1:2})"
if errorlevel 2 goto busy
if errorlevel 1 goto run

rem May chu bat truoc lan sua ma gan nhat thi tat de chay lai. 1: da tat ban cu.
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; try { $c = Get-NetTCPConnection -LocalPort %PORT% -State Listen | Select-Object -First 1; $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $c.OwningProcess); $t = (Get-Item server.cjs,accounts.cjs,js,css,assets\images | Sort-Object LastWriteTime | Select-Object -Last 1).LastWriteTime; if ($p.Name -eq 'node.exe' -and $p.CommandLine -like '*server.cjs*' -and $p.CreationDate -lt $t) { Stop-Process -Id $p.ProcessId -Force; Wait-Process -Id $p.ProcessId -Timeout 5 -ErrorAction SilentlyContinue; exit 1 }; exit 0 } catch { exit 0 }"
if errorlevel 1 goto run
start "" "%URL%"
exit /b 0

:run
echo.
echo   MathHelp dang chay tai %URL%
echo   Giu cua so nay mo trong luc hoc. Dong cua so de tat MathHelp.
echo.
rem Cho may chu tra loi roi moi mo trinh duyet, toi da khoang 15 giay.
start "" /b node -e "let n=0;const go=()=>{const q=require('http').get({host:'127.0.0.1',port:%PORT%,path:'/',agent:false},r=>{r.resume();require('child_process').exec('start %URL%')});q.on('error',()=>{if(++n<75)setTimeout(go,200)})};go()"
node server.cjs
echo.
echo   MathHelp da dung. Neu ban khong tu tat, hay chup lai cac dong phia tren.
goto fail

:no_server
echo   Khong thay server.cjs. Hay de tep nay trong thu muc MathHelp1.
goto fail

:no_node
echo   May chua co Node.js. Tai ban LTS tai https://nodejs.org roi mo lai tep nay.
goto fail

:old_node
echo   Node.js tren may da cu. MathHelp can ban co san node:sqlite, tai tai https://nodejs.org
goto fail

:busy
echo   Cong %PORT% dang duoc chuong trinh khac hoac mot ban MathHelp khac su dung.
echo   Hay dong cua so do roi mo lai tep nay.

:fail
echo.
pause
exit /b 1
