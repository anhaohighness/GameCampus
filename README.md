# 舞星 · 星归 | Cocos Creator 3.8.7

本分支的原生客户端从 [assets/DancingStar.scene](assets/DancingStar.scene) 启动。用 Creator 打开仓库根目录，构建目标为 Windows x64、Android ARM64、iOS。没有 Linux 客户端。详见 [构建、操作与验证](NATIVE.md)。

`assets/scripts/` 包含原生交互、场景和战役逻辑。运行 `node tests/native.cjs` 可检查两条结局路线与存档恢复。旧版构建和美术源文件保留供对照。下方 2.0 的下载链接、平台依赖和构建说明均属于旧版。

---

## 历史版本 2.0

![舞星 · The Dancing Star · 2.0](docs/aurora.svg)

<div align="center">

**星归　·　3 章 / 12 主关 / 3 段记忆 / 4 位守关者 / 2 个结局**

循着最后一盏灯飞进林中。在暴雨里换绳，在镜湖上刹住脚步，把月光还给森林。

[![Windows x64](docs/Windows.svg)](https://github.com/anhaohighness/GameCampus/raw/main/builds/v2.0.0/DancingStar-Windows-x64.zip)
[![Android 8+](docs/Android.svg)](https://github.com/anhaohighness/GameCampus/raw/main/builds/v2.0.0/DancingStar.apk)
[![iOS 16+ Xcode](docs/iOS.svg)](https://github.com/anhaohighness/GameCampus/raw/main/builds/v2.0.0/DancingStar-iOS.zip)

[校验文件](builds/v2.0.0/SHA256SUMS.txt)　·　[iPhone / iPad 安装](docs/iOS.md)　·　[战役设计](design/gameplay/STAR-RETURN.md)　·　[战斗设计](design/gameplay/DUELS.md)　·　[故事设定（剧透）](design/narrative/README.md)

</div>

**Windows** 解压后运行 DancingStar.exe。需要 x64、.NET Framework 4.8 和 WebView2 运行时。**Android** 安装 APK，沿用正式版签名和包名，建议更新 Android System WebView。**iOS** 下载含离线资源的 Xcode 工程，真机安装需要 Mac 和 Apple 签名。

2.0 起只发布客户端和 iOS 工程。三个平台都使用本地资源。星归单独建档，首次启动从初月径开始，保留旧版和试玩存档。主菜单或暂停页选择退出游戏并确认，iPad 随后从底部上滑回主屏幕。

## 林中有三条岔路

![星归战役地图 · 全部解锁后的示例](docs/homeward-map.jpg)

| 篇章 | 路线 | 可选记忆 |
| --- | --- | --- |
| 一 | 初月径 → 沉钟滩 → **折枝谷** → 雨刻廊 | 遗枝 · 摇篮 |
| 二 | 萤火渡 → **灰羽庭** → 镜湖 → **眠根深处** | 井底 · 家书 |
| 三 | 悬日栈道 → 白枝塔 → 月蚀前庭 → **守月之鹿** | 暗河 · 告别 |

粗体关卡包含守关战。金灯是检查点，进入战场后可从战前继续。支线结束后回到主路，记忆能增加最终战的生命。收齐九枚主线萤火再走到黎明，会看到另一个结局。十段对白可跳过，也能从地图回看。

<table><tr><td width="50%"><img src="docs/homeward-tower.jpg" alt="白枝塔折返"><br><b>白枝塔</b>　借风折返升高，从塔顶落向环锁。</td><td width="50%"><img src="docs/homeward-boss-9.jpg" alt="织母战"><br><b>织母</b>　读落冰位置，留出横移躲避冰梭的空间。</td></tr></table>

## 扇刃与摆荡

![八向蓄力扇区](docs/homeward-aim.jpg)

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 移动与跳跃 | A / D 移动，空格跳跃 | 左摇杆与羽翼 |
| 点灯、敲钟、弹反金光 | 轻按 F | 轻点扇刃 |
| 蓄力斩 | 按住 F，用 WASD 八向瞄准，变金后松开 | 按住扇刃，用摇杆瞄准后松开 |
| 摆荡 | 按住 E 抓环，松开后换环 | 按住摆绳键，松开脱手 |
| 冲刺与滑翔 | Shift 冲刺，长按空格滑翔 | 双箭头冲刺，长按羽翼滑翔 |

蓄力会逐渐减速，尽量在冰面边缘前开始制动。挂绳时先松手再跳。第一章折返取得轻羽，第二章解锁冲刺，第三章可滑翔。四位守关者各有三个血量阶段，观察下一轮的起手动作再决定走位。

<details><summary><b>开发与验证 · Phaser 3.90.0</b></summary>

在根目录用 Node.js 20+ 和 PowerShell 7 构建。客户端共用的内嵌资源在 dist/client 下，不单独发行。无参数的旧构建和 phase1、relay 两个试玩配置仅供回归测试。

```powershell
node build.cjs --profile campaign
./windows/build.ps1 -SDK ../websdk -Out (Join-Path $PWD 'DancingStar.exe')
./android/package.ps1 -Tools ../android-15 -Platform ../android-35/android.jar -Jdk $env:JAVA_HOME -Keystore $env:ANDROID_KEYSTORE
node ios/prepare.cjs --profile campaign
```

Windows 使用解压后的 [WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3537.50)。Android 使用 Build Tools 35、API 35、JDK 与自己的签名证书，密码经 RAIN_SIGN_PASS 传入。Apple 平台见 [Xcode 说明](docs/iOS.md)。

准备 playwright-core、Chrome 和匹配的 WebKit 后，运行以下自动化测试。路线脚本使用模拟输入，不能代替真人难度测试或手机实测。

```sh
node tests/campaign.cjs
node tests/campaign.cjs --collect
node tests/campaign-ui.cjs
node tests/duels.cjs
```

[战役清单](design/gameplay/campaign.json) · [关卡与存档](campaign.js) · [战斗](duels.js) · [剧情接入](narrative.js) · [美术实施](design/art/v3/IMPLEMENTATION.md) · [第三方许可](licenses.txt) · [字体](fonts) · [Windows](windows)

</details>

## The Dancing Star · Homeward

Journey through twelve stages and three optional memories. Hold F and aim with WASD, then release when the blade turns gold. Tap F to light a lantern or turn back a golden shot. Hold E to swing, release to let go. Use Space to jump, Shift to dash and hold Space to glide once unlocked. Gather nine fireflies for the second ending.

Windows and Android run offline. The iOS download is an Xcode project and requires signing for a physical device. Campaign saves are separate from earlier editions.
