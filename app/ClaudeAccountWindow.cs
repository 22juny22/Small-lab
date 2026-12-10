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
 Label Status,Detail;Button Login,ConsoleLogin,Logout,Refresh,Install,Usage,OpenModes;
 string Exe;string[] Prefix=new string[0];bool Busy;Process LoginProcess;Timer Watch;
 static readonly Color Ink=Color.FromArgb(38,52,47),Green=Color.FromArgb(46,111,90),Soft=Color.FromArgb(122,135,127);

 public ClaudeAccountWindow(string root){
  this.root=root;Text="Claude 계정 연결";Width=620;Height=430;StartPosition=FormStartPosition.CenterParent;FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=false;MinimizeBox=false;BackColor=Color.FromArgb(250,251,248);Font=new Font("Malgun Gothic",9);
  Add(new Label{Text="Claude 계정 연결",Left=20,Top=16,Width=560,Height=28,Font=new Font("Malgun Gothic",13,FontStyle.Bold),ForeColor=Ink});
  Add(new Label{Text="Claude Pro·Max 구독 계정으로 로그인하면 API 키 없이 담당자들이 Claude를 사용합니다.\n로그인은 Claude Code가 브라우저에서 처리하며, Small Lab은 비밀번호나 토큰을 보거나 저장하지 않습니다.",Left=20,Top=48,Width=570,Height=40,ForeColor=Soft});
  var box=new Panel{Left=20,Top=96,Width=565,Height=112,BackColor=Color.White,BorderStyle=BorderStyle.FixedSingle};Controls.Add(box);
  Status=new Label{Left=14,Top=10,Width=535,Height=26,Font=new Font("Malgun Gothic",11,FontStyle.Bold),ForeColor=Ink,Text="확인 중…"};box.Controls.Add(Status);
  Detail=new Label{Left=14,Top=40,Width=535,Height=66,ForeColor=Soft};box.Controls.Add(Detail);
  Login=Btn("Claude 구독으로 로그인",20,222,275,36,true);Login.Click+=(s,e)=>StartLogin("--claudeai");
  ConsoleLogin=Btn("API 콘솔 계정으로 로그인 (종량제)",310,222,275,36,false);ConsoleLogin.Click+=(s,e)=>StartLogin("--console");
  Refresh=Btn("상태 다시 확인",20,268,180,32,false);Refresh.Click+=(s,e)=>Check();
  Logout=Btn("로그아웃",215,268,180,32,false);Logout.Click+=(s,e)=>DoLogout();
  Usage=Btn("Claude 사용량 보기",410,268,175,32,false);Usage.Click+=(s,e)=>OpenUrl("https://claude.ai/settings/usage");
  Install=Btn("Claude Code 설치 안내",20,310,275,32,false);Install.Click+=(s,e)=>OpenUrl("https://docs.claude.com/en/docs/claude-code/setup");
  OpenModes=Btn("담당자 AI를 Claude로 바꾸기…",310,310,275,32,false);OpenModes.Click+=(s,e)=>{var o=Owner;Close();var w=new ExecutionWindow(root,"modes");if(o!=null)w.Show(o);else w.Show();};
  Add(new Label{Text="로그인을 누르면 검은 창이 열리고 브라우저에 Claude 로그인 페이지가 뜹니다. 로그인을 마친 뒤 검은 창에서 아무 키나 누르면(또는 창을 닫으면) 이 창이 상태를 다시 확인합니다.",Left=20,Top=352,Width=570,Height=34,ForeColor=Soft,Font=new Font("Malgun Gothic",8)});
  Watch=new Timer{Interval=1500};Watch.Tick+=(s,e)=>{if(LoginProcess!=null&&LoginProcess.HasExited){LoginProcess=null;Watch.Stop();Check();}};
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

 void SetBusy(bool b){Busy=b;foreach(var x in new[]{Login,ConsoleLogin,Logout,Refresh})x.Enabled=!b;}
 public void Check(){
  if(Busy)return;SetBusy(true);Status.Text="확인 중…";Status.ForeColor=Ink;Detail.Text="Claude Code 설치와 로그인 상태를 확인하고 있습니다.";
  Task.Run(()=>Probe()).ContinueWith(t=>{if(IsDisposed)return;BeginInvoke((Action)(()=>Show(t.Exception==null?t.Result:null)));});
 }
 void Show(Result r){
  SetBusy(false);
  if(r==null){Exe=null;Status.Text="Claude Code가 설치되어 있지 않습니다";Status.ForeColor=Color.FromArgb(151,113,59);
   Detail.Text="Claude 연결에는 Claude Code(무료 설치)가 필요합니다. 아래 '설치 안내'를 따라 설치한 뒤 '상태 다시 확인'을 누르세요.\n(Windows: PowerShell에서  irm https://claude.ai/install.ps1 | iex )";
   Login.Enabled=ConsoleLogin.Enabled=Logout.Enabled=false;OpenModes.Enabled=false;return;}
  Exe=r.Exe;Prefix=r.Prefix;
  string method=S(r.Auth,"authMethod");bool ok=r.Auth!=null&&(S(r.Auth,"loggedIn").ToLower()=="true"||(method.Length>0&&method!="none"));
  var lines=new List<string>{"Claude Code "+r.Version.Replace("(Claude Code)","").Trim()+"  ·  "+(Prefix.Length>0?Prefix[0]:Exe)};
  if(ok){Status.Text="연결됨 — 담당자가 Claude를 사용할 수 있습니다";Status.ForeColor=Green;
   string email=S(r.Auth,"email");if(email.Length==0)email=S(r.Auth,"emailAddress");string plan=S(r.Auth,"subscriptionType");string org=S(r.Auth,"orgName");if(org.Length==0)org=S(r.Auth,"organizationName");
   lines.Add("로그인 방식: "+MethodLabel(method)+(plan.Length>0?"  ·  플랜: "+plan:""));if(email.Length>0||org.Length>0)lines.Add("계정: "+email+(org.Length>0?(email.Length>0?"  ·  ":"")+org:""));
   Login.Text="다른 Claude 계정으로 로그인";}
  else{Status.Text="로그인 필요";Status.ForeColor=Color.FromArgb(151,113,59);lines.Add(r.Error!=null?"로그인 상태를 읽지 못했습니다: "+r.Error.Split('\n')[0]:"아직 Claude에 로그인하지 않았습니다. 'Claude 구독으로 로그인'을 누르세요.");Login.Text="Claude 구독으로 로그인";}
  Detail.Text=string.Join("\n",lines);Logout.Enabled=ok;OpenModes.Enabled=ok;
 }
 static string MethodLabel(string m){switch(m){case "claude.ai":case "claudeai":case "oauth_token":return "Claude 구독 ("+m+")";case "console":case "api_key":case "apiKey":return "API 콘솔 / 종량제 ("+m+")";default:return m.Length>0?m:"알 수 없음";}}

 void StartLogin(string mode){
  if(Exe==null){Check();return;}if(LoginProcess!=null&&!LoginProcess.HasExited){MessageBox.Show(this,"로그인 창이 이미 열려 있습니다.","Claude 계정 연결");return;}
  try{var args=Prefix.Concat(new[]{"auth","login",mode}).Select(Quote);
   // 콘솔 창을 보이게 띄워 Claude Code가 브라우저 로그인과 안내를 직접 처리하도록 한다.
   var psi=Win?new ProcessStartInfo("cmd.exe","/c \"\""+Exe+"\" "+string.Join(" ",args)+" & echo. & echo 로그인 창을 닫아도 됩니다. & pause\""){UseShellExecute=true}:new ProcessStartInfo(Exe,string.Join(" ",args)){UseShellExecute=false};
   LoginProcess=Process.Start(psi);Status.Text="로그인 진행 중…";Status.ForeColor=Ink;Detail.Text="열린 검은 창과 브라우저에서 Claude 로그인을 마쳐 주세요.\n끝나면 이 창이 자동으로 상태를 다시 확인합니다.";Watch.Start();}
  catch(Exception ex){MessageBox.Show(this,"로그인 창을 열지 못했습니다.\n"+ex.Message,"Claude 계정 연결");}
 }
 void DoLogout(){
  if(Exe==null)return;if(MessageBox.Show(this,"이 PC의 Claude Code에서 로그아웃합니다.\n(Claude Code를 쓰는 다른 프로그램도 함께 로그아웃됩니다.)","Claude 로그아웃",MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return;
  SetBusy(true);Status.Text="로그아웃 중…";string exe=Exe;var pre=Prefix;
  Task.Run(()=>Run(exe,pre.Concat(new[]{"auth","logout"}),30000)).ContinueWith(t=>{if(IsDisposed)return;BeginInvoke((Action)(()=>{SetBusy(false);Check();}));});
 }
}
}
