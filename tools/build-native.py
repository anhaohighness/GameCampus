"""Export the Dancing Star Creator project and compile one native client."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

project = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument("platform", choices=["windows", "ios", "android"])
parser.add_argument("--export-only", action="store_true")
args = parser.parse_args()
target = args.platform
if target == "ios" and sys.platform != "darwin":
    sys.exit("An iOS export requires macOS with Cocos Creator and Xcode.")
if target == "windows" and sys.platform != "win32":
    sys.exit("Use Windows with Visual Studio 2022 and C++ support.")
if "CREATOR" not in os.environ:
    sys.exit("Set CREATOR to the Cocos Creator 3.8.7 executable.")
creator = Path(os.environ["CREATOR"]).resolve(strict=True)
config = json.loads((project / "tools" / (target + ".json")).read_text())
options = config["packages"][target]
if target == "android":
    options.update(sdkPath=os.environ["ANDROID_SDK_ROOT"], ndkPath=os.environ["NDK_ROOT"],
                   javaHome=os.environ["JAVA_HOME"])
if target == "ios" and os.environ.get("DEVELOPMENT_TEAM"):
    options["teamid"] = os.environ["DEVELOPMENT_TEAM"]
with tempfile.TemporaryDirectory(prefix="DancingStar-") as temp:
    settings = Path(temp) / "options.json"
    settings.write_text(json.dumps(config))
    result = subprocess.run([str(creator), "--project", str(project), "--build",
                             f"platform={target};configPath={settings}"], cwd=project)
    if result.returncode not in (0, 36):
        sys.exit(f"Creator exited with {result.returncode}")
base = project / "build" / target
if not (base / "data/assets/main/index.js").exists():
    sys.exit("No game bundle was generated.")
if args.export_only:
    sys.exit(0)
if target == "windows":
    cmake = creator.parent / "resources/tools/cmake/bin/cmake.exe"
    subprocess.run([str(cmake) if cmake.exists() else "cmake", "--build", str(base / "proj"),
                    "--config", "Release", "--target", "DancingStar"], check=True)
    subprocess.run([sys.executable, str(project / "tools/windows-package.py"),
                    str(base / "portable")], check=True)
elif target == "ios":
    projects = list(base.rglob("DancingStar.xcodeproj"))
    if not projects:
        sys.exit("Open Creator's iOS build panel on the Mac and generate the Xcode project.")
    subprocess.run(["xcodebuild", "-project", str(projects[0]), "-target", "DancingStar-mobile",
                    "-sdk", "iphoneos", "-configuration", "Release", "CODE_SIGNING_ALLOWED=NO",
                    "build"], check=True)
else:
    gradle = "gradlew.bat" if os.name == "nt" else "gradlew"
    subprocess.run([str(base / "proj" / gradle), ":DancingStar:assembleDebug"],
                   cwd=base / "proj", check=True)
