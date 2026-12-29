// Packs the complete portable build. No administrator rights or network access needed.
using System;
using System.Diagnostics;
using System.IO;
using System.Drawing;
using Microsoft.Win32;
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

    private const string Preferences = @"HKEY_CURRENT_USER\Software\DancingStar\WindowsPlayer";
    private static readonly string Version = typeof(WindowsPlayer).Assembly.GetName().Version.ToString();

    private static string Destination(string location)
    {
        string root = location.Trim().Trim('"').Replace('/', '\\');
        if (root.Length < 3 || !Char.IsLetter(root[0]) || root[1] != ':' || root[2] != '\\')
            throw new ArgumentException(@"请选择本机磁盘上的完整路径，例如 D:\Games。");
        root = Path.GetFullPath(root);
        if (!Directory.Exists(Path.GetPathRoot(root)))
            throw new IOException("磁盘不可用，请选择其他位置。");
        return Path.Combine(root, "DancingStar", Version);
    }

    // Only reuse an install when all files match the embedded distribution.
    // Never overwrite a partial installation or launch a pre-existing unrelated EXE.
    private static bool Matches(string folder)
    {
        if (!Directory.Exists(folder)) return false;
        using (var data = typeof(WindowsPlayer).Assembly.GetManifestResourceStream("Windows.zip"))
        using (var archive = new ZipArchive(data, ZipArchiveMode.Read))
        using (var hash = System.Security.Cryptography.SHA256.Create())
        {
            foreach (var item in archive.Entries)
            {
                if (item.Name.Length == 0) continue;
                var file = new FileInfo(Path.Combine(folder, item.FullName));
                if (!file.Exists || file.Length != item.Length) return false;
                using (var actual = file.OpenRead())
                using (var expected = item.Open())
                    if (!Convert.ToBase64String(hash.ComputeHash(actual)).Equals(
                        Convert.ToBase64String(hash.ComputeHash(expected)))) return false;
            }
        }
        return true;
    }

    private static string Choose(string last)
    {
        using (var form = new Form {
            Text = Title, ClientSize = new Size(540, 254), StartPosition = FormStartPosition.CenterScreen,
            FormBorderStyle = FormBorderStyle.FixedDialog, MinimizeBox = false, MaximizeBox = false,
            BackColor = Color.FromArgb(13, 34, 51), ForeColor = Color.FromArgb(223, 241, 246),
            Font = new Font("Microsoft YaHei UI", 10), AutoScaleMode = AutoScaleMode.Dpi })
        {
            var heading = new Label { Text = "舞星   ·   选择安装位置", Left = 24, Top = 20, AutoSize = true,
                ForeColor = Color.Wheat, Font = new Font(form.Font.FontFamily, 15) };
            var path = new TextBox { Left = 26, Top = 69, Width = 396, Text = last };
            var browse = new Button { Text = "浏览…", Left = 432, Top = 65, Width = 82, Height = 34 };
            var preview = new TextBox { Left = 28, Top = 109, Width = 486, Height = 48,
                BackColor = form.BackColor, ForeColor = form.ForeColor, BorderStyle = BorderStyle.None,
                ReadOnly = true, Multiline = true, ScrollBars = ScrollBars.Vertical, TabStop = false };
            var note = new Label { Text = "以后双击直接启动。按住 Shift 打开安装包，可重选位置。",
                Left = 25, Top = 162, Width = 490, Height = 26 };
            var cancel = new Button { Text = "取消", Left = 270, Top = 201, Width = 98, Height = 35, DialogResult = DialogResult.Cancel };
            var install = new Button { Text = "安装并启动", Left = 380, Top = 201, Width = 134, Height = 35,
                BackColor = Color.Wheat, ForeColor = form.BackColor };
            form.Controls.AddRange(new Control[] { heading, path, browse, preview, note, cancel, install });
           path.TabIndex = 0; browse.TabIndex = 1; install.TabIndex = 2; cancel.TabIndex = 3;
            form.ActiveControl = path;
            form.AcceptButton = install;
            form.CancelButton = cancel;
            EventHandler showPath = delegate {
                try { preview.Text = "游戏目录  " + Destination(path.Text); }
                catch (Exception e) { preview.Text = e.Message; }
            };
            showPath(null, EventArgs.Empty);
            path.TextChanged += showPath;
            browse.Click += delegate {
                using (var picker = new FolderBrowserDialog { Description = "选择游戏所在的文件夹", SelectedPath = path.Text })
                    if (picker.ShowDialog(form) == DialogResult.OK) path.Text = picker.SelectedPath;
            };
            install.Click += delegate {
                try
                {
                    string folder = Destination(path.Text);
                    if (Directory.Exists(folder))
                    {
                        if (!Matches(folder)) throw new IOException("目标版本目录已有其他文件或游戏不完整，请选择新的位置。");
                    }
                    else Extract(folder);
                    form.Tag = path.Text.Trim().Trim('"');
                    form.DialogResult = DialogResult.OK;
                }
                catch (Exception e) { MessageBox.Show(form, e.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Warning); }
            };
            return form.ShowDialog() == DialogResult.OK ? (string)form.Tag : null;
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
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            string last = Registry.GetValue(Preferences, "Location", "") as string ?? "";
            string folder = null;
            if (last.Length > 0 && (Control.ModifierKeys & Keys.Shift) == 0)
            {
                try
                {
                    string previous = Destination(last);
                    if (Matches(previous)) folder = previous;
                }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
                catch (ArgumentException) { }
            }
            if (folder == null)
            {
                string chosen = Choose(last);
                if (chosen == null) return 0;
                folder = Destination(chosen);
                try { Registry.SetValue(Preferences, "Location", chosen); }
                catch (UnauthorizedAccessException) { MessageBox.Show("无法记住位置，下次请从游戏目录启动。", Title); }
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
