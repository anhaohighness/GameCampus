# 舞星 · 星归

Cocos Creator 3.8.7 原生横版冒险游戏。穿过三章十二个主关和三段记忆，寻找九只萤火，挑战四位守关者，探索两个结局。

## 下载 2.1.0

**[下载 Windows 64 位游戏 EXE（65.3 MiB）](https://github.com/anhaohighness/GameCampus/releases/download/v2.1.0/DancingStar-2.1.0-Windows-x64.exe)**

下载完成后，按 **Ctrl + J** 打开浏览器下载列表，双击 `DancingStar-2.1.0-Windows-x64.exe`。首次运行确认解压后会启动游戏，以后双击同一文件即可。此测试版未经代码签名。

点击链接后浏览器可能直接开始下载，不会自动打开游戏。若下载中断，可在 [GitHub Releases 的 Assets 列表](https://github.com/anhaohighness/GameCampus/releases/tag/v2.1.0) 选择对应文件重试。

| 平台 | 下载 | 使用方法 |
| --- | --- | --- |
| Windows 备用下载 | [便携版 ZIP](https://github.com/anhaohighness/GameCampus/releases/download/v2.1.0/DancingStar-2.1.0-Windows-x64.zip) | 解压到新文件夹，保留 DLL 和 Resources，运行 `DancingStar.exe` |
| Android ARM64 | [测试版 APK](https://github.com/anhaohighness/GameCampus/releases/download/v2.1.0/DancingStar-2.1.0-Android-arm64.apk) | Android 8.0 及以上，调试签名，版本号 2.1.0，构建号 3 |
| iOS | [Creator 工程 ZIP](https://github.com/anhaohighness/GameCampus/releases/download/v2.1.0/DancingStar-2.1.0-iOS-Creator.zip) | 在 Mac 上解压，用 Creator 打开 DancingStar 目录，再用 Xcode 编译签名。暂未提供 IPA |

[校验下载文件的 SHA-256](https://github.com/anhaohighness/GameCampus/releases/download/v2.1.0/SHA256SUMS.txt)

**辨认 Windows 版本**　启动后标题栏应为 `DancingStar 2.1.0 - Cocos 3.8.7`，EXE 文件版本为 `2.1.0.3`。旧快捷方式可能仍指向早期同名程序。GitHub 的 Code → Download ZIP 获取的是项目源码，请使用本页的平台下载链接。

## 2.1.0 更新

- 启动页显示实际引擎版本和运行平台。铜轴翻板、裂台和光门用翻转、裂纹和灯点提示危险。
- 四位守关者加入 [16 个动作帧](assets/resources/art/guardians.png)。观察举钳、收翼和蓄势动作决定何时跳跃或反击。
- 状态栏显示二段跳、牵丝、冲刺、滑翔、临时道具与剩余时间。拾取星翎后按 Q 或触屏星翎键飞行。

![潮汐铠王举钳时的状态栏与预警](docs/native/tide.png)

Windows 原生测试场景，使用指定道具和站位展示界面。[启动画面](docs/native/boot.png) · [守月之鹿](docs/native/moon.png) · [15 关剖面](docs/routes.svg) · [操作与验证范围](NATIVE.md)

## 从源码构建

用 Creator 3.8.7 打开仓库根目录，入口为 [DancingStar.scene](assets/DancingStar.scene)。准备 Node.js 24、Python 3 和目标平台工具链，将 `CREATOR` 指向编辑器可执行文件。[查看各平台环境与输出目录](NATIVE.md#生成客户端)

```sh
npm run check
npm run build -- windows
npm run build -- android
npm run build -- ios
```

在相应平台选择一条构建命令。只检查配置可用 `npm run build -- --check`。修改 [关卡数据](assets/resources/campaign.json) 后运行 `npm run map` 更新路线图。

## 仓库与交接

- `main` 用于开发。游戏脚本位于 [assets/scripts](assets/scripts)，原生模板位于 [native/engine](native/engine)，三端共用 [构建配置](tools/native.json)。
- 在 `main` 的[交接记录](HANDOFF.md)查看五个阶段的改动、验证范围和待办事项。后续交接也更新同一份文件。
- [战役设计](design/gameplay/STAR-RETURN.md) · [剧情](design/narrative/README.md) · [早期设计与素材](design/archive)。旧网页客户端可从历史提交 `1a25469` 查看。
