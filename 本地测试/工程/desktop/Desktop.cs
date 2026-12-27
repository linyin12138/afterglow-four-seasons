using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.IO;

internal sealed partial class SceneWindow {
    // Host only our own window in the existing wallpaper plane. Never hide
    // icons, write wallpaper settings, install a service, or restart Explorer.
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent,IntPtr after,string name,string title);
    [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr window);
    [DllImport("user32.dll")] static extern IntPtr GetShellWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window,out uint process);
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr window);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll",SetLastError=true)] static extern IntPtr SetParent(IntPtr window,IntPtr parent);
    [DllImport("user32.dll",SetLastError=true)] static extern bool SetWindowPos(IntPtr window,IntPtr after,int x,int y,int width,int height,uint flags);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowLong(IntPtr window,int index);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int SetWindowLong(IntPtr window,int index,int value);
    [DllImport("user32.dll")] static extern bool ScreenToClient(IntPtr window,ref Point point);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window,out NativeRect rect);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr window,uint colorKey,byte opacity,uint flags);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SendMessageTimeout(IntPtr window,uint message,IntPtr w,IntPtr l,uint flags,uint timeout,out IntPtr reply);
    [StructLayout(LayoutKind.Sequential)] struct NativeRect {
        public int Left,Top,Right,Bottom;
        public Rectangle Bounds { get { return Rectangle.FromLTRB(Left,Top,Right,Bottom); } }
    }
    static readonly IntPtr Zero=IntPtr.Zero;
    IntPtr wallpaperParent,icons;
    readonly Timer desktopWatch=new Timer{ Interval=2100 };
    NotifyIcon tray;
    ContextMenuStrip options;
    bool desktop;
    int normalStyle,normalEx;
    Rectangle home,monitor;
    FormWindowState homeState;
    string monitorId;
    static bool SameShell(IntPtr h) {
        uint a,b;
        if(h==Zero||!IsWindowVisible(h))return false;
        GetWindowThreadProcessId(h,out a);GetWindowThreadProcessId(GetShellWindow(),out b);
        return a==b && b!=0;
    }
    static bool LocatePlane(IntPtr manager,out IntPtr parent,out IntPtr iconLayer) {
        parent=Zero;iconLayer=Zero;
        IntPtr view=FindWindowEx(manager,Zero,"SHELLDLL_DefView",null);
        // Newer shells keep both planes under Progman.
        if(view!=Zero&&SameShell(FindWindowEx(manager,Zero,"WorkerW",null))){
            parent=manager;iconLayer=view;return true;
        }
        // On older shells the icon plane and wallpaper are adjacent WorkerWs.
        IntPtr cur=Zero;
        while((cur=FindWindowEx(Zero,cur,"WorkerW",null))!=Zero) {
            if(!SameShell(cur))continue;
            var def=FindWindowEx(cur,Zero,"SHELLDLL_DefView",null);
            if(def==Zero)continue;
            IntPtr behind=FindWindowEx(Zero,cur,"WorkerW",null);
            if(SameShell(behind)&&FindWindowEx(behind,Zero,"SHELLDLL_DefView",null)==Zero) {
                parent=behind;iconLayer=def;return true;
            }
        }
        return false;
    }
    static bool DesktopPlane(out IntPtr parent,out IntPtr iconLayer) {
        parent=Zero;iconLayer=Zero;
        var manager=FindWindowEx(Zero,Zero,"Progman",null);
        if(!SameShell(manager))return false;
        if(LocatePlane(manager,out parent,out iconLayer))return true;
        IntPtr ignored;
        // Request the shell's separate wallpaper surface. Fail closed if it
        // isn't available: a regular bottom window would cover desktop icons.
        SendMessageTimeout(manager,0x052c,(IntPtr)13,Zero,2,600,out ignored);
        SendMessageTimeout(manager,0x052c,(IntPtr)13,(IntPtr)1,2,600,out ignored);
        return LocatePlane(manager,out parent,out iconLayer);
    }
    // The app is reachable even when Windows hides its notification icon.
    static string WakeName(){
        var bytes=System.Text.Encoding.UTF8.GetBytes(Program.Folder.ToUpperInvariant());
        using(var digest=System.Security.Cryptography.SHA256.Create())return @"Local\Afterglow.Return."+BitConverter.ToString(digest.ComputeHash(bytes),0,12)+(Program.Test?".test."+System.Diagnostics.Process.GetCurrentProcess().Id:"");
    }
    System.Threading.EventWaitHandle returnSignal;
    internal static bool TryResumeDesktop(){
        System.Threading.EventWaitHandle signal;
        if(!System.Threading.EventWaitHandle.TryOpenExisting(WakeName(),out signal))return false;
        using(signal){signal.Set();return true;}
    }
    void StartDesktopSupport() {
        desktopWatch.Tick+=delegate {
            if(!desktop||closing)return;
            if(returnSignal!=null&&returnSignal.WaitOne(0)){LeaveDesktop(false);return;}
            bool screenOK=false;
            foreach(var s in Screen.AllScreens)if(s.DeviceName==monitorId && s.Bounds==monitor)screenOK=true;
            if(!screenOK||!IsWindow(icons)||!IsWindow(wallpaperParent)||GetParent(Handle)!=wallpaperParent)LeaveDesktop(false);
        };
        FormClosing+=delegate { desktopWatch.Stop();DetachWindow();ClearTray(); };
        FormClosed+=delegate { desktopWatch.Dispose(); };
    }
    void MakeTray() {
        if(Program.Test)return;
        options=new ContextMenuStrip();
        options.Items.Add("返回普通窗口",null,delegate{LeaveDesktop(false);});
        options.Items.Add("切到无边框悬浮",null,delegate{LeaveDesktop(true);});
        options.Items.Add(new ToolStripSeparator());
        options.Items.Add("在桌面创建启动快捷方式",null,delegate{CreateDesktopLink();});
        options.Items.Add("退出余晖",null,delegate{Close();});
        tray=new NotifyIcon{Icon=Icon,ContextMenuStrip=options,Text="余晖 · 双击返回窗口，右键查看更多操作",Visible=true};
        tray.DoubleClick+=delegate { LeaveDesktop(false); };
        tray.ShowBalloonTip(3500,"余晖已放到桌面","双击此图标返回普通窗口，右键可退出。",ToolTipIcon.Info);
    }
    void ClearTray() {
        if(tray!=null){tray.Visible=false;tray.Dispose();tray=null;}
        if(options!=null){options.Dispose();options=null;}
    }
    void CreateDesktopLink() {
        try {
            string target=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"余晖 · 动态桌面.lnk");
            if(File.Exists(target)){tray.ShowBalloonTip(2000,"余晖","桌面已有同名快捷方式，保留原文件。",ToolTipIcon.Info);return;}
            dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell",true));
            dynamic link=shell.CreateShortcut(target);
            link.TargetPath=Application.ExecutablePath;link.WorkingDirectory=Program.Folder;link.Arguments="--desktop";link.IconLocation=Application.ExecutablePath+",0";link.Save();
            tray.ShowBalloonTip(2000,"余晖","已在桌面创建动态桌面快捷方式。",ToolTipIcon.Info);
        }catch{tray.ShowBalloonTip(2000,"余晖","暂时无法创建快捷方式，仍可从本地版进入。",ToolTipIcon.Info);}
    }
    static void EnableRaisedWallpaper(IntPtr h){
        SetWindowLong(h,-20,GetWindowLong(h,-20)|0x80000);
        SetLayeredWindowAttributes(h,0,(byte)(Program.Test?0:255),2);
    }
    bool PlaceOnDesktop() {
        if(closing||desktop||floating||full)return false;
        if(!DesktopPlane(out wallpaperParent,out icons)){Program.Log("No supported desktop plane");return false;}
        var s=Screen.FromControl(this);monitor=s.Bounds;monitorId=s.DeviceName;
        NativeRect host;
        if(!GetWindowRect(wallpaperParent,out host)||!host.Bounds.Contains(monitor))return false;
        homeState=WindowState;
        home=WindowState==FormWindowState.Normal?Bounds:RestoreBounds;
        WindowState=FormWindowState.Normal;
        FormBorderStyle=FormBorderStyle.None;
        var h=Handle;
        normalStyle=GetWindowLong(h,-16);normalEx=GetWindowLong(h,-20);
        bool raised=GetParent(icons)==wallpaperParent;
        desktop=true;
        SetWindowLong(h,-16,(normalStyle&0x7fffffff)|0x40000000);
        SetWindowLong(h,-20,(normalEx&~0x40000)|0x80|(raised?0x80000:0));
        if(raised)EnableRaisedWallpaper(h);
        SetParent(h,wallpaperParent);
        Point p=monitor.Location;
        bool ok=GetParent(h)==wallpaperParent && ScreenToClient(wallpaperParent,ref p) &&
             SetWindowPos(h,raised?icons:Zero,p.X,p.Y,monitor.Width,monitor.Height,0x10|0x20|0x40);
        if(!ok){LeaveDesktop(false);return false;}
        MakeTray();returnSignal=new System.Threading.EventWaitHandle(false,System.Threading.EventResetMode.AutoReset,WakeName());desktopWatch.Start();
        view.CoreWebView2.PostWebMessageAsString("desktop");
        return true;
    }
    void DetachWindow(){
        if(!desktop)return;
        desktop=false;
        if(returnSignal!=null){returnSignal.Dispose();returnSignal=null;}
        if(IsHandleCreated){
            var h=Handle;
            SetParent(h,Zero);
            SetWindowLong(h,-16,normalStyle);SetWindowLong(h,-20,normalEx);
        }
        wallpaperParent=icons=Zero;
    }
    void LeaveDesktop(bool toFloat) {
        if(!desktop)return;
        desktopWatch.Stop();DetachWindow();ClearTray();
        FormBorderStyle=FormBorderStyle.Sizable;
        Bounds=Fit(home,Screen.FromRectangle(home).WorkingArea);
        if(homeState==FormWindowState.Maximized)WindowState=homeState;
        view.CoreWebView2.PostWebMessageAsString("standard");
        if(toFloat)SetMode(true,false);
        if(!Program.Test)Activate();
        view.Focus();
    }
}

