@echo off
echo ============================================
echo 护眼提醒软件 - 安装程序
echo ============================================
echo.

echo [步骤 1/4] 清理旧文件...
if exist node_modules rmdir /s /q node_modules
if exist .cache rmdir /s /q .cache

echo [步骤 2/4] 设置国内镜像源...
npm config set registry https://registry.npmmirror.com
npm config set electron_mirror https://npmmirror.com/mirrors/electron/
npm config set electron_custom_dir "{{ version }}"

echo [步骤 3/4] 安装 Electron（这可能需要几分钟）...
npm install electron@28.3.0 --save-dev

echo.
if %errorlevel% neq 0 (
    echo ============================================
    echo 安装失败！正在尝试备用方案...
    echo ============================================
    echo.

    npm cache clean --force
    npm install electron@26.6.10 --save-dev
)

echo [步骤 4/4] 验证安装...
if exist node_modules\electron\dist (
    echo ============================================
    echo 安装成功！
    echo ============================================
    echo.
    echo 运行以下命令启动程序：
    echo   npm start
    echo.
) else (
    echo ============================================
    echo 安装可能不完整，dist目录未找到
    echo ============================================
    echo 请手动运行：npm install --force
)

pause
