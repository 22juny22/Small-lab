using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Windows.Forms;

namespace SmallLab {
// 오피스 아래 공통 채팅창. 보낸 글은 총괄자에게 업무 지시로 전달되고, 총괄자가 필요한 팀에 나눠 맡긴다.
// 실제 실행은 업무 실행 창과 같은 backend(shared/execution)를 쓰며, 담당자별 AI·모델은 직원별 실행 모드 설정을 따른다.
public class ChatBar : Panel {
 readonly Func<string> Root;readonly RichTextBox Log;readonly TextBox Input;readonly Button Send,Details,Fold;
 TableLayoutPanel Grid;[System.Runtime.InteropServices.DllImport("user32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h,int msg,IntPtr w,string l);
 ExecutionWindow Current;bool Busy,Expanded=true;string LastProgress="",LastHtml="";
 static readonly Color Ink=Color.FromArgb(38,52,47),Soft=Color.FromArgb(122,135,127),Green=Color.FromArgb(46,111,90),Boss=Color.FromArgb(151,113,59);
 const int OpenHeight=232,ClosedHeight=108;

 public ChatBar(Func<string> root){
  Root=root;Dock=DockStyle.Bottom;Height=OpenHeight;BackColor=Color.FromArgb(244,247,243);Padding=new Padding(12,6,12,8);
  var head=new Panel{Dock=DockStyle.Top,Height=34};
  head.Controls.Add(new Label{Text="총괄자에게 지시",Left=0,Top=5,Width=120,Height=20,Font=new Font("Malgun Gothic",9.5f,FontStyle.Bold),ForeColor=Ink});
  var hint=new Label{Text="입력하면 총괄자가 필요한 팀에 나눠 맡깁니다. 담당자별 AI는 AI 연결 › 직원별 AI · 모델 고르기 설정을 따릅니다.",Left=122,Top=6,Width=640,Height=18,ForeColor=Soft,AutoEllipsis=true};head.Controls.Add(hint);
  Fold=new Button{Text="접기",Width=70,Height=28,Top=2,ForeColor=Ink,Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,BackColor=Color.White};Fold.Click+=(s,e)=>SetExpanded(!Expanded);
  Details=new Button{Text="실행 창 열기",Width=110,Height=28,Top=2,ForeColor=Ink,Anchor=AnchorStyles.Top|AnchorStyles.Right,FlatStyle=FlatStyle.Flat,BackColor=Color.White,Enabled=false};Details.Click+=(s,e)=>OpenDetails();
  head.Controls.Add(Fold);head.Controls.Add(Details);head.Resize+=(s,e)=>{Fold.Left=head.Width-Fold.Width;Details.Left=Fold.Left-Details.Width-6;hint.Width=Math.Max(50,Details.Left-hint.Left-10);};Fold.BringToFront();Details.BringToFront();
  // 입력칸이 화면 배율과 상관없이 항상 보이도록 표 레이아웃으로 고정한다: 머리줄 / 대화 기록 / 입력줄.
  var row=new Panel{Dock=DockStyle.Fill,Margin=new Padding(0),Padding=new Padding(0,6,0,0)};
  Send=new Button{Text="보내기",Dock=DockStyle.Right,Width=96,FlatStyle=FlatStyle.Flat,BackColor=Green,ForeColor=Color.White};Send.Click+=(s,e)=>Submit();
  Input=new TextBox{Dock=DockStyle.Fill,Multiline=true,AcceptsReturn=true,WordWrap=true,ScrollBars=ScrollBars.Vertical,Font=new Font("Malgun Gothic",10.5f),BorderStyle=BorderStyle.FixedSingle};
  Input.KeyDown+=(s,e)=>{if(e.KeyCode==Keys.Enter&&!e.Shift){e.SuppressKeyPress=true;Submit();}};
  // 여러 줄 입력칸은 Windows 기본 안내 문구를 쓸 수 없어서, 비어 있을 때만 보이는 회색 안내를 겹쳐 둔다.
  var cue=new Label{Text="여기에 지시를 입력하고 Enter (줄바꿈은 Shift+Enter)",AutoSize=true,ForeColor=Color.FromArgb(150,160,155),BackColor=Color.White,Font=new Font("Malgun Gothic",10f),Left=6,Top=6,Cursor=Cursors.IBeam};cue.Click+=(s,e)=>Input.Focus();Input.Controls.Add(cue);Input.TextChanged+=(s,e)=>cue.Visible=Input.TextLength==0;
  row.Controls.Add(Input);row.Controls.Add(new Panel{Dock=DockStyle.Right,Width=8});row.Controls.Add(Send);
  Log=new RichTextBox{Dock=DockStyle.Fill,ReadOnly=true,BorderStyle=BorderStyle.None,BackColor=Color.FromArgb(250,251,248),Font=new Font("Malgun Gothic",9.5f),DetectUrls=false,Margin=new Padding(0),Cursor=Cursors.IBeam};
  Log.Click+=(s,e)=>{if(Log.SelectionLength==0)Input.Focus();};
  head.Dock=DockStyle.Fill;head.Margin=new Padding(0);
  Grid=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=3,Margin=new Padding(0),Padding=new Padding(0)};
  Grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
  Grid.RowStyles.Add(new RowStyle(SizeType.Absolute,34));Grid.RowStyles.Add(new RowStyle(SizeType.Percent,100));Grid.RowStyles.Add(new RowStyle(SizeType.Absolute,58));
  Grid.Controls.Add(head,0,0);Grid.Controls.Add(Log,0,1);Grid.Controls.Add(row,0,2);Controls.Add(Grid);
  Say("총괄자","무엇을 맡길까요? 아래 입력칸에 적고 Enter를 누르세요(줄바꿈은 Shift+Enter). 예) \"이 실험 데이터로 그림 2장과 발표 3장 만들어 줘\"",Boss);
 }
 void SetExpanded(bool v){Expanded=v;Log.Visible=v;Grid.RowStyles[1]=v?new RowStyle(SizeType.Percent,100):new RowStyle(SizeType.Absolute,0);Height=v?OpenHeight:ClosedHeight;Fold.Text=v?"접기":"펼치기";}
 void Say(string who,string text,Color color){
  Log.SelectionStart=Log.TextLength;Log.SelectionLength=0;
  if(Log.TextLength>0)Log.AppendText("\n");
  Log.SelectionFont=new Font(Log.Font,FontStyle.Bold);Log.SelectionColor=color;Log.AppendText(who+"  ");
  Log.SelectionFont=Log.Font;Log.SelectionColor=Ink;Log.AppendText(text);
  Log.SelectionStart=Log.TextLength;Log.ScrollToCaret();
 }
 void Submit(){
  string text=Input.Text.Trim();if(text.Length==0)return;
  if(Busy){Say("총괄자","이전 지시를 처리하는 중입니다. 끝나면 다음 지시를 받을게요. 진행 상황은 '실행 창 열기'에서 볼 수 있어요.",Boss);return;}
  if(!Expanded)SetExpanded(true);
  Input.Clear();Say("나",text,Green);
  try{
   if(Current!=null&&!Current.IsDisposed&&!Current.Visible)Current.Dispose();
   Current=new ExecutionWindow(Root());LastProgress="";LastHtml="";
   Current.Progress+=msg=>{if(msg==LastProgress)return;LastProgress=msg;Say("총괄자 · 진행",msg,Soft);};
   Current.Finished+=(result,html)=>{Busy=false;Send.Enabled=true;LastHtml=html??"";string t=(result??"").Trim();if(t.Length>4000)t=t.Substring(0,4000)+"\n… (전체 결과는 '실행 창 열기'에서 확인)";Say("총괄자",t.Length>0?t:"작업을 마쳤습니다.",Boss);if(LastHtml.Length>0&&File.Exists(LastHtml))Say("총괄자","보고서 파일: "+LastHtml+"  ('실행 창 열기' › 결과 HTML 열기)",Soft);};
   Current.FormClosing+=(s,e)=>{if(Busy&&e.CloseReason==CloseReason.UserClosing){e.Cancel=true;Current.Hide();}};
   Busy=true;Send.Enabled=false;Details.Enabled=true;
   Say("총괄자","지시를 받았습니다. 연결된 AI를 확인한 뒤 팀에 배정할게요.",Boss);
   Current.RunInBackground(text);
  }catch(Exception ex){Busy=false;Send.Enabled=true;Say("총괄자","시작하지 못했습니다: "+ex.Message,Boss);}
 }
 void OpenDetails(){if(Current==null||Current.IsDisposed){Details.Enabled=false;return;}if(!Current.Visible)Current.Show(FindForm());Current.Activate();}
 public void Verify(){Input.Text="";Submit();if(Busy)throw new Exception("Empty chat must not start");}
}
}
