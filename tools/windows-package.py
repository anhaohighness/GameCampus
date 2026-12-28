"""Stage a native portable release. Do not reuse the older WebView shell."""
from pathlib import Path
import sys
import shutil
import zipfile

root = Path(__file__).resolve().parent.parent
build = root / "build/windows"
release = build / "proj/Release"
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
folder = out / "Windows"
if folder.exists() and any(folder.iterdir()):
    sys.exit("Please specify a clean destination for the portable build.")
folder.mkdir(exist_ok=True)
shutil.copy2(release / "DancingStar.exe", folder)
for f in release.glob("*.dll"):
    if f.name.lower().startswith(("dbg", "msvcp140d", "vcruntime140d", "vcruntime140_1d", "ucrtbased")):
        continue
    shutil.copy2(f, folder)
shutil.copytree(build / "data", folder / "Resources")
shutil.copy2(root / "LICENSE", folder / "LICENSE.txt")
shutil.copy2(root / "licenses.txt", folder / "Original-credits.txt")
with zipfile.ZipFile(out / "DancingStar-Windows-x64.zip", "x", zipfile.ZIP_DEFLATED, compresslevel=3) as z:
    for p in folder.rglob("*"):
        if p.is_file():
            z.write(p, p.relative_to(folder).as_posix())
