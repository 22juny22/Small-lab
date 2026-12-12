using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Web.Script.Serialization;

namespace SmallLab {
// 오피스 아래 공통 채팅창. 보낸 글은 총괄자에게 업무 지시로 전달되고, 총괄자가 필요한 팀에 나눠 맡긴다.
// 실제 실행은 업무 실행 창과 같은 backend(shared/execution)를 쓰며, 담당자별 AI·모델은 직원별 실행 모드 설정을 따른다.
public class ChatBar : Panel {
 readonly Func<string> Root;readonly RichTextBox Log;readonly TextBox Input;readonly Button Send,Details,Fold;
 TableLayoutPanel Grid;FlowLayoutPanel Chips;Button Attach;readonly List<string> Pending=new List<string>();[System.Runtime.InteropServices.DllImport("user32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h,int msg,IntPtr w,string l);
 Button Stop;ExecutionWindow Current;bool Busy,Expanded=true;string LastProgress="",LastHtml="",LastPptx="",LastStoryboard="",PendingPlan="";Button OpenPpt,OpenStory,Approve;Panel head;Action LayoutHead=()=>{};
 static readonly Color Ink=Color.FromArgb(38,52,47),Soft=Color.FromArgb(122,135,127),Green=Color.FromArgb(46,111,90),Boss=Color.FromArgb(151,113,59);
 const int OpenHeight=232,ClosedHeight=108;

 public ChatBar(Func<string> root){
  Root=root;Dock=DockStyle.Bottom;Height=OpenHeight;BackColor=Color.FromArgb(244,247,243);Padding=new Padding(12,6,12,8);
  head=new Panel{Dock=DockStyle.Top,Height=34};
  head.Controls.Add(new Label{Text="총괄자에게 지시",Left=0,Top=5,Width=120,Height=20,Font=new Font("Malgun Gothic",9.5f,FontStyle.Bold),ForeColor=Ink});
  var hint=new Label{Text="입력하면 총괄자가 필요한 팀에 나눠 맡깁니다. 담당자별 AI는 AI 연결 › 직원별 AI · 모델 고르기 설정을 따릅니다.",Left=122,Top=6,Width=640,Height=18,ForeColor=Soft,AutoEllipsis=true};head.Controls.Add(hint);
  Fold=new Button{Text="접기",Width=70,Height=28,Top=2,ForeColor=Ink,Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,BackColor=Color.White};Fold.Click+=(s,e)=>SetExpanded(!Expanded);
  Details=new Button{Text="실행 창 열기",Width=110,Height=28,Top=2,ForeColor=Ink,Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,BackColor=Color.White,Enabled=false};Details.Click+=(s,e)=>OpenDetails();
  Stop=new Button{Text="멈추기",Width=70,Height=28,Top=2,ForeColor=Color.White,BackColor=Color.FromArgb(180,67,47),Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,Visible=false};Stop.Click+=(s,e)=>{if(Current!=null&&!Current.IsDisposed&&Current.RequestStop()){Stop.Enabled=false;Say("총괄자","작업을 멈추라고 전했습니다. 진행 중인 요청을 정리하고, 지금까지 만든 결과물은 남겨 둘게요.",Soft);}};
  OpenPpt=new Button{Text="PPT 열기",Width=90,Height=28,Top=2,ForeColor=Color.White,BackColor=Green,Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,Visible=false};OpenPpt.Click+=(s,e)=>{try{if(File.Exists(LastPptx))System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(LastPptx){UseShellExecute=true});}catch(Exception ex){Say("총괄자","PPT 파일을 열지 못했습니다: "+ex.Message,Soft);}};
  // 콘티(PPT Planner) 미리보기: 열어 보고, 승인하면 PPT를 만든다. 승인 전에 보낸 채팅은 같은 콘티의 수정 요청이 된다.
  OpenStory=new Button{Text="콘티 열기",Width=86,Height=28,Top=2,Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,Visible=false};OpenStory.Click+=(s,e)=>{try{if(File.Exists(LastStoryboard))System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(LastStoryboard){UseShellExecute=true});}catch(Exception ex){Say("총괄자","콘티를 열지 못했습니다: "+ex.Message,Soft);}};
  Approve=new Button{Text="승인하고 PPT 만들기",Width=150,Height=28,Top=2,ForeColor=Color.White,BackColor=Boss,Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,Visible=false};Approve.Click+=(s,e)=>{if(Busy||!File.Exists(PendingPlan))return;string plan=PendingPlan;PendingPlan="";Approve.Visible=false;LayoutHead();Say("나","콘티 승인: PPT 만들기",Ink);Start("콘티 승인: PPT 만들기 ("+Path.GetFileName(Path.GetDirectoryName(plan))+")",new Dictionary<string,object>{{"approved_deck_plan",plan}});};
  head.Controls.Add(Fold);head.Controls.Add(Details);head.Controls.Add(OpenPpt);head.Controls.Add(OpenStory);head.Controls.Add(Approve);head.Controls.Add(Stop);LayoutHead=()=>{Fold.Left=head.Width-Fold.Width;Details.Left=Fold.Left-Details.Width-6;int right=Details.Left;foreach(var b in new[]{Stop,OpenPpt,OpenStory,Approve})if(b.Visible){b.Left=right-b.Width-6;right=b.Left;}hint.Width=Math.Max(50,right-hint.Left-10);};head.Resize+=(s,e)=>LayoutHead();Fold.BringToFront();Details.BringToFront();OpenPpt.BringToFront();OpenStory.BringToFront();Approve.BringToFront();Stop.BringToFront();
  // 입력칸이 화면 배율과 상관없이 항상 보이도록 표 레이아웃으로 고정한다: 머리줄 / 대화 기록 / 입력줄.
  var row=new Panel{Dock=DockStyle.Fill,Margin=new Padding(0),Padding=new Padding(0,6,0,0)};
  Send=new Button{Text="보내기",Dock=DockStyle.Right,Width=96,FlatStyle=FlatStyle.Flat,BackColor=Green,ForeColor=Color.White};Send.Click+=(s,e)=>Submit();
  Input=new TextBox{Dock=DockStyle.Fill,Multiline=true,AcceptsReturn=true,WordWrap=true,ScrollBars=ScrollBars.Vertical,Font=new Font("Malgun Gothic",10.5f),BorderStyle=BorderStyle.FixedSingle};
  Input.KeyDown+=(s,e)=>{if(e.KeyCode==Keys.Enter&&!e.Shift){e.SuppressKeyPress=true;Submit();}};
  // 여러 줄 입력칸은 Windows 기본 안내 문구를 쓸 수 없어서, 비어 있을 때만 보이는 회색 안내를 겹쳐 둔다.
  var cue=new Label{Text="여기에 지시를 입력하고 Enter (줄바꿈은 Shift+Enter)",AutoSize=true,ForeColor=Color.FromArgb(150,160,155),BackColor=Color.White,Font=new Font("Malgun Gothic",10f),Left=6,Top=6,Cursor=Cursors.IBeam};cue.Click+=(s,e)=>Input.Focus();Input.Controls.Add(cue);Input.TextChanged+=(s,e)=>cue.Visible=Input.TextLength==0;
  Attach=new Button{Text="첨부",Dock=DockStyle.Left,Width=64,FlatStyle=FlatStyle.Flat,BackColor=Color.White,ForeColor=Ink};Attach.Click+=(s,e)=>PickFiles();new ToolTip().SetToolTip(Attach,"파일 첨부 (PDF·Word·PPT·엑셀·텍스트·이미지). 채팅창에 끌어다 놓아도 됩니다.");
  row.Controls.Add(Input);row.Controls.Add(new Panel{Dock=DockStyle.Left,Width=8});row.Controls.Add(Attach);row.Controls.Add(new Panel{Dock=DockStyle.Right,Width=8});row.Controls.Add(Send);
  Chips=new FlowLayoutPanel{Dock=DockStyle.Fill,WrapContents=false,AutoScroll=true,Margin=new Padding(0),Padding=new Padding(0,3,0,0)};
  Log=new RichTextBox{Dock=DockStyle.Fill,ReadOnly=true,BorderStyle=BorderStyle.None,BackColor=Color.FromArgb(250,251,248),Font=new Font("Malgun Gothic",9.5f),DetectUrls=false,Margin=new Padding(0),Cursor=Cursors.IBeam};
  Log.Click+=(s,e)=>{if(Log.SelectionLength==0)Input.Focus();};
  head.Dock=DockStyle.Fill;head.Margin=new Padding(0);
  Grid=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=4,Margin=new Padding(0),Padding=new Padding(0)};
  Grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
  Grid.RowStyles.Add(new RowStyle(SizeType.Absolute,34));Grid.RowStyles.Add(new RowStyle(SizeType.Percent,100));Grid.RowStyles.Add(new RowStyle(SizeType.Absolute,0));Grid.RowStyles.Add(new RowStyle(SizeType.Absolute,58));
  Grid.Controls.Add(head,0,0);Grid.Controls.Add(Log,0,1);Grid.Controls.Add(Chips,0,2);Grid.Controls.Add(row,0,3);Controls.Add(Grid);
  // 파일을 채팅창 어디에 끌어다 놓아도 첨부된다.
  foreach(Control c in new Control[]{this,Log,Input,Chips,head}){c.AllowDrop=true;c.DragEnter+=(s,e)=>{if(e.Data.GetDataPresent(DataFormats.FileDrop))e.Effect=DragDropEffects.Copy;};c.DragDrop+=(s,e)=>{var files=e.Data.GetData(DataFormats.FileDrop) as string[];if(files!=null)AddFiles(files);};}
  Say("총괄자","무엇을 맡길까요? 아래 입력칸에 적고 Enter를 누르세요(줄바꿈은 Shift+Enter). 예) \"이 실험 데이터로 그림 2장과 발표 3장 만들어 줘\"",Boss);
 }
 void SetExpanded(bool v){Expanded=v;Log.Visible=v;BeginInvoke((Action)RenderChips);Grid.RowStyles[1]=v?new RowStyle(SizeType.Percent,100):new RowStyle(SizeType.Absolute,0);Height=v?OpenHeight:ClosedHeight;Fold.Text=v?"접기":"펼치기";}
 void Say(string who,string text,Color color){
  Log.SelectionStart=Log.TextLength;Log.SelectionLength=0;
  if(Log.TextLength>0)Log.AppendText("\n");
  Log.SelectionFont=new Font(Log.Font,FontStyle.Bold);Log.SelectionColor=color;Log.AppendText(who+"  ");
  Log.SelectionFont=Log.Font;Log.SelectionColor=Ink;Log.AppendText(text);
  Log.SelectionStart=Log.TextLength;Log.ScrollToCaret();
 }
 void PickFiles(){using(var d=new OpenFileDialog{Multiselect=true,Title="첨부할 파일 고르기",Filter="지원 파일|*.pdf;*.docx;*.pptx;*.xlsx;*.txt;*.md;*.csv;*.tsv;*.json;*.png;*.jpg;*.jpeg;*.gif;*.bmp;*.tif;*.tiff|모든 파일|*.*"}){if(d.ShowDialog(FindForm())==DialogResult.OK)AddFiles(d.FileNames);}}
 void AddFiles(IEnumerable<string> paths){
  foreach(var p in paths){if(Directory.Exists(p)){try{foreach(var f in Directory.GetFiles(p))Add(f);}catch{}}else if(File.Exists(p))Add(p);}
  RenderChips();Input.Focus();
 }
 void Add(string f){if(Pending.Count>=20||Pending.Any(x=>x.Equals(f,StringComparison.OrdinalIgnoreCase)))return;try{if(new FileInfo(f).Length>200L*1024*1024){Say("총괄자","200MB가 넘는 파일은 첨부할 수 없습니다: "+Path.GetFileName(f),Boss);return;}}catch{return;}Pending.Add(f);}
 void RenderChips(){Chips.Controls.Clear();foreach(var f in Pending.ToList()){string file=f;var chip=new Button{Text=Path.GetFileName(file)+"  ✕",AutoSize=true,Height=24,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(232,241,235),ForeColor=Ink,Margin=new Padding(0,0,6,0),Font=new Font("Malgun Gothic",8.5f)};chip.FlatAppearance.BorderColor=Color.FromArgb(200,215,205);chip.Click+=(s,e)=>{Pending.Remove(file);RenderChips();};new ToolTip().SetToolTip(chip,file+"\n누르면 첨부에서 뺍니다.");Chips.Controls.Add(chip);}
  Grid.RowStyles[2]=new RowStyle(SizeType.Absolute,Pending.Count>0?32:0);Height=(Expanded?OpenHeight:ClosedHeight)+(Pending.Count>0?32:0);}
 // 첨부파일을 보관함(설치 폴더\Temp\첨부파일)에 넣고 글자를 뽑아 지시문에 붙인다. 같은 파일은 한 번만 저장된다.
 internal static Dictionary<string,object> StoreAttachments(string root,List<string> files){
  string node=LibraryIndex.FindNode();if(node==null)throw new Exception("Node.js를 찾지 못했습니다.");
  string script=Path.Combine(root,"shared","attachments","cli.mjs");if(!File.Exists(script))throw new Exception("첨부 처리 모듈이 없습니다: "+script);
  string dir=Path.Combine(root,"Temp");Directory.CreateDirectory(dir);string input=Path.Combine(dir,"attach-request-"+Guid.NewGuid().ToString("N")+".json");
  File.WriteAllText(input,new JavaScriptSerializer().Serialize(files),new UTF8Encoding(false));
  try{var psi=new ProcessStartInfo(node,"\""+script+"\" store --input \""+input+"\""){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8,WorkingDirectory=root};
   using(var p=Process.Start(psi)){var o=p.StandardOutput.ReadToEndAsync();var e=p.StandardError.ReadToEndAsync();if(!p.WaitForExit(300000)){try{p.Kill();}catch{}throw new Exception("첨부파일 처리 시간이 너무 오래 걸립니다.");}p.WaitForExit();if(p.ExitCode!=0)throw new Exception(e.Result.Trim());return new JavaScriptSerializer{MaxJsonLength=int.MaxValue}.Deserialize<Dictionary<string,object>>(o.Result);}}
  finally{try{File.Delete(input);}catch{}}
 }
 public static string SelfTest(string root){
  string f=Path.Combine(Path.GetTempPath(),"small-lab-attach-"+Guid.NewGuid().ToString("N")+".md");File.WriteAllText(f,"# 검증\n첨부 글자 추출 확인 "+Guid.NewGuid().ToString("N"),new UTF8Encoding(false));
  try{var a=StoreAttachments(root,new List<string>{f});var b=StoreAttachments(root,new List<string>{f});var e1=(Dictionary<string,object>)((System.Collections.ArrayList)a["entries"])[0];var e2=(Dictionary<string,object>)((System.Collections.ArrayList)b["entries"])[0];
   if(!Convert.ToString(a["brief"]).Contains("첨부 글자 추출 확인")||(bool)e1["reused"]||!(bool)e2["reused"])throw new Exception("Attachment store");
   Directory.Delete(Path.GetDirectoryName(Convert.ToString(e1["stored"])),true);return "attachments";}
  finally{try{File.Delete(f);}catch{}}
 }
 public static void CleanupAttachments(string root,int days){
  try{string node=LibraryIndex.FindNode();string script=Path.Combine(root,"shared","attachments","cli.mjs");if(node==null||!File.Exists(script))return;
   var p=Process.Start(new ProcessStartInfo(node,"\""+script+"\" cleanup --days "+days){UseShellExecute=false,CreateNoWindow=true,WorkingDirectory=root});p.Dispose();}catch{}
 }
 void Submit(){
  string text=Input.Text.Trim();if(text.Length==0&&Pending.Count==0)return;if(text.Length==0)text="첨부한 파일을 검토하고 필요한 팀에 나눠 맡겨 줘.";
  if(Busy){Say("총괄자","이전 지시를 처리하는 중입니다. 끝나면 다음 지시를 받을게요. 진행 상황은 '실행 창 열기'에서 볼 수 있어요.",Boss);return;}
  if(!Expanded)SetExpanded(true);
  var files=Pending.ToList();Pending.Clear();RenderChips();
  Input.Clear();Say("나",text+(files.Count>0?"\n첨부: "+string.Join(", ",files.Select(Path.GetFileName)):""),Green);
  if(files.Count>0){Busy=true;Send.Enabled=false;Attach.Enabled=false;Say("총괄자","첨부파일 "+files.Count+"개를 보관함에 넣고 내용을 읽는 중입니다…",Soft);string root=Root();
   var converted=new List<string>();
   Task.Run(()=>{var list=new List<string>();foreach(var f in files){if(OfficeConvert.IsLegacy(f)){string c=null;try{c=OfficeConvert.Convert(f,Path.Combine(root,"Temp","변환",Guid.NewGuid().ToString("N")));}catch{}if(c!=null){converted.Add(Path.GetFileName(f));list.Add(c);continue;}}list.Add(f);}
    try{return StoreAttachments(root,list);}finally{try{string d=Path.Combine(root,"Temp","변환");if(Directory.Exists(d))Directory.Delete(d,true);}catch{}}}).ContinueWith(t=>{if(IsDisposed)return;BeginInvoke((Action)(()=>{Busy=false;Send.Enabled=true;Attach.Enabled=true;
    if(t.Exception!=null){Say("총괄자","첨부파일을 처리하지 못했습니다: "+t.Exception.InnerException.Message,Boss);return;}
    var entries=(t.Result["entries"] as System.Collections.ArrayList)??new System.Collections.ArrayList();int reused=entries.Cast<Dictionary<string,object>>().Count(x=>x.ContainsKey("reused")&&x["reused"] is bool&&(bool)x["reused"]);
    var notes=entries.Cast<Dictionary<string,object>>().Where(x=>x.ContainsKey("note")&&Convert.ToString(x["note"]).Length>0).Select(x=>Convert.ToString(x["name"])+": "+Convert.ToString(x["note"])).ToList();
    if(converted.Count>0)Say("총괄자","예전 형식 파일 "+string.Join(", ",converted)+"은(는) PC의 Office로 새 형식 사본을 만들어 읽었어요. 원본은 그대로입니다.",Soft);
    Say("총괄자","첨부 "+entries.Count+"개를 받았습니다"+(reused>0?" (이전에 받은 같은 파일 "+reused+"개는 다시 저장하지 않았어요)":"")+". "+Paths.AttachmentDays+"일 동안 쓰지 않으면 보관함에서 자동으로 지워집니다."+(notes.Count>0?"\n"+string.Join("\n",notes):""),Soft);
    Start(text+Convert.ToString(t.Result["brief"]));}));});
   return;}
  Start(text);
 }
 void Start(string text,Dictionary<string,object> extra=null){
  try{
   if(Current!=null&&!Current.IsDisposed&&!Current.Visible)Current.Dispose();
   Current=new ExecutionWindow(Root());LastProgress="";LastHtml="";
   if(extra!=null)foreach(var kv in extra)Current.ExtraInput[kv.Key]=kv.Value;
   else if(PendingPlan.Length>0&&File.Exists(PendingPlan)){Current.ExtraInput["previous_deck_plan"]=PendingPlan;Say("총괄자","승인 전 콘티가 있어서, 이 지시는 그 콘티의 수정 요청으로 처리할게요.",Soft);}
   Current.Progress+=msg=>{if(msg==LastProgress)return;LastProgress=msg;Say("총괄자 · 진행",msg,Soft);};
   Current.Finished+=(result,html)=>{Stop.Visible=false;Stop.Enabled=true;LayoutHead();var host=FindForm() as Main;if(host!=null){host.ChatSince=null;if(host.Floor!=null)host.Floor.Say("manager",(result??"").Contains("[총괄자 메모]")||(result??"").StartsWith("총괄자가 담당자에게")?"확인할 게 있어요! 채팅을 봐 주세요":"보고드립니다!",80);}Busy=false;Send.Enabled=true;LastHtml=html??"";string t=(result??"").Trim();if(t.Length>4000)t=t.Substring(0,4000)+"\n… (전체 결과는 '실행 창 열기'에서 확인)";Say("총괄자",t.Length>0?t:"작업을 마쳤습니다.",Boss);if(LastHtml.Length>0&&File.Exists(LastHtml))Say("총괄자","보고서 파일: "+LastHtml+"  ('실행 창 열기' › 결과 HTML 열기)",Soft);
    LastPptx=Current!=null?Current.ResultPptx??"":"";bool deck=LastPptx.Length>0&&File.Exists(LastPptx);OpenPpt.Visible=deck;if(deck){Say("총괄자","PPT 파일이 준비됐어요: "+LastPptx+"  (위의 'PPT 열기' 버튼)",Boss);LayoutHead();}
    LastStoryboard=Current!=null?Current.ResultStoryboard??"":"";bool story=LastStoryboard.Length>0&&File.Exists(LastStoryboard);OpenStory.Visible=story;string planFile=Current!=null?Current.ResultDeckPlan??"":"";if(Current!=null&&Current.ResultPlanPreview&&File.Exists(planFile)){PendingPlan=planFile;Approve.Visible=true;Say("총괄자","콘티가 준비됐어요. 위의 '콘티 열기'로 확인하고, 괜찮으면 '승인하고 PPT 만들기'를 눌러 주세요. 고칠 점은 그냥 채팅으로 보내면 같은 콘티를 고칩니다.",Boss);}else if(!deck){Approve.Visible=false;}if(deck)PendingPlan="";LayoutHead();};
   // 실행 창을 닫아도 없애지 않고 숨긴다(작업이 끝난 뒤에도 "실행 창 열기"로 다시 볼 수 있게).
   Current.FormClosing+=(s,e)=>{if(e.CloseReason==CloseReason.UserClosing){e.Cancel=true;((Form)s).Hide();}};
   Busy=true;Send.Enabled=false;Details.Enabled=true;Stop.Visible=true;Stop.Enabled=true;LayoutHead();
   Say("총괄자","지시를 받았습니다. 연결된 AI를 확인한 뒤 팀에 배정할게요.",Boss);
   var main=FindForm() as Main;if(main!=null){main.ChatSince=DateTime.UtcNow;if(main.Floor!=null)main.Floor.Say("manager","알겠습니다! 확인해 볼게요",50);}
   Current.RunInBackground(text);
  }catch(Exception ex){Busy=false;Send.Enabled=true;Say("총괄자","시작하지 못했습니다: "+ex.Message,Boss);}
 }
 void OpenDetails(){if(Current==null||Current.IsDisposed){Details.Enabled=false;return;}if(!Current.Visible)Current.Show(FindForm());Current.Activate();}
 public void Verify(){Input.Text="";Submit();if(Busy)throw new Exception("Empty chat must not start");}
}
}
