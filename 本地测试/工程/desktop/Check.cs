using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

internal sealed partial class SceneWindow {
    async Task Until(string condition) {
        for(int i=0;i<180;i++){
            string value=await view.CoreWebView2.ExecuteScriptAsync("Boolean("+condition+")");
            if(value=="true")return;
            await Task.Delay(70);
        }
        throw new Exception("Timed out: "+condition+" / "+await view.CoreWebView2.ExecuteScriptAsync("JSON.stringify({url:location.href,scene:document.body?.dataset,host:window.afterglowDesktop})"));
    }
    void Verify(bool ok,string label){
        if(!ok)throw new Exception("FAIL "+label);
        Program.Log("PASS "+label);
    }
    async Task CaptureView(string file) {
        using (var dst=File.Create(Path.Combine(Program.Report,file+".png"))) {
            await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,dst);
        }
    }
    async Task CheckDirect() {
        var web=view.CoreWebView2;
#if WALLPAPER
        await Until("window.afterglowDesktop && document.body.dataset.buildEdition==='wallpaper' && !document.querySelector('#local-debug-launch')");
        Program.Log("PASS wallpaper only, no manual panel");
#endif
        if(Program.StartOnDesktop){
            await Until("document.body.dataset.floatingState==='desktop'");
            Verify(desktop && !TopMost && IsWindow(icons) && GetParent(Handle)==wallpaperParent, "direct desktop launch behind icons");
            Verify(TryResumeDesktop(), "return signal on second launch");
        }else{
            await Until("document.body.dataset.floatingState==='frameless'");
            Verify(floating && TopMost && Size==ClientSize && FormBorderStyle==FormBorderStyle.None,"direct frameless launch");
            await web.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true}))");
        }
        await Until("document.body.dataset.floatingState==='closed' && document.body.dataset.sceneState==='ready'");
        Verify(!desktop && !floating && GetParent(Handle)==IntPtr.Zero && FormBorderStyle==FormBorderStyle.Sizable,"ordinary window restored");
        Environment.ExitCode=0;Close();
    }
    async Task Check() {
        var web=view.CoreWebView2;
        await Until("window.afterglowDesktop && document.body.dataset.sceneState==='ready' && document.querySelector('#local-debug-launch')");
        await Task.Delay(950);
        var original=Bounds;
        Program.Log("Native runtime "+web.Environment.BrowserVersionString+" main "+Bounds);
        await web.ExecuteScriptAsync("document.querySelector('#detail').click()");
        await Until("document.querySelector('#portrait').open");
        await web.CallDevToolsProtocolMethodAsync("Runtime.evaluate","{\"expression\":\"document.getElementById('song-toggle').click()\",\"userGesture\":true}");
        await Until("document.querySelector('audio').currentTime>.1");
        await web.ExecuteScriptAsync("document.querySelector('#close').click();window.audioStart=document.querySelector('audio').currentTime;");
        await web.ExecuteScriptAsync("window.checkStamp=performance.timeOrigin;document.querySelector('#seat-action').click()");
        await Until("document.body.dataset.action==='seated'");
        await web.ExecuteScriptAsync("document.querySelector('#more-tools').click();document.querySelector('#floating-view').click()");
        await Until("document.body.classList.contains('desktop-float')");
        await Task.Delay(350);
        Verify(floating && TopMost && FormBorderStyle==FormBorderStyle.None && Size==ClientSize && view.Size==ClientSize,"topmost, no title, no border, WebView covers client "+Bounds);
        await Until("document.querySelector('#scene').getBoundingClientRect().width===innerWidth && document.querySelector('#scene').getBoundingClientRect().height===innerHeight && !document.querySelector('.tools').offsetWidth");
        await CaptureView("native-float");
        var initial=Bounds;
        Bounds=Delta(Bounds,0,-30,-45,MinimumSize);
        Verify(Location==new Point(initial.Left-30,initial.Top-45),"move from scene");
        for(int i=1;i<=8;i++){
            var r=Delta(Bounds,i,13,11,MinimumSize);
            Verify(r!=Bounds && r.Width>=MinimumSize.Width && r.Height>=MinimumSize.Height,"resize direction "+i);
        }
        Bounds=Delta(Bounds,8,109,92,MinimumSize);
        await Task.Delay(250);
        Verify(Size==new Size(initial.Width+109,initial.Height+92)&&Size==ClientSize&&view.Size==Size,"free resize "+Bounds);
        await CaptureView("native-resized");
        await web.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true}))");
        await Until("document.body.dataset.floatingState==='closed' && document.querySelector('.tools').offsetWidth>0");
        Verify(!TopMost&&FormBorderStyle==FormBorderStyle.Sizable&&Bounds==original,"restored original normal window");
        await Until("window.checkStamp===performance.timeOrigin && document.body.dataset.action==='seated' && document.querySelectorAll('audio').length===1 && document.body.dataset.sceneState==='ready'");
        await web.ExecuteScriptAsync("document.querySelector('#more-tools').click();document.querySelector('#floating-view').click()");
        await Until("document.body.dataset.floatingState==='frameless'");
        Verify(Size==new Size(initial.Width+109,initial.Height+92),"remember last size");
        await web.ExecuteScriptAsync("document.querySelector('#window-return').click()");
        await Until("document.body.dataset.floatingState==='closed'");
        await Until("window.checkStamp===performance.timeOrigin && document.body.dataset.action==='seated' && !document.querySelector('#ui').inert");
        Program.Log("PASS two cycles, same document, seated pose, one audio source, keyboard and pointer return");
        await web.ExecuteScriptAsync("document.querySelector('#more-tools').click();document.querySelector('#desktop-mode').click()");
        await Until("document.body.dataset.floatingState==='desktop'");
        await Until("document.body.dataset.quality==='detail' && document.querySelector('canvas').height===1080");
        await Task.Delay(550);
        NativeRect actual;
        Verify(desktop && !TopMost && IsWindow(icons) && SameShell(wallpaperParent) && GetParent(Handle)==wallpaperParent && GetWindowRect(Handle,out actual) && actual.Bounds==monitor,"attached to Explorer wallpaper plane, icon plane alive "+monitor);
        Verify(view.Size==ClientSize,"desktop viewport fills monitor");
        await CaptureView("native-desktop");
        await web.ExecuteScriptAsync("window.frameCount=0;window.since=performance.now();window.musicNow=document.querySelector('audio').currentTime;const oldRecord=RenderBudget.prototype.record;RenderBudget.prototype.record=function(...args){frameCount++;return oldRecord.apply(this,args)}");
        await Task.Delay(5000);
        Program.Log("Desktop sample "+await web.ExecuteScriptAsync("({frames:frameCount,elapsed:(performance.now()-since)/1000,fps:1000*frameCount/(performance.now()-since),audio:document.querySelector('audio').currentTime-musicNow,hidden:document.hidden,quality:document.body.dataset.quality})"));
        await Until("frameCount>75 && !document.querySelector('audio').paused && document.querySelector('audio').currentTime>musicNow+4.2 && musicNow>audioStart+1");
        LeaveDesktop(false);
        await Until("document.body.dataset.floatingState==='closed' && window.checkStamp===performance.timeOrigin && !document.querySelector('#ui').inert");
        Verify(GetParent(Handle)==IntPtr.Zero && Bounds==original && !desktop,"desktop detached, original bounds and scene restored");
        await Until("document.body.dataset.action==='seated' && !document.querySelector('audio').paused");
        await web.ExecuteScriptAsync("document.querySelector('#song-toggle').click()");
        await Until("document.querySelector('audio').paused && document.querySelector('audio').currentTime===0");
        Program.Log("PASS music carried over and stopped cleanly");
        Environment.ExitCode=0;
        Close();
    }
}

