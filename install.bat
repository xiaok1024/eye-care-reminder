@echo off
echo ===================================
echo 护眼提醒软件 - 安装脚本
echo ===================================
echo.

echo [1/3] 正在安装依赖...
call npm install
if %errorlevel% neq 0 (
    echo 安装依赖失败！
    pause
    exit /b 1
)

echo.
echo [2/3] 依赖安装完成！
echo.

echo [3/3] 启动程序...
call npm start
