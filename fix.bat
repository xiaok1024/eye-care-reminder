@echo off
echo 正在关闭可能的Electron进程...
taskkill /F /IM electron.exe 2>nul
taskkill /F /IM eye-care-reminder.exe 2>nul

echo.
echo 删除node_modules目录...
rmdir /s /q node_modules 2>nul
rmdir /s /q .cache 2>nul

echo.
echo 清理npm缓存...
npm cache clean --force

echo.
echo 重新安装依赖...
npm install

echo.
echo 安装完成！现在可以运行 npm start
pause
