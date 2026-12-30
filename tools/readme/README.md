# 舞星主页维护

主页使用普通 Markdown 和自包含的 SVG。图标直接链接到 Releases 附件。展开「初次启程」可使用文字链接。

## 发布

正式发布时保留五个附件的命名格式，确认 tag 等于 v 加根目录 package.json 的 gameVersion。自 v0.2.9.5 起使用四段编号。npm version 保留连字符格式，例如 0.2.9-5。更新日志的首段请写成一小段纯文本。主页只提取少于 180 字的简单段落，遇到复杂的 Markdown 会改用更新说明链接。

推送 main 的版本变更和发布正式版都会触发 [同步工作流](../../.github/workflows/readme.yml)。它会等待主分支版本与最新正式发布一致，再更新下载地址、版本、构建号、大小和摘要。缺少必要附件或链接不匹配时停止。若仓库策略限制工作流写入，可在仓库根目录手动同步。

```sh
npm run readme
npm run check:readme
```

这两条命令只需 Node.js 24，默认读取公开的 GitHub Releases API。离线时可以保存正式版本的 API JSON，再在命令后加 `-- --from 文件路径`。生成器按 HTML 注释更新三个区块，保留其余手写说明。提交 README.md、docs/aurora.svg 和三个下载图标即可。

## 更换画面

仅需重新排版原画时，在仓库根目录执行以下命令。美术工具单独安装，不进入客户端。

```sh
npm install --prefix tools/readme --no-save --package-lock=false sharp@0.34.5 opentype.js@1.3.4
node tools/readme/art.cjs
npm run readme
```

首图使用守月之鹿战斗原画。三联画取自枫林、冰湖和月门全景，角色来自游戏动作图集。中文和英文标题分别使用 Ma Shan Zheng 和 Cinzel 轮廓。动画遵循系统的减少动态效果设置，停用动画时保留画面与下载入口。游戏原始素材保持不变。

提交前检查窄屏换行、五个附件、折叠项和 [旅途攻略](../../docs/guide.md)。图标样式修改位于 buttons.cjs。
