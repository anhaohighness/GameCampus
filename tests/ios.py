"""Exercise iOS packaging and failure paths without an Apple account or SDK."""
import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import plistlib
import subprocess
import tempfile
import unittest
from unittest.mock import patch
import zipfile

spec = importlib.util.spec_from_file_location("native", Path(__file__).resolve().parents[1] / "tools/build-native.py")
native = importlib.util.module_from_spec(spec)
spec.loader.exec_module(native)


class Signing(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.device = "00008101-0123456789ABCDEF"
        self.bundle = "com.example.test"
        self.config = native.configuration("ios")
        self.name = self.config["name"]
        path = self.base / (self.name + ".xcodeproj")
        path.mkdir()
        (path / "project.pbxproj").touch()
        self.info = plistlib.loads((native.ROOT / "native/engine/ios/Info.plist").read_bytes())
        self.info["CFBundleIdentifier"] = self.bundle
        self.info["CFBundleExecutable"] = self.name
        self.calls = []

    def simulate(self, args, check):
        self.assertTrue(check)
        self.calls.append(args)
        if args[0] == "ditto":
            payload = Path(args[-2])
            with zipfile.ZipFile(args[-1], "w") as package:
                for path in payload.rglob("*"):
                    if path.is_file():
                        package.write(path, path.relative_to(payload.parent))
            return
        if args[0] != "xcodebuild":
            return
        if "-exportArchive" in args:
            opts = plistlib.loads(Path(args[args.index("-exportOptionsPlist") + 1]).read_bytes())
            self.assertEqual(opts["destination"], "export")
            self.assertEqual(opts["method"], "app-store-connect")
            out = Path(args[args.index("-exportPath") + 1])
            out.mkdir()
            with zipfile.ZipFile(out / "Game.ipa", "w") as package:
                package.writestr("Payload/Game.app/Info.plist", plistlib.dumps(self.info))
            return
        unsigned = "CODE_SIGNING_ALLOWED=NO" in args
        if unsigned:
            self.assertNotIn("-allowProvisioningUpdates", args)
        else:
            self.assertIn("CODE_SIGN_STYLE=Automatic", args)
        if args[-1] == "archive":
            out = Path(args[args.index("-archivePath") + 1]) / "Products/Applications"
        else:
            self.assertFalse(any(x.startswith("CONFIGURATION_BUILD_DIR=") for x in args))
            out = self.base / "Products"
        app = out / "Game.app"
        app.mkdir(parents=True)
        (app / "Info.plist").write_bytes(plistlib.dumps(self.info))
        if unsigned:
            (app / self.name).touch()
            (app / "data/assets/main").mkdir(parents=True)
            (app / "data/assets/main/index.js").touch()
        else:
            (app / "embedded.mobileprovision").touch()

    def settings(self, args, text):
        self.assertIn("-showBuildSettings", args)
        return json.dumps([{"buildSettings": {"TARGET_NAME": self.name + "-mobile",
                            "TARGET_BUILD_DIR": str(self.base / "Products"), "FULL_PRODUCT_NAME": "Game.app"}}])

    def build(self, device=None, ipa=False):
        with contextlib.redirect_stdout(io.StringIO()), patch.object(native, "ROOT", self.base), patch.object(native, "read_json", side_effect=self.metadata), \
                patch.object(subprocess, "check_output", side_effect=self.settings), \
                patch.object(subprocess, "run", side_effect=self.simulate):
            native.signed_ios(self.config, self.base, "ABCDE12345", self.bundle, device, ipa)

    metadata = {key: native.read_json(key) for key in ("package.json", "tools/native.json")}.__getitem__

    def test_unsigned(self):
        self.config["packages"]["ios"]["packageName"] = self.bundle
        with contextlib.redirect_stdout(io.StringIO()), patch.object(native, "ROOT", self.base), \
                patch.object(native, "read_json", side_effect=self.metadata), \
                patch.object(subprocess, "check_output", side_effect=self.settings), \
                patch.object(subprocess, "run", side_effect=self.simulate):
            native.unsigned_ipa(self.config, self.base)
        self.assertEqual([cmd[0] for cmd in self.calls], ["xcodebuild", "ditto"])
        self.assertIn("CODE_SIGNING_ALLOWED=NO", self.calls[0])

    def test_device(self):
        self.build(self.device)
        self.assertEqual([cmd[0] for cmd in self.calls], ["xcodebuild", "codesign", "xcrun"])
        self.assertIn(self.device, self.calls[-1])

    def test_wrong_bundle_never_installs(self):
        self.info["CFBundleIdentifier"] = "wrong.app"
        with self.assertRaises(SystemExit):
            self.build(self.device)
        self.assertEqual(len(self.calls), 1)

    def test_archive_and_export(self):
        self.build()
        self.assertEqual(len(self.calls), 2)
        self.build(ipa=True)
        self.assertIn("-exportArchive", self.calls[-1])

    def test_options(self):
        with patch.dict(os.environ, {"DEVELOPMENT_TEAM": "", "IOS_BUNDLE_ID": self.bundle}):
            self.assertEqual(native.configuration("ios")["packages"]["ios"]["packageName"], self.bundle)
            self.assertEqual(native.configuration("android")["packages"]["android"]["packageName"],
                             native.read_json("tools/native.json")["mobileId"])
            with self.assertRaises(SystemExit):
                native.ios_signing(self.config, self.device)
            os.environ["DEVELOPMENT_TEAM"] = "ABCDE12345"
            with self.assertRaises(SystemExit):
                native.ios_signing(self.config, "simulator")


if __name__ == "__main__":
    unittest.main()
