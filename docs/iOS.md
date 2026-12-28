# 舞星 · 星归 2.0 · iPhone 与 iPad

支持 iOS 和 iPadOS 16 起的横屏设备。游戏、字体、四首配乐、存档和中英文文本都在本机。压缩包提供 Xcode 工程，安装到真机需要签名。

## 在 Mac 上运行

- 下载工程包后解压，打开 DancingStar.xcodeproj，选择 DancingStar 方案和 iPhone 或 iPad 模拟器，点击 Run。
- 从 Git 仓库构建时先在根目录运行 `node ios/prepare.cjs --profile campaign`。源文件更新后再次执行，再打开 ios/DancingStar.xcodeproj。离线工程包内已有 Game 目录，跳过此步。
- 真机调试请在 Xcode 的 Settings → Accounts 登录 Apple 账号，在 Signing & Capabilities 设置 Team 并开启自动签名。标识冲突时更换 Bundle Identifier。不要提交证书、私钥或描述文件。
- 在工程目录运行 `bash build.sh`，会在 out 目录生成模拟器版和未签名的设备构建。未签名的 .app 无法直接在真机安装。

## 操作与存档

拖动左侧摇杆移动。按住扇刃，用摇杆向八个方向瞄准，金光蓄满后松开。轻点可点灯、敲钟或反弹金光。右侧羽翼控制跳跃，解锁轻羽后可二段跳。摆荡时先松绳再跳。第二章冲刺，第三章保持跳跃可滑翔。

金灯和守关战入口自动存档。星归与旧版各自保存进度。卸载会移除本地进度。切到后台时自动暂停，配乐遵循设备静音状态。主菜单和暂停页均可选择「退出游戏」，确认后画面与声音停止。向上轻扫屏幕底边或按主屏幕按钮回到系统。
