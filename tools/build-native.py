"""One Creator export configuration for Windows, Android and iOS."""
import argparse
from datetime import datetime
import json
import os
import plistlib
import re
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent.parent
TARGETS = ("windows", "android", "ios")


def read_json(relative):
    return json.loads((ROOT / relative).read_text(encoding="utf-8"))


def configuration(target):
    settings = read_json("tools/native.json")
    app = read_json("package.json")["name"]
    scene = settings["scene"]
    if not (ROOT / scene).is_file():
        raise SystemExit(f"Missing Creator scene: {scene}")
    uuid = read_json(scene + ".meta")["uuid"]
    options = settings[target]
    if target == "windows":
        size = read_json("settings/v2/packages/project.json")["general"]["designResolution"]
        options.update(width=size["width"], height=size["height"])
    else:
        options["packageName"] = settings["mobileId"]
        if target == "ios":
            bundle = os.environ.get("IOS_BUNDLE_ID", settings["mobileId"])
            if not re.fullmatch(r"[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+", bundle):
                raise SystemExit("Invalid IOS_BUNDLE_ID")
            options["packageName"] = bundle
        options["orientation"] = settings["orientation"]
    return {
        "name": app, "platform": target, "outputName": target,
        "buildPath": "project://build", "debug": False, "md5Cache": False,
        "startScene": uuid, "scenes": [{"url": "db://" + scene, "uuid": uuid}],
        "packages": {target: options},
    }


def check_versions():
    app = read_json("package.json")
    version = app["gameVersion"]
    if not re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){3}", version) or max(map(int, version.split("."))) > 65534:
        raise SystemExit("Expected a four-part game version")
    marketing, revision = version.rsplit(".", 1)
    if app["version"] != f"{marketing}-{revision}":
        raise SystemExit("Mismatched package version")
    if f"'v{version}'" not in (ROOT / "assets/scripts/Interface.ts").read_text(encoding="utf-8"):
        raise SystemExit("Mismatched home screen version")
    number = read_json("tools/native.json")["buildNumber"]
    native = ROOT / "native/engine"
    rc = (native / "win64/game.rc").read_text(encoding="utf-8")
    cmake = (native / "win64/CMakeLists.txt").read_text(encoding="utf-8")
    gradle = (native / "android/app/build.gradle").read_text(encoding="utf-8")
    ios = plistlib.loads((native / "ios/Info.plist").read_bytes())
    win = version.replace(".", ",")
    if any(f'VALUE "{key}", "{version}"' not in rc for key in ("FileVersion", "ProductVersion")):
        raise SystemExit("Mismatched Windows version strings")
    if any(f"{key} {win}" not in rc for key in ("FILEVERSION", "PRODUCTVERSION")):
        raise SystemExit("Mismatched Windows version resource")
    if f'{app["name"]} v{version} - Cocos {app["creator"]["version"]}' not in cmake:
        raise SystemExit("Mismatched Windows title")
    if f'versionName "{version}"' not in gradle or f"versionCode {number}" not in [line.strip() for line in gradle.splitlines()]:
        raise SystemExit("Mismatched Android version")
    if ios["CFBundleShortVersionString"] != marketing or ios["DancingStarGameVersion"] != version or ios["CFBundleVersion"] != str(number):
        raise SystemExit("Mismatched iOS version")


def require_path(variable):
    path = os.environ.get(variable)
    if not path or not Path(path).exists():
        raise SystemExit(f"Set {variable} to an existing path.")
    return Path(path).resolve()


def export(target, config):
    if target == "ios" and sys.platform != "darwin":
        raise SystemExit("iOS export requires macOS, Creator and Xcode.")
    if target == "windows" and sys.platform != "win32":
        raise SystemExit("Windows export requires Windows and Visual Studio 2022.")
    creator = require_path("CREATOR")
    if not creator.is_file():
        raise SystemExit("CREATOR must point to the Creator executable.")
    options = config["packages"][target]
    if target == "android":
        options.update(sdkPath=str(require_path("ANDROID_SDK_ROOT")),
                       ndkPath=str(require_path("NDK_ROOT")),
                       javaHome=str(require_path("JAVA_HOME")))
    if target == "ios" and os.environ.get("DEVELOPMENT_TEAM"):
        options["teamid"] = os.environ["DEVELOPMENT_TEAM"]
    with tempfile.TemporaryDirectory(prefix="DancingStar-") as tmp:
        settings = Path(tmp) / "options.json"
        settings.write_text(json.dumps(config), encoding="utf-8")
        result = subprocess.run([str(creator), "--project", str(ROOT), "--build",
                                 f"platform={target};configPath={settings}"], cwd=ROOT)
        if result.returncode not in (0, 36):
            raise SystemExit(f"Creator exited with {result.returncode}")
    base = ROOT / "build" / target
    if not (base / "data/assets/main/index.js").is_file():
        raise SystemExit("Missing native game bundle.")
    return creator, base


def windows_player(archive):
    """Bundle the same portable ZIP into a per-user Windows launcher."""
    compiler = Path(os.environ["SystemRoot"]) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
    version = read_json("package.json")["gameVersion"]
    output = archive.with_suffix(".exe")
    with tempfile.TemporaryDirectory() as temp:
        metadata = Path(temp) / "Version.cs"
        metadata.write_text(f'[assembly: System.Reflection.AssemblyVersion("{version}")]\n'
                            '[assembly: System.Reflection.AssemblyTitle("DancingStar")]\n', encoding="utf-8")
        subprocess.run([str(compiler), "/nologo", "/target:winexe", "/platform:x64",
                        "/codepage:65001", "/optimize+", "/reference:System.IO.Compression.dll",
                        "/reference:System.IO.Compression.FileSystem.dll",
                        "/win32icon:" + str(ROOT / "native/engine/win64/res/game.ico"),
                        f"/resource:{archive},Windows.zip", f"/out:{output}",
                        str(ROOT / "tools/WindowsPlayer.cs"), str(metadata)], check=True)
    print(output)
    return output


def package_windows(base, name, compact=False):
    release = base / "proj/Release"
    portable = base / "portable"
    portable.mkdir(exist_ok=True)
    # Every run owns a new output directory. A running EXE can stay open.
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    out = Path(tempfile.mkdtemp(prefix=stamp + "-", dir=portable))
    version = read_json("package.json")["gameVersion"]
    archive = out / f"{name}-{version}-Windows-x64.zip"
    files = [(release / (name + ".exe"), name + ".exe"),
             (ROOT / "LICENSE", "LICENSE.txt"),
             (ROOT / "licenses.txt", "Original-credits.txt")]
    for dll in sorted(release.glob("*.dll")):
        if not dll.name.lower().startswith(("dbg", "msvcp140d", "vcruntime140d", "vcruntime140_1d", "ucrtbased")):
            files.append((dll, dll.name))
    for source in sorted((base / "data").rglob("*")):
        if source.is_file():
            files.append((source, "Resources/" + source.relative_to(base / "data").as_posix()))
    # Stream each file into the portable ZIP. A compact run never needs an
    # extra copy of the entire game in the timestamped staging directory.
    with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED, compresslevel=3) as z:
        for source, entry in files:
            z.write(source, entry)
    if not compact:
        folder = out / "Windows"
        for source, entry in files:
            dest = folder / entry
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, dest)
        print(folder / (name + ".exe"))
    print(archive)
    windows_player(archive)
    return archive


def ios_project(base, name):
    projects = [p for p in base.rglob(name + ".xcodeproj") if (p / "project.pbxproj").is_file()]
    if len(projects) != 1:
        raise SystemExit("Expected one Creator iOS Xcode project, found " + str(len(projects)))
    return projects[0]


def ios_signing(config, device):
    team = os.environ.get("DEVELOPMENT_TEAM", "").strip()
    if not re.fullmatch(r"[A-Z0-9]{10}", team):
        raise SystemExit("Set DEVELOPMENT_TEAM to the 10-character Team ID from Xcode.")
    if device and not re.fullmatch(r"[A-Fa-f0-9]{8}-[A-Fa-f0-9]{16}|[A-Fa-f0-9]{40}", device):
        raise SystemExit("Use the physical iPhone or iPad UDID from Xcode Devices and Simulators.")
    return team, config["packages"]["ios"]["packageName"]


def ios_build_product(command, name):
    # Creator links its static libraries at fixed paths. Never override the
    # build directory globally, or Xcode relocates the engine archives too.
    subprocess.run(command + ["-quiet", "build"], check=True)
    settings = subprocess.check_output(command + ["-showBuildSettings", "-json"], text=True)
    for target in json.loads(settings):
        values = target["buildSettings"]
        if values.get("TARGET_NAME") == name + "-mobile":
            return Path(values["TARGET_BUILD_DIR"]) / values["FULL_PRODUCT_NAME"]
    raise SystemExit("Xcode did not report the Cocos iPhone target.")


def check_ios_app(root, bundle, signed=True):
    if root.suffix == ".app":
        apps = [root] if root.is_dir() else []
    else:
        apps = list(root.glob("*.app"))
    if len(apps) != 1:
        raise SystemExit(f"Expected one signed application under {root}")
    app = apps[0]
    info = plistlib.loads((app / "Info.plist").read_bytes())
    version = read_json("package.json")["gameVersion"]
    expected = {"CFBundleIdentifier": bundle, "CFBundleVersion": str(read_json("tools/native.json")["buildNumber"]),
                "CFBundleShortVersionString": version.rsplit(".", 1)[0], "DancingStarGameVersion": version}
    for key, value in expected.items():
        if info.get(key) != value:
            raise SystemExit(f"Unexpected {key} in {app.name}, expected {value}")
    if not signed:
        return app
    if not (app / "embedded.mobileprovision").is_file():
        raise SystemExit("No embedded provisioning profile in the iOS app.")
    subprocess.run(["codesign", "--verify", "--strict", str(app)], check=True)
    return app


def unsigned_ipa(config, base):
    # A personal signing input only. No profile, no App Store or TestFlight submission.
    name = config["name"]
    bundle = config["packages"]["ios"]["packageName"]
    dest = ROOT / "build/ios-distribution"
    dest.mkdir(parents=True, exist_ok=True)
    ipa = dest / (name + "-" + read_json("package.json")["gameVersion"] + "-unsigned.ipa")
    with tempfile.TemporaryDirectory(prefix="DancingStar-unsigned-") as tmp:
        product = ios_build_product(["xcodebuild", "-project", str(ios_project(base, name)), "-target", name + "-mobile",
                        "-configuration", "Release", "-sdk", "iphoneos", "ARCHS=arm64",
                        "PRODUCT_BUNDLE_IDENTIFIER=" + bundle,
                        "CODE_SIGNING_ALLOWED=NO", "CODE_SIGNING_REQUIRED=NO"], name)
        app = check_ios_app(product, bundle, signed=False)
        executable = plistlib.loads((app / "Info.plist").read_bytes())["CFBundleExecutable"]
        if not (app / executable).is_file() or not list(app.rglob("assets/main/index.js")):
            raise SystemExit("Missing iOS executable or game assets.")
        if (app / "embedded.mobileprovision").exists():
            raise SystemExit("Unexpected provisioning profile in unsigned build.")
        payload = Path(tmp) / "Payload"
        payload.mkdir()
        shutil.copytree(app, payload / app.name, symlinks=True)
        subprocess.run(["ditto", "-c", "-k", "--norsrc", "--keepParent", str(payload), str(ipa)], check=True)
    with zipfile.ZipFile(ipa) as z:
        if z.testzip() or f"Payload/{app.name}/{executable}" not in z.namelist():
            raise SystemExit("Invalid IPA payload.")
    print("Unsigned IPA for personal signing only:", ipa)


def signed_ios(config, base, team, bundle, device=None, ipa=False):
    name = config["name"]
    project = ios_project(base, name)
    scheme = name + "-mobile"
    destination = "platform=iOS,id=" + device if device else "generic/platform=iOS"
    common = ["xcodebuild", "-project", str(project), "-scheme", scheme, "-configuration", "Release",
              "-destination", destination, "-allowProvisioningUpdates", "CODE_SIGN_STYLE=Automatic",
              "DEVELOPMENT_TEAM=" + team, "PRODUCT_BUNDLE_IDENTIFIER=" + bundle, "ARCHS=arm64"]
    if device:
        product = ios_build_product(common + ["-allowProvisioningDeviceRegistration"], name)
        app = check_ios_app(product, bundle)
        subprocess.run(["xcrun", "devicectl", "device", "install", "app", "--device", device,
                        str(app)], check=True)
        print("Installed", bundle)
        return

    dest = ROOT / "build" / "ios-distribution"
    dest.mkdir(parents=True, exist_ok=True)
    folder = Path(tempfile.mkdtemp(prefix=name + "-" + read_json("package.json")["gameVersion"] + "-", dir=dest))
    archive = folder / (name + ".xcarchive")
    subprocess.run(common + ["-archivePath", str(archive), "archive"], check=True)
    check_ios_app(archive / "Products/Applications", bundle)
    print("Xcode archive:", archive)
    if not ipa:
        return
    # Export locally only. App Store Connect submission is a separate, deliberate action.
    options = folder / "ExportOptions.plist"
    options.write_bytes(plistlib.dumps({"method": "app-store-connect", "teamID": team,
                                        "destination": "export", "signingStyle": "automatic",
                                        "manageAppVersionAndBuildNumber": False}))
    output = folder / "export"
    subprocess.run(["xcodebuild", "-exportArchive", "-archivePath", str(archive), "-exportOptionsPlist",
                    str(options), "-exportPath", str(output), "-allowProvisioningUpdates"], check=True)
    packages = list(output.glob("*.ipa"))
    if len(packages) != 1:
        raise SystemExit("Expected one IPA for App Store Connect.")
    with zipfile.ZipFile(packages[0]) as archive_zip:
        plists = [p for p in archive_zip.namelist() if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", p)]
        if len(plists) != 1 or plistlib.loads(archive_zip.read(plists[0]))["CFBundleIdentifier"] != bundle:
            raise SystemExit("Unexpected IPA contents.")
    print("App Store Connect IPA (not uploaded):", packages[0])


def compile_client(target, name, creator, base, compact=False):
    proj = base / "proj"
    if target == "windows":
        cmake = creator.parent / "resources/tools/cmake/bin/cmake.exe"
        subprocess.run([str(cmake) if cmake.exists() else "cmake", "--build", str(proj),
                        "--config", "Release", "--target", name], check=True)
        package_windows(base, name, compact)
    elif target == "ios":
        project = ios_project(base, name)
        subprocess.run(["xcodebuild", "-project", str(project), "-target", name + "-mobile",
                        "-sdk", "iphoneos", "-configuration", "Release", "CODE_SIGNING_ALLOWED=NO",
                        "build"], check=True)
        print(project)
    else:
        wrapper = [str(proj / "gradlew.bat")] if os.name == "nt" else ["sh", str(proj / "gradlew")]
        subprocess.run([*wrapper, f":{name}:assembleDebug"], cwd=proj, check=True)
        apks = list((proj / "build" / name / "outputs/apk").rglob("*debug*.apk"))
        if not apks:
            raise SystemExit("Missing Android debug APK.")
        for apk in apks:
            print(apk)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("platform", nargs="?", choices=TARGETS)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Resolve project settings without an SDK.")
    mode.add_argument("--export-only", action="store_true", help="Stop after Creator export.")
    mode.add_argument("--device", metavar="UDID", help="Sign and install on this connected iOS device.")
    mode.add_argument("--unsigned-ipa", action="store_true", help="Build an unsigned iOS package for personal signing.")
    mode.add_argument("--archive", action="store_true", help="Create a signed iOS archive for Xcode Organizer.")
    mode.add_argument("--ipa", action="store_true", help="Archive and export a local App Store Connect IPA.")
    parser.add_argument("--compact", action="store_true", help="Compact the Windows distribution or encode Android textures as WebP.")
    args = parser.parse_args()
    signed = args.device is not None or args.archive or args.ipa
    if args.unsigned_ipa and args.platform != "ios":
        parser.error("--unsigned-ipa requires ios")
    if signed and (args.platform != "ios" or args.device == ""):
        parser.error("signed modes require ios and --device requires a UDID")
    if args.compact and (args.check or args.platform not in ("windows", "android")
                         or (args.platform == "windows" and args.export_only)):
        parser.error("--compact requires Android or a full Windows build")
    check_versions()
    if args.check:
        for target in ([args.platform] if args.platform else TARGETS):
            config = configuration(target)
            print(target, config["scenes"][0]["url"], config["packages"][target])
        return
    if not args.platform:
        parser.error("select windows, android or ios")
    config = configuration(args.platform)
    if signed:
        team, bundle = ios_signing(config, args.device)
    creator, base = export(args.platform, config)
    if args.compact and args.platform == "android":
        bundled = creator.parent / "resources/tools/libwebp_win32/bin/cwebp.exe"
        encoder = os.environ.get("CWEBP") or (str(bundled) if bundled.is_file() else "cwebp")
        subprocess.run(["node", str(ROOT / "tools/android-textures.cjs"), encoder], check=True)
    print(base)
    if signed:
        signed_ios(config, base, team, bundle, args.device, args.ipa)
    elif args.unsigned_ipa:
        unsigned_ipa(config, base)
    elif not args.export_only:
        compile_client(args.platform, config["name"], creator, base, args.compact)


if __name__ == "__main__":
    main()
