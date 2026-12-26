# GameCampus

## 舞星 · 1.4 操作试场

[Android APK](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4-preview.1/DancingStar-Study.apk) · [Windows EXE](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4-preview.1/DancingStar-Study.exe) · [离线 HTML](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4-preview.1/DancingStar-Study.html) · [试场源码及操作说明](studies/v1.4/README.md)

三个独立房间用于测试磨砂摇杆、制动距离、移动音台与蓄力直射。可与正式版共存。完整战役请下载下方 1.3 版。

## 舞星 · The Dancing Star 1.3

一款以摆荡和星锁为核心的单人平台游戏，使用 Phaser 3.90.0 开发。三章各有三枚可选萤火，收集进度会改变结局。支持中文和英文、键盘与触屏。

**下载 v1.3.0**　[Windows 客户端](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.3.0/DancingStar.exe) · [Android 安装包](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.3.0/DancingStar.apk) · [离线 HTML](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.3.0/DancingStar.html) · [构建源码包](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.3.0/DancingStar-source.zip)

[文件校验值](builds/v1.3.0/SHA256SUMS.txt) · [关卡设计](LevelDesign.md) · [渲染测试](docs/Performance.md) · [美术生成记录](ART.md)

![月照林守关战](docs/keeper.jpg)

## iPhone 与 iPad

[下载 iOS 工程与同网试玩包](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.3.0/ios/DancingStar-iOS.zip) · [iOS 运行说明](docs/iOS.md) · [校验值](builds/v1.3.0/ios/SHA256SUMS.txt)

解压后，在 Windows 上双击 Play-on-iPhone.cmd，用同一私人网络中的 Safari 打开显示的地址。需要 Node.js 20+。在 Mac 上可直接打开附带离线游戏的 DancingStar.xcodeproj，选模拟器运行，或设置自己的签名团队后在真机运行。工程面向 iOS 和 iPadOS 16 以上。

## 新版第一章

月照林分为 14 段主路和 3 条记忆支路。在章节选择中打开月照林地图，或在游戏中暂停查看。第 03、06、10 段结束时可选记忆支路。每找回一段记忆，守月之鹿战斗中多一片护心叶。

按 F 或点波纹键释放回响。站在石钟下按画面上方的顺序敲钟，接近火种时震碎屏障。风井里按住跳跃。对战守月之鹿时，等金光靠近再按回响，遇到红刺就跳。想使用旧版短路线，可下载 [v1.2.0](builds/v1.2.0)。

[林间地图](docs/map.jpg) · [石钟解谜](docs/chimes.jpg) · [牵丝摆荡](docs/swing.jpg)

三首配乐可单独收听　[雨眠之地](rain.mp3) · [水的记忆](water.mp3) · [荆棘之冠](crown.mp3)

## 开始游戏

- Windows 10 / 11 x64，双击 DancingStar.exe。客户端使用 .NET Framework 和微软 WebView2 运行本地 Phaser 游戏。程序本身未做商业代码签名。若系统缺少 WebView2，请从 [Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/) 安装 Evergreen Runtime。游戏离线运行，进度保存在程序旁的 GameData 目录，程序所在文件夹需要可写。
- 网页版双击 DancingStar.html。建议使用近期版本的 Chrome 或 Edge。手机横屏。可在浏览器内按全屏按钮。
- 安卓离线包为 DancingStar.apk。系统最低 Android 8，需要较新的 Android System WebView。使用与《萤潮》相同的包名和签名证书，名为《舞星》，版本 1.3。尚未在安卓真机上验证。
- 各端存档分开。Windows 与浏览器没有云同步。网页存档取决于浏览器及文件位置。
- 右上角 EN / 中文 或 L 切换语言。右下角题记可阅读命名来源。关卡内随时按 Esc 暂停。英文标题使用 Cinzel Decorative，菜单使用 Cinzel，说明使用 EB Garamond。中文标题采用马善政毛笔字。

## 单人操作

|动作|键盘|手机|
|---|---|---|
|移动|A、D 或左右箭头|左下角箭头|
|跳跃与二段跳|空格，空中再按一次|羽翼，空中再触一次|
|回响、敲钟、反弹|F|波纹键|
|牵丝|按住 E，松开飞出|按住星环，松开飞出|
|冲刺，第二章解锁|Shift 或 X|双箭头|
|滑翔，第三章解锁|按住空格|按住羽翼|
|暂停与返回|Esc 或 P|暂停按钮|
|回到金灯|R|暂停菜单内选择|
|全屏，Windows|F11 或 Alt + Enter|安卓自动横屏|
|声音|M|喇叭按钮|

靠近边缘看金环亮起。按住牵丝，摆动中按右加速。绳子变青后松手，接二段跳修正落点。双星锁处松手后再次按住牵丝，进入抓取范围会自动接下一环。先观察刺蝠的红线，等它锁定后再改变方向。金色踏板需要脚踩，裂纹台落地后很快消失。

## 项目与授权

名称取意自尼采 [《查拉图斯特拉如是说》序言第五节](https://www.gutenberg.org/files/7205/7205-h/7205-h.htm) 中的 “einen tanzenden Stern”。中英文名称为本作译名。配乐《雨眠之地》长 114 秒，使用 Sound 生成并做淡入淡出。ImageGen 插画提示记录在 ART.md。引擎、字体与 Windows 组件的许可在 licenses.txt、fonts 和 windows 下。

## 重建

在仓库根目录使用 Node.js 20+ 运行 `node build.cjs`，无需安装 npm 依赖。输出 dist/index.html 已内联游戏引擎、字体、图片和配乐，无需服务器。原有章节见 chapters.js。月照林的路线与叙事在 woods.js，回响与地图在 echo.js，守关战见 keeper.js。机关与刺蝠见 mechanisms.js，新增敌人见 creatures.js。主场景在 game.js，界面翻译在 lang.js。

Windows 版需要 64 位 Windows、.NET Framework 4.8 和 [Microsoft.Web.WebView2 1.0.3537.50](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3537.50) 解压后的 SDK。以下示例假定 SDK 解压至仓库旁的 websdk 文件夹。在仓库根目录使用 PowerShell 7 执行以下命令。

```powershell
node build.cjs
./windows/build.ps1 -SDK ../websdk -Out (Join-Path $PWD 'DancingStar.exe')
```

Android 构建需要 Android SDK Build Tools 35、android-35 的 android.jar 和 JDK。自行准备签名证书，当前进程的 RAIN_SIGN_PASS 为证书库密码，私钥未包含在源码包内。

```powershell
./android/package.ps1 -Tools ../android-15 -Platform ../android-35/android.jar -Jdk $env:JAVA_HOME -Keystore $env:ANDROID_KEYSTORE
```

脚本内部沿用 Lumentide.apk 作为构建文件名，发布时改名为 DancingStar.apk。

## English quick start

Chapter I now has fourteen trails and three optional memories. Press F or tap the ripple to strike bells in order, break embers and parry gold projectiles. Jump over red spikes. Hold jump in blue currents. Each memory grants an extra leaf of health in the Moon Keeper encounter.

Open DancingStar.exe on Windows, DancingStar.html in a browser or the APK on Android. Select EN in the top right. Move with A / D. Press Space twice to double jump. Hold E near a golden ring, steer right, then release after the seal turns blue. Press and hold E again to chain a second swing. Chapter II adds a dash with Shift or X. Hold Space to glide in Chapter III. R returns to the last lantern. Esc pauses. L changes languages. F11 toggles fullscreen in the Windows client.
