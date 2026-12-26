# 舞星 · 林间试场 1.4-preview.1

独立操作原型，共三间试场。完整战役仍在 [1.3 正式版](../../builds/v1.3.0/)。本预览版使用中文界面，只保留动作和音台反馈，不读取或修改正式版存档。

[Android 安装包](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4-preview.1/DancingStar-Study.apk) · [Windows 客户端](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4-preview.1/DancingStar-Study.exe) · [离线 HTML](https://github.com/anhaohighness/GameCampus/raw/main/builds/v1.4-preview.1/DancingStar-Study.html) · [校验值](../../builds/v1.4-preview.1/SHA256SUMS.txt)

- 安卓最低 Android 8，需新版 Android System WebView。包名为 studio.lumentide.study，支持和正式版同时安装。已验证签名，尚未在真机上测试。
- Windows 10 / 11 x64 需 WebView2 Runtime。请放在可写目录运行，F11 切换全屏。程序使用独立 StudyData 目录，未做商业代码签名。
- 桌面按 1 / 2 / 3 切换房间，A / D 移动，空格二段跳，按住 F 后松手射击，R 重试。手机横屏，左侧拖动摇杆，右侧点羽翼、长按星梭。顶部可切换两档制动距离。
- 薄苔试场有两条路线。渡音试场要求 5.6 秒内依次落到三个音台。穿芒试场须蓄力 0.32 秒、瞄准发射，冷却 2.4 秒。

## 从仓库根目录重建

运行 `node studies/v1.4/build.cjs` 生成本目录的 dist/index.html。游戏共用仓库根目录的 Phaser、字体和图片。

在 Windows PowerShell 调用 `./studies/v1.4/windows/build.ps1 -SDK <WebView2 SDK 目录> -Out <EXE 输出绝对路径>`。Android 构建脚本为 `./studies/v1.4/android/package.ps1 -Tools <Build Tools 35 目录> -Platform <android.jar> -Jdk <JDK 目录>`。需要签名时增加 -Keystore 并在进程环境中设置 RAIN_SIGN_PASS。请勿提交签名文件或密码。

测试脚本 test.cjs 和 test-mobile.cjs 依赖 playwright-core、本机 Chrome 及 WebKit。
