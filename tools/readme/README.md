# 舞星主页维护

首页面向初次接触游戏的玩家。保留游戏定位、玩法概览、下载、安装、语言和输入支持。剧情走向、角色身份、关卡解法、解锁条件和战斗数据放在独立文档。标题图、图片替代文本、折叠区和英文介绍同样遵守这一原则。

## 发布同步

正式发布保留五个附件的命名格式。标签应与根目录 package.json 的 gameVersion 对应，例如 v0.3.0.1。npm 版本采用 0.3.0-1 格式。

[同步工作流](../../.github/workflows/readme.yml) 在发布正式版或更新 main 的版本配置时运行。主分支与最新正式版本一致后，脚本更新版本、平台附件、大小、构建号和版本链接。发布正文只出现在 Releases 页面。缺少附件或链接不匹配时停止。

在仓库根目录用 Node.js 24 运行以下命令。默认读取公开的 GitHub Releases API，需要离线操作时可在命令末尾加 `-- --from 文件路径` 读取正式发布的 API JSON。

```sh
npm run readme
npm run check:readme
```

生成器更新 README.md 中的 downloads、install、english、links 四个注释区块，其他内容可直接编辑。发布时同步提交 README.md、docs/aurora.svg 和三个平台图标。下载图标样式见 buttons.cjs。备用链接保留在折叠的安装说明中。首页只显示可安装的平台。iOS 工程放在开发说明，TestFlight 仅在 ios.json 配置了公开邀请后出现，见 [iOS 构建说明](../../docs/ios.md)。修改便携版、校验与页脚按钮后运行 `node tools/readme/links.cjs`，将 docs/links 下的 SVG 一起提交。

## 首页图形

封面使用游戏标题森林与灯蛾，玩法三联画使用环境全景。中文和英文标题由 Ma Shan Zheng 和 Cinzel 转为轮廓。SVG 支持系统的减少动态效果设置。仅在需要重新排版时安装美术工具并运行以下命令。

```sh
npm install --prefix tools/readme --no-save --package-lock=false sharp@0.34.5 opentype.js@1.3.4
node tools/readme/art.cjs
npm run readme
npm run check:readme
```

重新排版时一并检查 docs/features.svg、docs/flight.svg 和 docs/crest.svg。仅在维护独立图鉴素材时给 art.cjs 增加 `--gallery` 参数。提交前检查桌面和窄屏换行、下载入口和折叠内容。
