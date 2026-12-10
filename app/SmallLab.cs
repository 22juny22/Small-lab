using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Linq;
using System.Web.Script.Serialization;
using System.Text;

namespace SmallLab {
public class Member { public string Id,Name,Role,Team,Backend="Codex",Model="",Folder="",Status="idle",Task="",Location="desk"; public bool Active; }
public class State { public int Version=1; public List<Member> Members=new List<Member>(); }
public class Room { public string Name,Sub; public int Capacity; public RectangleF Rect; public Color Color; public Room(string n,string s,int c,int x,int y,Color color){Name=n;Sub=s;Capacity=c;Rect=new RectangleF(x,y,310,224);Color=color;} }
public class Office : Control {
 public Main Host; public List<Room> Rooms=new List<Room>(); public Dictionary<string,RectangleF> Seats=new Dictionary<string,RectangleF>(); public new float Scale=1; public float OX,OY; public int Tick;
 // Building layout: 3 x 3 rooms with wide corridors between them; the meeting room sits in the middle.
 public const float RoomW=310,RoomH=224,Edge=64,Corridor=116;
 public static readonly float WorldW=Edge*2+RoomW*3+Corridor*2,WorldH=Edge*2+RoomH*3+Corridor*2;
 bool viewReady,dragging,mouseDown;Point downAt;float downOX,downOY;
 public Office(Main h){Host=h;DoubleBuffered=true;SetStyle(ControlStyles.Selectable,true);TabStop=true;BackColor=Color.FromArgb(196,207,200);Dock=DockStyle.Fill;Cursor=Cursors.Default;
 string[] names={"논문 작성팀","그림 제작팀","발표 제작팀","문헌팀","공동 검토실","실험 · 분석팀","행정 · 일정팀","총괄자실","계산팀"};
 var subs=new Dictionary<string,string>{{"논문 작성팀","WRITING / 5 SEATS"},{"그림 제작팀","FIGURES / 4 SEATS"},{"발표 제작팀","PRESENTATION / 3 SEATS"},{"실험 · 분석팀","EXPERIMENT / 3 SEATS"},{"계산팀","COMPUTATION / 3 SEATS"},{"문헌팀","LITERATURE / 3 SEATS"},{"행정 · 일정팀","OPERATIONS / 3 SEATS"},{"총괄자실","DIRECTOR / 1 SEAT"},{"공동 검토실","MEETING ROOM"}};
 var caps=new Dictionary<string,int>{{"논문 작성팀",5},{"그림 제작팀",4},{"발표 제작팀",3},{"실험 · 분석팀",3},{"계산팀",3},{"문헌팀",3},{"행정 · 일정팀",3},{"총괄자실",1},{"공동 검토실",0}};
 var colors=new Dictionary<string,Color>{{"논문 작성팀",Color.FromArgb(96,133,175)},{"그림 제작팀",Color.FromArgb(163,122,99)},{"발표 제작팀",Color.FromArgb(151,132,172)},{"실험 · 분석팀",Color.FromArgb(93,151,143)},{"계산팀",Color.FromArgb(111,132,162)},{"문헌팀",Color.FromArgb(174,146,76)},{"행정 · 일정팀",Color.FromArgb(127,145,112)},{"총괄자실",Color.FromArgb(58,111,104)},{"공동 검토실",Color.FromArgb(121,133,139)}};
 for(int i=0;i<9;i++){string n=names[i];Rooms.Add(new Room(n,subs[n],caps[n],(int)(Edge+(i%3)*(RoomW+Corridor)),(int)(Edge+(i/3)*(RoomH+Corridor)),colors[n]));}
 // Drag to pan, wheel to zoom, click (without dragging) on a seat or the Literature room.
 MouseDown+=(s,e)=>{if(e.Button!=MouseButtons.Left)return;Focus();mouseDown=true;dragging=false;downAt=e.Location;downOX=OX;downOY=OY;};
 MouseMove+=(s,e)=>{
  if(mouseDown&&(dragging||Math.Abs(e.X-downAt.X)+Math.Abs(e.Y-downAt.Y)>5)){dragging=true;OX=downOX+e.X-downAt.X;OY=downOY+e.Y-downAt.Y;ClampView();Cursor=Cursors.SizeAll;Invalidate();return;}
  PointF p=ToWorld(e.Location);bool hot=Seats.Values.Any(v=>v.Contains(p))||Rooms.Any(r=>r.Name=="문헌팀"&&r.Rect.Contains(p));Cursor=hot?Cursors.Hand:Cursors.Default;};
 MouseUp+=(s,e)=>{if(e.Button!=MouseButtons.Left||!mouseDown)return;mouseDown=false;bool wasDrag=dragging;dragging=false;Cursor=Cursors.Default;if(wasDrag)return;
  PointF p=ToWorld(e.Location);foreach(var seat in Seats)if(seat.Value.Contains(p)){Host.ShowMemberEditor();Host.SelectMember(seat.Key);return;}foreach(var r in Rooms)if(r.Rect.Contains(p)&&r.Name=="문헌팀"){Host.ShowLiterature();return;}};
 MouseWheel+=(s,e)=>{float f=e.Delta>0?1.15f:1/1.15f;ZoomAt(e.Location,f);};
 MouseDoubleClick+=(s,e)=>{PointF p=ToWorld(e.Location);if(!Rooms.Any(r=>r.Rect.Contains(p))){viewReady=false;Invalidate();}};
 Resize+=(s,e)=>{if(viewReady)ClampView();Invalidate();};
 }
 public PointF ToWorld(Point c){return new PointF((c.X-OX)/Scale,(c.Y-OY)/Scale);}
 float Fit(){return Math.Max(0.05f,Math.Min(ClientSize.Width/WorldW,ClientSize.Height/WorldH));}
 public void ResetView(){float fit=Fit();Scale=Math.Min(fit*1.35f,1.1f);if(Scale<fit)Scale=fit;var c=Rooms.First(r=>r.Name=="공동 검토실").Rect;OX=ClientSize.Width/2f-(c.X+c.Width/2)*Scale;OY=ClientSize.Height/2f-(c.Y+c.Height/2)*Scale;ClampView();viewReady=true;}
 public void ZoomAt(Point at,float factor){if(!viewReady)ResetView();float fit=Fit();float ns=Math.Max(fit*0.9f,Math.Min(2.4f,Scale*factor));PointF w=ToWorld(at);Scale=ns;OX=at.X-w.X*Scale;OY=at.Y-w.Y*Scale;ClampView();Invalidate();}
 void ClampView(){float w=WorldW*Scale,h=WorldH*Scale;
  if(w<=ClientSize.Width)OX=(ClientSize.Width-w)/2;else OX=Math.Min(40,Math.Max(ClientSize.Width-w-40,OX));
  if(h<=ClientSize.Height)OY=(ClientSize.Height-h)/2;else OY=Math.Min(40,Math.Max(ClientSize.Height-h-40,OY));}
 void Box(Graphics g,Brush b,float x,float y,float w,float h){g.FillRectangle(b,x,y,w,h);}
 new void Text(Graphics g,string text,float x,float y,float size,Color col,bool bold=false){using(var f=new Font("Malgun Gothic",size,bold?FontStyle.Bold:FontStyle.Regular))using(var b=new SolidBrush(col))g.DrawString(text,f,b,x,y);}
 public void Person(Graphics g,float x,float y,Color shirt,bool busy){
 using(var sh=new SolidBrush(Color.FromArgb(28,20,35,40)))g.FillEllipse(sh,x-12,y+19,26,9);
 using(var b=new SolidBrush(Color.FromArgb(44,57,65))){Box(g,b,x-7,y+12,5,12);Box(g,b,x+3,y+12,5,12);}
 using(var b=new SolidBrush(shirt)){Box(g,b,x-11,y-2,23,19);Box(g,b,x-15,y+2,5,12);Box(g,b,x+12,y+2,5,12);}
 using(var b=new SolidBrush(Color.FromArgb(234,191,151)))Box(g,b,x-8,y-19,17,18);
 using(var b=new SolidBrush(Color.FromArgb(50,45,47))){Box(g,b,x-9,y-22,19,7);Box(g,b,x-9,y-17,4,7);}
 using(var b=new SolidBrush(Color.FromArgb(45,49,51))){Box(g,b,x-4,y-10,2,2);Box(g,b,x+4,y-10,2,2);}
 if(busy){using(var b=new SolidBrush(Color.FromArgb(54,156,126)))g.FillEllipse(b,x+14,y-24,7,7);}
 }
 protected override void OnPaint(PaintEventArgs e){base.OnPaint(e);var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
 if(!viewReady)ResetView();
 using(var p=new Pen(Color.FromArgb(188,200,192),1))for(int y=0;y<ClientSize.Height;y+=18)g.DrawLine(p,0,y,ClientSize.Width,y);
 g.TranslateTransform(OX,OY);g.ScaleTransform(Scale,Scale);
 Building.Floor(g,this);
 Seats.Clear();foreach(Room r in Rooms){var q=r.Rect;
 using(var b=new SolidBrush(Color.FromArgb(192,204,200)))g.FillRectangle(b,q.X+4,q.Y+6,q.Width,q.Height);
 using(var b=new SolidBrush(Color.FromArgb(247,246,239)))g.FillRectangle(b,q);
 using(var b=new SolidBrush(r.Color))g.FillRectangle(b,q.X,q.Y,q.Width,5);
 Building.Walls(g,this,r);
 Text(g,r.Name,q.X+14,q.Y+13,12,Color.FromArgb(46,64,66),true);if(r.Name=="문헌팀"){Text(g,"결과물 보기 ›",q.Right-150,q.Y+16,7.5f,Host.ShowingLiterature?Color.FromArgb(43,111,98):Color.FromArgb(150,140,110),Host.ShowingLiterature);if(Host.ShowingLiterature)using(var hp=new Pen(r.Color,3))g.DrawRectangle(hp,q.X-2,q.Y-2,q.Width+4,q.Height+4);}Text(g,r.Sub,q.X+14,q.Y+36,7,Color.FromArgb(126,140,139));
 // Window and small indoor plant.
 using(var b=new SolidBrush(Color.FromArgb(204,225,226)))g.FillRectangle(b,q.Right-65,q.Y+16,48,25);
 using(var p=new Pen(Color.FromArgb(245,250,249),3))g.DrawLine(p,q.Right-41,q.Y+16,q.Right-41,q.Y+41);
 using(var b=new SolidBrush(Color.FromArgb(172,135,105)))g.FillRectangle(b,q.Right-28,q.Bottom-27,12,14);
 using(var b=new SolidBrush(Color.FromArgb(104,145,115))){g.FillEllipse(b,q.Right-34,q.Bottom-46,17,25);g.FillEllipse(b,q.Right-23,q.Bottom-42,15,20);}
 if(r.Capacity==0){using(var b=new SolidBrush(Color.FromArgb(174,151,122)))g.FillEllipse(b,q.X+72,q.Y+78,164,83);for(int k=0;k<4;k++){using(var b=new SolidBrush(Color.FromArgb(125,149,151)))g.FillRectangle(b,q.X+85+k*38,q.Y+174,24,13);}Decor.Draw(g,q,r.Name,false,Tick);Text(g,"여러 담당자의 공동 검토",q.X+65,q.Bottom-28,9,Color.FromArgb(140,145,139));continue;}
 var members=Host.Data.Members.Where(a=>a.Team==r.Name).ToList();Decor.Draw(g,q,r.Name,members.Any(a=>a.Active&&a.Status=="working"),Tick);
 for(int i=0;i<members.Count;i++){Member m=members[i];float x=q.X+19+(i%3)*94,y=q.Y+70+(i/3)*76;RectangleF hit=new RectangleF(x-4,y-5,90,75);Seats[m.Id]=hit;
 if(Host.Selected==m.Id){using(var b=new SolidBrush(Color.FromArgb(31,r.Color)))g.FillRectangle(b,hit);using(var p=new Pen(r.Color,2))g.DrawRectangle(p,hit.X,hit.Y,hit.Width,hit.Height);}
 using(var b=new SolidBrush(Color.FromArgb(200,184,159)))g.FillRectangle(b,x,y,77,28);
 if(r.Name=="발표 제작팀")Decor.Laptop(g,x,y,m.Active&&m.Status=="working");else{
 using(var b=new SolidBrush(Color.FromArgb(50,68,73)))g.FillRectangle(b,x+22,y-7,31,20);
 using(var b=new SolidBrush(m.Active?Color.FromArgb(164,211,206):Color.FromArgb(199,211,208)))g.FillRectangle(b,x+25,y-4,25,14);
 using(var b=new SolidBrush(Color.FromArgb(80,93,93)))g.FillRectangle(b,x+33,y+13,10,4);}
 using(var b=new SolidBrush(Color.FromArgb(156,170,168)))g.FillRectangle(b,x+25,y+35,28,12);
 if(m.Active&&m.Location=="desk")Person(g,x+39,y+39,r.Color,m.Status=="working");
 Text(g,m.Active?(m.Id=="literature-1"?"Reader":m.Name):m.Role,x-1,y+57,7.2f,m.Active?Color.FromArgb(49,80,77):Color.FromArgb(149,156,151),m.Active);
 }
 }
 foreach(Member m in Host.Data.Members.Where(a=>a.Active&&a.Location!="desk")){float x=0,y=0;Room target=Rooms.First(a=>a.Name=="공동 검토실");if(m.Location=="approval")target=Rooms.First(a=>a.Name=="총괄자실");if(m.Location=="handoff"){x=WorldW/2+(float)Math.Sin(Tick*.02)*(WorldW/2-140);y=Edge+RoomH+Corridor/2-14;}else{x=target.Rect.X+120+(m.Id=="manager"?0:66);y=target.Rect.Y+135;}Person(g,x,y,Color.FromArgb(61,129,118),m.Status=="working");Text(g,m.Name,x-27,y+29,8,Color.FromArgb(43,77,70));}
 Text(g,"SMALL LAB   /   7 TEAMS · 24 TEAM SEATS + DIRECTOR",Edge+6,WorldH-Edge+20,8,Color.FromArgb(92,116,108),true);
 g.ResetTransform();using(var hb=new SolidBrush(Color.FromArgb(150,250,251,248)))g.FillRectangle(hb,10,10,262,24);Text(g,"드래그: 이동   ·   휠: 확대/축소   ·   복도 더블클릭: 처음 화면",16,14,8,Color.FromArgb(70,90,86));
 }
}
public class Main:Form {
 public State Data;public string Selected="manager";public Office Floor;public LiteraturePanel Literature;public bool ShowingLiterature;string StatePath;DateTime Stamp;bool Loading=false;Panel Side;ListBox Roster;Label Info,Connection,Headline,OutputInfo;TextBox NameBox,ModelBox,FolderBox,TaskBox;ComboBox BackendBox,StatusBox,LocationBox;Button SaveButton;Timer Clock;JavaScriptSerializer Json=new JavaScriptSerializer();
 static Color Ink=Color.FromArgb(37,58,58),Green=Color.FromArgb(43,111,98);
 public Main(string statePath){StatePath=statePath;Text="Small Lab — Research Office";Width=1530;Height=1010;MinimumSize=new Size(1180,850);StartPosition=FormStartPosition.CenterScreen;Font=new Font("Malgun Gothic",9);BackColor=Color.FromArgb(245,247,243);
 Data=Defaults();if(File.Exists(StatePath)){try{Data=ReadState(StatePath);}catch(Exception ex){MessageBox.Show("상태 파일을 읽지 못했습니다. 원본은 보존하고 기본 상태를 표시합니다.\n"+ex.Message);StatePath=Path.Combine(Path.GetDirectoryName(StatePath),"recovered-state.json");}}
 Panel top=new Panel{Dock=DockStyle.Top,Height=92,BackColor=Color.FromArgb(35,61,57)};top.Paint+=(s,e)=>{using(var f=new Font("Segoe UI",22,FontStyle.Bold))e.Graphics.DrawString("small lab",f,Brushes.White,26,13);using(var f=new Font("Malgun Gothic",9))e.Graphics.DrawString("연구가 이어지는 작은 오피스     /     OFFICE v0.1",f,new SolidBrush(Color.FromArgb(180,208,197)),29,55);};Controls.Add(top);
 Side=new Panel{Dock=DockStyle.Right,Width=358,BackColor=Color.FromArgb(250,251,248),AutoScroll=true,Padding=new Padding(18)};Panel right=new Panel{Dock=DockStyle.Right,Width=358};Controls.Add(right);Side.Dock=DockStyle.Fill;right.Controls.Add(Side);Literature=new LiteraturePanel{Visible=false};Literature.Back+=(s,e)=>ShowMemberEditor();right.Controls.Add(Literature);Floor=new Office(this);Controls.Add(Floor);Floor.BringToFront();top.SendToBack();
 int y=16;Headline=LabelAt("PEOPLE & WORKSPACE",18,y,310,25,11,true);y+=32;Info=LabelAt("",18,y,316,27,9,false);y+=35;
 Roster=new ListBox{Left=18,Top=y,Width=310,Height=128,BorderStyle=BorderStyle.FixedSingle,IntegralHeight=false,BackColor=Color.FromArgb(242,246,241)};Side.Controls.Add(Roster);Roster.SelectedIndexChanged+=(s,e)=>{if(!Loading&&Roster.SelectedItem!=null)SelectMember(((Item)Roster.SelectedItem).Id);};y+=141;
 Connection=LabelAt("AI 미연결 · 로컬 설정 / 상태 표시",18,y,315,36,9,true);Connection.ForeColor=Color.FromArgb(151,113,59);y+=43;
 LabelAt("사원 이름",18,y,310,20,8,false);y+=22;NameBox=TextAt(y);y+=37;
 LabelAt("실행 환경",18,y,148,20,8,false);LabelAt("상태",180,y,148,20,8,false);y+=22;
 BackendBox=ComboAt(18,y,148,new[]{"Chat","Codex"});StatusBox=ComboAt(180,y,148,new[]{"idle","working","waiting","blocked","done"});y+=37;
 LabelAt("모델명 (설정값 · 실행 연결 전)",18,y,310,20,8,false);y+=22;ModelBox=TextAt(y);y+=37;
 LabelAt("작업 폴더",18,y,310,20,8,false);y+=22;FolderBox=TextAt(y);FolderBox.Width=262;Button browse=ButtonAt("…",286,y,42,27);browse.Click+=(s,e)=>{using(var d=new FolderBrowserDialog()){if(Directory.Exists(FolderBox.Text))d.SelectedPath=FolderBox.Text;if(d.ShowDialog()==DialogResult.OK)FolderBox.Text=d.SelectedPath;}};y+=37;
 LabelAt("현재 업무",18,y,310,20,8,false);y+=22;TaskBox=TextAt(y);TaskBox.Multiline=true;TaskBox.Height=65;TaskBox.ScrollBars=ScrollBars.Vertical;y+=76;
 LabelAt("위치 / 행동",18,y,310,20,8,false);y+=22;LocationBox=ComboAt(18,y,310,new[]{"desk","meeting","approval","handoff"});y+=38;
 SaveButton=ButtonAt("설정 저장",18,y,150,34);SaveButton.BackColor=Green;SaveButton.ForeColor=Color.White;SaveButton.Click+=(s,e)=>SaveSelected();Button export=ButtonAt("작업 지시서 내보내기",178,y,150,34);export.Click+=(s,e)=>Export();y+=46;
 var help=LabelAt("책상: 작업   회의실: 공동 검토\n총괄자실: 승인 요청   복도: 결과 전달\n문헌팀 방: 논문 HTML 저장공간 · Paper Mapper\n\n상태는 직접 지정하거나 외부 상태 파일로 갱신합니다. 모델 선택만으로 AI가 실행되지는 않습니다.",18,y,310,105,8,false);help.ForeColor=Color.FromArgb(122,135,127);y+=110;
 Button folder=ButtonAt("상태 파일 위치 열기",18,y,310,29);folder.Click+=(s,e)=>System.Diagnostics.Process.Start("explorer.exe",Path.GetDirectoryName(StatePath));y+=37;
 Button outOpen=ButtonAt("연구자료 폴더 열기",18,y,150,29);outOpen.Click+=(s,e)=>{Directory.CreateDirectory(Paths.OutputRoot);LibraryIndex.Reveal(Paths.OutputRoot);};Button outChange=ButtonAt("연구자료 폴더 변경",178,y,150,29);outChange.Click+=(s,e)=>ChangeOutput();y+=37;
 OutputInfo=LabelAt("연구자료(PPT·Word 등): "+Paths.OutputRoot,18,y,310,34,7.5f,false);OutputInfo.ForeColor=Color.FromArgb(122,135,127);
 BackendBox.SelectedIndexChanged+=(s,e)=>{FolderBox.Enabled=BackendBox.Text=="Codex";browse.Enabled=FolderBox.Enabled;};
 RefreshRoster();SelectMember(Selected);if(!File.Exists(StatePath))SaveState();Stamp=File.GetLastWriteTimeUtc(StatePath);
 Clock=new Timer{Interval=100};Clock.Tick+=(s,e)=>{Floor.Tick++;Floor.Invalidate();if(Floor.Tick%20==0)ReloadExternal();};Clock.Start();
 }
 Label LabelAt(string t,int x,int y,int w,int h,float size,bool bold){Label l=new Label{Text=t,Left=x,Top=y,Width=w,Height=h,ForeColor=Ink,Font=new Font("Malgun Gothic",size,bold?FontStyle.Bold:FontStyle.Regular)};Side.Controls.Add(l);return l;}
 TextBox TextAt(int y){var t=new TextBox{Left=18,Top=y,Width=310,Height=27,BorderStyle=BorderStyle.FixedSingle};Side.Controls.Add(t);return t;}
 ComboBox ComboAt(int x,int y,int w,string[] values){var c=new ComboBox{Left=x,Top=y,Width=w,DropDownStyle=ComboBoxStyle.DropDownList};c.Items.AddRange(values);Side.Controls.Add(c);return c;}
 Button ButtonAt(string text,int x,int y,int w,int h){var b=new Button{Text=text,Left=x,Top=y,Width=w,Height=h,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(237,242,235),ForeColor=Ink};b.FlatAppearance.BorderColor=Color.FromArgb(210,222,212);Side.Controls.Add(b);return b;}
 class Item {public string Id,Text;public override string ToString(){return Text;}}
 void RefreshRoster(){Loading=true;Roster.Items.Clear();foreach(var m in Data.Members.Where(a=>a.Active))Roster.Items.Add(new Item{Id=m.Id,Text=(m.Status=="working"?"● ":"○ ")+m.Name+"  /  "+m.Status});Info.Text=Data.Members.Count(a=>a.Active)+"명 배치  ·  "+(25-Data.Members.Count(a=>a.Active))+"석 비어 있음";Loading=false;}
 void ChangeOutput(){using(var d=new FolderBrowserDialog{Description="PPT·Word 등 연구자료를 저장할 폴더",SelectedPath=Paths.OutputRoot})if(d.ShowDialog(this)==DialogResult.OK){if(!Paths.IsWritable(d.SelectedPath)){MessageBox.Show(this,"이 폴더에는 쓸 수 없습니다. 다른 폴더를 골라 주세요.","Small Lab");return;}try{Paths.SaveOutputRoot(d.SelectedPath);OutputInfo.Text="연구자료(PPT·Word 등): "+Paths.OutputRoot;MessageBox.Show(this,"연구자료 폴더를 바꿨습니다. 기존 파일은 옮기지 않았습니다.","Small Lab");}catch(Exception ex){MessageBox.Show(this,"설정을 저장하지 못했습니다.\n"+ex.Message,"Small Lab");}}}
 public void ShowLiterature(){ShowingLiterature=true;Literature.Visible=true;Literature.BringToFront();Side.Visible=false;Literature.Reload();Floor.Invalidate();}
 public void ShowMemberEditor(){if(!ShowingLiterature)return;ShowingLiterature=false;Side.Visible=true;Literature.Visible=false;Floor.Invalidate();}
 public void SelectMember(string id){var m=Data.Members.FirstOrDefault(a=>a.Id==id);if(m==null)return;Selected=id;Loading=true;NameBox.Text=m.Active?m.Name:m.Role;BackendBox.SelectedIndex=BackendBox.FindStringExact(m.Backend);ModelBox.Text=m.Model;FolderBox.Text=m.Folder;StatusBox.SelectedIndex=StatusBox.FindStringExact(m.Status);TaskBox.Text=m.Task;LocationBox.SelectedIndex=LocationBox.FindStringExact(m.Location);Headline.Text=m.Team+" / "+m.Role;Connection.Text="AI 미연결 · 로컬 설정 / 상태 표시\n스킬: "+(m.Id=="literature-1"?"Scientific Reading":m.Id=="manager"?"Small Lab":"미배정");SaveButton.Text=m.Active?"설정 저장":"이 자리에 사원 배치";for(int i=0;i<Roster.Items.Count;i++)if(((Item)Roster.Items[i]).Id==id)Roster.SelectedIndex=i;Loading=false;Floor.Invalidate();}
 public void SaveSelected(){var m=Data.Members.First(a=>a.Id==Selected);if(string.IsNullOrWhiteSpace(NameBox.Text)){MessageBox.Show("사원 이름을 입력해 주세요.");return;}if(BackendBox.Text=="Codex"&&FolderBox.Text.Length>0&&!Directory.Exists(FolderBox.Text)){MessageBox.Show("작업 폴더가 존재하지 않습니다.");return;}var old=Json.Serialize(Data);m.Active=true;m.Name=NameBox.Text.Trim();m.Backend=BackendBox.Text;m.Model=ModelBox.Text.Trim();m.Folder=FolderBox.Text.Trim();m.Status=StatusBox.Text;m.Task=TaskBox.Text;m.Location=LocationBox.Text;try{SaveState();RefreshRoster();SelectMember(m.Id);}catch(Exception ex){Data=Json.Deserialize<State>(old);MessageBox.Show("저장하지 못했습니다.\n"+ex.Message);}}
 public void VerifyConfiguration(){SelectMember("literature-1");if(BackendBox.Text!="Codex"||StatusBox.Text!="idle"||LocationBox.Text!="desk")throw new Exception("Dropdown initialization");ModelBox.Text="test-model";FolderBox.Text=Path.GetTempPath();TaskBox.Text="원문 및 SI 검토";StatusBox.SelectedIndex=StatusBox.FindStringExact("working");LocationBox.SelectedIndex=LocationBox.FindStringExact("meeting");SaveSelected();var m=Data.Members.First(a=>a.Id=="literature-1");if(m.Model!="test-model"||m.Status!="working"||m.Location!="meeting")throw new Exception("Editor save");Floor.Invalidate();Application.DoEvents();m.Model="";m.Folder="";m.Task="";m.Status="idle";m.Location="desk";SaveState();RefreshRoster();SelectMember("literature-1");}
 public void SaveState(){Directory.CreateDirectory(Path.GetDirectoryName(StatePath));string temp=StatePath+".tmp";File.WriteAllText(temp,Json.Serialize(Data),new UTF8Encoding(false));if(File.Exists(StatePath))File.Replace(temp,StatePath,StatePath+".bak");else File.Move(temp,StatePath);Stamp=File.GetLastWriteTimeUtc(StatePath);}
 void ReloadExternal(){if(!File.Exists(StatePath))return;DateTime now=File.GetLastWriteTimeUtc(StatePath);if(now==Stamp)return;try{Data=ReadState(StatePath);Stamp=now;RefreshRoster();SelectMember(Selected);}catch{Connection.Text="외부 상태 파일 오류 · 이전 상태 유지";}}
 State ReadState(string path){State d=Json.Deserialize<State>(File.ReadAllText(path));if(d==null||d.Version!=1||d.Members==null||d.Members.Count!=25)throw new Exception("지원하지 않는 상태 형식");State expected=Defaults();if(d.Members.Select(a=>a.Id).Distinct().Count()!=25)throw new Exception("중복 사원 ID");foreach(var m in d.Members){var seat=expected.Members.FirstOrDefault(a=>a.Id==m.Id);if(seat==null||seat.Team!=m.Team||seat.Role!=m.Role||!(new[]{"idle","working","waiting","blocked","done"}).Contains(m.Status)||!(new[]{"desk","meeting","approval","handoff"}).Contains(m.Location)||!(new[]{"Chat","Codex"}).Contains(m.Backend))throw new Exception("잘못된 사원 상태");}return d;}
 void Export(){var m=Data.Members.First(a=>a.Id==Selected);if(!m.Active){MessageBox.Show("먼저 사원을 배치해 주세요.");return;}using(var d=new SaveFileDialog{Filter="Markdown|*.md",FileName=m.Id+"-task.md"})if(d.ShowDialog()==DialogResult.OK){File.WriteAllText(d.FileName,"# Small Lab task\n\nWorker: "+m.Name+"\nRole: "+m.Role+"\nBackend: "+m.Backend+"\nModel preference: "+m.Model+"\nWorking directory: "+m.Folder+"\n\n## Task\n"+m.Task+"\n\n## Skill\n"+(m.Id=="literature-1"?"Read skills/small-lab/scientific-reading/SKILL.md and its original-source references.":"Read skills/small-lab/SKILL.md.")+"\n\nThis is a task brief, not proof of execution. Report observed status and artifact paths truthfully.\n",new UTF8Encoding(false));MessageBox.Show("작업 지시서를 저장했습니다. 선택한 환경에서 실행할 때 사용하세요.");}}
 public static State Defaults(){State d=new State();string[][] roles={new[]{"Architect","Writer","Translator","Editor","Reference"},new[]{"Planner","Origin","Corel","Reviewer"},new[]{"Planner","Maker","Formatter"},new[]{"Recorder","Analyst","Fitter"},new[]{"Developer","Operator","Interpreter"},new[]{"Searcher","Scientific Reader","Mapper"},new[]{"Mail","Admin","Scheduler"}};string[] teams={"논문 작성팀","그림 제작팀","발표 제작팀","실험 · 분석팀","계산팀","문헌팀","행정 · 일정팀"};string[] ids={"writing","figures","presentation","experiment","computation","literature","operations"};for(int t=0;t<7;t++)for(int i=0;i<roles[t].Length;i++)d.Members.Add(new Member{Id=ids[t]+"-"+i,Name=roles[t][i],Role=roles[t][i],Team=teams[t],Active=t==5&&i==1});d.Members.Add(new Member{Id="manager",Name="총괄자",Role="Manager",Team="총괄자실",Active=true});return d;}
 public void Snapshot(string path){using(var bmp=new Bitmap(ClientSize.Width,ClientSize.Height)){DrawToBitmap(bmp,new Rectangle(Point.Empty,ClientSize));bmp.Save(path,System.Drawing.Imaging.ImageFormat.Png);}}
}
public static class Program {
 [STAThread] public static int Main(string[] args){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);string state=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SmallLab","office-state.json");for(int i=0;i<args.Length-1;i++)if(args[i]=="--state")state=Path.GetFullPath(args[i+1]);
 string lib=null,output=null;for(int i=0;i<args.Length-1;i++){if(args[i]=="--library")lib=Path.GetFullPath(args[i+1]);if(args[i]=="--output")output=Path.GetFullPath(args[i+1]);}Paths.Load(lib,output);
 if(args.Contains("--library-test"))return LibraryTest.Run();
 if(args.Length==2&&args[0]=="--write-default-state"){File.WriteAllText(args[1],new JavaScriptSerializer().Serialize(SmallLab.Main.Defaults()),new UTF8Encoding(false));return 0;} if(args.Contains("--self-test")){string path=Path.Combine(Path.GetTempPath(),"small-lab-test-"+Guid.NewGuid()+".json");try{using(var f=new Main(path)){if(f.Data.Members.Count!=25||f.Data.Members.Count(a=>a.Active)!=2)throw new Exception("Seat count");f.ShowLiterature();Application.DoEvents();if(!f.ShowingLiterature)throw new Exception("Literature panel");f.ShowMemberEditor();f.Show();Application.DoEvents();f.VerifyConfiguration();string id="literature-1";f.SelectMember(id);f.Data.Members.First(a=>a.Id==id).Task="검증 · Unicode";f.SaveState();var data=new JavaScriptSerializer().Deserialize<State>(File.ReadAllText(path));if(data.Members.First(a=>a.Id==id).Task!="검증 · Unicode")throw new Exception("Persistence");f.Snapshot(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"office-preview.png"));f.Close();}File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"self-test.txt"),"PASS: 25 seats; 2 active; Unicode JSON persistence; dropdown initialization; UI editing; form rendering; screenshot"+"; "+LibraryTest.Check(),Encoding.UTF8);return 0;}catch(Exception ex){File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"self-test.txt"),ex.ToString());return 1;}finally{if(File.Exists(path))File.Delete(path);if(File.Exists(path+".bak"))File.Delete(path+".bak");}}
 try{Paths.Ensure();}catch(Exception ex){MessageBox.Show("문헌 라이브러리 폴더를 만들지 못했습니다.\n"+ex.Message,"Small Lab");}
 Application.Run(new Main(state));return 0; }
}
}





