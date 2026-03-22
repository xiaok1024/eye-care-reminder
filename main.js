const { app, BrowserWindow, Tray, Menu, Notification, nativeImage, ipcMain } = require('electron');
const path = require('path');

// 命令行参数优化内存
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors');
app.commandLine.appendSwitch('max_old_space_size', '512');

let mainWindow;
let tray;
let reminderTimer;
let countdownTimer;
let countdown = 20 * 60;
let workMinutes = 20;
let reminderInterval = 20;
let isPaused = false;
let isWaitingForAck = false; // 是否等待用户点击"重置"

// 系统托盘图标
function createTray() {
  // 使用 SVG 图标文件
  let icon;
  try {
    icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon-eye.png'));
    if (icon.isEmpty()) {
      throw new Error('Icon file not found');
    }
    // 调整图标大小以适应托盘
    icon = icon.resize({ width: 16, height: 16 });
  } catch (err) {
    // 如果图标文件不存在，使用 Electron 内置的默认图标
    console.log('使用默认托盘图标');
    icon = nativeImage.createEmpty();
    // 创建一个简单的纯色图标
    icon = nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAOxAAADsQBlSsOGwAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAADBSURBVDiN1ZTBDYMwDEPjvP0M6BjKwQG8CgC3g2B2qQ9v+gW+gV6gF9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/gD9QD9gA/YC/wC0r6O8E3C8wzAAAAABJRU5ErkJggg==');
  }

  tray = new Tray(icon);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示/隐藏',
      click: () => {
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: '暂停提醒',
      click: () => {
        isPaused = !isPaused;
        toggleReminder();
      }
    },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setToolTip('护眼提醒');
  tray.setContextMenu(contextMenu);
}

// 创建窗口
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 200,
    height: 200,
    frame: false,  // 隐藏标题栏和系统菜单按钮
    resizable: true,  // 允许调整窗口大小
    icon: path.join(__dirname, 'assets', 'icon-eye.png'),
    alwaysOnTop: true,  // 固定在屏幕最上层
    backgroundColor: '#1a1a2e',
    show: false,  // 先隐藏，等加载完成再显示
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      preload: undefined,
      webSecurity: true,
      plugins: false,
      experimentalFeatures: false,
      offscreen: false,
      sandbox: false,
      contextMenu: false
    },
    skipTaskbar: false,
    autoHideMenuBar: true,  // 自动隐藏菜单栏
    minWidth: 200,
    minHeight: 200,
    useContentSize: false,
    transparent: false
  });

  mainWindow.loadFile('index.html');

  // 加载完成后显示窗口
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // 关闭窗口时隐藏到系统托盘
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      // 隐藏时释放部分内存
      mainWindow.webContents.executeJavaScript('if (window.gc) window.gc()');
    }
  });

  mainWindow.on('minimize', () => {
    mainWindow.hide();
  });

  // 监听窗口大小变化，切换紧凑/完整模式
  mainWindow.on('resize', () => {
    const [width, height] = mainWindow.getSize();
    const isCompact = width < 350;
    mainWindow.webContents.send('window-resize', { isCompact, width, height });
  });
}

// 发送通知
function showNotification(title, body) {
  new Notification({
    title: title,
    body: body,
    icon: path.join(__dirname, 'assets', 'icon-eye.png')
  }).show();
}

// 开始提醒
function startReminder() {
  // 重置倒计时
  countdown = workMinutes * 60;
  isWaitingForAck = false;

  reminderTimer = setInterval(() => {
    if (isPaused || isWaitingForAck) return;

    countdown--;

    // 更新UI
    mainWindow.webContents.send('update-countdown', countdown);

    if (countdown <= 0) {
      isWaitingForAck = true;
      showNotification('👀 护眼提醒', '该休息一下了！看向20英尺远的地方20秒');
      mainWindow.webContents.send('show-break', true);
      // 不重置倒计时，等待用户点击"重置"
    }
  }, 1000);
}

// 用户点击"重置"后重新开始计时
function startNewCountdown() {
  countdown = workMinutes * 60;
  isWaitingForAck = false;
  mainWindow.webContents.send('update-countdown', countdown);
  mainWindow.webContents.send('hide-break');
}

function toggleReminder() {
  if (isPaused) {
    tray.setToolTip('护眼提醒 (已暂停)');
    mainWindow.webContents.send('status-changed', 'paused');
  } else {
    tray.setToolTip('护眼提醒');
    mainWindow.webContents.send('status-changed', 'running');
  }
}

// 更新设置
function updateSettings(newWorkMinutes) {
  workMinutes = newWorkMinutes;
  // 总是重置倒计时
  countdown = workMinutes * 60;

  console.log(`工作时长更新为: ${workMinutes} 分钟，倒计时重置为 ${countdown} 秒`);

  // 如果在等待状态，取消等待状态
  if (isWaitingForAck) {
    isWaitingForAck = false;
    mainWindow.webContents.send('hide-break');
  }

  // 发送新的倒计时到前端
  mainWindow.webContents.send('update-countdown', countdown);
  // 发送成功消息到前端
  mainWindow.webContents.send('settings-updated', { workMinutes });
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  startReminder();

  // 监听 IPC 消息
  // 暂停/继续
  ipcMain.on('toggle-pause', () => {
    isPaused = !isPaused;
    toggleReminder();
  });

  // 更新设置
  ipcMain.on('update-settings', (event, settings) => {
    if (settings.workMinutes) {
      updateSettings(settings.workMinutes);
    }
  });

  // 用户点击"重置"
  ipcMain.on('ack-break', () => {
    startNewCountdown();
  });

  // 放大窗口
  ipcMain.on('maximize-window', () => {
    if (mainWindow) {
      mainWindow.setSize(350, 550);
    }
  });

  // 缩小窗口
  ipcMain.on('minimize-window', () => {
    if (mainWindow) {
      mainWindow.setSize(200, 200);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  app.isQuitting = true;
});
