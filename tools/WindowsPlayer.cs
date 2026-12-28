// Packs the complete portable build. No administrator rights or network access needed.
using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;

internal static class WindowsPlayer
{
    private const string Title = "舞星 · 星归";
    private const string Game = "DancingStar.exe";

    private static void Extract(string folder)
    {
        if (Directory.Exists(folder) || File.Exists(folder))
            throw new IOException("目录已存在，无法安全地解压到 " + folder);
        string staging = folder + "." + Guid.NewGuid().ToString("N");
        Directory.CreateDirectory(staging);
        try
        {
            using (var data = Assembly.GetExecutingAssembly().GetManifestResourceStream("Windows.zip"))
            using (var archive = new ZipArchive(data, ZipArchiveMode.Read))
                archive.ExtractToDirectory(staging);
            if (!File.Exists(Path.Combine(staging, Game)) ||
                !File.Exists(Path.Combine(staging, "Resources", "assets", "main", "index.js")))
                throw new InvalidDataException("游戏包缺少必需的文件。");
            Directory.Move(staging, folder);
        }
        finally
        {
            if (Directory.Exists(staging)) Directory.Delete(staging, true);
        }
    }

    [STAThread]
    private static int Main(string[] args)
    {
        bool verify = args.Length == 2 && args[0] == "--extract-only";
        try
        {
            if (verify)
            {
                Extract(Path.GetFullPath(args[1]));
                return 0;
            }
            var version = Assembly.GetExecutingAssembly().GetName().Version.ToString();
            string folder = Path.Combine(Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData), "DancingStar", version);
            if (!Directory.Exists(folder))
            {
                if (MessageBox.Show("将游戏解压到以下文件夹并启动？\n\n" + folder +
                    "\n\n下次双击本程序可直接进入游戏。", Title, MessageBoxButtons.OKCancel,
                    MessageBoxIcon.Information) != DialogResult.OK) return 0;
                Extract(folder);
            }
            Process.Start(new ProcessStartInfo(Path.Combine(folder, Game))
                { WorkingDirectory = folder, UseShellExecute = false });
            return 0;
        }
        catch (Exception e)
        {
            if (!verify) MessageBox.Show(e.Message + "\n\n可改用便携 ZIP，完整解压到新目录后运行 DancingStar.exe。",
                Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
