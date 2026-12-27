![舞星 · The Dancing Star · 1.4](docs/aurora.svg)

<p align="center"><b>当烬羽俯冲，等刃光染成金色。</b><br>一段穿过月照林、回声晶窟与朝云渡的单人旅程。</p>
<p align="center">
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4.0/DancingStar.exe"><img width="23%" alt="Windows EXE · x64" src="docs/Windows.svg"></a>
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4.0/DancingStar.apk"><img width="23%" alt="Android APK · 8+" src="docs/Android.svg"></a>
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4.0/DancingStar.html"><img width="23%" alt="Browser HTML · 离线" src="docs/Browser.svg"></a>
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4.0/ios/DancingStar-iOS.zip"><img width="23%" alt="iOS XCODE · 16+" src="docs/iOS.svg"></a>
</p>
<p align="center"><a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4.0/DancingStar-source.zip">↓ 源码包</a>　 ·　<a href="builds/v1.4.0/SHA256SUMS.txt">校验值</a>　 ·　<a href="docs/iOS.md">iPhone 试玩</a>　 ·　<a href="raptor.mp3">♫ 烬羽</a>　 ·　<a href="#english">English</a></p>

![序幕实机画面 · 烬羽巡猎者与蓄力扇刃](docs/duel.jpg)

<table>
<tr><td width="50%" valign="top"><img src="docs/chimes.jpg" alt="石钟台与触控摇杆"><h3>Ⅰ　听见石钟</h3>踩上石钟下方的平台，按亮起的音序折返。19 组钟阵有四种地形，冰面上记得提早收力。</td>
<td width="50%" valign="top"><img src="docs/keeper.jpg" alt="守月之鹿"><h3>Ⅱ　归还月光</h3>金光靠近时轻点反弹，红刺则跃过。找回三条支路的记忆，守月之鹿一战最多可有 160 点生命。</td></tr>
</table>

## 第一战 · 烬羽试炼

新存档先进入序幕。已有进度的玩家可以从「章节选择」重玩。跳上木台，等巡猎者靠近正前方，按住 **F** 或扇刃键，扇区变金后松开。它亮起红线时，朝旁边让开。命中五次，取得轻羽，二段跳登上右侧月门。

| 动作 | 键盘 | 触控与时机 |
|---|---|---|
| 行走 | A / D 或左右方向键 | 拖动磨砂摇杆，偏移越大跑得越快 |
| 扇刃 | 长按 F 后松开 | 蓄力 0.32 秒，前方 76°，半径 204 px。命中和落空都冷却 2.4 秒 |
| 回响 | 点按 F | 靠近石钟或火种点按扇刃，守鹿战点按反弹 |
| 跳跃 | 空格 | 羽翼键。解锁后空中再按，冷却 1.25 秒 |
| 牵丝 | 按住 E | 按住星环，向右摆，星锁转青后松手。脱手后才可跳跃 |
| 冲刺 / 滑翔 | Shift 或 X / 按住空格 | 第二章双箭头冲刺，第三章按住羽翼滑翔 |
| 星翎 | Q | 拾取后点星形键，按住跳跃上升，松开缓降 |
| 暂停 / 回灯 | Esc 或 P / R | 右上角暂停菜单 |
| 语言 / 声音 | L / M | 中文和英文随时切换。Windows 全屏用 F11 或 Alt + Enter |

## 林间补给

| ✚ 露心 | » 风铃 | ≈ 流璃 | ✦ 星翎 |
|:---:|:---:|:---:|:---:|
| 回复 35 HP | 6 秒加速 | 4 秒零摩擦 | 存一次飞行，持续 4 秒 |
| 18% | 12% | 8% | 2.5% |

小怪击败后按表内概率掉落一件，8 秒后消失。若连续 13 秒没打中烬羽，或 9 秒未伤到守月之鹿，场内会落下援助，**6 秒内拾取**。普通受击有 1.3 秒保护，生命耗尽或坠落会回到灯旁。

<details><summary><b>查看 12 种地表的实测制动距离</b></summary>

从同样的 365 px/s 跑速松开方向，使用每秒 60 步物理模拟，取整至游戏像素。游戏左上角会显示当前地表。

<table>
<tr><td width="25%" align="center"><img src="art/ledge0.webp" width="180" alt="绒苔"><br><b>绒苔</b> · 41 px</td><td width="25%" align="center"><img src="art/ledge1.webp" width="180" alt="秋木"><br><b>秋木</b> · 58 px</td><td width="25%" align="center"><img src="art/ledge2.webp" width="180" alt="霜晶"><br><b>霜晶</b> · 145 px</td><td width="25%" align="center"><img src="art/ledge3.webp" width="180" alt="紫辉"><br><b>紫辉</b> · 87 px</td></tr>
<tr><td width="25%" align="center"><img src="art/ledge4.webp" width="180" alt="枫叶"><br><b>枫叶</b> · 66 px</td><td width="25%" align="center"><img src="art/ledge5.webp" width="180" alt="青铜"><br><b>青铜</b> · 75 px</td><td width="25%" align="center"><img src="art/ledge6.webp" width="180" alt="水岩"><br><b>水岩</b> · 111 px</td><td width="25%" align="center"><img src="art/ledge7.webp" width="180" alt="伞菌"><br><b>伞菌</b> · 48 px</td></tr>
<tr><td width="25%" align="center"><img src="art/ledge8.webp" width="180" alt="熔壳"><br><b>熔壳</b> · 35 px</td><td width="25%" align="center"><img src="art/ledge9.webp" width="180" alt="刺根"><br><b>刺根</b> · 32 px</td><td width="25%" align="center"><img src="art/ledge10.webp" width="180" alt="云羽"><br><b>云羽</b> · 54 px</td><td width="25%" align="center"><img src="art/ledge11.webp" width="180" alt="琥珀"><br><b>琥珀</b> · 27 px</td></tr>
</table>

</details>

## 旅程与原声

[林间地图](docs/map.jpg)　·　[关卡手册](LevelDesign.md)　·　[美术与配乐记录](ART.md)　·　[渲染测试](docs/Performance.md)　·　[早期操作试场](studies/v1.4/README.md)

**01** [雨眠之地](rain.mp3)　 **02** [烬羽](raptor.mp3)　 **03** [水的记忆](water.mp3)　 **04** [荆棘之冠](crown.mp3)

舞星取意自尼采[《查拉图斯特拉如是说》序言第五节](https://www.gutenberg.org/files/7205/7205-h/7205-h.htm)中的 “einen tanzenden Stern”。第一章含 14 段主路和 3 条记忆支路，三章共九枚萤火。收齐后再穿过最后一道月门，可解锁另一个结局。

## 选择平台

- **Windows 10 / 11 x64**　将 EXE 放在可写文件夹，使用 .NET Framework 和 [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)。进度在程序旁的 GameData。客户端未做商业代码签名。
- **Android 8+**　使用近期的 Android System WebView。正式版包名 studio.lumentide.rain，版本 1.4，沿用旧签名。
- **离线 HTML**　下载后双击文件，在 Chrome 或 Edge 中运行。移动端使用横屏。不同设备的存档独立。
- **iPhone / iPad 16+**　按钮下载的是含离线资源的 Xcode 项目。可在 Windows 上双击 Play-on-iPhone.cmd 用局域网 Safari 试玩。真机安装需 Apple 签名。[详细步骤](docs/iOS.md) · [工程校验](builds/v1.4.0/ios/SHA256SUMS.txt)

<details><summary><b>开发者 · Phaser 3.90.0 / 构建与测试</b></summary>

## 重建

在仓库根目录使用 Node.js 20+ 运行 `node build.cjs`，无需安装 npm 依赖。输出 dist/index.html 已内联游戏引擎、字体、图片和配乐，无需服务器。原有章节见 chapters.js。月照林的路线与叙事在 woods.js，回响与地图在 echo.js，守关战见 keeper.js。机关与刺蝠见 mechanisms.js，新增敌人见 creatures.js。战斗、地面与摇杆在 fight.js，主场景在 game.js，界面翻译在 lang.js。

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

安装 playwright-core 并准备 Chrome 后依次运行 `node tests/battle.cjs`、`node tests/routes.cjs`、`node tests/checks.cjs`。前者和最后一项会更新实机截图。iOS 另见 [WebKit 测试](docs/iOS.md)。字体与组件许可见 [licenses.txt](licenses.txt)、[fonts](fonts) 和 [windows](windows)。

</details>

## English

Defeat Ashwing to unlock the second jump. Hold F facing the hunter, release when gold, then dodge the red line. Tap F at bells, embers or incoming gold shots. Move with A / D, jump with Space and hold E to swing. Release the thread before jumping. Use Q for a stored four-second flight. Chapter II adds a dash and Chapter III adds gliding. Press L to change language or Esc to pause.

Windows, Android and HTML run offline. The iOS download contains an Xcode project and a local Safari preview. Device installation requires signing.
