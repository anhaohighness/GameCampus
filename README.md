![舞星 · The Dancing Star · 1.5](docs/aurora.svg)

叙事写作基线 v0.1（草案，尚未接入试玩）：[故事与历史背景](design/narrative/README.md) · [角色设定](design/narrative/CHARACTERS.md) · [逐关文案](design/narrative/COPY.md) · [对话与扩关伏笔](design/narrative/DIALOGUE.md)。为三章十二关后续叙事施工准备，不改变现有试玩与存档。

## 灯与丝 · 独立试玩

[Windows x64](https://github.com/anhaohighness/GameCampus/raw/main/builds/light-and-thread/DancingStar-Relay.exe.zip)　·　[Android APK](https://github.com/anhaohighness/GameCampus/raw/main/builds/light-and-thread/DancingStar-Relay.apk)　·　[离线 HTML](https://github.com/anhaohighness/GameCampus/raw/main/builds/light-and-thread/relay-preview.html.zip)　·　[iOS Xcode 工程](https://github.com/anhaohighness/GameCampus/raw/main/builds/light-and-thread/DancingStar-Relay-iOS.zip)　·　[前三关教学样章](https://github.com/anhaohighness/GameCampus/raw/main/builds/light-and-thread/phase1-preview.html.zip)

![雨刻廊悬灯与封印](docs/preview-rain-wick.jpg)

想先荡绳就从 **雨刻廊** 开始。靠近悬灯轻点 F，走到岸边按住 E，摆到青光亮起时松手，马上再按住 E 抓下一环。触屏用扇刃和星环键。金灯保存进度。选关里的「守卫图鉴」可翻看四场交锋插画。

[独立机关设计](design/gameplay/RELAY.md) · [实现和验证记录](design/gameplay/PREVIEW-CHECKS.md) · [产物校验](builds/light-and-thread/SHA256SUMS.txt)

## 原版与战役规划

新版关卡总纲（整编中）：**3 大篇章、每章 4 小关，共 12 个主线关＋3 条记忆支线；4 场 Boss 战计入主线。** 查看[章节与十二关设计](design/gameplay/CAMPAIGN.md)、[语义关卡与旧内容映射](design/gameplay/campaign.json)。这是新版设计目标，现有 v1.5 代码与存档保持不变。

第一期可玩性方案（已出独立试玩，待真人验证）：[前三关房间设计与规则](design/gameplay/phase-1/PLAN.md) · [施工任务](design/gameplay/phase-1/tasks.json) · [验收与试玩](design/gameplay/phase-1/ACCEPTANCE.md) · [后续阶段与待补内容](design/gameplay/phase-1/ROADMAP.md)。下一次 Codex 施工先读 [AGENTS.md](AGENTS.md)；一期采用独立预览构建和存档，保留 v1.5。

美术交接 V3：[四场战斗与四境长图](design/art/v3/index.html) · [Codex 施工任务与验收](design/art/v3/IMPLEMENTATION.md) · [18 张素材清单](design/art/v3/manifest.json)。机关试玩版已接入全景及守卫图鉴，正式战役整编待完成；后续施工先读根目录 [AGENTS.md](AGENTS.md)。

<p align="center"><b>有些路，要转身才能看见。</b><br>从暮秋走进雨岩峡，踏过镜霜湖，奔向月晶境。</p>
<p align="center">
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.5.0/DancingStar.exe"><img width="23%" alt="Windows EXE · x64" src="docs/Windows.svg"></a>
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.5.0/DancingStar.apk"><img width="23%" alt="Android APK · 8+" src="docs/Android.svg"></a>
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.5.0/DancingStar.html"><img width="23%" alt="Browser HTML · 离线" src="docs/Browser.svg"></a>
  <a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.5.0/ios/DancingStar-iOS.zip"><img width="23%" alt="iOS XCODE · 16+" src="docs/iOS.svg"></a>
</p>
<p align="center"><a href="https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.5.0/DancingStar-source.zip">↓ 源码包</a>　 ·　<a href="builds/v1.5.0/SHA256SUMS.txt">校验值</a>　 ·　<a href="docs/iOS.md">iPhone 试玩</a>　 ·　<a href="raptor.mp3">♫ 烬羽</a>　 ·　<a href="#english">English</a></p>

![初月径 · 向右，折返，再登上树冠](docs/turn.jpg)

## 先向左，再向上

第一关先用单跳。踩亮金色标记，向右跳上一层，转身落到左上方，再折回右侧登顶。**轻羽在这里解锁**。从树冠下到林间时，第二次跳跃可以帮你修正落点。已有进度的玩家保留轻羽。

<table>
<tr><td width="50%" valign="top"><img src="docs/relay.jpg" alt="棘眼守卫与双陷阱"><h3>两段危险，一处落脚点</h3>站在左侧蓄力。起跳后看准棘眼进入扇区再松手，踩亮中继板，等锯轮离开落点再起跳。两段陷阱无法靠一次二段跳清掉。</td>
<td width="50%" valign="top"><img src="docs/chimes.jpg" alt="沉钟滩"><h3>错层石钟与悬压闸</h3>石钟要按音序折返。碰到悬压闸，先看闸底灯色。红光后会下砸，等它回升再抢占中央落脚点。</td></tr>
</table>

## 四位守关者

第一章主路按第 03、07、10、14 关安排守关战。前三场由本关终点进入，自动记录进场位置。打开林间地图，王冠标记对应守关地点。

<table>
<tr><td width="50%"><img src="docs/duel.jpg" alt="烬羽"><br><b>03　折枝谷 · 烬羽巡猎者</b><br>红线预判俯冲。引开它，再回身蓄力。</td><td width="50%"><img src="docs/tide.jpg" alt="潮汐铠王"><br><b>07　灰羽庭 · 潮汐铠王</b><br>铠钳敲地掀起浪头。跳过冲击波，再靠近反击。</td></tr>
<tr><td><img src="docs/frost.jpg" alt="镜霜织母"><br><b>10　眠根深处 · 镜霜织母</b><br>冰柱会锁定站位。提早收力，离开预警带后回身出击。</td><td><img src="docs/keeper.jpg" alt="守月之鹿"><br><b>14　守月之鹿</b><br>反弹金光，跳过红刺。三段记忆最多让你带着 160 HP 进入鹿战。</td></tr>
</table>

## 四片区域，四首主题曲

| 主路 | 地域 | 常规地板 · 松手制动 | 区域主题 |
|---|---|---|---|
| 01–03 | 暮秋林 · 飘叶 | 枫叶 · 66 px | [雨眠之地](rain.mp3) |
| 04–07 | 雨岩峡 · 雨幕 | 水岩 · 111 px | [水的记忆](water.mp3) |
| 08–10 | 镜霜湖 · 落雪 | 霜晶 · 145 px | [烬羽](raptor.mp3) |
| 11–14、回声晶窟与朝云渡 | 月晶境 · 晶屑 | 紫辉 · 87 px | [荆棘之冠](crown.mp3) |

支路继承出发地主题。青铜用于开门踏板，不再轮换随机平台。表内距离按每秒 60 步、满速 365 px/s 实测。同一区域不会因进战、重生或过关更换曲目。

## 菜单与退出

中文和英文主界面都显示五行菜单。选择「操作说明」查看当前设备的操作方式。在主界面点最下面一行「退出游戏」，或在关卡中点暂停 → 退出游戏，再点「确认退出」。取消可返回原菜单。重新打开后从最近金灯、路段起点或守关战入口继续。

iPhone 和 iPad 确认退出后停止游戏和音乐。看到「游戏已结束」后，从屏幕底边向上轻扫即可回到主屏幕；有主屏幕按钮的机型也可以按一下按钮。[Apple 手势说明](https://support.apple.com/zh-cn/guide/ipad/ipadab6772b8/ipados)

[查看中文主界面](docs/ipad-home.jpg) · [查看结束画面](docs/ipad-end.jpg)

## 操作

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

小怪击败后按表内概率掉落一件，8 秒后消失。四场 Boss 战的僵持援助分别在 13、11、10、9 秒未命中时触发，**6 秒内拾取**。普通受击有 1.3 秒保护，生命耗尽或坠落会回到灯旁。

## 旅程与原声

[林间地图](docs/map.jpg)　·　[关卡手册](LevelDesign.md)　·　[美术与配乐记录](ART.md)　·　[渲染测试](docs/Performance.md)　·　[早期操作试场](studies/v1.4/README.md)

**01** [雨眠之地](rain.mp3)　 **02** [烬羽](raptor.mp3)　 **03** [水的记忆](water.mp3)　 **04** [荆棘之冠](crown.mp3)

舞星取意自尼采[《查拉图斯特拉如是说》序言第五节](https://www.gutenberg.org/files/7205/7205-h/7205-h.htm)中的 “einen tanzenden Stern”。第一章含 14 段主路和 3 条记忆支路，三章共九枚萤火。收齐后再穿过最后一道月门，可解锁另一个结局。

## 选择平台

- **Windows 10 / 11 x64**　将 EXE 放在可写文件夹，使用 .NET Framework 和 [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)。进度在程序旁的 GameData。客户端未做商业代码签名。
- **Android 8+**　使用近期的 Android System WebView。正式版包名 studio.lumentide.rain，版本 1.5，沿用旧签名。
- **离线 HTML**　下载后双击文件，在 Chrome 或 Edge 中运行。移动端使用横屏。不同设备的存档独立。
- **iPhone / iPad 16+**　按钮下载的是含离线资源的 Xcode 项目。可在 Windows 上双击 Play-on-iPhone.cmd 用局域网 Safari 试玩。真机安装需 Apple 签名。[详细步骤](docs/iOS.md) · [工程校验](builds/v1.5.0/ios/SHA256SUMS.txt)

<details><summary><b>开发者 · Phaser 3.90.0 / 构建与测试</b></summary>

## 重建

在仓库根目录使用 Node.js 20+ 运行 `node build.cjs`，无需安装 npm 依赖。输出 dist/index.html 已内联游戏引擎、字体、图片和配乐，无需服务器。原有章节见 chapters.js。月照林的路线与叙事在 woods.js，回响与地图在 echo.js，守关战见 keeper.js。机关与刺蝠见 mechanisms.js，新增敌人见 creatures.js。分区、折返与复合陷阱见 journey.js，战斗、制动与摇杆见 fight.js，主场景在 game.js，界面翻译在 lang.js。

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

Select Quit Game at the bottom of the main or pause menu and confirm to stop play and audio. On iPad, swipe up from the bottom to go Home.

Follow the gold steps right, back left and up in the first trail to unlock a second jump. Bosses guard trails 03, 07, 10 and 14. On a twin trap deck, defeat the sentry and land on the bronze plate before the next jump. Hold F facing the hunter, release when gold, then dodge the red line. Tap F at bells, embers or incoming gold shots. Move with A / D, jump with Space and hold E to swing. Release the thread before jumping. Use Q for a stored four-second flight. Chapter II adds a dash and Chapter III adds gliding. Press L to change language or Esc to pause.

Windows, Android and HTML run offline. The iOS download contains an Xcode project and a local Safari preview. Device installation requires signing.
