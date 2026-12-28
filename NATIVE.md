# 舞星 · 星归 | 原生客户端

用 Cocos Creator 3.8.7 打开本目录。入口是 `assets/DancingStar.scene`，按 1280 × 720 横屏设计，画面等比缩放。原生分支只面向 Windows x64、Android ARM64 和 iOS。旧版客户端和下载包请在历史提交中查看。

## 运行与操作

- Windows 单文件版双击运行，确认后将游戏解压至 `%LOCALAPPDATA%\DancingStar\2.2.0.4` 并启动。备用方案为解压便携包后运行 `DancingStar.exe`。保留同目录的 DLL 与 Resources。窗口初始尺寸为 960 × 540。
- 安卓测试包使用 `studio.lumentide.rain.cocos`，最低 Android 8.0，仅 ARM64，采用独立调试签名。正式分发前需要发布签名和设备兼容性验证。
- iOS 交付物为 Creator 工程，含 iOS 原生模板。需要在 Mac 上构建，真机安装时在 Xcode 设置团队和签名。
- 菜单可用鼠标、方向键和回车。A / D 移动，空格跳跃或滑翔，Shift 冲刺，E 牵丝。F 轻点点灯、攻击或弹反，长按蓄力并用 WASD 瞄准，松开出手。R 回灯，Esc 暂停，M 静音。移动设备使用左摇杆与右侧动作键。
- 设置可调音量、震屏、减弱动态效果和粒子密度。原生存档键为 `dancingstar-native-v3`，上一份有效记录写入同名的 `-backup` 键。不会改写旧版、试玩版或接力版存档。只有在同一存储中才能尝试读取旧战役键，旧 WebView 存档不会自动跨容器迁移。

## 2.2.0 的路线与图鉴

每张地图都有一段折返。到金灯旁，从左沿向左上方二段跳，点亮第一枚星印。折回右上方取得第二枚，走下右沿落回灯旁。右侧的门只在落地后开启。途中回灯要重新收集本段星印。通过后点亮下一盏灯即可保留通过状态。

1-02 的三只钟按 I、II、III 敲响会赠送一次星翎飞行。1-03 的折枝谷在灯后留出 565 像素空隙，按住 E 或触屏牵丝键，荡过星环下方，变青后松手。

从主菜单或暂停后的战役地图打开林野图鉴。靠近屏幕内的小怪时自动记入本机存档，未相遇的种类仅显示问号。每种首次相遇只记录一次。旧存档可重走关卡补齐。守关者图鉴仍单独保留。

## 战斗与状态栏

- 扇刃蓄力由俯身转为金色蓄势，松手后向前挥出并收招。弹反有起手、架势、反击和收势，金光反射成功时触发独立的光圈、音效和震动。减弱动态效果保留动作帧，关闭震屏可单独消除镜头震动。


启动场景读取引擎 VERSION、sys.isNative 和 sys.os，约 1.25 秒后进入菜单。原生窗口显示 NATIVE 与平台名。这个启动页由游戏内的 Cocos 节点绘制。Windows 标题显示 DancingStar 2.2.0 - Cocos 3.8.7。

- 左上角菱形表示生命，每颗 20 点。扇形光点表示蓄力和冷却。下方按当前关卡显示扇刃或弹反、二段跳、牵丝、冲刺和滑翔。灰色表示暂不可用，金色表示正在发动或已满足条件。
- 右上角显示萤火、记忆和拾取效果。露心显示实际恢复值。风铃和流璃显示剩余秒数。星翎可以用 Q、手柄北键或触屏星翎键消耗，飞行期间按住跳跃上升。消耗品随本次尝试重置。
- 铜轴翻板在离开可站立状态前转到侧面，背面变暗，转回后再承重。裂台的裂缝会扩展，限时光门的灯点逐颗熄灭。减弱动态效果会保留危险提示。
- 烬羽收翅锁定后俯冲，趁落地反击。潮汐铠王举钳后放浪，镜霜织母收腿锁定落冰。守月之鹿区分金光与红刺。中途跨越生命阈值时，铠王和织母的下一轮攻击才会加速。
- 四位守关者在 assets/resources/art/guardians.png 中各占一行。四列依次为待机、蓄势、攻击和收势。Forest.ts 负责帧裁切，Journey.ts 负责同步战斗时钟和动作，碰撞不依赖贴图尺寸。

## 工程结构

- `assets/scripts/Journey.ts` 保留三章十二个主关、三段记忆、四位守关者、九只萤火与两个结局。剧情数据位于 `assets/resources/story.json`。
- `Motion.ts` 按固定 60 Hz 模拟平台碰撞和移动。帧率、粒子密度和屏幕尺寸不参与关卡判定。
- `Stage.ts` 管理场景对象、时序与过渡。`Forest.ts` 用 Cocos Sprite 和 Graphics 绘制分层场景，复用精灵并裁剪屏幕外的图像。
- `DancingStar.ts` 处理输入、音频、存档、应用前后台和场景启动。`Interface.ts` 负责菜单、战役地图、图鉴、战斗提示和触摸控件。
- 保留原工程的音乐和美术，新增两张生成图集 blade.png 与 fauna.png。原始设计和剧情作者资料保留在完整仓库中。构建只需要导出的资源。

## 生成客户端

从工程根目录执行。使用 Node.js 24 和 Python 3，必要时通过环境变量 PYTHON 指定解释器。将 CREATOR 设为 Creator 3.8.7 可执行文件路径。三端共用 tools/native.json，场景 UUID 来自场景的 .meta，分辨率来自 Creator 工程设置。

| 平台 | 命令 | 环境和输出 |
| --- | --- | --- |
| Windows | `npm run build -- windows` | Visual Studio 2022、桌面 C++、Windows SDK 和 .NET Framework 4.8。每次在 build/windows/portable 下生成独立目录，包含 Windows 文件夹、便携 ZIP 和同名的单文件 EXE |
| Android | `npm run build -- android` | 设置 ANDROID_SDK_ROOT、NDK_ROOT、JAVA_HOME。需 SDK 35、NDK r23c、JDK 17 和 Gradle 所需组件。脚本打印调试 APK 路径 |
| iOS | `npm run build -- ios` | macOS、Xcode、CMake、Creator 3.8.7。生成 Xcode 工程并以无签名方式检查 Release 编译 |

附加 `--export-only` 可只导出。执行 `npm run build -- --check` 可在没有 SDK 时检查三端配置与版本标识。也可直接调用 `python tools/build-native.py windows`，按需替换平台名。iOS 建议先在 Mac 上打开工程等待导入，签名团队通过 DEVELOPMENT_TEAM 传入。移动端标识在 tools/native.json 的 mobileId 中调整。请勿提交证书、密钥或本机 build 目录。

单文件版由 `tools/WindowsPlayer.cs` 和便携 ZIP 生成。用 `DancingStar-2.2.0-Windows-x64.exe --extract-only 新目录` 可直接检查包内文件，目标目录必须尚未创建。更新包内容时请递增构建号，以便新版本使用独立目录。

发布时同步 package.json 的 version、tools/native.json 的 buildNumber、Windows 资源和窗口标题、Android Gradle 与 iOS Info.plist。运行 npm run check，完整仓库另执行 npm run check:art。核对压缩包、签名和客户端显示的版本后，更新 README 下载表、校验值和 HANDOFF.md。将交付文件上传到 GitHub Releases，保留既有下载地址。发布后实际下载并核对 SHA-256，再把 README 链接指向新版本。

## 编辑地形

修改 `assets/resources/campaign.json`，执行 `npm run map` 生成 `docs/routes.svg`。蓝绿色的下层路面负责接住失误。金色弧线引导首次折返与能力教学。每关独立记录以下数据。

- `steps` 每项为 [左边界, 宽度, 顶面纵坐标, 机关类型, 时间参数]，后两项可省略。坐标单位为设计像素，左上角为原点。
- `safety` 每项为 [左边界, 宽度, 顶面纵坐标, 返回主路的目标索引]。新手第一关必须能从下层单跳返回。
- `loops` 每项为 [回环灯, 左侧星印, 右侧星印]，三个值均为平台索引。回环中的平台允许横坐标逆序。
- `enemies` 每项为 [平台索引, 图鉴序号, 速度系数]。图鉴序号从 0 起，已写入存档，追加种类时请维持已有顺序。
- `guides` 每项为 [起点索引, 目标索引, 中文提示, 英文提示]。风井、机关与萤火也引用平台索引，调整顺序时要一起复核。
- `checkpoints` 按点灯顺序记录存档名称。存档恢复时根据灯名重算位置。

在完整仓库中执行 `npm test` 和 `npm run check:art`。前者检查重叠、模拟返回点的跳跃、两条完整路线及存档恢复。后者核对原图与 Creator 贴图。首关易错位置、触摸手感和引导清晰度仍需实际试玩。

## 已验证范围

在 Node.js 24 中运行 `node tests/native.cjs`。两次测试均只通过输入推进关卡，分别检查包含三段记忆的路线和九只萤火路线。还会检查可见贴图、暂停恢复、按键清理、备份读取及剧情文件一致性。测试使用内存存档。

本次在 Windows 编译并运行了原生版本，检查了中文菜单和首关移动、跳跃、暂停与恢复。Android 采用本地 NDK、CMake、aapt2、D8 和 apksigner 组装调试 APK，未在手机实测。标准 Gradle 入口和 Mac 的 Xcode 脚本仍待对应环境验证。iOS 在 Windows 导出时缺少平台横屏参数，不能将中间目录视为已生成的 Xcode 工程。手柄、触屏、多种分辨率与长时间稳定性需要真机复测。
