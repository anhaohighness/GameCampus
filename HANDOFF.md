# 舞星 · 原生版交接

当前进度以最下方的记录为准。每阶段保留独立 Git 提交，下一位开发者从 main 继续。用 Creator 3.8.7 打开根目录，构建见 [NATIVE.md](NATIVE.md)。以 Node 24 执行 npm test。保持 12 个主关、3 段记忆、4 位守关者、2 个结局，保持语义关卡 ID 与存档灯名称。仅交付 Windows EXE、Android ARM64、iOS。旧网页工程可在提交 1a25469 检出。

## 01 · 移除网页客户端

已移除 8 个 HTML、CSS、Phaser 脚本、网页容器、旧构建和旧安装包。原生 UI 使用纯文本和故事类型，关闭 Creator WebView 模块。保留美术源、剧情、许可证和原生测试。Git 中不再跟踪 HTML、CSS 或旧 JS 游戏入口。历史文件仍在 Git 历史中。

验证通过 `node tests/native.cjs`，两个结局均可达。构建中间产物不得提交。下一阶段抽离关卡数据、创建 Cocos 预制体，将运行时交给原生场景。然后依次处理地形与碰撞、首关重做、全战役逐关调整。首关重点是 38 像素高差的重叠平台、取羽折返和落水补救。尚需首次玩家、移动真机和 iOS 构建测试。

## 02 · Cocos 场景与数据

15 个关卡统一读取 `assets/resources/campaign.json`，通过语义 ID 关联场景、存档和章节。角色、地形、敌人、机关、粒子分别从 `assets/resources/prefabs/` 实例化并按类型复用。删除旧路线生成和重复收集分支。修改关卡只需编辑 JSON，steps 每项依次为左边界、宽度、顶面高度、可选机关和参数。左上角为原点。

已通过 TypeScript、两条全战役回放与 Windows 原生启动，日志到达 native ready。Windows 和 Android 构建配置均已确认 USE_WEBVIEW OFF。接下来统一地形拼接、单向碰撞及下层返回判定。不要重排依赖平台索引的灯、风井和机关。
