using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Drawing;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Web.Script.Serialization;

namespace SmallLab {
// Claude 계정 연결: Claude Code CLI(claude)의 로그인을 확인하고, 로그인/로그아웃 창을 띄운다.
// 로그인은 Claude Code가 브라우저에서 처리한다. Small Lab은 비밀번호·토큰을 보거나 저장하지 않는다.
public class ClaudeAccountWindow : Form {
 readonly string root;
 Label Status,Detail,Foot;UsageGauge Gauge;Button Login,ConsoleLogin,Logout,Refresh,Install,Guide,Usage,OpenModes;Process InstallProcess;
 string Exe;string[] Prefix=new string[0];bool Busy;Process LoginProcess;Timer Watch;
 static readonly Color Ink=Color.FromArgb(38,52,47),Green=Color.FromArgb(46,111,90),Soft=Color.FromArgb(122,135,127);

 public ClaudeAccountWindow(string root){
  this.root=root;Text="Claude 계정 연결";Width=620;Height=430;StartPosition=FormStartPosition.CenterParent;FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=false;MinimizeBox=false;BackColor=Color.FromArgb(250,251,248);Font=new Font("Malgun Gothic",9);
  Add(new Label{Text="Claude 계정 연결",Left=20,Top=16,Width=560,Height=28,Font=new Font("Malgun Gothic",13,FontStyle.Bold),ForeColor=Ink});
  Add(new Label{Text="Claude Pro·Max 구독으로 로그인하면 API 키 없이 담당자들이 Claude를 씁니다. (무료 플랜 불가)\n로그인은 Claude Code가 브라우저에서 처리하고, Small Lab은 비밀번호·토큰을 저장하지 않습니다.",Left=20,Top=48,Width=570,Height=40,ForeColor=Soft});
  var box=new Panel{Left=20,Top=96,Width=565,Height=112,BackColor=Color.White,BorderStyle=BorderStyle.FixedSingle};Controls.Add(box);
  Status=new Label{Left=14,Top=10,Width=535,Height=26,Font=new Font("Malgun Gothic",11,FontStyle.Bold),ForeColor=Ink,Text="확인 중…"};box.Controls.Add(Status);
  Detail=new Label{Left=14,Top=40,Width=535,Height=66,ForeColor=Soft};box.Controls.Add(Detail);
  Install=Btn("Claude Code 설치하기",20,222,565,40,true);Install.Click+=(s,e)=>StartInstall();
  Guide=Btn("설치 안내 페이지 열기",20,272,275,32,false);Guide.Click+=(s,e)=>OpenUrl("https://code.claude.com/docs/en/setup");
  Login=Btn("Claude 구독으로 로그인",20,222,275,36,true);Login.Click+=(s,e)=>StartLogin("--claudeai");
  ConsoleLogin=Btn("API 콘솔 계정으로 로그인 (종량제)",310,222,275,36,false);ConsoleLogin.Click+=(s,e)=>StartLogin("--console");
  Logout=Btn("로그아웃",310,222,275,36,false);Logout.Click+=(s,e)=>DoLogout();
  Usage=Btn("claude.ai에서 사용량 자세히 보기",20,268,275,32,false);Usage.Click+=(s,e)=>OpenUrl("https://claude.ai/settings/usage");
  OpenModes=Btn("담당자 AI를 Claude로 바꾸기…",310,268,275,32,true);OpenModes.Click+=(s,e)=>{var o=Owner;Close();var w=new ExecutionWindow(root,"modes");if(o!=null)w.Show(o);else w.Show();};
  Refresh=Btn("상태 다시 확인",310,272,275,32,false);Refresh.Click+=(s,e)=>Check();
  Foot=new Label{Left=20,Top=352,Width=570,Height=34,ForeColor=Soft,Font=new Font("Malgun Gothic",8)};Add(Foot);Gauge=new UsageGauge{Left=310,Top=306,Width=290,Height=44,Dark=false,Visible=false};Add(Gauge);
  Arrange("checking");
  Watch=new Timer{Interval=1500};Watch.Tick+=(s,e)=>{if(LoginProcess!=null&&LoginProcess.HasExited){LoginProcess=null;Watch.Stop();Check();}if(InstallProcess!=null&&InstallProcess.HasExited){InstallProcess=null;Watch.Stop();Check();}};
  Shown+=(s,e)=>Check();
  FormClosed+=(s,e)=>Watch.Stop();
 }
 void Add(Control c){Controls.Add(c);}
 Button Btn(string t,int x,int y,int w,int h,bool primary){var b=new Button{Text=t,Left=x,Top=y,Width=w,Height=h,FlatStyle=FlatStyle.Flat,BackColor=primary?Green:Color.FromArgb(237,242,235),ForeColor=primary?Color.White:Ink};b.FlatAppearance.BorderColor=Color.FromArgb(210,222,212);Controls.Add(b);return b;}
 void OpenUrl(string url){try{Process.Start(new ProcessStartInfo(url){UseShellExecute=true});}catch(Exception ex){MessageBox.Show(this,url+"\n\n"+ex.Message,"링크 열기");}}

 // ---- Claude Code 찾기 (shared/execution/connections.mjs의 후보 경로와 같은 순서) ----
 static bool Win{get{return Environment.OSVersion.Platform==PlatformID.Win32NT;}}
 static IEnumerable<Tuple<string,string[]>> Candidates(){
  string home=Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),app=Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
  string exe=Win?"claude.exe":"claude";var none=new string[0];
  string custom=Environment.GetEnvironmentVariable("SMALL_LAB_CLAUDE");if(!string.IsNullOrEmpty(custom))yield return Tuple.Create(custom,none);
  yield return Tuple.Create(Path.Combine(home,".local","bin",exe),none);
  yield return Tuple.Create(Path.Combine(home,".claude","local",exe),none);
  if(!string.IsNullOrEmpty(local))yield return Tuple.Create(Path.Combine(local,"Programs","claude",exe),none);
  foreach(var dir in (Environment.GetEnvironmentVariable("PATH")??"").Split(Path.PathSeparator).Where(d=>d.Length>0)){string p;try{p=Path.Combine(dir.Trim('"'),exe);}catch{continue;}yield return Tuple.Create(p,none);}
  string node=LibraryIndex.FindNode();
  if(node!=null)foreach(var npm in new[]{Path.Combine(app??"","npm","node_modules"),Path.Combine(home,".npm-global","lib","node_modules"),"/usr/local/lib/node_modules","/usr/lib/node_modules"}){string cli=Path.Combine(npm,"@anthropic-ai","claude-code","cli.js");yield return Tuple.Create(node,new[]{cli});}
 }
 static string Ps(string a){return "'"+a.Replace("'","''")+"'";}
 static string Quote(string a){return a.Length>0&&a.IndexOfAny(new[]{' ','"','\t'})<0?a:"\""+a.Replace("\"","\\\"")+"\"";}
 static Tuple<int,string> Run(string exe,IEnumerable<string> args,int ms){
  var psi=new ProcessStartInfo(exe,string.Join(" ",args.Select(Quote))){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8};
  using(var p=Process.Start(psi)){var o=p.StandardOutput.ReadToEndAsync();var e=p.StandardError.ReadToEndAsync();if(!p.WaitForExit(ms)){try{p.Kill();}catch{}return Tuple.Create(-1,"timeout");}p.WaitForExit();return Tuple.Create(p.ExitCode,o.Result+"\n"+e.Result);}
 }
 class Result{public string Exe,Version="";public string[] Prefix=new string[0];public Dictionary<string,object> Auth;public string Error;}
 static Result Probe(){
  foreach(var c in Candidates()){
   try{if(!File.Exists(c.Item2.Length>0?c.Item2[0]:c.Item1)||!File.Exists(c.Item1))continue;
    var v=Run(c.Item1,c.Item2.Concat(new[]{"--version"}),20000);if(v.Item1!=0||v.Item2.IndexOf("Claude Code",StringComparison.OrdinalIgnoreCase)<0)continue;
    var r=new Result{Exe=c.Item1,Prefix=c.Item2,Version=v.Item2.Trim().Split('\n')[0].Trim()};
    var a=Run(c.Item1,c.Item2.Concat(new[]{"auth","status"}),20000);
    try{string t=a.Item2;int i=t.IndexOf('{'),j=t.LastIndexOf('}');r.Auth=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(t.Substring(i,j-i+1));}catch{r.Error=a.Item2.Trim();}
    return r;}catch{}
  }
  return null;
 }
 static string S(Dictionary<string,object> d,string k){object v;return d!=null&&d.TryGetValue(k,out v)&&v!=null?v.ToString():"";}

 void SetBusy(bool b){Busy=b;foreach(var x in new[]{Login,ConsoleLogin,Logout,Refresh,Install})x.Enabled=!b;}
 // 상태마다 지금 누를 수 있는 버튼만 보여 준다(누를 수 없는 버튼을 회색으로 늘어놓지 않는다).
 void Arrange(string state){
  foreach(var b in new[]{Install,Guide,Login,ConsoleLogin,Logout,Usage,OpenModes,Refresh})b.Visible=false;Guide.SetBounds(20,272,275,32);
  if(state=="missing"){Install.Visible=Guide.Visible=Refresh.Visible=true;Refresh.SetBounds(310,272,275,32);
   Foot.Text="'Claude Code 설치하기'를 누르면 파란 PowerShell 창에서 Anthropic 공식 설치 명령이 실행됩니다(관리자 권한 불필요). 설치가 끝난 뒤 그 창을 닫으면 여기서 자동으로 확인합니다.";}
  else if(state=="login"){Login.Text="Claude 구독으로 로그인";Login.BackColor=Green;Login.ForeColor=Color.White;Login.Visible=ConsoleLogin.Visible=Refresh.Visible=true;Refresh.SetBounds(20,268,275,32);
   Foot.Text="로그인을 누르면 파란 PowerShell 창이 열리고 할 일이 1·2·3 순서로 나옵니다. 그 창이 시키는 대로만 하면 됩니다.";}
  else if(state=="ok"){Login.Text="다른 Claude 계정으로 로그인";Login.BackColor=Color.FromArgb(237,242,235);Login.ForeColor=Ink;Login.Visible=Logout.Visible=Usage.Visible=OpenModes.Visible=Refresh.Visible=true;Refresh.SetBounds(20,310,275,32);
   Foot.Text="연결됐습니다. '담당자 AI를 Claude로 바꾸기'에서 담당자별 모델(Haiku·Sonnet·Opus)을 고를 수 있습니다.";Foot.Top=352;}
  else if(state=="busy"){Refresh.Visible=Guide.Visible=true;Refresh.SetBounds(20,222,275,32);Guide.SetBounds(310,222,275,32);Foot.Text="";}
  else{Refresh.Visible=true;Refresh.SetBounds(20,222,275,32);Foot.Text="";}
  Gauge.Visible=state=="ok";Foot.Visible=state!="ok";if(state=="ok"){Gauge.Load(root);}
 }
 void StartInstall(){
  if(!Win){OpenUrl("https://code.claude.com/docs/en/setup");return;}
  if(InstallProcess!=null&&!InstallProcess.HasExited){MessageBox.Show(this,"설치 창이 이미 열려 있습니다.","Claude 계정 연결");return;}
  if(MessageBox.Show(this,"파란 PowerShell 창을 열어 Anthropic 공식 설치 명령을 실행합니다.\n\n  irm https://claude.ai/install.ps1 | iex\n\n설치는 몇 분 걸릴 수 있고, 그동안 화면에 진행 표시가 없어도 정상입니다.\n설치가 끝나면 PowerShell 창이 안내하는 대로 창을 닫아 주세요. 계속할까요?","Claude Code 설치",MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return;
  try{string script="$Host.UI.RawUI.WindowTitle='Claude Code 설치'; Write-Host 'Claude Code를 설치하고 있습니다. 몇 분 걸릴 수 있어요. 창을 닫지 말고 기다려 주세요...' -ForegroundColor Cyan; irm https://claude.ai/install.ps1 | iex; Write-Host ''; Write-Host '설치가 끝났습니다.' -ForegroundColor Green; Write-Host '이제 이 창을 닫아 주세요. (아무 키나 누르면 닫힙니다)' -ForegroundColor Green; Write-Host '창을 닫으면 Small Lab이 설치를 자동으로 확인합니다. 바뀌지 않으면 Small Lab에서 [상태 다시 확인]을 누르세요.'; [void][Console]::ReadKey($true)";
   InstallProcess=Process.Start(new ProcessStartInfo("powershell.exe","-NoProfile -ExecutionPolicy Bypass -Command \""+script.Replace("\"","\\\"")+"\""){UseShellExecute=true});
   Status.Text="설치 중…";Status.ForeColor=Ink;Detail.Text="파란 PowerShell 창에서 설치가 진행되고 있습니다. 진행 표시가 없어도 기다려 주세요.\n설치가 끝난 뒤 그 창을 닫으면 여기서 자동으로 확인합니다. 화면이 바뀌지 않으면 '상태 다시 확인'을 눌러 주세요.";Arrange("busy");Watch.Start();}
  catch(Exception ex){MessageBox.Show(this,"설치 창을 열지 못했습니다.\n"+ex.Message,"Claude Code 설치");}
 }
 public void Check(){
  if(Busy)return;SetBusy(true);Status.Text="확인 중…";Status.ForeColor=Ink;Detail.Text="Claude Code 설치와 로그인 상태를 확인하고 있습니다.";
  Task.Run(()=>Probe()).ContinueWith(t=>{if(IsDisposed)return;BeginInvoke((Action)(()=>Show(t.Exception==null?t.Result:null)));});
 }
 void Show(Result r){
  SetBusy(false);
  if(r==null){Exe=null;Status.Text="Claude Code가 설치되어 있지 않습니다";Status.ForeColor=Color.FromArgb(151,113,59);
   Detail.Text="Claude 연결에는 Claude Code(설치 무료)가 필요합니다.\n아래 'Claude Code 설치하기'를 누르면 설치 창이 열립니다.";
   Arrange("missing");return;}
  Exe=r.Exe;Prefix=r.Prefix;
  string method=S(r.Auth,"authMethod");bool ok=r.Auth!=null&&(S(r.Auth,"loggedIn").ToLower()=="true"||(method.Length>0&&method!="none"));
  var lines=new List<string>{"Claude Code "+r.Version.Replace("(Claude Code)","").Trim()+"  ·  "+(Prefix.Length>0?Prefix[0]:Exe)};
  if(ok){Status.Text="연결됨 — 담당자가 Claude를 사용할 수 있습니다";Status.ForeColor=Green;
   string email=S(r.Auth,"email");if(email.Length==0)email=S(r.Auth,"emailAddress");string plan=S(r.Auth,"subscriptionType");string org=S(r.Auth,"orgName");if(org.Length==0)org=S(r.Auth,"organizationName");
   lines.Add("로그인 방식: "+MethodLabel(method)+(plan.Length>0?"  ·  플랜: "+plan:""));if(email.Length>0||org.Length>0)lines.Add("계정: "+email+(org.Length>0?(email.Length>0?"  ·  ":"")+org:""));
}
  else{Status.Text="로그인 필요";Status.ForeColor=Color.FromArgb(151,113,59);lines.Add(r.Error!=null?"로그인 상태를 읽지 못했습니다: "+r.Error.Split('\n')[0]:"아직 Claude에 로그인하지 않았습니다. 'Claude 구독으로 로그인'을 누르세요.");}
  Detail.Text=string.Join("\n",lines);Arrange(ok?"ok":"login");
 }
 static string MethodLabel(string m){switch(m){case "claude.ai":case "claudeai":case "oauth_token":return "Claude 구독 ("+m+")";case "console":case "api_key":case "apiKey":return "API 콘솔 / 종량제 ("+m+")";default:return m.Length>0?m:"알 수 없음";}}

 void StartLogin(string mode){
  if(Exe==null){Check();return;}if(LoginProcess!=null&&!LoginProcess.HasExited){MessageBox.Show(this,"로그인 창이 이미 열려 있습니다.","Claude 계정 연결");return;}
  try{
   string call="& "+Ps(Exe)+" "+string.Join(" ",Prefix.Concat(new[]{"auth","login",mode}).Select(Ps));
   if(!Win){LoginProcess=Process.Start(new ProcessStartInfo(Exe,string.Join(" ",Prefix.Concat(new[]{"auth","login",mode}).Select(Quote))){UseShellExecute=false});}
   else{string script="$Host.UI.RawUI.WindowTitle='Claude 로그인'; Write-Host '=== Claude 로그인 ===' -ForegroundColor Cyan; Write-Host '1. 잠시 뒤 브라우저에 Claude 로그인 페이지가 열립니다.'; Write-Host '   열리지 않으면 아래에 나오는 https:// 로 시작하는 링크를 Ctrl 키를 누른 채 클릭하세요.'; Write-Host '2. 브라우저에서 Claude 계정으로 로그인하고 [승인]을 누르세요.'; Write-Host '3. 브라우저에 코드가 보이고 이 창이 코드를 물으면, 코드를 복사해 이 창에 붙여 넣고 Enter를 누르세요.'; Write-Host ''; "+call+"; Write-Host ''; Write-Host '로그인이 끝났습니다. 이 창을 닫아 주세요. (아무 키나 누르면 닫힙니다)' -ForegroundColor Green; Write-Host '창을 닫으면 Small Lab이 로그인을 자동으로 확인합니다.'; [void][Console]::ReadKey($true)";
    LoginProcess=Process.Start(new ProcessStartInfo("powershell.exe","-NoProfile -ExecutionPolicy Bypass -Command \""+script.Replace("\"","\\\"")+"\""){UseShellExecute=true});}
   Status.Text="로그인 진행 중…";Status.ForeColor=Ink;Detail.Text="파란 PowerShell 창이 열렸습니다. 그 창에 나오는 1 → 2 → 3 순서대로만 하시면 됩니다.\n로그인을 마치고 그 창을 닫으면 여기서 자동으로 확인합니다. 바뀌지 않으면 '상태 다시 확인'을 눌러 주세요.";Arrange("busy");Watch.Start();}
  catch(Exception ex){MessageBox.Show(this,"로그인 창을 열지 못했습니다.\n"+ex.Message,"Claude 계정 연결");}
 }
 void DoLogout(){
  if(Exe==null)return;if(MessageBox.Show(this,"이 PC의 Claude Code에서 로그아웃합니다.\n(Claude Code를 쓰는 다른 프로그램도 함께 로그아웃됩니다.)","Claude 로그아웃",MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return;
  SetBusy(true);Status.Text="로그아웃 중…";string exe=Exe;var pre=Prefix;
  Task.Run(()=>Run(exe,pre.Concat(new[]{"auth","logout"}),30000)).ContinueWith(t=>{if(IsDisposed)return;BeginInvoke((Action)(()=>{SetBusy(false);Check();}));});
 }
}
}
