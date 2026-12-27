using System;
using System.IO;
using System.Drawing;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Runtime.CompilerServices;
using System.Reflection;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Program {
    public static readonly string Folder = AppDomain.CurrentDomain.BaseDirectory;
#if WALLPAPER
    public static readonly string Lib = Path.Combine(Folder, "资源", "runtime");
    public const string ProfileName="AfterglowWallpaper";
    public static readonly string Report = Path.Combine(Folder, "验证");
#else
    public const string ProfileName="AfterglowLocalPreview";
    public static readonly string Lib = Path.Combine(Folder, "工程", "desktop", "runtime");
    public static readonly string Report = Path.Combine(Folder, "工程", "verification", "local-20261218");
#endif
    public static bool Test, StartOnDesktop, StartFloating;
    public static string LogName = "desktop.log";
    [STAThread]
    static void Main(string[] args) {
        Test = args.Length == 1 && args[0] == "--self-test";
        StartOnDesktop = args.Length == 1 && args[0]=="--desktop";
        StartFloating = args.Length == 1 && args[0]=="--float";
#if DIRECT_DESKTOP
        StartOnDesktop = !StartFloating;
        LogName="desktop-direct.log";
#elif DIRECT_FLOAT
        StartFloating = !StartOnDesktop;
        LogName="float-direct.log";
#endif
        if (Test) {
            Directory.CreateDirectory(Report);
            File.WriteAllText(Path.Combine(Report, LogName), "", Encoding.UTF8);
            Environment.ExitCode = 1;
        }
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs e) {
            var name = new AssemblyName(e.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
            return Assembly.LoadFrom(Path.Combine(Lib, name+".dll"));
        };
        try { if(!Test&&SceneWindow.TryResumeDesktop())return; Start(); } catch (Exception error) { Fail(error); }
    }
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Start() {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        CoreWebView2Environment.SetLoaderDllFolderPath(Lib);
        Application.Run(new SceneWindow());
    }
    public static void Log(string line) {
        if (Test) File.AppendAllText(Path.Combine(Report,LogName), line+Environment.NewLine, Encoding.UTF8);
    }
    public static void Fail(Exception error) {
        Environment.ExitCode = 1;
        if (Test) Log(error.ToString());
        else MessageBox.Show("未能启动本地窗口。请完整解压所有文件，并检查 Edge WebView2 运行时。也可以在浏览器打开解压后的 HTML 文件。\n\n"+error.Message, "余晖", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }
}

internal sealed partial class SceneWindow : Form {
    readonly WebView2 view = new WebView2();
    readonly Timer drag = new Timer { Interval = 10 };
    readonly string sceneUri;
    Rectangle oldBounds, lastFloat, startBounds;
    Point startAt;
    FormWindowState oldState;
    int direction;
    bool floating, full, closing;
    public SceneWindow() {
        Text = "余晖 · 四季漫步";
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(81,65,95);
        AutoScaleMode = AutoScaleMode.None;
        var screen = Screen.FromPoint(Cursor.Position).WorkingArea;
        int w=Math.Min(1280,Math.Min(screen.Width-60,(screen.Height-110)*16/9));
        ClientSize = new Size(w,w*9/16);
        MinimumSize = new Size(400,280);
        if (Program.Test) ShowInTaskbar=false;
        if (Program.Test||Program.StartFloating||Program.StartOnDesktop) Opacity=0;
#if WALLPAPER
        var entry=Path.Combine(Program.Folder,"资源","余晖-动态壁纸.html");
#else
        var entry=Path.Combine(Program.Folder,"点我打开-余晖本地后台测试版.html");
#endif
        if(!File.Exists(entry))throw new FileNotFoundException("找不到本地场景",entry);
        sceneUri=new Uri(entry).AbsoluteUri;
        view.DefaultBackgroundColor=BackColor;
        view.Dock=DockStyle.Fill;
        Controls.Add(view);
        StartDesktopSupport();
        Shown+=BeginScene;
        drag.Tick+=StepDrag;
        FormClosing+=delegate { closing=true;drag.Stop(); };
        FormClosed+=delegate { drag.Dispose(); view.Dispose(); };
    }

    async void BeginScene(object sender,EventArgs args) {
        try {
            string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),Program.ProfileName,Program.Test?"TestProfile":"Profile");
            var env=await CoreWebView2Environment.CreateAsync(null,profile);
            await view.EnsureCoreWebView2Async(env);
            if(closing)return;
            var web=view.CoreWebView2;
            web.Settings.IsStatusBarEnabled=false;
            web.Settings.AreDefaultContextMenusEnabled=false;
            web.Settings.IsZoomControlEnabled=false;
            web.Settings.AreHostObjectsAllowed=false;
            web.Settings.IsWebMessageEnabled=true;
            web.Settings.AreDevToolsEnabled=false;
            web.NavigationStarting+=delegate(object o, CoreWebView2NavigationStartingEventArgs e) {
                if(!Matches(e.Uri))e.Cancel=true;
            };
            web.NewWindowRequested+=delegate(object o, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled=true; };
            web.WebMessageReceived+=Command;
            web.ContainsFullScreenElementChanged+=delegate {
                if(!floating&&!desktop) SetMode(false,web.ContainsFullScreenElement);
            };
            await web.AddScriptToExecuteOnDocumentCreatedAsync("if (window.top===window) window.afterglowDesktop=true;");
            web.Navigate(sceneUri);
            if(Program.StartOnDesktop||Program.StartFloating){
                await Until("document.body?.dataset.sceneState==='ready'");
                if(Program.StartFloating)SetMode(true,false);
                else if(!PlaceOnDesktop())web.PostWebMessageAsString("desktop-unavailable");
                if(Program.Test)await CheckDirect();
                else {
                    Opacity=1;
                    if(desktop && GetParent(icons)==wallpaperParent)EnableRaisedWallpaper(Handle);
                }
            }else if(Program.Test)await Check();
        } catch(Exception error){if(!closing){Program.Fail(error);Close();}}
    }

    bool Matches(string value) {
        Uri u;
        return Uri.TryCreate(value,UriKind.Absolute,out u) && u.IsFile &&
            String.Equals(u.AbsoluteUri,sceneUri,StringComparison.OrdinalIgnoreCase);
    }
    void Command(object sender,CoreWebView2WebMessageReceivedEventArgs e) {
        if(closing||desktop||!Matches(e.Source))return;
        string cmd;
        try { cmd=e.TryGetWebMessageAsString(); } catch(ArgumentException){return;}
        if(cmd=="desktop")BeginInvoke(new Action(delegate{
            if(!closing&&!desktop&&!PlaceOnDesktop())view.CoreWebView2.PostWebMessageAsString("desktop-unavailable");
        }));
        else if(cmd=="float") SetMode(true,false);
        else if(floating && cmd=="restore") SetMode(false,false);
        else if(floating && cmd=="close") BeginInvoke(new Action(Close));
        else if(floating && Control.MouseButtons==MouseButtons.Left) {
            int edge;
            if(cmd=="move")BeginDrag(0);
            else if(cmd.StartsWith("resize:", StringComparison.Ordinal)&&Int32.TryParse(cmd.Substring(7),out edge)&&edge>=1&&edge<=8)BeginDrag(edge);
        }
    }
    void BeginDrag(int edge) {
        startAt=Cursor.Position;
        startBounds=Bounds;
        direction=edge;
        drag.Start();
    }
    static Rectangle Fit(Rectangle r,Rectangle area) {
        r.Width=Math.Min(r.Width,area.Width);r.Height=Math.Min(r.Height,area.Height);
        r.X=Math.Max(area.Left,Math.Min(area.Right-r.Width,r.Left));
        r.Y=Math.Max(area.Top,Math.Min(area.Bottom-r.Height,r.Top));
        return r;
    }
    internal static Rectangle Delta(Rectangle r,int edge,int dx,int dy,Size min) {
        if(edge==0){r.Offset(dx,dy);return r;}
        int l=r.Left,t=r.Top,right=r.Right,bottom=r.Bottom;
        if(edge==1||edge==4||edge==7)l=Math.Min(l+dx,right-min.Width);
        if(edge==2||edge==5||edge==8)right=Math.Max(l+min.Width,right+dx);
        if(edge>=3&&edge<=5)t=Math.Min(t+dy,bottom-min.Height);
        if(edge>=6)bottom=Math.Max(t+min.Height,bottom+dy);
        return Rectangle.FromLTRB(l,t,right,bottom);
    }
    void StepDrag(object sender, EventArgs e) {
        if(!floating||closing){drag.Stop();return;}
        Point p=Cursor.Position;
        Rectangle next=Delta(startBounds,direction,p.X-startAt.X,p.Y-startAt.Y,MinimumSize);
        if(Control.MouseButtons!=MouseButtons.Left) {
            drag.Stop();
            Rectangle visible=Screen.FromRectangle(next).WorkingArea;
            if(!visible.IntersectsWith(new Rectangle(next.Right-70,next.Top,70,32)))next=Fit(next,visible);
        }
        if(Bounds!=next)Bounds=next;
    }
    void SetMode(bool toFloat,bool toFull) {
        if(closing||(floating==toFloat&&full==toFull))return;
        drag.Stop();
        var screen=Screen.FromControl(this);
        var area=screen.WorkingArea;
        if(!floating&&!full) {
            oldState=WindowState;
            oldBounds=WindowState==FormWindowState.Normal?Bounds:RestoreBounds;
        }
        if(floating)lastFloat=Bounds;
        SuspendLayout();
        WindowState=FormWindowState.Normal;
        if(toFloat||toFull) {
            FormBorderStyle=FormBorderStyle.None;
            MinimumSize=new Size(288,162);
            if(toFloat) {
                int w=Math.Min(720,Math.Max(384,area.Width*2/5)),h=w*9/16;
                var initial=new Rectangle(area.Right-w-26,area.Bottom-h-26,w,h);
                Bounds=Fit(lastFloat.IsEmpty?initial:lastFloat,area);
            } else Bounds=screen.Bounds;
        } else {
            FormBorderStyle=FormBorderStyle.Sizable;
            MinimumSize=new Size(400,280);
            Bounds=Fit(oldBounds,Screen.FromRectangle(oldBounds).WorkingArea);
            if(oldState==FormWindowState.Maximized)WindowState=oldState;
        }
        TopMost=toFloat;
        bool changed=toFloat!=floating;
        floating=toFloat;full=toFull;
        ResumeLayout(true);
        view.Focus();
        if(changed)view.CoreWebView2.PostWebMessageAsString(floating?"floating":"standard");
    }
}

