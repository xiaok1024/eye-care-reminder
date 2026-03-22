# CODEBUDDY.md 本文件为 CodeBuddy 在此代码仓库中工作时提供指导。

## 命令

### 开发
- `npm install` - 安装项目依赖
- `npm start` - 使用 Electron 在开发模式下运行应用
- `npm run build` - 使用 electron-builder 将应用构建为可执行文件（EXE）

### 安装脚本（Windows）
- `install.bat` - 自动安装依赖
- `setup.bat` - 安装依赖并运行应用

### 构建脚本（Windows）
- `build.bat` - 完整构建过程，生成 NSIS 安装程序和便携版本
- `build-quick.bat` - 快速构建，仅生成便携版本

## 架构

这是一个实现 20-20-20 护眼法则的 Electron 桌面应用（工作 20 分钟，看向 20 英尺远处 20 秒）。应用采用单进程架构，在主进程和渲染进程之间通过 IPC 通信。

### 主进程（`main.js`）
主进程管理以下内容：
- **窗口管理**：创建无边框、始终置顶的可自定义大小窗口。窗口支持调整大小事件，触发紧凑模式（200x200）和完整模式（350x550）之间的切换
- **系统托盘**：维护持久托盘图标，包含显示/隐藏、暂停和退出的上下文菜单
- **计时器逻辑**：实现每秒运行的核心倒计时器。计时器会检查 `isPaused` 和 `isWaitingForAck` 标志
- **状态管理**：追踪倒计时秒数、工作分钟数、暂停状态和等待确认状态
- **IPC 处理器**：处理来自渲染进程的消息：`toggle-pause`、`update-settings`、`ack-break`、`maximize-window`、`minimize-window`

**关键流程**：当倒计时达到 0 时，计时器进入等待状态（`isWaitingForAck = true`），触发通知和休息界面。计时器暂停直到用户通过 `ack-break` IPC 确认，重置倒计时并恢复计时。

### 渲染进程（`index.html`）
渲染进程包含所有 UI 逻辑：
- **DOM 结构**：主容器包含圆形计时器显示、状态指示器和控制按钮
- **CSS 架构**：使用基于类的主题进行状态管理：
  - `.circle.paused-circle` - 计时器暂停时添加橙色渐变（通过 JS 应用）
  - `.compact-mode.break-active .circle` - 紧凑模式下休息状态使用红色渐变
  - 状态变化会影响按钮文本和视觉指示器

**状态同步**：
- 监听 `status-changed` 事件，在暂停/运行时更新 UI
- 监听 `update-countdown`，每秒更新时间显示
- 监听 `show-break`/`hide-break`，切换休息消息界面
- 监听 `window-resize`，检测模式变化并相应调整 UI

**模式切换**：main.js 中的窗口调整大小事件通过 IPC 发送尺寸信息。渲染进程根据宽度（< 350）判断紧凑模式并应用 CSS 类。紧凑模式隐藏设置，仅显示计时器圆圈和播放/暂停、放大按钮。

### IPC 通信流程
1. **计时器更新**：主进程 → 渲染进程（`update-countdown`，每秒）
2. **状态变化**：主进程 → 渲染进程（`status-changed`、`show-break`、`hide-break`）
3. **用户操作**：渲染进程 → 主进程（`toggle-pause`、`ack-break`、`update-settings`、窗口调整大小命令）
4. **窗口事件**：主进程 → 渲染进程（窗口调整大小时的 `window-resize`）

### 关键实现细节
- 计时器使用 `setInterval` 以 1000ms 间隔运行，在递减前检查暂停/等待标志
- 设置更改总是立即重置倒计时，即使在等待状态
- 托盘工具提示会更新以指示暂停状态
- 窗口关闭事件被拦截，隐藏而非退出，保持托盘存在
- 所有状态在内存中；应用重启后不持久化
