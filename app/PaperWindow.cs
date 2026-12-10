using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Drawing;
using System.Diagnostics;
using System.Collections;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Web.Script.Serialization;

namespace SmallLab {
// 논문 자동 읽기를 EXE 안에서 켜고 끄고, AI·모델을 고르고, 현황을 본다. 실제 처리는 EXE가 켜져 있는 동안
// 백그라운드 node 프로세스(shared/paper-scheduler/cli.mjs run)가 맡는다. 웹 페이지(로컬 주소)는 필요 없다.
public class PaperWindow : Form {
 readonly string Root;readonly JavaScriptSerializer Json=new JavaScriptSerializer{MaxJsonLength=32000000};
 Button Toggle,SaveModel,Reload,OpenInput,OpenOutput;ComboBox Env,Model,Effort;Label Note,Using,StatusL,Current,ProgressL,Next,InputL,OutputL,Ready,Counts;ListView History;Timer Clock;
 bool Enabled_,Touched,Polling;List<Dictionary<string,object>> Envs=new List<Dictionary<string,object>>();Dictionary<string,object> Selection;
 static readonly Color Ink=Color.FromArgb(38,52,47),Soft=Color.FromArgb(110,124,118),Warn=Color.FromArgb(151,113,59),Green=Color.FromArgb(46,111,90);
 static readonly Dictionary<string,string> Labels=new Dictionary<string,string>{{"off","OFF"},{"idle","새 논문 대기"},{"reading","읽는 중"},{"completed","완료"},{"duplicate","이미 있는 논문"},{"held","보류 · 10분 뒤 재시도"},{"quota-paused","사용 한도 · 10분 뒤 재시도"},{"retry","재시도 대기"},{"processing","처리 중"},{"failed","형식 검사 실패"}};
 static readonly string[] Order={"claude-code","codex-cli","chatgpt-plan"};
 static string Name(string id){return id=="claude-code"?"Claude (Claude Code)":id=="codex-cli"?"GPT (Codex)":id=="chatgpt-plan"?"GPT (ChatGPT 구독)":id;}
 class Item{public string Id,Text;public Dictionary<string,object> Data;public override string ToString(){return Text;}}
 static string S(Dictionary<string,object>d,string k){object v;return d!=null&&d.TryGetValue(k,out v)&&v!=null?v.ToString():"";}
 static bool B(Dictionary<string,object>d,string k){object v;return d!=null&&d.TryGetValue(k,out v)&&v is bool&&(bool)v;}
 static IEnumerable<Dictionary<string,object>> Rows(Dictionary<string,object>d,string k){object v;if(d==null||!d.TryGetValue(k,out v)||!(v is IEnumerable))yield break;foreach(var o in (IEnumerable)v){var r=o as Dictionary<string,object>;if(r!=null)yield return r;}}

 public PaperWindow(string root){
  Root=root;Text="논문 자동 처리";Width=980;Height=760;MinimumSize=new Size(860,620);StartPosition=FormStartPosition.CenterParent;BackColor=Color.FromArgb(250,251,248);Font=new Font("Malgun Gothic",9);
  int y=14;
  Add(new Label{Text="새 논문 PDF를 넣어 두면 10분마다 한 편씩 Deep Read로 읽어 문헌팀 저장공간에 HTML로 쌓습니다.",Left=18,Top=y,Width=900,Height=20,Font=new Font("Malgun Gothic",10,FontStyle.Bold),ForeColor=Ink});y+=24;
  Add(new Label{Text="Small Lab이 켜져 있는 동안만 동작합니다. 브라우저나 로컬 주소는 필요 없습니다.",Left=18,Top=y,Width=900,Height=18,ForeColor=Soft});y+=30;
  Toggle=Btn("확인 중…",18,y,160,34,true);Toggle.Enabled=false;Toggle.Click+=(s,e)=>SetEnabled(!Enabled_);
  StatusL=Lbl("",192,y+8,400,20);StatusL.Font=new Font("Malgun Gothic",10,FontStyle.Bold);y+=48;
  var box=new GroupBox{Text="사용할 AI · 모델",Left=18,Top=y,Width=925,Height=118,Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right};Controls.Add(box);
  box.Controls.Add(new Label{Text="AI",Left=14,Top=28,Width=40,Height=18});Env=Combo(box,14,48,220);
  box.Controls.Add(new Label{Text="모델",Left=246,Top=28,Width=60,Height=18});Model=Combo(box,246,48,300);
  box.Controls.Add(new Label{Text="추론 수준",Left=558,Top=28,Width=80,Height=18});Effort=Combo(box,558,48,120);
  SaveModel=new Button{Text="이 모델로 저장",Left=690,Top=46,Width=110,Height=28,FlatStyle=FlatStyle.Flat,BackColor=Green,ForeColor=Color.White};box.Controls.Add(SaveModel);SaveModel.Click+=(s,e)=>SaveSelection();
  Reload=new Button{Text="연결 다시 확인",Left=806,Top=46,Width=105,Height=28,FlatStyle=FlatStyle.Flat,BackColor=Color.White};box.Controls.Add(Reload);Reload.Click+=(s,e)=>LoadModels();
  Note=new Label{Left=14,Top=82,Width=895,Height=30,ForeColor=Warn};box.Controls.Add(Note);
  Env.SelectedIndexChanged+=(s,e)=>{if(!Polling){Touched=true;}FillModels(null,null);};Model.SelectedIndexChanged+=(s,e)=>{if(!Polling)Touched=true;FillEffort(null);};Effort.SelectedIndexChanged+=(s,e)=>{if(!Polling)Touched=true;};
  y+=128;
  Add(new Label{Text="구독(ChatGPT·Claude)으로 연결해도 요청마다 구독 사용 한도가 줄어듭니다. 논문 한 편에 원문 구간 수만큼 + 정리 1~3번 요청합니다. 가벼운 모델(예: Haiku)을 고르면 아낄 수 있습니다.",Left=18,Top=y,Width=925,Height=34,ForeColor=Soft,Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right});y+=40;
  Using=Row("사용 중인 AI",ref y);Current=Row("현재 논문",ref y);ProgressL=Row("진행",ref y);Next=Row("다음 확인",ref y);
  InputL=Row("넣는 곳 (PDF)",ref y);OpenInput=Btn("폴더 열기",830,y-26,110,24,false);OpenInput.Anchor=AnchorStyles.Top|AnchorStyles.Right;OpenInput.Click+=(s,e)=>OpenFolder(InputL.Text);
  OutputL=Row("저장되는 곳",ref y);OpenOutput=Btn("폴더 열기",830,y-26,110,24,false);OpenOutput.Anchor=AnchorStyles.Top|AnchorStyles.Right;OpenOutput.Click+=(s,e)=>OpenFolder(OutputL.Text);
  Ready=Row("준비 상태",ref y);
  Counts=Lbl("",18,y+4,900,20);Counts.Font=new Font("Malgun Gothic",9,FontStyle.Bold);y+=28;
  History=new ListView{Left=18,Top=y,Width=925,Height=Height-y-60,View=View.Details,FullRowSelect=true,HeaderStyle=ColumnHeaderStyle.Nonclickable,Anchor=AnchorStyles.Top|AnchorStyles.Bottom|AnchorStyles.Left|AnchorStyles.Right};
  History.Columns.Add("상태",130);History.Columns.Add("논문",430);History.Columns.Add("시각",150);History.Columns.Add("사용한 토큰",190);Controls.Add(History);
  History.DoubleClick+=(s,e)=>{if(History.SelectedItems.Count==0)return;string f=History.SelectedItems[0].Tag as string;if(!string.IsNullOrEmpty(f)&&File.Exists(f))Process.Start(new ProcessStartInfo(f){UseShellExecute=true});};
  Clock=new Timer{Interval=4000};Clock.Tick+=(s,e)=>RefreshStatus();
  Shown+=(s,e)=>{RefreshStatus();LoadModels();Doctor();Clock.Start();};FormClosed+=(s,e)=>Clock.Dispose();
 }
 void Add(Control c){Controls.Add(c);}
 Label Lbl(string t,int x,int y,int w,int h){var l=new Label{Text=t,Left=x,Top=y,Width=w,Height=h,ForeColor=Ink,AutoEllipsis=true};Controls.Add(l);return l;}
 Label Row(string name,ref int y){Controls.Add(new Label{Text=name,Left=18,Top=y,Width=120,Height=20,ForeColor=Soft});var v=new Label{Left=140,Top=y,Width=680,Height=20,ForeColor=Ink,AutoEllipsis=true,Text="—",Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right};Controls.Add(v);y+=26;return v;}
 Button Btn(string t,int x,int y,int w,int h,bool primary){var b=new Button{Text=t,Left=x,Top=y,Width=w,Height=h,FlatStyle=FlatStyle.Flat,BackColor=primary?Green:Color.White,ForeColor=primary?Color.White:Ink};Controls.Add(b);return b;}
 ComboBox Combo(Control parent,int x,int y,int w){var c=new ComboBox{Left=x,Top=y,Width=w,DropDownStyle=ComboBoxStyle.DropDownList};parent.Controls.Add(c);return c;}
 void OpenFolder(string dir){if(string.IsNullOrEmpty(dir)||dir=="—")return;try{Directory.CreateDirectory(dir);Process.Start("explorer.exe","\""+dir+"\"");}catch(Exception ex){MessageBox.Show(this,ex.Message,"폴더 열기");}}

 // ---- node 명령 ----
 string Script(){return Path.Combine(Root,"shared","paper-scheduler","cli.mjs");}
 Task<string> Node(params string[] args){return Task.Run(()=>RunNode(Root,args));}
 public static string RunNode(string root,string[] args){
  string node=LibraryIndex.FindNode();if(node==null)throw new Exception("Node.js를 찾지 못했습니다. nodejs.org에서 LTS 버전을 설치하세요.");
  string script=Path.Combine(root,"shared","paper-scheduler","cli.mjs");if(!File.Exists(script))throw new Exception("논문 자동 처리 모듈이 없습니다: "+script);
  var psi=new ProcessStartInfo(node,"\""+script+"\" "+string.Join(" ",args.Select(a=>a.IndexOf(' ')>=0?"\""+a+"\"":a))){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8,WorkingDirectory=root};
  using(var p=Process.Start(psi)){var o=p.StandardOutput.ReadToEndAsync();var e=p.StandardError.ReadToEndAsync();if(!p.WaitForExit(120000)){try{p.Kill();}catch{}throw new Exception("응답 시간 초과");}p.WaitForExit();if(p.ExitCode!=0)throw new Exception(e.Result.Trim().Length>0?e.Result.Trim():"종료 코드 "+p.ExitCode);return o.Result;}
 }
 void Ui(Action a){if(IsDisposed)return;try{BeginInvoke(a);}catch(InvalidOperationException){}}

 bool statusBusy;
 void RefreshStatus(){if(statusBusy)return;statusBusy=true;Node("status").ContinueWith(t=>Ui(()=>{statusBusy=false;if(t.Exception!=null){StatusL.Text="상태를 읽지 못했습니다";StatusL.ForeColor=Warn;Note.Text=t.Exception.InnerException.Message;return;}ShowStatus(Json.Deserialize<Dictionary<string,object>>(t.Result));}));}
 void ShowStatus(Dictionary<string,object> s){
  Enabled_=B(s,"enabled");Toggle.Enabled=true;Toggle.Text=Enabled_?"자동 읽기 끄기":"자동 읽기 켜기";Toggle.BackColor=Enabled_?Color.FromArgb(160,90,60):Green;
  string st=S(s,"status");string label;if(!Labels.TryGetValue(st,out label))label=st;StatusL.Text=(Enabled_?"ON · ":"OFF · ")+(Enabled_?label:"자동 읽기 꺼짐");StatusL.ForeColor=Enabled_?Green:Soft;
  Selection=s.ContainsKey("model_selection")?s["model_selection"] as Dictionary<string,object>:null;
  Using.Text=Selection==null?"아직 고르지 않음 — 위에서 AI와 모델을 고르고 저장하세요.":Name(S(Selection,"environment"))+" › "+(S(Selection,"model").Length>0?S(Selection,"model"):"기본 모델")+(S(Selection,"reasoning_effort").Length>0?" · "+S(Selection,"reasoning_effort"):"")+(S(s,"model_selection_source")=="reader-role"?"  (Reader 담당자 설정을 따름)":"");
  Current.Text=S(s,"current").Length>0?S(s,"current"):"—";ProgressL.Text=S(s,"progress").Length>0?S(s,"progress"):"—";
  DateTime due;Next.Text=!Enabled_?"OFF":DateTime.TryParse(S(s,"next_due"),out due)?due.ToLocalTime().ToString("M월 d일 HH:mm"):"곧 확인";
  InputL.Text=S(s,"input");OutputL.Text=S(s,"output");
  if(S(s,"last_error").Length>0&&Enabled_)Note.Text="최근 오류: "+S(s,"last_error");
  var rows=Rows(s,"history").ToList();
  Counts.Text="완료 "+rows.Count(h=>S(h,"status")=="completed")+"  ·  중복 "+rows.Count(h=>S(h,"status")=="duplicate")+"  ·  보류 "+rows.Count(h=>S(h,"status")=="retry")+"  ·  실패 "+rows.Count(h=>S(h,"status")=="failed");
  long tin=0,tout=0;History.BeginUpdate();History.Items.Clear();
  foreach(var h in Enumerable.Reverse(rows)){string hs=S(h,"status"),hl;if(!Labels.TryGetValue(hs,out hl))hl=hs;var tok=h.ContainsKey("tokens")?h["tokens"] as Dictionary<string,object>:null;string tt="";if(tok!=null){long i=Convert.ToInt64(tok["input"]),o=Convert.ToInt64(tok["output"]);tin+=i;tout+=o;tt=i.ToString("N0")+" / "+o.ToString("N0")+" ("+S(tok,"calls")+"회)";}
   DateTime when;string w=DateTime.TryParse(S(h,"completed_at").Length>0?S(h,"completed_at"):S(h,"attempted_at"),out when)?when.ToLocalTime().ToString("M/d HH:mm"):"";
   History.Items.Add(new ListViewItem(new[]{hl,S(h,"title").Length>0?S(h,"title"):S(h,"file"),w,tt}){Tag=S(h,"html")});}
  History.EndUpdate();if(tin+tout>0)Counts.Text+="  ·  누적 토큰 입력 "+tin.ToString("N0")+" / 출력 "+tout.ToString("N0");
  if(!Touched&&Envs.Count>0)FillEnvs();
 }
 void SetEnabled(bool on){
  if(on&&Selection==null){MessageBox.Show(this,"먼저 사용할 AI와 모델을 고르고 '이 모델로 저장'을 눌러 주세요.","논문 자동 처리");return;}
  Toggle.Enabled=false;Node("enable","--value",on?"on":"off").ContinueWith(t=>Ui(()=>{if(t.Exception!=null)Note.Text=t.Exception.InnerException.Message;else ShowStatus(Json.Deserialize<Dictionary<string,object>>(t.Result));}));
 }
 void LoadModels(){Note.Text="설치된 AI와 로그인 상태를 확인하는 중…";Reload.Enabled=false;
  Node("models").ContinueWith(t=>Ui(()=>{Reload.Enabled=true;if(t.Exception!=null){Note.Text="AI 목록을 불러오지 못했습니다: "+t.Exception.InnerException.Message;return;}
   Envs=Rows(Json.Deserialize<Dictionary<string,object>>(t.Result),"environments").OrderBy(e=>{int k=Array.IndexOf(Order,S(e,"id"));return k<0?9:k;}).ToList();Touched=false;FillEnvs();}));}
 void FillEnvs(){Polling=true;Env.Items.Clear();foreach(var e in Envs)Env.Items.Add(new Item{Id=S(e,"id"),Text=(B(e,"available")?"":"[미연결] ")+Name(S(e,"id")),Data=e});
  string want=Selection!=null?S(Selection,"environment"):"";int idx=0;for(int i=0;i<Env.Items.Count;i++)if(((Item)Env.Items[i]).Id==want)idx=i;if(Env.Items.Count>0)Env.SelectedIndex=idx;
  FillModels(Selection!=null?S(Selection,"model"):null,Selection!=null?S(Selection,"reasoning_effort"):null);Polling=false;}
 void FillModels(string want,string effort){var env=Env.SelectedItem as Item;bool was=Polling;Polling=true;Model.Items.Clear();
  if(env!=null){foreach(var m in Rows(env.Data,"models"))Model.Items.Add(new Item{Id=S(m,"id"),Text=S(m,"label").Length>0?S(m,"label"):(S(m,"id").Length>0?S(m,"id"):"기본 모델"),Data=m});Note.Text=B(env.Data,"available")?"":S(env.Data,"message");}
  if(Model.Items.Count==0)Model.Items.Add(new Item{Id="",Text="(로그인하면 모델 목록이 나타납니다)"});
  int idx=0;if(want!=null)for(int i=0;i<Model.Items.Count;i++)if(((Item)Model.Items[i]).Id==want)idx=i;Model.SelectedIndex=idx;FillEffort(effort);Polling=was;}
 void FillEffort(string want){var m=Model.SelectedItem as Item;bool was=Polling;Polling=true;Effort.Items.Clear();Effort.Items.Add(new Item{Id="",Text="기본값"});if(m!=null&&m.Data!=null)foreach(var x in Rows(m.Data,"reasoning_efforts"))Effort.Items.Add(new Item{Id=S(x,"id"),Text=S(x,"label")});
  int idx=0;if(!string.IsNullOrEmpty(want))for(int i=0;i<Effort.Items.Count;i++)if(((Item)Effort.Items[i]).Id==want)idx=i;Effort.SelectedIndex=idx;Polling=was;}
 void SaveSelection(){var e=Env.SelectedItem as Item;var m=Model.SelectedItem as Item;var f=Effort.SelectedItem as Item;if(e==null)return;
  try{string dir=Path.Combine(Root,".small-lab-runs","paper-scheduler");Directory.CreateDirectory(dir);string file=Path.Combine(dir,"model-request.json");
   File.WriteAllText(file,Json.Serialize(new Dictionary<string,object>{{"environment",e.Id},{"model",m==null?"":m.Id},{"reasoning_effort",f==null?"":f.Id}}),new UTF8Encoding(false));
   SaveModel.Enabled=false;Node("set-model","--input",file).ContinueWith(t=>Ui(()=>{SaveModel.Enabled=true;try{File.Delete(file);}catch{}if(t.Exception!=null){Note.Text=t.Exception.InnerException.Message;return;}Touched=false;ShowStatus(Json.Deserialize<Dictionary<string,object>>(t.Result));Note.Text=B(e.Data,"available")?"저장했습니다. 다음 요청부터 이 모델을 씁니다.":"저장했지만 아직 연결되지 않은 AI입니다: "+S(e.Data,"message");}));}
  catch(Exception ex){Note.Text=ex.Message;}}
 void Doctor(){Node("doctor").ContinueWith(t=>Ui(()=>{if(t.Exception!=null){Ready.Text=t.Exception.InnerException.Message;Ready.ForeColor=Warn;return;}var d=Json.Deserialize<Dictionary<string,object>>(t.Result);
  if(S(d,"python").Length==0){Ready.Text="Python이 없습니다. PDF를 읽으려면 python.org에서 Python을 설치한 뒤 명령창에서  pip install pypdf  를 실행하세요.";Ready.ForeColor=Warn;}
  else if(!B(d,"pypdf")){Ready.Text="Python은 있지만 PDF 도구가 없습니다. 명령창에서  pip install pypdf  를 실행하세요.";Ready.ForeColor=Warn;}
  else{Ready.Text="준비됨 · Node.js, Python, pypdf 확인";Ready.ForeColor=Green;}}));}

 // EXE가 켜져 있는 동안 자동 읽기를 돌리는 백그라운드 프로세스. OFF면 요청을 보내지 않는다.
 public static Process StartRunner(string root){
  try{string node=LibraryIndex.FindNode();string script=Path.Combine(root,"shared","paper-scheduler","cli.mjs");if(node==null||!File.Exists(script))return null;
   var psi=new ProcessStartInfo(node,"\""+script+"\" run --parent-pid "+Process.GetCurrentProcess().Id){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,WorkingDirectory=root,RedirectStandardOutput=true,RedirectStandardError=true};
   var p=Process.Start(psi);p.OutputDataReceived+=(s,e)=>{};p.ErrorDataReceived+=(s,e)=>{};p.BeginOutputReadLine();p.BeginErrorReadLine();return p;}catch{return null;}
 }
}
}
