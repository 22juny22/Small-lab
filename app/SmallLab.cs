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
 public Office(Main h){Host=h;DoubleBuffered=true;BackColor=Color.FromArgb(230,235,233);Dock=DockStyle.Fill;Cursor=Cursors.Hand;
 string[] names={"���� �ۼ���","�׸� ������","��ǥ ������","���� �� �м���","�����","������","���� �� ������","�Ѱ��ڽ�","���� �����"};
 string[] subs={"WRITING / 5 SEATS","FIGURES / 4 SEATS","PRESENTATION / 3 SEATS","EXPERIMENT / 3 SEATS","COMPUTATION / 3 SEATS","LITERATURE / 3 SEATS","OPERATIONS / 3 SEATS","DIRECTOR / 1 SEAT","MEETING ROOM"};
 int[] caps={5,4,3,3,3,3,3,1,0};Color[] colors={Color.FromArgb(96,133,175),Color.FromArgb(163,122,99),Color.FromArgb(151,132,172),Color.FromArgb(93,151,143),Color.FromArgb(111,132,162),Color.FromArgb(174,146,76),Color.FromArgb(127,145,112),Color.FromArgb(58,111,104),Color.FromArgb(121,133,139)};
 for(int i=0;i<9;i++)Rooms.Add(new Room(names[i],subs[i],caps[i],28+(i%3)*338,30+(i/3)*260,colors[i]));
 MouseClick+=(s,e)=>{PointF p=new PointF((e.X-OX)/Scale,(e.Y-OY)/Scale);foreach(var seat in Seats)if(seat.Value.Contains(p)){Host.SelectMember(seat.Key);break;}};
 }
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
 Scale=Math.Min(ClientSize.Width/1042f,ClientSize.Height/830f);OX=(ClientSize.Width-1042*Scale)/2;OY=(ClientSize.Height-830*Scale)/2;g.TranslateTransform(OX,OY);g.ScaleTransform(Scale,Scale);
 using(var b=new SolidBrush(Color.FromArgb(218,227,222)))g.FillRectangle(b,10,10,1020,810);
 using(var p=new Pen(Color.FromArgb(210,219,214),1))for(int y=10;y<820;y+=22)g.DrawLine(p,10,y,1030,y);
 Seats.Clear();foreach(Room r in Rooms){var q=r.Rect;
 using(var b=new SolidBrush(Color.FromArgb(192,204,200)))g.FillRectangle(b,q.X+4,q.Y+6,q.Width,q.Height);
 using(var b=new SolidBrush(Color.FromArgb(247,246,239)))g.FillRectangle(b,q);
 using(var b=new SolidBrush(r.Color))g.FillRectangle(b,q.X,q.Y,q.Width,5);
 Text(g,r.Name,q.X+14,q.Y+13,12,Color.FromArgb(46,64,66),true);Text(g,r.Sub,q.X+14,q.Y+36,7,Color.FromArgb(126,140,139));
 // Window and small indoor plant.
 using(var b=new SolidBrush(Color.FromArgb(204,225,226)))g.FillRectangle(b,q.Right-65,q.Y+16,48,25);
 using(var p=new Pen(Color.FromArgb(245,250,249),3))g.DrawLine(p,q.Right-41,q.Y+16,q.Right-41,q.Y+41);
 using(var b=new SolidBrush(Color.FromArgb(172,135,105)))g.FillRectangle(b,q.Right-28,q.Bottom-27,12,14);
 using(var b=new SolidBrush(Color.FromArgb(104,145,115))){g.FillEllipse(b,q.Right-34,q.Bottom-46,17,25);g.FillEllipse(b,q.Right-23,q.Bottom-42,15,20);}
 if(r.Capacity==0){using(var b=new SolidBrush(Color.FromArgb(174,151,122)))g.FillEllipse(b,q.X+72,q.Y+78,164,83);for(int k=0;k<4;k++){using(var b=new SolidBrush(Color.FromArgb(125,149,151)))g.FillRectangle(b,q.X+85+k*38,q.Y+174,24,13);}Text(g,"���� ������� ���� ����",q.X+65,q.Bottom-28,9,Color.FromArgb(140,145,139));continue;}
 var members=Host.Data.Members.Where(a=>a.Team==r.Name).ToList();
 for(int i=0;i<members.Count;i++){Member m=members[i];float x=q.X+19+(i%3)*94,y=q.Y+70+(i/3)*76;RectangleF hit=new RectangleF(x-4,y-5,90,75);Seats[m.Id]=hit;
 if(Host.Selected==m.Id){using(var b=new SolidBrush(Color.FromArgb(31,r.Color)))g.FillRectangle(b,hit);using(var p=new Pen(r.Color,2))g.DrawRectangle(p,hit.X,hit.Y,hit.Width,hit.Height);}
 using(var b=new SolidBrush(Color.FromArgb(200,184,159)))g.FillRectangle(b,x,y,77,28);
 using(var b=new SolidBrush(Color.FromArgb(50,68,73)))g.FillRectangle(b,x+22,y-7,31,20);
 using(var b=new SolidBrush(m.Active?Color.FromArgb(164,211,206):Color.FromArgb(199,211,208)))g.FillRectangle(b,x+25,y-4,25,14);
 using(var b=new SolidBrush(Color.FromArgb(80,93,93)))g.FillRectangle(b,x+33,y+13,10,4);
 using(var b=new SolidBrush(Color.FromArgb(156,170,168)))g.FillRectangle(b,x+25,y+35,28,12);
 if(m.Active&&m.Location=="desk")Person(g,x+39,y+39,r.Color,m.Status=="working");
 Text(g,m.Active?(m.Id=="literature-1"?"Reader":m.Name):m.Role,x-1,y+57,7.2f,m.Active?Color.FromArgb(49,80,77):Color.FromArgb(149,156,151),m.Active);
 }
 }
 foreach(Member m in Host.Data.Members.Where(a=>a.Active&&a.Location!="desk")){float x=0,y=0;Room target=Rooms[8];if(m.Location=="approval")target=Rooms[7];if(m.Location=="handoff"){x=520+(float)Math.Sin(Tick*.04)*120;y=274;}else{x=target.Rect.X+120+(m.Id=="manager"?0:66);y=target.Rect.Y+135;}Person(g,x,y,Color.FromArgb(61,129,118),m.Status=="working");Text(g,m.Name,x-27,y+29,8,Color.FromArgb(43,77,70));}
 Text(g,"SMALL LAB   /   7 TEAMS �� 24 TEAM SEATS + DIRECTOR",30,804,8,Color.FromArgb(92,116,108),true);
 }
}
public class Main:Form {
 public State Data;public string Selected="manager";public Office Floor;string StatePath;DateTime Stamp;bool Loading=false;Panel Side;ListBox Roster;Label Info,Connection,Headline;TextBox NameBox,ModelBox,FolderBox,TaskBox;ComboBox BackendBox,StatusBox,LocationBox;Button SaveButton;Timer Clock;JavaScriptSerializer Json=new JavaScriptSerializer();
 static Color Ink=Color.FromArgb(37,58,58),Green=Color.FromArgb(43,111,98);
 public Main(string statePath){StatePath=statePath;Text="Small Lab ? Research Office";Width=1530;Height=1010;MinimumSize=new Size(1180,850);StartPosition=FormStartPosition.CenterScreen;Font=new Font("Malgun Gothic",9);BackColor=Color.FromArgb(245,247,243);
 Data=Defaults();if(File.Exists(StatePath)){try{Data=ReadState(StatePath);}catch(Exception ex){MessageBox.Show("���� ������ ���� ���߽��ϴ�. ������ �����ϰ� �⺻ ���¸� ǥ���մϴ�.\n"+ex.Message);StatePath=Path.Combine(Path.GetDirectoryName(StatePath),"recovered-state.json");}}
 Panel top=new Panel{Dock=DockStyle.Top,Height=92,BackColor=Color.FromArgb(35,61,57)};top.Paint+=(s,e)=>{using(var f=new Font("Segoe UI",22,FontStyle.Bold))e.Graphics.DrawString("small lab",f,Brushes.White,26,13);using(var f=new Font("Malgun Gothic",9))e.Graphics.DrawString("������ �̾����� ���� ���ǽ�     /     OFFICE v0.1",f,new SolidBrush(Color.FromArgb(180,208,197)),29,55);};Controls.Add(top);
 Side=new Panel{Dock=DockStyle.Right,Width=358,BackColor=Color.FromArgb(250,251,248),AutoScroll=true,Padding=new Padding(18)};Controls.Add(Side);Floor=new Office(this);Controls.Add(Floor);Floor.BringToFront();
 int y=16;Headline=LabelAt("PEOPLE & WORKSPACE",18,y,310,25,11,true);y+=32;Info=LabelAt("",18,y,316,27,9,false);y+=35;
 Roster=new ListBox{Left=18,Top=y,Width=310,Height=128,BorderStyle=BorderStyle.FixedSingle,IntegralHeight=false,BackColor=Color.FromArgb(242,246,241)};Side.Controls.Add(Roster);Roster.SelectedIndexChanged+=(s,e)=>{if(!Loading&&Roster.SelectedItem!=null)SelectMember(((Item)Roster.SelectedItem).Id);};y+=141;
 Connection=LabelAt("AI �̿��� �� ���� ���� / ���� ǥ��",18,y,315,36,9,true);Connection.ForeColor=Color.FromArgb(151,113,59);y+=43;
 LabelAt("��� �̸�",18,y,310,20,8,false);y+=22;NameBox=TextAt(y);y+=37;
 LabelAt("���� ȯ��",18,y,148,20,8,false);LabelAt("����",180,y,148,20,8,false);y+=22;
 BackendBox=ComboAt(18,y,148,new[]{"Chat","Codex"});StatusBox=ComboAt(180,y,148,new[]{"idle","working","waiting","blocked","done"});y+=37;
 LabelAt("�𵨸� (������ �� ���� ���� ��)",18,y,310,20,8,false);y+=22;ModelBox=TextAt(y);y+=37;
 LabelAt("�۾� ����",18,y,310,20,8,false);y+=22;FolderBox=TextAt(y);FolderBox.Width=262;Button browse=ButtonAt("��",286,y,42,27);browse.Click+=(s,e)=>{using(var d=new FolderBrowserDialog()){if(Directory.Exists(FolderBox.Text))d.SelectedPath=FolderBox.Text;if(d.ShowDialog()==DialogResult.OK)FolderBox.Text=d.SelectedPath;}};y+=37;
 LabelAt("���� ����",18,y,310,20,8,false);y+=22;TaskBox=TextAt(y);TaskBox.Multiline=true;TaskBox.Height=65;TaskBox.ScrollBars=ScrollBars.Vertical;y+=76;
 LabelAt("��ġ / �ൿ",18,y,310,20,8,false);y+=22;LocationBox=ComboAt(18,y,310,new[]{"desk","meeting","approval","handoff"});y+=38;
 SaveButton=ButtonAt("���� ����",18,y,150,34);SaveButton.BackColor=Green;SaveButton.ForeColor=Color.White;SaveButton.Click+=(s,e)=>SaveSelected();Button export=ButtonAt("�۾� ���ü� ��������",178,y,150,34);export.Click+=(s,e)=>Export();y+=46;
 var help=LabelAt("å��: �۾�   ȸ�ǽ�: ���� ����\n�Ѱ��ڽ�: ���� ��û   ����: ��� ����\n\n���´� ���� �����ϰų� �ܺ� ���� ���Ϸ� �����մϴ�. �� ���ø����� AI�� ��������� �ʽ��ϴ�.",18,y,310,105,8,false);help.ForeColor=Color.FromArgb(122,135,127);y+=110;
 Button folder=ButtonAt("���� ���� ��ġ ����",18,y,310,29);folder.Click+=(s,e)=>System.Diagnostics.Process.Start("explorer.exe",Path.GetDirectoryName(StatePath));
 BackendBox.SelectedIndexChanged+=(s,e)=>{FolderBox.Enabled=BackendBox.Text=="Codex";browse.Enabled=FolderBox.Enabled;};
 RefreshRoster();SelectMember(Selected);if(!File.Exists(StatePath))SaveState();Stamp=File.GetLastWriteTimeUtc(StatePath);
 Clock=new Timer{Interval=100};Clock.Tick+=(s,e)=>{Floor.Tick++;Floor.Invalidate();if(Floor.Tick%20==0)ReloadExternal();};Clock.Start();
 }
 Label LabelAt(string t,int x,int y,int w,int h,float size,bool bold){Label l=new Label{Text=t,Left=x,Top=y,Width=w,Height=h,ForeColor=Ink,Font=new Font("Malgun Gothic",size,bold?FontStyle.Bold:FontStyle.Regular)};Side.Controls.Add(l);return l;}
 TextBox TextAt(int y){var t=new TextBox{Left=18,Top=y,Width=310,Height=27,BorderStyle=BorderStyle.FixedSingle};Side.Controls.Add(t);return t;}
 ComboBox ComboAt(int x,int y,int w,string[] values){var c=new ComboBox{Left=x,Top=y,Width=w,DropDownStyle=ComboBoxStyle.DropDownList};c.Items.AddRange(values);Side.Controls.Add(c);return c;}
 Button ButtonAt(string text,int x,int y,int w,int h){var b=new Button{Text=text,Left=x,Top=y,Width=w,Height=h,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(237,242,235),ForeColor=Ink};b.FlatAppearance.BorderColor=Color.FromArgb(210,222,212);Side.Controls.Add(b);return b;}
 class Item {public string Id,Text;public override string ToString(){return Text;}}
 void RefreshRoster(){Loading=true;Roster.Items.Clear();foreach(var m in Data.Members.Where(a=>a.Active))Roster.Items.Add(new Item{Id=m.Id,Text=(m.Status=="working"?"�� ":"�� ")+m.Name+"  /  "+m.Status});Info.Text=Data.Members.Count(a=>a.Active)+"�� ��ġ  ��  "+(25-Data.Members.Count(a=>a.Active))+"�� ��� ����";Loading=false;}
 public void SelectMember(string id){var m=Data.Members.FirstOrDefault(a=>a.Id==id);if(m==null)return;Selected=id;Loading=true;NameBox.Text=m.Active?m.Name:m.Role;BackendBox.SelectedIndex=BackendBox.FindStringExact(m.Backend);ModelBox.Text=m.Model;FolderBox.Text=m.Folder;StatusBox.SelectedIndex=StatusBox.FindStringExact(m.Status);TaskBox.Text=m.Task;LocationBox.SelectedIndex=LocationBox.FindStringExact(m.Location);Headline.Text=m.Team+" / "+m.Role;Connection.Text="AI �̿��� �� ���� ���� / ���� ǥ��\n��ų: "+(m.Id=="literature-1"?"Scientific Reading":m.Id=="manager"?"Small Lab":"�̹���");SaveButton.Text=m.Active?"���� ����":"�� �ڸ��� ��� ��ġ";for(int i=0;i<Roster.Items.Count;i++)if(((Item)Roster.Items[i]).Id==id)Roster.SelectedIndex=i;Loading=false;Floor.Invalidate();}
 public void SaveSelected(){var m=Data.Members.First(a=>a.Id==Selected);if(string.IsNullOrWhiteSpace(NameBox.Text)){MessageBox.Show("��� �̸��� �Է��� �ּ���.");return;}if(BackendBox.Text=="Codex"&&FolderBox.Text.Length>0&&!Directory.Exists(FolderBox.Text)){MessageBox.Show("�۾� ������ �������� �ʽ��ϴ�.");return;}var old=Json.Serialize(Data);m.Active=true;m.Name=NameBox.Text.Trim();m.Backend=BackendBox.Text;m.Model=ModelBox.Text.Trim();m.Folder=FolderBox.Text.Trim();m.Status=StatusBox.Text;m.Task=TaskBox.Text;m.Location=LocationBox.Text;try{SaveState();RefreshRoster();SelectMember(m.Id);}catch(Exception ex){Data=Json.Deserialize<State>(old);MessageBox.Show("�������� ���߽��ϴ�.\n"+ex.Message);}}
 public void VerifyConfiguration(){SelectMember("literature-1");if(BackendBox.Text!="Codex"||StatusBox.Text!="idle"||LocationBox.Text!="desk")throw new Exception("Dropdown initialization");ModelBox.Text="test-model";FolderBox.Text=Path.GetTempPath();TaskBox.Text="���� �� SI ����";StatusBox.SelectedIndex=StatusBox.FindStringExact("working");LocationBox.SelectedIndex=LocationBox.FindStringExact("meeting");SaveSelected();var m=Data.Members.First(a=>a.Id=="literature-1");if(m.Model!="test-model"||m.Status!="working"||m.Location!="meeting")throw new Exception("Editor save");Floor.Invalidate();Application.DoEvents();m.Model="";m.Folder="";m.Task="";m.Status="idle";m.Location="desk";SaveState();RefreshRoster();SelectMember("literature-1");}
 public void SaveState(){Directory.CreateDirectory(Path.GetDirectoryName(StatePath));string temp=StatePath+".tmp";File.WriteAllText(temp,Json.Serialize(Data),new UTF8Encoding(false));if(File.Exists(StatePath))File.Replace(temp,StatePath,StatePath+".bak");else File.Move(temp,StatePath);Stamp=File.GetLastWriteTimeUtc(StatePath);}
 void ReloadExternal(){if(!File.Exists(StatePath))return;DateTime now=File.GetLastWriteTimeUtc(StatePath);if(now==Stamp)return;try{Data=ReadState(StatePath);Stamp=now;RefreshRoster();SelectMember(Selected);}catch{Connection.Text="�ܺ� ���� ���� ���� �� ���� ���� ����";}}
 State ReadState(string path){State d=Json.Deserialize<State>(File.ReadAllText(path));if(d==null||d.Version!=1||d.Members==null||d.Members.Count!=25)throw new Exception("�������� �ʴ� ���� ����");State expected=Defaults();if(d.Members.Select(a=>a.Id).Distinct().Count()!=25)throw new Exception("�ߺ� ��� ID");foreach(var m in d.Members){var seat=expected.Members.FirstOrDefault(a=>a.Id==m.Id);if(seat==null||seat.Team!=m.Team||seat.Role!=m.Role||!(new[]{"idle","working","waiting","blocked","done"}).Contains(m.Status)||!(new[]{"desk","meeting","approval","handoff"}).Contains(m.Location)||!(new[]{"Chat","Codex"}).Contains(m.Backend))throw new Exception("�߸��� ��� ����");}return d;}
 void Export(){var m=Data.Members.First(a=>a.Id==Selected);if(!m.Active){MessageBox.Show("���� ����� ��ġ�� �ּ���.");return;}using(var d=new SaveFileDialog{Filter="Markdown|*.md",FileName=m.Id+"-task.md"})if(d.ShowDialog()==DialogResult.OK){File.WriteAllText(d.FileName,"# Small Lab task\n\nWorker: "+m.Name+"\nRole: "+m.Role+"\nBackend: "+m.Backend+"\nModel preference: "+m.Model+"\nWorking directory: "+m.Folder+"\n\n## Task\n"+m.Task+"\n\n## Skill\n"+(m.Id=="literature-1"?"Read skills/small-lab/scientific-reading/SKILL.md and its original-source references.":"Read skills/small-lab/SKILL.md.")+"\n\nThis is a task brief, not proof of execution. Report observed status and artifact paths truthfully.\n",new UTF8Encoding(false));MessageBox.Show("�۾� ���ü��� �����߽��ϴ�. ������ ȯ�濡�� ������ �� ����ϼ���.");}}
 public static State Defaults(){State d=new State();string[][] roles={new[]{"Architect","Writer","Translator","Editor","Reference"},new[]{"Planner","Origin","Corel","Reviewer"},new[]{"Planner","Maker","Formatter"},new[]{"Recorder","Analyst","Fitter"},new[]{"Developer","Operator","Interpreter"},new[]{"Searcher","Scientific Reader","Mapper"},new[]{"Mail","Admin","Scheduler"}};string[] teams={"���� �ۼ���","�׸� ������","��ǥ ������","���� �� �м���","�����","������","���� �� ������"};string[] ids={"writing","figures","presentation","experiment","computation","literature","operations"};for(int t=0;t<7;t++)for(int i=0;i<roles[t].Length;i++)d.Members.Add(new Member{Id=ids[t]+"-"+i,Name=roles[t][i],Role=roles[t][i],Team=teams[t],Active=t==5&&i==1});d.Members.Add(new Member{Id="manager",Name="�Ѱ���",Role="Manager",Team="�Ѱ��ڽ�",Active=true});return d;}
 public void Snapshot(string path){using(var bmp=new Bitmap(ClientSize.Width,ClientSize.Height)){DrawToBitmap(bmp,new Rectangle(Point.Empty,ClientSize));bmp.Save(path,System.Drawing.Imaging.ImageFormat.Png);}}
}
public static class Program {
 [STAThread] public static int Main(string[] args){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);string state=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SmallLab","office-state.json");for(int i=0;i<args.Length-1;i++)if(args[i]=="--state")state=Path.GetFullPath(args[i+1]);
 if(args.Length==2&&args[0]=="--write-default-state"){File.WriteAllText(args[1],new JavaScriptSerializer().Serialize(SmallLab.Main.Defaults()),new UTF8Encoding(false));return 0;} if(args.Contains("--self-test")){string path=Path.Combine(Path.GetTempPath(),"small-lab-test-"+Guid.NewGuid()+".json");try{using(var f=new Main(path)){if(f.Data.Members.Count!=25||f.Data.Members.Count(a=>a.Active)!=2)throw new Exception("Seat count");f.Show();Application.DoEvents();f.VerifyConfiguration();string id="literature-1";f.SelectMember(id);f.Data.Members.First(a=>a.Id==id).Task="���� �� Unicode";f.SaveState();var data=new JavaScriptSerializer().Deserialize<State>(File.ReadAllText(path));if(data.Members.First(a=>a.Id==id).Task!="���� �� Unicode")throw new Exception("Persistence");f.Snapshot(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"office-preview.png"));f.Close();}File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"self-test.txt"),"PASS: 25 seats; 2 active; Unicode JSON persistence; dropdown initialization; UI editing; form rendering; screenshot",Encoding.UTF8);return 0;}catch(Exception ex){File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"self-test.txt"),ex.ToString());return 1;}finally{if(File.Exists(path))File.Delete(path);if(File.Exists(path+".bak"))File.Delete(path+".bak");}}
 Application.Run(new Main(state));return 0; }
}
}





