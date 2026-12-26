using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Threading.Tasks;

static class Entry {
 public static string root, lib;
 public static bool verify;
 public static readonly System.Diagnostics.Stopwatch clock=System.Diagnostics.Stopwatch.StartNew();
 public static Stream Resource(string name){return Assembly.GetExecutingAssembly().GetManifestResourceStream(name);}
 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 [STAThread] static void Main(string[] args){
  verify=args.Length==1 && args[0]=="--check";
  root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,verify?"CheckData":"GameData");
  lib=Path.Combine(root,"WebView2-3537");
  try {
   SetProcessDPIAware();
   Directory.CreateDirectory(lib);
   string dll=Path.Combine(lib,"WebView2Loader.dll");
   using(Stream input=Resource("WebView2Loader.dll")){
    if(!File.Exists(dll)||new FileInfo(dll).Length!=input.Length)
     using(Stream file=File.Create(dll))input.CopyTo(file);
   }
   AppDomain.CurrentDomain.AssemblyResolve+=(s,e)=>{
    string f=new AssemblyName(e.Name).Name+".dll";
    if(f!="Microsoft.Web.WebView2.Core.dll"&&f!="Microsoft.Web.WebView2.WinForms.dll")return null;
    using(var stream=Resource(f)){var ms=new MemoryStream();stream.CopyTo(ms);return Assembly.Load(ms.ToArray());}
   };
   Application.EnableVisualStyles();
   Application.SetCompatibleTextRenderingDefault(false);
   Run();
  }catch(Exception ex){Fail(ex);}
 }
 public static void Fail(Exception ex){
  if(verify) File.WriteAllText(Path.Combine(root,"failure.txt"),ex.ToString());
  else MessageBox.Show("无法启动。请确保所在文件夹可写，且已安装 Microsoft Edge WebView2 Runtime。\nPlease use a writable folder and install the Microsoft Edge WebView2 Runtime.\n"+ex.Message,"舞星 · The Dancing Star");
  Environment.ExitCode=1;
 }
 [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
 static void Run(){Application.Run(new Star());}
}
class Star:Form{
 readonly WebView2 browser=new WebView2();
 Rectangle old; FormWindowState prior; bool full;
 const string home="https://star.local/index.html";
 public Star(){
  Text="舞星";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  BackColor=Color.FromArgb(2,11,24);StartPosition=FormStartPosition.CenterScreen;
  int w=Math.Min(1280,Math.Min(Screen.PrimaryScreen.WorkingArea.Width-45,(Screen.PrimaryScreen.WorkingArea.Height-70)*16/9));
  ClientSize=new Size(w,w*9/16);MinimumSize=new Size(720,435);
  browser.Dock=DockStyle.Fill;browser.DefaultBackgroundColor=BackColor;Controls.Add(browser);
  if(Entry.verify){ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;Location=new Point(-3000,0);}
  Shown+=Boot;
 }
 void Toggle(){
  if(!full){
   prior=WindowState;WindowState=FormWindowState.Normal;old=Bounds;
   FormBorderStyle=FormBorderStyle.None;Bounds=Screen.FromControl(this).Bounds;
  } else {FormBorderStyle=FormBorderStyle.Sizable;Bounds=old;WindowState=prior;}
  full=!full;browser.Focus();
 }
 async void Boot(object sender,EventArgs e){
  try{
   CoreWebView2Environment.SetLoaderDllFolderPath(Entry.lib);
   var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Entry.root,"Profile"),null);
   await browser.EnsureCoreWebView2Async(env);
   var core=browser.CoreWebView2;
   core.Settings.AreDefaultContextMenusEnabled=false;
   core.Settings.AreDevToolsEnabled=false;
   core.Settings.IsZoomControlEnabled=false;
   core.Settings.AreBrowserAcceleratorKeysEnabled=false;
   core.Settings.IsStatusBarEnabled=false;
   core.Settings.IsPinchZoomEnabled=false;
   core.NewWindowRequested+=(a,b)=>b.Handled=true;
   core.NavigationStarting+=(a,b)=>{if(b.Uri!=home)b.Cancel=true;};
   core.AddWebResourceRequestedFilter("https://star.local/*",CoreWebView2WebResourceContext.All);
   core.WebResourceRequested+=(a,b)=>{
    if(b.Request.Uri==home)b.Response=env.CreateWebResourceResponse(Entry.Resource("index.html"),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
    else b.Response=env.CreateWebResourceResponse(null,404,"Not Found","");
   };
   core.WebMessageReceived+=(a,b)=>{
    if(b.Source!=home)return;
    string msg=b.TryGetWebMessageAsString();
    if(msg=="quit")Close();
    if(msg=="fullscreen")Toggle();
    if(msg=="zh-CN")Text="舞星";
    if(msg=="en")Text="The Dancing Star";
   };
   core.Navigate(home);browser.Focus();
   if(Entry.verify)await Check(core);
  }catch(Exception ex){Entry.Fail(ex);Close();}
 }
 async Task Check(CoreWebView2 core){
  var log=Path.Combine(Entry.root,"check.txt");
  for(int i=0;i<140;i++){
   await Task.Delay(180);
   if(await core.ExecuteScriptAsync("typeof state==='string'&&state==='home'")=="true"){
    File.WriteAllText(log,"Menu ms "+Entry.clock.ElapsedMilliseconds+" | "+core.Environment.BrowserVersionString+"\n");
    await core.ExecuteScriptAsync("if(!en)$('language').click();$('play').click()");
    await Task.Delay(1500);
    File.AppendAllText(log,await core.ExecuteScriptAsync("[state,desktop,en,game.renderer.type,level.b.blocked.down,game.loop.actualFps,bgm.currentTime]")+"\n");
    await core.ExecuteScriptAsync("push('right');push('jump')");
    await Task.Delay(280);
    File.AppendAllText(log,await core.ExecuteScriptAsync("[level.b.x,level.b.y]")+"\n");
    await core.ExecuteScriptAsync("lift('right');lift('jump');$('language').click();pause()");
    await Task.Delay(320);
    File.AppendAllText(log,await core.ExecuteScriptAsync("[state,document.title,document.querySelector('#dialog h2').textContent]"));
    Close();return;
   }
  }
  throw new Exception("Startup timed out: "+await core.ExecuteScriptAsync("[document.title,document.body.innerText.slice(0,120),typeof state]"));
 }
}