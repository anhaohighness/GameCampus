# 舞星 · iPhone 与 iPad

本工程面向 iOS / iPadOS 16 及以上设备。游戏由 Phaser 3.90.0 运行。UIKit 管理横屏、安全区和前后台切换，WKWebView 只载入应用内的 Game/index.html。图像、字体和四首配乐都在本地。回到前台后按「继续旅程」恢复游戏。

## 用 Windows 在局域网试玩

1. 在 Windows 解压 DancingStar-iOS.zip，双击 Play-on-iPhone.cmd。需要 Node.js 20 或更新版本。Git 仓库用户也可以从根目录执行 `node ios/prepare.cjs` 和 `node ios/serve.cjs`。
2. 让电脑和手机接入同一个可信的私人网络。在 iPhone 或 iPad 的 Safari 输入窗口显示的完整 http 地址，端口 8713。多个地址中选电脑 Wi-Fi 网卡对应的地址。只允许受信任的私人网络访问。不要在路由器上转发端口。
3. 旋转到横屏并轻触「开始旅程」。在电脑上按 Ctrl+C 或关闭窗口可以停止共享。游戏页面载入后可继续玩，刷新网页需要电脑端服务运行。

此模式仅共享打包好的游戏页，使用未加密的局域网 HTTP。Safari 按站点保存进度，更换地址或清除浏览器数据可能找不到旧进度。网页和 App 的存档各自独立。

## 在 Mac 上运行 App

下载的 Xcode 工程压缩包已包含 Game/index.html，可直接打开 DancingStar.xcodeproj。若从仓库构建，先在根目录执行 `node ios/prepare.cjs`，再打开 ios/DancingStar.xcodeproj。源文件更新后再次执行准备命令。

- 选择 DancingStar 方案，在 iPhone 或 iPad 模拟器上运行。
- 连接真机时，在 Xcode Settings → Accounts 中登录自己的 Apple 账号，然后在 Signing & Capabilities 中选择 Team，开启自动签名。若标识已占用，将 Bundle Identifier 改成自己的唯一名称。选中设备后运行。请只在 Xcode 中登录，不向仓库提交证书、私钥或描述文件。
- 用 `bash build.sh` 在工程目录内生成模拟器包和未签名的设备构建，输出在 out 文件夹。未签名的 .app 不能直接在真机安装。个人设备测试与对外分发的要求见 [Apple 账号说明](https://developer.apple.com/help/account/basics/about-your-developer-account)。
- 原生版将进度保存在应用容器的 Application Support 目录，卸载应用会移除进度。配乐遵循设备静音模式。熄屏、切换应用后会自动暂停。

## 菜单与退出

中文和英文主界面都显示五行菜单。选择「操作说明」查看当前设备的操作方式。在主界面点最下面一行「退出游戏」，或在关卡中点暂停 → 退出游戏，再点「确认退出」。取消可返回原菜单。重新打开后从最近金灯、路段起点或守关战入口继续。

iPhone 和 iPad 确认退出后停止游戏和音乐。看到「游戏已结束」后，从屏幕底边向上轻扫即可回到主屏幕；有主屏幕按钮的机型也可以按一下按钮。[Apple 手势说明](https://support.apple.com/zh-cn/guide/ipad/ipadab6772b8/ipados)

## 操作

拖动左侧摇杆移动，右侧羽翼跳跃。在初月径沿金色台面折返登顶解锁二段跳，冷却 1.25 秒。挂绳时先松手再跳。长按扇刃至金色后松开攻击，轻点可敲钟、破障和反弹金光。拾到星翎后点星形键，4 秒内按住跳跃上升。右上角切换语言、声音、暂停。

## 验收记录

在 Windows WebKit 的 844 × 390 和 1194 × 778 视口测试了触控布局、中英文切换、输入组合、暂停、旋转和读档。原生存档消息使用模拟桥接验证。19 条路线通过游戏内输入测试。真机签名、设备音频、刘海与系统手势仍需在实际设备确认。测试工具为 Node.js、playwright-core 和对应版本的 WebKit，运行 `node ios/test-webkit.cjs`。

## English

Select Quit Game at the bottom of the main or pause menu and confirm to stop play and audio. On iPad, swipe up from the bottom to go Home.

Open DancingStar.xcodeproj from the extracted package. From a Git checkout, run `node ios/prepare.cjs` first. Choose a simulator, or select your signing team for a physical device. On Windows, start Play-on-iPhone.cmd and enter the printed URL in Safari on the same private network. Use landscape orientation. Saves are local to each device and browser origin.
