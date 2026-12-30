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
        key = "packageName" if target == "android" else "bundleId"
        options[key] = settings["mobileId"]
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


def compile_client(target, name, creator, base, compact=False):
    proj = base / "proj"
    if target == "windows":
        cmake = creator.parent / "resources/tools/cmake/bin/cmake.exe"
        subprocess.run([str(cmake) if cmake.exists() else "cmake", "--build", str(proj),
                        "--config", "Release", "--target", name], check=True)
        package_windows(base, name, compact)
    elif target == "ios":
        project = next(base.rglob(name + ".xcodeproj"), None)
        if project is None:
            raise SystemExit("Creator did not generate the Xcode project.")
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
    parser.add_argument("--compact", action="store_true", help="Package Windows EXE and ZIP without an unpacked duplicate.")
    args = parser.parse_args()
    if args.compact and (args.platform != "windows" or args.check or args.export_only):
        parser.error("--compact requires a full Windows build")
    check_versions()
    if args.check:
        for target in ([args.platform] if args.platform else TARGETS):
            config = configuration(target)
            print(target, config["scenes"][0]["url"], config["packages"][target])
        return
    if not args.platform:
        parser.error("select windows, android or ios")
    config = configuration(args.platform)
    creator, base = export(args.platform, config)
    print(base)
    if not args.export_only:
        compile_client(args.platform, config["name"], creator, base, args.compact)


if __name__ == "__main__":
    main()
