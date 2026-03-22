@echo off
echo 正在手动下载 Electron 二进制文件...
echo.

cd node_modules\electron

echo 设置环境变量...
set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
set ELECTRON_CUSTOM_DIR={{ version }}

echo 运行安装脚本...
call node install.js

cd ..\..

echo.
if exist node_modules\electron\dist (
    echo 下载成功！
) else (
    echo 下载失败，请检查网络连接
)

pause
