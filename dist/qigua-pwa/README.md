# 观象起卦 · PWA 安装版

这个文件夹是“可安装到主屏幕”的版本，和根目录的 `qigua-offline.html` 使用同一套代码。

## 本地打开

PWA 的 Service Worker 需要 `localhost` 或 HTTPS，直接双击 `index.html` 不会注册离线缓存。可在本文件夹运行一个本地静态服务器：

```powershell
python -m http.server 8080
```

然后打开 http://localhost:8080/ ，浏览器地址栏会出现“安装”按钮。

## 手机上安装

- **Android Chrome**：用 HTTPS 打开后，菜单 →“安装应用/添加到主屏幕”。
- **iPhone Safari**：用 HTTPS 打开后，分享 →“添加到主屏幕”。
- 安装后第一次打开会缓存全部资源，之后断网也能使用。

> 如果只想“零配置、完全离线”，请直接用根目录的 `qigua-offline.html`；这个 PWA 文件夹只是为了可安装和主屏幕图标。
