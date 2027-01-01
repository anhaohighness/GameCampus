# 舞星 · Cocos 资源指南

在 Creator 3.8.7 打开仓库根目录。三端共用 [DancingStar.scene](../assets/scenes/DancingStar.scene)，构建入口由 [native.json](../tools/native.json) 指定。

| 工作内容 | 位置 | 主要文件 |
| --- | --- | --- |
| 关卡与剧情 | [data](../assets/resources/data/) | campaign.json 是可玩地图，story.json 与 design/narrative 下的剧情稿同步 |
| 旅人 | [hero](../assets/resources/art/characters/hero/) | m0～m5、heroMoves、mothAct、blade |
| 小怪与重甲 | [enemies](../assets/resources/art/characters/enemies/) | crittersA、crittersB、knights、fauna |
| 守关者动作 | [bosses](../assets/resources/art/characters/bosses/) | guardians 和四套 Act 图集 |
| 守关者插画 | [illustrations/bosses](../assets/resources/art/illustrations/bosses/) | 画廊与叙事插图 |
| 场景 | [world](../assets/resources/art/world/) | backgrounds 远景、foreground 前景、platforms 平台、doors 门、hazards 陷阱、props 道具 |
| 特效与界面 | [effects](../assets/resources/art/effects/) · [ui](../assets/resources/art/ui/) · [fonts](../assets/resources/fonts/) | 光效、界面背景与字体 |
| 音乐 | [music](../assets/resources/audio/music/) | themes 主题曲、bosses 按守关者分组的四轨变奏 |
| 音效 | [sfx](../assets/resources/audio/sfx/) | hero 主角、world 环境与命中、bosses 咆哮与心跳 |
| 预制体 | [prefabs](../assets/resources/prefabs/) | actors 角色、world 地形机关、effects 粒子 |

## 编辑与导入

1. 在 Creator 资源管理器内移动文件。用文件系统操作时先关闭编辑器，连同同名 `.meta` 一起移动。复制新资源时由 Creator 分配新 UUID。
2. [DancingStar.ts](../assets/scripts/DancingStar.ts) 按路径加载 data 下的两份 JSON，按目录加载字体和预制体，并按下表选择图片和音频。每一类内的文件主名须唯一，大小写也不能用来区分。图片 blade 和音效 blade 可以共存。保留原有文件主名，改名时同步调整代码中的资源键。
3. [design/art](../design/art/) 保存美术原稿，[design/narrative](../design/narrative/) 保存剧情稿。宣传素材和开发文档放在 docs，导出物在 build。仅将客户端使用的文件放入 assets。
4. `npm run check:resources` 检查元数据、重复 UUID、同名键、预制体和音轨。`npm run check` 还会检查三端入口及关卡回放。更新地图后运行 `npm run map`，更新原画后运行 `npm run check:art`。

## 按需加载

[Streaming.ts](../assets/scripts/Streaming.ts) 从 Creator 索引选取资源。各平台共用相同的加载逻辑，Android 轻量导出只改变图片编码。

| 使用时刻 | 资源 | 切换规则 |
| --- | --- | --- |
| 启动 | 主界面、通用动作、机关、主题音乐和短音效 | 主界面森林也用于等待全景时的临时背景 |
| 进入地图 | 当前区域全景 | 同区域复用，跨区域或回主页释放旧引用 |
| 进入守关战 | 对应动作图集、四条变奏音轨，终章另加载晨光 | 四轨到齐再切换，图集就绪前使用基础姿势。独立追逐段仅借用烬羽动作 |
| 打开守卫图鉴 | 当前页插画 | 快速翻页时跳过中间请求，旧回调不能覆盖新页。换图保持焦点 |

运行 `npm test` 覆盖翻页、退出、过期回调、音轨缺失及再次进入。Creator 导出后运行 `npm run check:android`，用实际资源索引和导出脚本模拟启动、四场战斗、追逐及资源释放。真机仍需检查首屏时间、图像切换、音画同步及反复回主页后的内存。
