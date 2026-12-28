# 舞星 · 星归

Cocos Creator 3.8.7 原生横版冒险游戏。穿过三章十二个主关和三段记忆，寻找九只萤火，挑战四位守关者，探索两个结局。

## 下载 2.0.1

| 平台 | 下载 | 使用方法 |
| --- | --- | --- |
| Windows 64 位 | [便携版 ZIP](https://github.com/anhaohighness/GameCampus/raw/refs/tags/build-2.0.1/DancingStar-2.0.1-Windows-x64.zip) | 解压到新文件夹，保留 DLL 和 Resources，运行 `DancingStar.exe` |
| Android ARM64 | [测试版 APK](https://github.com/anhaohighness/GameCampus/raw/refs/tags/build-2.0.1/DancingStar-2.0.1-Android-arm64.apk) | Android 8.0 及以上，调试签名，版本号 2.0.1，构建号 2 |
| iOS | [Creator 工程 ZIP](https://github.com/anhaohighness/GameCampus/raw/refs/tags/build-2.0.1/DancingStar-2.0.1-iOS-Creator.zip) | 在 Mac 上解压，用 Creator 打开 DancingStar 目录，再用 Xcode 编译签名。暂未提供 IPA |

[校验下载文件的 SHA-256](https://github.com/anhaohighness/GameCampus/raw/refs/tags/build-2.0.1/SHA256SUMS.txt) · [构建文件及来源](https://github.com/anhaohighness/GameCampus/tree/build-2.0.1)

**辨认 Windows 版本**　启动后标题栏应为 `DancingStar 2.0.1 - Cocos 3.8.7`，EXE 文件版本为 `2.0.1.2`。旧快捷方式可能仍指向早期同名程序。请从上表下载，GitHub 的 Code → Download ZIP 只包含项目源码。

本次更新统一了版本标识和构建入口，沿用第五阶段的 15 关地形、25 条下层返回路线及存档规则。[查看关卡剖面](docs/routes.svg) · [操作与验证范围](NATIVE.md)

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
- [阶段交接记录](HANDOFF.md) 保留五个阶段的改动和验证范围。`handoff/cocos-stages` 用于查阅历史记录。
- [战役设计](design/gameplay/STAR-RETURN.md) · [剧情](design/narrative/README.md) · [早期设计与素材](design/archive)。旧网页客户端可从历史提交 `1a25469` 查看。
