@echo off
chcp 65001 >nul
title LiteBites 工具脚本

set PROJECT_DIR=C:\Users\color\Downloads\LiteBites
set CF_PROJECT=litebites
set CF_BRANCH=production
set CF_URL=https://production.litebites.pages.dev

:MENU
cls
echo ============================================
echo LiteBites 本地调试 / 构建 / 部署工具
echo ============================================
echo.
echo 1. 首次安装依赖
echo 2. 前端本地调试 (推荐)：http://127.0.0.1:5173/
echo 3. 手机局域网调试：http://电脑IP:5173/
echo 4. Nest 本地服务器：http://localhost:3000/
echo 5. 静态构建预览：http://localhost:4173/
echo 6. 发布到 Cloudflare Pages
echo 7. 释放 5173 / 3000 / 4173 端口
echo 0. 退出
echo.
set /p choice=请输入数字并回车：

if "%choice%"=="1" goto INSTALL
if "%choice%"=="2" goto DEV_LOCAL
if "%choice%"=="3" goto DEV_LAN
if "%choice%"=="4" goto NEST_LOCAL
if "%choice%"=="5" goto STATIC_PREVIEW
if "%choice%"=="6" goto DEPLOY_CF
if "%choice%"=="7" goto KILL_PORTS
if "%choice%"=="0" exit

goto MENU


:INSTALL
cls
echo ============================================
echo 首次安装依赖
echo ============================================
echo.

cd /d "%PROJECT_DIR%"

echo 安装依赖，跳过 fullstack-cli postinstall 脚本...
call npm.cmd install --ignore-scripts

echo.
echo 安装完成。
pause
goto MENU


:DEV_LOCAL
cls
echo ============================================
echo 前端本地调试
echo ============================================
echo.

cd /d "%PROJECT_DIR%"

echo 启动 Vite 前端开发服务，端口 5173...
start "LiteBites Vite Local" /D "%PROJECT_DIR%" cmd /k "npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort"

echo 等待 5173 端口启动...
call :WAIT_PORT 127.0.0.1 5173 60

if errorlevel 1 (
    echo.
    echo 5173 端口没有启动成功，请查看新打开的 Vite 窗口报错。
    pause
    goto MENU
)

echo 打开本地页面...
start http://127.0.0.1:5173/

pause
goto MENU


:DEV_LAN
cls
echo ============================================
echo 手机局域网调试
echo ============================================
echo.

cd /d "%PROJECT_DIR%"

echo 启动 Vite 局域网服务，端口 5173...
start "LiteBites Vite LAN" /D "%PROJECT_DIR%" cmd /k "npm.cmd run dev -- --host 0.0.0.0 --port 5173 --strictPort"

echo 等待 5173 端口启动...
call :WAIT_PORT 127.0.0.1 5173 60

if errorlevel 1 (
    echo.
    echo 5173 端口没有启动成功，请查看新打开的 Vite 窗口报错。
    pause
    goto MENU
)

echo.
echo 本机浏览器打开：
start http://127.0.0.1:5173/

echo.
echo 手机访问地址请看新打开的 Vite 窗口里的 Network 地址。
echo 一般优先使用类似：http://192.168.x.x:5173/
echo.

pause
goto MENU


:NEST_LOCAL
cls
echo ============================================
echo Nest 本地服务器方式
echo ============================================
echo.

cd /d "%PROJECT_DIR%"

echo 构建项目...
call npm.cmd run build:prod

if errorlevel 1 (
    echo.
    echo 构建失败，请检查上面的报错。
    pause
    goto MENU
)

echo.
echo 启动本地 Nest 服务，端口 3000...
start "LiteBites Nest Server" /D "%PROJECT_DIR%" cmd /k "npm.cmd run start:server:local"

echo 等待 3000 端口启动...
call :WAIT_PORT 127.0.0.1 3000 90

if errorlevel 1 (
    echo.
    echo 3000 端口没有启动成功，请查看新打开的 Nest 窗口报错。
    echo 如果提示 EADDRINUSE，说明 3000 端口被占用，可以用菜单 7 释放端口。
    pause
    goto MENU
)

echo 打开本地服务器页面...
start http://localhost:3000/

pause
goto MENU


:STATIC_PREVIEW
cls
echo ============================================
echo 静态构建预览
echo ============================================
echo.

cd /d "%PROJECT_DIR%"

echo 构建项目...
call npm.cmd run build:prod

if errorlevel 1 (
    echo.
    echo 构建失败，请检查上面的报错。
    pause
    goto MENU
)

echo.
echo 使用 serve 预览 dist/client，端口 4173...
start "LiteBites Static Preview" /D "%PROJECT_DIR%" cmd /k "npx.cmd --yes serve dist/client -l 4173"

echo 等待 4173 端口启动...
call :WAIT_PORT 127.0.0.1 4173 60

if errorlevel 1 (
    echo.
    echo 4173 端口没有启动成功，请查看新打开的静态预览窗口报错。
    pause
    goto MENU
)

echo 打开静态预览页面...
start http://localhost:4173/

pause
goto MENU


:DEPLOY_CF
cls
echo ============================================
echo 发布到 Cloudflare Pages
echo ============================================
echo.

cd /d "%PROJECT_DIR%"

echo 构建正式版本...
call npm.cmd run build:prod

if errorlevel 1 (
    echo.
    echo 构建失败，请检查上面的报错。
    pause
    goto MENU
)

echo.
echo 开始上传 dist/client 到 Cloudflare Pages...
call npx.cmd wrangler pages deploy dist/client --project-name=%CF_PROJECT% --branch=%CF_BRANCH%

if errorlevel 1 (
    echo.
    echo Cloudflare Pages 部署失败，请检查上面的报错。
    pause
    goto MENU
)

echo.
echo 部署完成，打开线上页面...
start %CF_URL%

pause
goto MENU


:KILL_PORTS
cls
echo ============================================
echo 释放 5173 / 3000 / 4173 端口
echo ============================================
echo.

echo 正在释放 5173 端口...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    echo 结束 PID %%a
    taskkill /PID %%a /F
)

echo.
echo 正在释放 3000 端口...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
    echo 结束 PID %%a
    taskkill /PID %%a /F
)

echo.
echo 正在释放 4173 端口...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :4173 ^| findstr LISTENING') do (
    echo 结束 PID %%a
    taskkill /PID %%a /F
)

echo.
echo 端口释放完成。
pause
goto MENU


:WAIT_PORT
set HOST=%1
set PORT=%2
set TIMEOUT_SEC=%3

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
"$hostName='%HOST%'; $port=%PORT%; $deadline=(Get-Date).AddSeconds(%TIMEOUT_SEC%); " ^
"do { " ^
"  try { " ^
"    $client = New-Object System.Net.Sockets.TcpClient; " ^
"    $async = $client.BeginConnect($hostName, $port, $null, $null); " ^
"    if ($async.AsyncWaitHandle.WaitOne(500)) { " ^
"      $client.EndConnect($async); $client.Close(); exit 0; " ^
"    } " ^
"    $client.Close(); " ^
"  } catch {} " ^
"  Start-Sleep -Milliseconds 500; " ^
"} while ((Get-Date) -lt $deadline); exit 1"

exit /b %errorlevel%