@echo off
echo ============================================
echo 护眼提醒软件 - 打包程序
echo ============================================
echo.

echo 正在打包为 EXE 文件...
echo 这可能需要几分钟时间，请耐心等待...
echo.

call npm run build

if %errorlevel% neq 0 (
    echo.
    echo ============================================
    echo 打包失败！
    echo 请检查错误信息
    echo ============================================
    pause
    exit /b 1
)

echo.
echo ============================================
echo 打包成功！
echo ============================================
echo.
echo EXE 文件位置：
echo   C:\Users\xiaok\Desktop\eye-care-reminder\dist\
echo.
echo 生成的文件：
echo   1. 护眼提醒 Setup X.X.X.exe - 安装程序
echo   2. 护眼提醒 X.X.X.exe - 便携版（无需安装）
echo.
echo 您可以直接运行EXE文件，或分发给其他用户
echo.
pause
