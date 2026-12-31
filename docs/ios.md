# 舞星 · iPhone 与 iPad

## 玩家安装

目前没有公开的 TestFlight 邀请或 App Store 版本。GitHub Releases 里的 Creator ZIP 是给开发者的工程，无法在手机上直接安装。对外测试开放后，首页会显示 TestFlight 按钮，玩家可用 iPhone 接受邀请并安装。

## 在 Mac 开发

以下命令使用仓库 main 分支。v0.3.0.1 当时发布的工程不包含新增的签名命令。准备 Cocos Creator 3.8.7、CMake、Node.js 24、Python 3 和带 iOS SDK 的 Xcode。在 Xcode 登录自己的 Apple 账号，在 Creator 打开工程完成导入，再关闭编辑器。将 CREATOR 指向本机可执行文件。以下路径为示例。

```sh
export CREATOR="/Applications/Cocos/Creator/3.8.7/CocosCreator.app/Contents/MacOS/CocosCreator"
npm run build -- ios --check
npm run build -- ios --export-only
```

默认的 `npm run build -- ios` 执行无签名编译检查。个人调试可在 Xcode 打开 build/ios 下的 DancingStar.xcodeproj，选择 DancingStar-mobile、自己的 Team 和唯一的 Bundle Identifier，启用自动签名。连接并信任设备，按系统提示启用开发者模式，选择设备后运行。

也可从终端直接安装。将三个值替换为自己的团队标识、开发包名和 Xcode 的 Devices and Simulators 中的真机 UDID。该命令允许 Xcode 管理签名并向该团队注册指定设备。默认包名为 studio.lumentide.rain.cocos，IOS_BUNDLE_ID 只覆盖 iOS，不影响 Android。更换包名会创建独立的应用和存档。

```sh
export DEVELOPMENT_TEAM="你的团队标识"
export IOS_BUNDLE_ID="你可使用的唯一包名"
npm run build -- ios --device "你的真机UDID"
```

[普通 Apple 账号](https://developer.apple.com/help/account/basics/about-your-developer-account/)可用 Personal Team 在自己的设备上测试，需定期重新签名。请勿向仓库、日志或聊天发送密码、私钥和证书。

## TestFlight 发布准备

使用已加入 Apple Developer Program 的团队，确认 App Store Connect 已创建对应 App，构建号未使用，Xcode 和 SDK 符合[当前提交要求](https://developer.apple.com/app-store/submitting/)。沿用上面的环境变量，包名须与 App 记录一致。

- `npm run build -- ios --archive` 生成签名归档。双击 .xcarchive 在 Xcode 中验证并提交。
- `npm run build -- ios --ipa` 归档并导出供 App Store Connect 使用的 IPA，可通过 Transporter 提交。命令只在本机导出，没有自动上传或提交审核。

产物放在 build/ios-distribution 下的独立目录中。App Store Connect 处理完成后，在 [TestFlight](https://developer.apple.com/testflight/) 配置测试组、完成必要的外部测试审核并启用公开邀请。验证链接可用后，将其填入 tools/readme/ios.json 的 testflight 字段，运行 `npm run readme` 和 `npm run check:readme` 并一同提交。停止测试时清空该字段再生成首页。
