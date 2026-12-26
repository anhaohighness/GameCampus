param([string]$Tools,[string]$Platform,[string]$Jdk,[string]$Keystore)
$ErrorActionPreference="Stop"
$Tools=(Resolve-Path $Tools).Path
$Platform=(Resolve-Path $Platform).Path
if($Keystore){$Keystore=(Resolve-Path $Keystore).Path}
Set-Location $PSScriptRoot
function Confirm-BuildResult { if ($LASTEXITCODE -ne 0) { throw "Build failed ($LASTEXITCODE)" } }
New-Item -Type Directory -Force build/res/drawable-nodpi,build/classes,build/dex | Out-Null
Copy-Item ../../../android/icon.png build/res/drawable-nodpi/icon.png -Force
& "$Tools/aapt2.exe" compile --dir build/res -o build/res.zip
Confirm-BuildResult
& "$Tools/aapt2.exe" link -I $Platform --manifest AndroidManifest.xml -A ../dist -o build/base.apk build/res.zip
Confirm-BuildResult
& "$Jdk/bin/javac.exe" -encoding UTF-8 --release 8 -classpath $Platform -d build/classes GameActivity.java
Confirm-BuildResult
& "$Jdk/bin/jar.exe" cf build/code.jar -C build/classes .
Confirm-BuildResult
& "$Jdk/bin/java.exe" -cp "$Tools/lib/d8.jar" com.android.tools.r8.D8 --lib $Platform --min-api 26 --output build/dex build/code.jar
Confirm-BuildResult
& "$Jdk/bin/jar.exe" uf build/base.apk -C build/dex classes.dex
Confirm-BuildResult
& "$Tools/zipalign.exe" -f 4 build/base.apk build/aligned.apk
Confirm-BuildResult
if(!$Keystore){Write-Output "Unsigned APK in android/build/aligned.apk";return}
& "$Jdk/bin/java.exe" -jar "$Tools/lib/apksigner.jar" sign --ks $Keystore --ks-pass env:RAIN_SIGN_PASS --out build/DancingStar-Study.apk build/aligned.apk
Confirm-BuildResult
& "$Jdk/bin/java.exe" -jar "$Tools/lib/apksigner.jar" verify --verbose build/DancingStar-Study.apk
Confirm-BuildResult
& "$Tools/aapt.exe" dump badging build/DancingStar-Study.apk | Select-String "package:|sdkVersion|launchable|uses-permission|application:"
Confirm-BuildResult
