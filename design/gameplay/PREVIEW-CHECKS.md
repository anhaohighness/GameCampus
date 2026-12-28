# 灯与丝及第一期试玩检查

施工基线为 `8051b74`。本次提交的源码与构建产物一起归档，文件指纹见 [SHA256SUMS](../../builds/light-and-thread/SHA256SUMS.txt)。诊断的 build_commit 指基线，结合 profile 与修订 bough-1 定位测试。以下均为作者自动化检查，未采集真实玩家反馈。

## 两个入口

| 命令 | 范围 | 存档 |
| --- | --- | --- |
| `node build.cjs` | v1.5 原 19 路线，dist/index.html | lumentide1 |
| `node build.cjs --profile phase1` | dist/phase1-preview.html，初月径、沉钟滩、折枝谷，烬羽后结束 | lumentide-phase1-preview1 |
| `node build.cjs --profile relay` | dist/relay-preview.html，雨刻廊、镜湖、月蚀前庭与四场守卫入口，直接拥有轻羽 | lumentide-relay-preview1 |

机关试炼采用旧场景名，单独选关。它不代表新版第二、三章已经完成。没有迁移或重编号原有存档。原版继续保留原音乐分配与旧地图。试玩中的守卫战独立切曲。原版和试玩里的静音开关始终优先。

[preview.js](../../preview.js) 的 previewStages 给出平台左端、碰撞宽、顶部、用途与时限，rooms 给出房间起点，safety 是可返回的下层。关卡 ID 显式指定。相机在初月径折返点对准 x=1570，其余按朝向平滑前视 120。普通落地恢复轻羽，命中后 1.2 秒、落空后 0.6 秒恢复，均为候选值。烬羽每轮先盘旋 1 秒、锁定 1.1 秒、俯冲 0.48 秒、收翼 2.29 秒，再升空。一次窗口接受一次伤害。旅途指南可导出本机最近 1000 条事件，未配置网络上报。

## 实际运行

依赖 Node、playwright-core、Chrome 和 Playwright WebKit。本仓库已带运行时 WebP。重新导出才需要 sharp。

| 执行项 | 本轮结果 |
| --- | --- |
| `node design/art/v3/verify.cjs` 及 `node design/archive/export-panoramas.cjs` | 校验 18 张 PNG。4 长图和 4 战斗插画导出为 WebP，按构建白名单加载。phase1 只用一张长图。 |
| `node tests/preview.cjs` | Chrome 模拟按键，01 两个起跳位置，02 高低路和不同松手点，03 五轮击败烬羽。雨刻廊双环、镜湖三环、月蚀前庭两波召唤与双环通关。另三位 Boss 验证入场与选曲。前后比对原版存档夹具相同。 |
| `node ios/prepare.cjs --profile relay` 后 `node tests/art-preview.cjs` | Chromium 与 WebKit 打开四页图鉴，切换语言、触屏暂停恢复、横竖切换。Chromium 另测关门、点灯、重试、翻板碰撞与暂停、召唤清理、断台重生、进战后音频时钟推进、单轨及静音。 |
| `node tests/scenes.cjs` | [左上折返](../../docs/preview-feather.jpg)、[裂台和翻板](../../docs/preview-hinge.jpg)、[悬灯与锁](../../docs/preview-rain-wick.jpg)、[锁定](../../docs/preview-ashwing-lock.jpg)、[收翼](../../docs/preview-ashwing-rest.jpg)、[插画图鉴](../../docs/preview-guardian-art.jpg)。定点摆位用于核对画面，另以输入测试验证通路。 |
| `node tests/battle.cjs`、`node tests/routes.cjs`、`node tests/checks.cjs` | 原版 19 条路线、守卫战和机制检查通过。 |
| `node ios/prepare.cjs`、`node tests/menu.cjs`、`node ios/test-webkit.cjs` | 原版菜单双语、退出和继续，WebKit 模拟原生存档桥与 Safari 布局通过。 |

## 美术 V3

四境取景在 1280 × 720 逻辑画布上分别记录 0%、25%、50%、75%、100%、50%、0%。实测底图横移 0、−232、−464、−696、−928、−464、0，横纵缩放相同，检查未露底。另测小于一屏的边界。短擂台取中央范围，避免远景跑得太快。系统减少动态效果会停用底图缓移、浮动和朝向前视。保留树冠和前景视差。四长图解码原始像素共约 24 MiB，不含驱动开销。战斗图仅进入图鉴，使用 HTML 图片按页解码。静态菜单保持旧图。未对旧版三条支路换图，朝云渡 dawn 保持原样。

## 客户端与未测范围

Windows x64 用 relay HTML 单独构建，WebView2 --check 启动、移动、跳跃和暂停通过。Android 使用独立包名 studio.lumentide.rain.relay，签名证书与 1.5 相同，核对 APK 内 HTML 字节。iOS 提供独立 bundle ID 和存档路径的 Xcode 源工程，需要 Apple 签名。未实测 Android 或 iPhone/iPad 真机及帧率、显存、扬声器输出。没有完成六位新玩家访谈、逐房间重走时长、所有输入边界和长期存档迁移，G1 保持待验证。
