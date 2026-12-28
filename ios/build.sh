#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ -f ../build.cjs ]]; then node prepare.cjs --profile campaign; fi
test -s Game/index.html
plutil -lint Info.plist PrivacyInfo.xcprivacy DancingStar.xcodeproj/project.pbxproj
mkdir -p out
for sdk in iphonesimulator iphoneos; do
  if [[ "$sdk" = iphonesimulator ]]; then
    dest='generic/platform=iOS Simulator'
    label=Simulator
  else
    dest='generic/platform=iOS'
    label=Unsigned-Device
  fi
  xcodebuild -quiet -project DancingStar.xcodeproj -scheme DancingStar \
    -sdk "$sdk" -destination "$dest" -configuration Release -derivedDataPath "$PWD/DerivedData" \
    CODE_SIGNING_ALLOWED=NO ONLY_ACTIVE_ARCH=NO build
  app="$PWD/DerivedData/Build/Products/Release-$sdk/DancingStar.app"
  test -x "$app/DancingStar"
  cmp Game/index.html "$app/Game/index.html"
  if [[ "$sdk" = iphonesimulator ]]; then
    codesign --force --sign - "$app"
  fi
  ditto -c -k --keepParent "$app" "out/DancingStar-$label.zip"
done
