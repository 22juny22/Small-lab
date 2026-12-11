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
public class CollaborationMember { public string status,task,agent_id,location,backend,model; }
public class CollaborationSnapshot { public string run_id,status,updated_at,title; public int round,max_rounds; public Dictionary<string,CollaborationMember> members; }
public class Usage { public string date,account_quota_label; public bool observed; public long total_tokens,dark_circle_threshold=50000,heavy_threshold=100000; public Dictionary<string,long> by_member=new Dictionary<string,long>(); }
public class State { public int Version=1; public int Staffing; public List<Member> Members=new List<Member>(); }
public class Room { public string Name,Sub; public int Capacity; public RectangleF Rect; public Color Color; public Room(string n,string s,int c,int x,int y,Color color){Name=n;Sub=s;Capacity=c;Rect=new RectangleF(x,y,310,224);Color=color;} }
public class Office : Control {
 public Main Host; public List<Room> Rooms=new List<Room>(); public Dictionary<string,RectangleF> Seats=new Dictionary<string,RectangleF>(); public new float Scale=1; public float OX,OY; public int Tick;
 // Building layout: 3 x 3 rooms with wide corridors between them; the meeting room sits in the middle.
 public const float RoomW=310,RoomH=224,Edge=64,Corridor=116;
 public const float LoungeH=160;
 public static readonly float WorldW=Edge*2+RoomW*3+Corridor*2,WorldH=Edge*2+RoomH*3+Corridor*3+LoungeH;
 readonly Random WanderRandom=new Random();readonly Dictionary<string,PointF> Wander=new Dictionary<string,PointF>(),WanderTargets=new Dictionary<string,PointF>();
 bool viewReady,dragging,mouseDown;Point downAt;float downOX,downOY;
 // 사원 잡아 옮기기: 누르고 끌면 버둥거리며 따라오고, 놓으면 잠시 뒤 제자리로 걸어 돌아간다.
 readonly Dictionary<string,RectangleF> PersonHits=new Dictionary<string,RectangleF>();readonly Dictionary<string,PointF> Dropped=new Dictionary<string,PointF>();readonly Dictionary<string,int> DropTick=new Dictionary<string,int>();
 readonly Dictionary<string,int> NextMove=new Dictionary<string,int>();readonly Dictionary<string,float> Pace=new Dictionary<string,float>();
 string CarryId;PointF CarryPos;Point CarryFrom;
 // 움직임: 사원마다 지금 그려진 위치(Cur)를 목표 자리로 조금씩 옮긴다. 일이 생기면 뛰어가고, 상태가 바뀌면 말풍선을 띄운다.
 readonly Dictionary<string,PointF> Cur=new Dictionary<string,PointF>();readonly Dictionary<string,string> PrevStatus=new Dictionary<string,string>();readonly Dictionary<string,Tuple<string,int>> Bubbles=new Dictionary<string,Tuple<string,int>>();
 public void Say(string id,string text,int ticks=90){if(!string.IsNullOrEmpty(text))Bubbles[id]=Tuple.Create(text,Tick+ticks);}
 // 길 찾기: 방 안 → 그 방 문 → 복도 중심선 → 목적지 방 문 → 방 안. 벽을 뚫고 지나가지 않는다.
 readonly Dictionary<string,List<PointF>> Paths=new Dictionary<string,List<PointF>>();readonly Dictionary<string,PointF> PathGoal=new Dictionary<string,PointF>();
 int ZoneOf(PointF p){for(int i=0;i<Rooms.Count;i++)if(Rooms[i].Rect.Contains(p))return i;return -1;}
 // 문 바로 안쪽 점과 복도 쪽 점. 왼쪽 열은 오른쪽 문, 오른쪽 열은 왼쪽 문, 가운데 열은 아래 문, 휴게실은 위쪽 두 문.
 void Door(int zone,PointF near,out PointF inside,out PointF outside){var q=Rooms[zone].Rect;
  if(Rooms[zone].Name=="휴게실"){float cx=Math.Abs(near.X-Building.ColGap(0))<Math.Abs(near.X-Building.ColGap(1))?Building.ColGap(0):Building.ColGap(1);inside=new PointF(cx,q.Y+30);outside=new PointF(cx,Building.RowGap(2));return;}
  int col=zone%3,row=zone/3;
  if(col==1){inside=new PointF(q.X+q.Width/2,q.Bottom-26);outside=new PointF(q.X+q.Width/2,Building.RowGap(row));return;}
  float dy=q.Y+q.Height/2+6+19;
  if(col==0){inside=new PointF(q.Right-26,dy);outside=new PointF(Building.ColGap(0),dy);}else{inside=new PointF(q.X+26,dy);outside=new PointF(Building.ColGap(1),dy);}}
 // 복도 위의 두 점 사이: 세로 복도(ColGap)와 가로 복도(RowGap)만 따라 걷는다.
 static float Nearest(float v,Func<int,float> line,int n){float best=line(0);for(int i=1;i<n;i++)if(Math.Abs(line(i)-v)<Math.Abs(best-v))best=line(i);return best;}
 List<PointF> Hall(PointF a,PointF b){var r=new List<PointF>();
  Func<PointF,PointF> toVertical=p=>Math.Abs(p.X-Building.ColGap(0))<1||Math.Abs(p.X-Building.ColGap(1))<1?p:new PointF(Nearest(p.X,Building.ColGap,2),Nearest(p.Y,Building.RowGap,3));
  PointF a2=toVertical(a),b2=toVertical(b);if(a2!=a){if(Math.Abs(a.Y-a2.Y)>1)r.Add(new PointF(a.X,a2.Y));r.Add(a2);}
  if(Math.Abs(a2.X-b2.X)>1){float row=Nearest((a2.Y+b2.Y)/2,Building.RowGap,3);r.Add(new PointF(a2.X,row));r.Add(new PointF(b2.X,row));}
  r.Add(b2);if(b2!=b){if(Math.Abs(b.Y-b2.Y)>1)r.Add(new PointF(b.X,b2.Y));r.Add(b);}return r;}
 List<PointF> Route(PointF from,PointF to){int za=ZoneOf(from),zb=ZoneOf(to);var r=new List<PointF>();if(za==zb&&za>=0){r.Add(to);return r;}
  PointF start=from,end=to,inA,outA,inB=to,outB;
  if(za>=0){Door(za,to,out inA,out outA);r.Add(inA);r.Add(outA);start=outA;}
  else{start=new PointF(Math.Abs(from.X-Nearest(from.X,Building.ColGap,2))<Math.Abs(from.Y-Nearest(from.Y,Building.RowGap,3))?Nearest(from.X,Building.ColGap,2):from.X,Math.Abs(from.X-Nearest(from.X,Building.ColGap,2))<Math.Abs(from.Y-Nearest(from.Y,Building.RowGap,3))?from.Y:Nearest(from.Y,Building.RowGap,3));r.Add(start);}
  if(zb>=0){Door(zb,start,out inB,out outB);end=outB;}
  r.AddRange(Hall(start,end));
  if(zb>=0){r.Add(inB);r.Add(to);}else if(r.Count==0||r[r.Count-1]!=to)r.Add(to);
  return r;}
 public Office(Main h){Host=h;DoubleBuffered=true;SetStyle(ControlStyles.Selectable,true);TabStop=true;BackColor=Color.FromArgb(196,207,200);Dock=DockStyle.Fill;Cursor=Cursors.Default;
 string[] names={"논문 작성팀","그림 제작팀","발표 제작팀","문헌팀","공동 검토실","실험 · 분석팀","행정 · 일정팀","총괄자실","계산팀"};
 var subs=new Dictionary<string,string>{{"논문 작성팀","WRITING / 5 SEATS"},{"그림 제작팀","FIGURES / 4 SEATS"},{"발표 제작팀","PRESENTATION / 3 SEATS"},{"실험 · 분석팀","EXPERIMENT / 3 SEATS"},{"계산팀","COMPUTATION / 3 SEATS"},{"문헌팀","LITERATURE / 3 SEATS"},{"행정 · 일정팀","OPERATIONS / 3 SEATS"},{"총괄자실","DIRECTOR / 1 SEAT"},{"공동 검토실","MEETING ROOM"}};
 var caps=new Dictionary<string,int>{{"논문 작성팀",5},{"그림 제작팀",4},{"발표 제작팀",3},{"실험 · 분석팀",3},{"계산팀",3},{"문헌팀",3},{"행정 · 일정팀",3},{"총괄자실",1},{"공동 검토실",0}};
 var colors=new Dictionary<string,Color>{{"논문 작성팀",Color.FromArgb(96,133,175)},{"그림 제작팀",Color.FromArgb(163,122,99)},{"발표 제작팀",Color.FromArgb(151,132,172)},{"실험 · 분석팀",Color.FromArgb(93,151,143)},{"계산팀",Color.FromArgb(111,132,162)},{"문헌팀",Color.FromArgb(174,146,76)},{"행정 · 일정팀",Color.FromArgb(127,145,112)},{"총괄자실",Color.FromArgb(58,111,104)},{"공동 검토실",Color.FromArgb(121,133,139)}};
 for(int i=0;i<9;i++){string n=names[i];Rooms.Add(new Room(n,subs[n],caps[n],(int)(Edge+(i%3)*(RoomW+Corridor)),(int)(Edge+(i/3)*(RoomH+Corridor)),colors[n]));}
 var lounge=new Room("휴게실","LOUNGE / 쉬어 가는 곳",0,(int)Edge,(int)(Edge+3*(RoomH+Corridor)),Color.FromArgb(136,155,118));lounge.Rect=new RectangleF(Edge,Edge+3*(RoomH+Corridor),RoomW*3+Corridor*2,LoungeH);Rooms.Add(lounge);
 // Drag to pan, wheel to zoom, click (without dragging) on a seat or the Literature room.
 MouseDown+=(s,e)=>{if(e.Button!=MouseButtons.Left)return;Focus();PointF wp=ToWorld(e.Location);foreach(var ph in PersonHits)if(ph.Value.Contains(wp)){CarryId=ph.Key;CarryPos=wp;CarryFrom=e.Location;Dropped.Remove(ph.Key);Cursor=Cursors.Hand;Invalidate();return;}mouseDown=true;dragging=false;downAt=e.Location;downOX=OX;downOY=OY;};
 MouseMove+=(s,e)=>{
  if(CarryId!=null){CarryPos=ToWorld(e.Location);Invalidate();return;}
  if(mouseDown&&(dragging||Math.Abs(e.X-downAt.X)+Math.Abs(e.Y-downAt.Y)>5)){dragging=true;OX=downOX+e.X-downAt.X;OY=downOY+e.Y-downAt.Y;ClampView();Cursor=Cursors.SizeAll;Invalidate();return;}
  PointF p=ToWorld(e.Location);bool hot=PersonHits.Values.Any(v=>v.Contains(p))||Seats.Values.Any(v=>v.Contains(p))||Rooms.Any(r=>r.Name=="문헌팀"&&r.Rect.Contains(p));Cursor=hot?Cursors.Hand:Cursors.Default;};
 MouseUp+=(s,e)=>{if(e.Button==MouseButtons.Left&&CarryId!=null&&Math.Abs(e.X-CarryFrom.X)+Math.Abs(e.Y-CarryFrom.Y)<6){string id=CarryId;CarryId=null;Cursor=Cursors.Default;Invalidate();if(id!=null&&Seats.ContainsKey(id)){Host.ShowMemberEditor();Host.SelectMember(id);}return;}if(e.Button==MouseButtons.Left&&CarryId!=null){Dropped[CarryId]=CarryPos;DropTick[CarryId]=Tick;Cur[CarryId]=new PointF(CarryPos.X,CarryPos.Y+26);Say(CarryId,new[]{"으악! 내려 주세요!","어지러워요…","여기가 어디죠?","일하러 가야 하는데!"}[WanderRandom.Next(4)],30);CarryId=null;Cursor=Cursors.Default;Invalidate();return;}if(e.Button!=MouseButtons.Left||!mouseDown)return;mouseDown=false;bool wasDrag=dragging;dragging=false;Cursor=Cursors.Default;if(wasDrag)return;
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
 public void UpdateWander(){
  foreach(var member in Host.DisplayMembers.Where(m=>m.Active)){
   bool busy=member.Status=="working"||member.Status=="waiting"||member.Status=="queued";
   if(busy){Wander.Remove(member.Id);WanderTargets.Remove(member.Id);continue;}
   PointF current;if(!Wander.TryGetValue(member.Id,out current))current=new PointF(0,0);
   PointF target;if(!WanderTargets.TryGetValue(member.Id,out target))target=current;
   int due;if(!NextMove.TryGetValue(member.Id,out due)){due=Tick+WanderRandom.Next(5,160);NextMove[member.Id]=due;Pace[member.Id]=0.8f+(float)WanderRandom.NextDouble()*1.7f;}
   if(Tick>=due){NextMove[member.Id]=Tick+WanderRandom.Next(30,260);if(WanderRandom.Next(4)==0)continue;int direction=WanderRandom.Next(4),distance=WanderRandom.Next(1,4)*12;target=new PointF(Math.Max(-28,Math.Min(28,current.X+(direction==0?-distance:direction==1?distance:0))),Math.Max(-18,Math.Min(18,current.Y+(direction==2?-distance:direction==3?distance:0))));WanderTargets[member.Id]=target;}
   float pace=Pace.ContainsKey(member.Id)?Pace[member.Id]:2;current.X+=Math.Sign(target.X-current.X)*Math.Min(pace,Math.Abs(target.X-current.X));current.Y+=Math.Sign(target.Y-current.Y)*Math.Min(pace,Math.Abs(target.Y-current.Y));Wander[member.Id]=current;
  }
 }
 PointF WanderOffset(Member member){PointF result;return Wander.TryGetValue(member.Id,out result)?result:new PointF(0,0);}
 void Member(Graphics g,Member m,float x,float y,Color shirt,bool busy,bool tired){
  if(CarryId==m.Id){var cp=CarryPos;DeferredPeople.Add(()=>CarriedPerson(g,cp.X,cp.Y+26,shirt));PersonHits[m.Id]=new RectangleF(CarryPos.X-18,CarryPos.Y-10,36,52);QueueBubble(m.Id,CarryPos.X,CarryPos.Y-22);return;}
  string prev;PrevStatus.TryGetValue(m.Id,out prev);if(prev!=m.Status&&(prev!=null||(Tick>20&&m.Status!="idle"))){Say(m.Id,StatusLine(m));}PrevStatus[m.Id]=m.Status;
  PointF cur;if(!Cur.TryGetValue(m.Id,out cur)){cur=new PointF(x,y);}
  bool dizzy=false;if(Dropped.ContainsKey(m.Id)){int since=Tick-DropTick[m.Id];if(since<25){dizzy=true;}else Dropped.Remove(m.Id);}
  var goal=new PointF(x,y);PointF lastGoal;List<PointF> path;
  if(!Paths.TryGetValue(m.Id,out path)||!PathGoal.TryGetValue(m.Id,out lastGoal)||lastGoal!=goal){path=Route(cur,goal);Paths[m.Id]=path;PathGoal[m.Id]=goal;}
  while(path.Count>1&&Dist(cur,path[0])<1.5f)path.RemoveAt(0);
  PointF next=path.Count>0?path[0]:goal;float dx=next.X-cur.X,dy=next.Y-cur.Y,d=(float)Math.Sqrt(dx*dx+dy*dy);
  float left=d;PointF prevP=next;for(int i=1;i<path.Count;i++){left+=Dist(prevP,path[i]);prevP=path[i];}
  bool rushing=busy||m.Status=="waiting";float speed=rushing?Math.Max(9f,left/28f):left>120?4.5f:2.2f;bool moving=!dizzy&&d>1.5f;
  if(moving){float budget=speed;while(budget>0&&path.Count>0){PointF t=path[0];float dd=Dist(cur,t);if(dd<=budget){cur=t;budget-=dd;if(path.Count>1)path.RemoveAt(0);else break;}else{cur=new PointF(cur.X+(t.X-cur.X)/dd*budget,cur.Y+(t.Y-cur.Y)/dd*budget);budget=0;}}}
  else if(!dizzy&&path.Count<=1)cur=goal;Cur[m.Id]=cur;
  var c=cur;float ddx=dx;bool mv=moving,dz=dizzy;
  Action draw=()=>{
  if(dz){Person(g,c.X,c.Y,shirt,busy,tired);Dizzy(g,c.X,c.Y);}
  else if(mv)Walking(g,c.X,c.Y,shirt,ddx,rushing,m.Id.GetHashCode(),tired);
  else if(busy&&m.Location=="desk")SeatedBack(g,c.X,c.Y,shirt,m.Id.GetHashCode());
  else Person(g,c.X,c.Y,shirt,busy,tired);
  if(rushing&&mv&&Tick%6<3)using(var b=new SolidBrush(Color.FromArgb(120,190,235)))g.FillEllipse(b,c.X+(ddx>0?-16:12),c.Y-18,4,6);};
  PersonHits[m.Id]=new RectangleF(cur.X-16,cur.Y-24,34,50);QueueBubble(m.Id,cur.X,cur.Y-28);
  // 자기 방 밖(복도·휴게실·다른 방)에 있는 사람은 모든 방과 가구를 그린 뒤에 그린다. 그래야 휴게실 소파 등에 가려지지 않는다.
  int zone=ZoneOf(cur);bool home=m.Location=="desk"&&zone>=0&&Rooms[zone].Name==m.Team;
  if(home)draw();else DeferredPeople.Add(()=>{draw();if(m.Location=="desk"&&CarryId!=m.Id)Text(g,m.Name,c.X-27,c.Y+29,8,Color.FromArgb(43,77,70));});
 }
 readonly List<Action> DeferredPeople=new List<Action>();
 // 왼쪽 위 진행 표시: 지시를 분석 중이거나 실행 기록이 진행 중이면 "작업 중…"을 띄운다. 다음 줄의 시작 높이를 돌려준다.
 float WorkBadge(Graphics g){string text=Host.WorkStatusText();if(text==null)return 10;string dots=new string('.',1+(Tick/4)%3);text=text+dots;
  using(var f=new Font("Malgun Gothic",9.5f,FontStyle.Bold)){var size=g.MeasureString(text+"..",f);var box=new RectangleF(10,10,size.Width+30,30);
   using(var b=new SolidBrush(Color.FromArgb(235,43,111,98)))g.FillRectangle(b,box);float pulse=4+(float)Math.Abs(Math.Sin(Tick*.25))*3;using(var b=new SolidBrush(Color.FromArgb(150,226,190)))g.FillEllipse(b,box.X+12-pulse/2,box.Y+15-pulse/2,pulse,pulse);
   using(var b=new SolidBrush(Color.White))g.DrawString(text,f,b,box.X+22,box.Y+6);return box.Bottom+6;}}
 static string StatusLine(Member m){string task=(m.Task??"").Trim();if(task.StartsWith("총괄: "))task=task.Substring(4);if(task.Length>16)task=task.Substring(0,16)+"…";
  switch(m.Status){case "working":return m.Id=="manager"?"업무 분석 중!":task.Length>0?task+" 시작!":"바로 할게요!";case "waiting":return "제 차례 기다려요";case "done":return "다 했어요!";case "blocked":return "확인할 게 있어요!";case "disconnected":return "연결이 끊겼어요";default:return null;}}
 // 말풍선은 사람·책상을 모두 그린 뒤 맨 위에 그린다(책상에 가려지지 않게).
 readonly List<Tuple<string,float,float>> PendingBubbles=new List<Tuple<string,float,float>>();
 void QueueBubble(string id,float x,float y){PendingBubbles.Add(Tuple.Create(id,x,y));}
 void FlushBubbles(Graphics g){foreach(var b in PendingBubbles)DrawBubble(g,b.Item1,b.Item2,b.Item3);PendingBubbles.Clear();}
 void DrawBubble(Graphics g,string id,float x,float y){Tuple<string,int> b;if(!Bubbles.TryGetValue(id,out b))return;if(Tick>b.Item2){Bubbles.Remove(id);return;}
  using(var f=new Font("Malgun Gothic",7.5f,FontStyle.Bold)){var size=g.MeasureString(b.Item1,f);float w=size.Width+12,h=size.Height+6,left=x-w/2,top=y-h-8;
   using(var path=new GraphicsPath()){float r=6;path.AddArc(left,top,r*2,r*2,180,90);path.AddArc(left+w-r*2,top,r*2,r*2,270,90);path.AddArc(left+w-r*2,top+h-r*2,r*2,r*2,0,90);path.AddArc(left,top+h-r*2,r*2,r*2,90,90);path.CloseFigure();
    using(var fill=new SolidBrush(Color.FromArgb(245,255,255,255)))g.FillPath(fill,path);using(var pen=new Pen(Color.FromArgb(120,90,110,100)))g.DrawPath(pen,path);}
   var tail=new[]{new PointF(x-5,top+h-1),new PointF(x+5,top+h-1),new PointF(x,top+h+7)};using(var fill=new SolidBrush(Color.White))g.FillPolygon(fill,tail);using(var pen=new Pen(Color.FromArgb(120,90,110,100))){g.DrawLine(pen,tail[0],tail[2]);g.DrawLine(pen,tail[1],tail[2]);}
   using(var t=new SolidBrush(Color.FromArgb(38,52,47)))g.DrawString(b.Item1,f,t,left+6,top+3);}}
 // 걷기/뛰기: 다리를 번갈아 내딛고 팔을 흔든다. 뛸 때는 더 빠르고 크게 움직이며 몸을 앞으로 기울인다.
 static float Dist(PointF a,PointF b){float dx=a.X-b.X,dy=a.Y-b.Y;return (float)Math.Sqrt(dx*dx+dy*dy);}
 void Walking(Graphics g,float x,float y,Color shirt,float dir,bool run,int seed,bool tired=false){
  float phase=(Tick+(seed&7))*(run?1.6f:0.9f);float swing=(float)Math.Sin(phase)*(run?7:4);float bob=Math.Abs((float)Math.Sin(phase))*(run?2.5f:1.2f);y-=bob;float lean=run?(dir>=0?2:-2):0;
  using(var sh=new SolidBrush(Color.FromArgb(28,20,35,40)))g.FillEllipse(sh,x-12,y+19+bob,26,9);
  using(var p=new Pen(Color.FromArgb(44,57,65),5)){g.DrawLine(p,x-3,y+12,x-3+swing,y+24);g.DrawLine(p,x+4,y+12,x+4-swing,y+24);}
  using(var b=new SolidBrush(shirt)){Box(g,b,x-11+lean,y-2,23,19);}
  using(var p=new Pen(shirt,5)){g.DrawLine(p,x-12+lean,y+3,x-12+lean-swing*0.8f,y+14);g.DrawLine(p,x+13+lean,y+3,x+13+lean+swing*0.8f,y+14);}
  using(var b=new SolidBrush(Color.FromArgb(234,191,151)))Box(g,b,x-8+lean,y-19,17,18);
  using(var b=new SolidBrush(Color.FromArgb(50,45,47))){Box(g,b,x-9+lean,y-22,19,7);Box(g,b,dir>=0?x-9+lean:x+6+lean,y-17,4,7);}
  using(var b=new SolidBrush(Color.FromArgb(45,49,51))){float ex=dir>=0?3:-3;Box(g,b,x-4+lean+ex,y-10,2,2);Box(g,b,x+4+lean+ex,y-10,2,2);}
  if(tired){float ex=dir>=0?3:-3;using(var b=new SolidBrush(Color.FromArgb(123,103,119))){Box(g,b,x-5+lean+ex,y-7,5,3);Box(g,b,x+3+lean+ex,y-7,5,3);}}
 }
 // 자리에 앉아 모니터를 보며 일하는 뒷모습: 의자, 등, 뒤통수, 번갈아 움직이는 손.
 void SeatedBack(Graphics g,float x,float y,Color shirt,int seed){
  bool tap=((Tick+(seed&3))/2)%2==0;
  using(var b=new SolidBrush(Color.FromArgb(70,80,88))){Box(g,b,x-13,y+6,27,16);Box(g,b,x-3,y+22,6,5);}
  using(var b=new SolidBrush(Color.FromArgb(92,104,112)))Box(g,b,x-15,y+26,31,3);
  using(var b=new SolidBrush(shirt)){Box(g,b,x-11,y-4,23,17);Box(g,b,x-15,y-6+(tap?0:2),5,11);Box(g,b,x+11,y-6+(tap?2:0),5,11);}
  using(var b=new SolidBrush(Color.FromArgb(234,191,151))){Box(g,b,x-15,y-10+(tap?0:2),5,5);Box(g,b,x+11,y-10+(tap?2:0),5,5);Box(g,b,x-3,y-6,7,3);}
  using(var b=new SolidBrush(Color.FromArgb(50,45,47))){Box(g,b,x-8,y-21,17,16);Box(g,b,x-9,y-18,19,9);}
  using(var b=new SolidBrush(Color.FromArgb(54,156,126)))g.FillEllipse(b,x+14,y-24,7,7);
 }
 void Dizzy(Graphics g,float x,float y){using(var p=new Pen(Color.FromArgb(200,170,60),2)){for(int i=0;i<3;i++){double a=Tick*0.35+i*2.1;g.DrawEllipse(p,x+(float)Math.Cos(a)*14-2,y-30+(float)Math.Sin(a)*4,4,4);}}}
 // 들려 있는 모습: 팔은 위로, 다리는 버둥버둥, 땀방울이 튀고 눈이 동그래진다.
 void CarriedPerson(Graphics g,float x,float y,Color shirt){
  float sway=(float)Math.Sin(Tick*0.9)*3;bool kick=Tick%4<2;
  using(var sh=new SolidBrush(Color.FromArgb(22,20,35,40)))g.FillEllipse(sh,x-12,y+44,26,9);
  using(var b=new SolidBrush(shirt)){Box(g,b,x-16+sway,y-26,5,16);Box(g,b,x+12+sway,y-26,5,16);}
  using(var b=new SolidBrush(Color.FromArgb(234,191,151))){Box(g,b,x-16+sway,y-31,5,5);Box(g,b,x+12+sway,y-31,5,5);}
  using(var p=new Pen(Color.FromArgb(44,57,65),5)){g.DrawLine(p,x-4+sway,y+12,x-4+sway+(kick?-8:5),y+26);g.DrawLine(p,x+5+sway,y+12,x+5+sway+(kick?6:-8),y+26);}
  using(var b=new SolidBrush(shirt))Box(g,b,x-11+sway,y-6,23,19);
  using(var b=new SolidBrush(Color.FromArgb(234,191,151)))Box(g,b,x-8+sway,y-23,17,18);
  using(var b=new SolidBrush(Color.FromArgb(50,45,47))){Box(g,b,x-9+sway,y-26,19,7);Box(g,b,x-9+sway,y-21,4,7);}
  using(var b=new SolidBrush(Color.White)){g.FillEllipse(b,x-6+sway,y-17,6,6);g.FillEllipse(b,x+2+sway,y-17,6,6);}
  using(var b=new SolidBrush(Color.FromArgb(45,49,51))){g.FillEllipse(b,x-4+sway,y-15,2.5f,2.5f);g.FillEllipse(b,x+4+sway,y-15,2.5f,2.5f);g.FillEllipse(b,x-1+sway,y-9,4,4);}
  using(var b=new SolidBrush(Color.FromArgb(120,190,235))){for(int i=0;i<3;i++){float t=((Tick+i*4)%12)/12f;float sx=x+(i==1?-18:14)+sway+(i==2?6:0),sy=y-26+t*16;g.FillEllipse(b,sx,sy,5,8);}}
  Text(g,"!",x+15+sway,y-44,11,Color.FromArgb(200,80,60),true);
 }
 public void Person(Graphics g,float x,float y,Color shirt,bool busy,bool tired=false){
 using(var sh=new SolidBrush(Color.FromArgb(28,20,35,40)))g.FillEllipse(sh,x-12,y+19,26,9);
 using(var b=new SolidBrush(Color.FromArgb(44,57,65))){Box(g,b,x-7,y+12,5,12);Box(g,b,x+3,y+12,5,12);}
 using(var b=new SolidBrush(shirt)){Box(g,b,x-11,y-2,23,19);Box(g,b,x-15,y+2,5,12);Box(g,b,x+12,y+2,5,12);}
 using(var b=new SolidBrush(Color.FromArgb(234,191,151)))Box(g,b,x-8,y-19,17,18);
 using(var b=new SolidBrush(Color.FromArgb(50,45,47))){Box(g,b,x-9,y-22,19,7);Box(g,b,x-9,y-17,4,7);}
 using(var b=new SolidBrush(Color.FromArgb(45,49,51))){Box(g,b,x-4,y-10,2,2);Box(g,b,x+4,y-10,2,2);}
 if(tired){using(var b=new SolidBrush(Color.FromArgb(123,103,119))){Box(g,b,x-5,y-7,5,3);Box(g,b,x+3,y-7,5,3);}}
 if(busy){using(var b=new SolidBrush(Color.FromArgb(54,156,126)))g.FillEllipse(b,x+14,y-24,7,7);}
 }
 protected override void OnPaint(PaintEventArgs e){base.OnPaint(e);var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
 if(!viewReady)ResetView();
 using(var p=new Pen(Color.FromArgb(188,200,192),1))for(int y=0;y<ClientSize.Height;y+=18)g.DrawLine(p,0,y,ClientSize.Width,y);
 g.TranslateTransform(OX,OY);g.ScaleTransform(Scale,Scale);
 Building.Floor(g,this);
 Seats.Clear();PersonHits.Clear();foreach(Room r in Rooms){var q=r.Rect;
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
 if(r.Name=="휴게실"){Decor.Draw(g,q,r.Name,false,Tick);continue;}
 if(r.Capacity==0){using(var b=new SolidBrush(Color.FromArgb(174,151,122)))g.FillEllipse(b,q.X+72,q.Y+78,164,83);for(int k=0;k<4;k++){using(var b=new SolidBrush(Color.FromArgb(125,149,151)))g.FillRectangle(b,q.X+85+k*38,q.Y+174,24,13);}Decor.Draw(g,q,r.Name,false,Tick);Text(g,"여러 담당자의 공동 검토",q.X+65,q.Bottom-28,9,Color.FromArgb(140,145,139));continue;}
 var members=Host.DisplayMembers.Where(a=>a.Team==r.Name).ToList();Decor.Draw(g,q,r.Name,members.Any(a=>a.Active&&a.Status=="working"),Tick);
 for(int i=0;i<members.Count;i++){Member m=members[i];float x=q.X+19+(i%3)*94,y=q.Y+70+(i/3)*76;RectangleF hit=new RectangleF(x-4,y-5,90,75);Seats[m.Id]=hit;
 if(Host.Selected==m.Id){using(var b=new SolidBrush(Color.FromArgb(31,r.Color)))g.FillRectangle(b,hit);using(var p=new Pen(r.Color,2))g.DrawRectangle(p,hit.X,hit.Y,hit.Width,hit.Height);}
 using(var b=new SolidBrush(Color.FromArgb(200,184,159)))g.FillRectangle(b,x,y,77,28);
 if(r.Name=="발표 제작팀")Decor.Laptop(g,x,y,m.Active&&m.Status=="working");else{
 using(var b=new SolidBrush(Color.FromArgb(50,68,73)))g.FillRectangle(b,x+22,y-7,31,20);
 using(var b=new SolidBrush(m.Active?Color.FromArgb(164,211,206):Color.FromArgb(199,211,208)))g.FillRectangle(b,x+25,y-4,25,14);
 using(var b=new SolidBrush(Color.FromArgb(80,93,93)))g.FillRectangle(b,x+33,y+13,10,4);}
 using(var b=new SolidBrush(Color.FromArgb(156,170,168)))g.FillRectangle(b,x+25,y+35,28,12);
 if(m.Active&&m.Location=="desk"){var offset=WanderOffset(m);Member(g,m,x+39+offset.X,y+39+offset.Y,r.Color,m.Status=="working",Host.IsTired(m.Id));}
 Text(g,m.Active?(m.Id=="literature-1"?"Reader":m.Name):m.Role,x-1,y+57,7.2f,m.Active?Color.FromArgb(49,80,77):Color.FromArgb(149,156,151),m.Active);
 }
 }
 var roomOccupancy=new Dictionary<string,int>();foreach(Member m in Host.DisplayMembers.Where(a=>a.Active&&a.Location!="desk")){float x=0,y=0;Room target=Rooms.First(a=>a.Name=="공동 검토실");if(m.Location=="approval")target=Rooms.First(a=>a.Name=="총괄자실");if(m.Location=="break")target=Rooms.First(a=>a.Name=="휴게실");
  if(m.Location=="handoff"){x=WorldW/2+(float)Math.Sin(Tick*.02)*(WorldW/2-140);y=Edge+RoomH+Corridor/2-14;}
  else{int slot=roomOccupancy.ContainsKey(m.Location)?roomOccupancy[m.Location]:0;roomOccupancy[m.Location]=slot+1;if(m.Location=="break"){x=target.Rect.X+70+(slot%10)*104;y=target.Rect.Y+92+(slot/10)*44;}else{x=target.Rect.X+80+(slot%3)*74;y=target.Rect.Y+95+(slot/3)*55;}}
  var wander=WanderOffset(m);x+=wander.X;y+=wander.Y;Member(g,m,x,y,Color.FromArgb(61,129,118),m.Status=="working",Host.IsTired(m.Id));PointF at;if(CarryId!=m.Id&&!Dropped.ContainsKey(m.Id)&&Cur.TryGetValue(m.Id,out at))Text(g,m.Name,at.X-27,at.Y+29,8,Color.FromArgb(43,77,70));}
 
 foreach(var d in DeferredPeople)d();DeferredPeople.Clear();FlushBubbles(g);g.ResetTransform();float hintTop=WorkBadge(g);{const string hint="드래그: 이동   ·   휠: 확대/축소   ·   복도 더블클릭: 처음 화면";using(var hf=new Font("Malgun Gothic",8)){var hs=g.MeasureString(hint,hf);var box=new RectangleF(10,hintTop,hs.Width+16,Math.Max(24,hs.Height+8));using(var hb=new SolidBrush(Color.FromArgb(205,250,251,248)))g.FillRectangle(hb,box);using(var hp=new Pen(Color.FromArgb(120,190,204,196)))g.DrawRectangle(hp,box.X,box.Y,box.Width,box.Height);using(var tb=new SolidBrush(Color.FromArgb(70,90,86)))g.DrawString(hint,hf,tb,new RectangleF(box.X+8,box.Y,box.Width-8,box.Height),new StringFormat{LineAlignment=StringAlignment.Center});}}
 }
}
public class Main:Form {
 public Usage TokenUsage=new Usage();Label UsageLabel;
 public CollaborationSnapshot Collaboration; bool CollaborationStale;
 Dictionary<string,object> RuntimeSettings=new Dictionary<string,object>();
 public List<Member> DisplayMembers { get { return Data.Members.Select(m=>{var copy=Json.Deserialize<Member>(Json.Serialize(m));copy.Status="idle";copy.Location="break";ApplyRuntimePreference(copy);CollaborationMember live;if(Collaboration!=null&&Collaboration.members!=null&&Collaboration.members.TryGetValue(m.Id,out live)){copy.Active=true;copy.Status=LiveStatus(live);copy.Task=live.task??"";copy.Location=live.location??(copy.Status=="working"?"desk":copy.Status=="blocked"?"approval":"break");if(live.backend=="chatgpt-plan"||live.backend=="codex-cli"||live.backend=="claude-code")copy.Backend=BackendLabel(live.backend);if(live.model!=null)copy.Model=live.model;}// 사원은 자기 방(책상), 복도, 휴게실, 공동 검토실에만 간다. 확인이 필요해도 총괄자실에 들어가지 않고 자기 자리에서 말풍선으로 알린다.
 if((copy.Location=="handoff"&&copy.Status=="waiting")||(copy.Location=="approval"&&copy.Id!="manager"))copy.Location="desk";
 if(copy.Id=="manager"){copy.Location="desk";DateTime upd;if(ChatSince.HasValue&&(Collaboration==null||!DateTime.TryParse(Collaboration.updated_at,null,System.Globalization.DateTimeStyles.AdjustToUniversal|System.Globalization.DateTimeStyles.AssumeUniversal,out upd)||upd<ChatSince.Value)){copy.Status="working";copy.Task="업무 분석 중";}}return copy;}).ToList();} }
 // 채팅으로 지시가 들어와 총괄자가 배정안을 만드는 동안(아직 실행 기록이 없을 때)에도 총괄자가 일하는 모습을 보이게 한다.
 public DateTime? ChatSince;
 public PipelineView Pipeline;
 static string RoleLine(string id){switch(id){case "literature-1":return "첨부 자료 읽고 핵심 정리함";case "writing-0":return "글 구성·목차 설계함";case "literature-0":return "참고문헌 찾아 검증함";case "writing-4":return "글쓰기 단계 점검함";case "writing-1":return "본문 초안 작성함";case "writing-2":return "영어로 옮김";case "writing-3":return "요구사항 대비 검토함";case "presentation-0":return "발표 흐름·콘티 설계함";case "presentation-1":return "콘티대로 PPT 파일 만듦";default:return "맡은 업무 처리함";}}
 static readonly string[] FlowOrder={"literature-1","literature-0","writing-0","writing-4","writing-1","writing-2","presentation-0","presentation-1"};
 public void UpdatePipeline(){if(Pipeline==null)return;Pipeline.Tick=Floor.Tick;DateTime upd;
  bool fresh=Collaboration!=null&&Collaboration.members!=null&&DateTime.TryParse(Collaboration.updated_at,null,System.Globalization.DateTimeStyles.AdjustToUniversal|System.Globalization.DateTimeStyles.AssumeUniversal,out upd)&&(!ChatSince.HasValue||upd>=ChatSince.Value);
  var manager=Data.Members.FirstOrDefault(a=>a.Id=="manager");string managerName=manager!=null&&manager.Active?manager.Name:"총괄자";
  if(!fresh){if(ChatSince.HasValue)Pipeline.SetData("총괄자 · "+managerName,"지시 내용 분석 중. 곧 담당자에게 업무 나눔",new List<PipelineView.Node>(),"","","","");
   else Pipeline.SetData("","",new List<PipelineView.Node>(),"","","","진행 중인 업무 없음.\n\n아래 채팅창에 지시하면 총괄자가 누구에게 무슨 일을 맡겼는지, 언제 다시 모여 검토하는지 여기에 흐름으로 표시됨.");Pipeline.Invalidate();return;}
  var workers=new List<PipelineView.Node>();var teams=new List<string>();
  foreach(var kv in Collaboration.members.Where(k=>k.Key!="manager"&&k.Key!="writing-3").OrderBy(k=>{int i=Array.IndexOf(FlowOrder,k.Key);return i<0?99:i;})){var m=Data.Members.FirstOrDefault(a=>a.Id==kv.Key);if(m==null)continue;workers.Add(new PipelineView.Node{Name=m.Active?m.Name:m.Role,Team=m.Team,Line=RoleLine(kv.Key),Status=LiveStatus(kv.Value)});if(!teams.Contains(m.Team))teams.Add(m.Team);}
  string title=(Collaboration.title??"").Trim();if(title.Length>28)title=title.Substring(0,28)+"…";
  string state=Collaboration.status=="completed"?"완료함":Collaboration.status=="blocked"||Collaboration.status=="failed"?"확인 필요함":"업무 나눠 전달함";
  string meeting="",meetingLine="",meetingStatus="";CollaborationMember reviewer;
  if(Collaboration.members.TryGetValue("writing-3",out reviewer)){var r=Data.Members.FirstOrDefault(a=>a.Id=="writing-3");if(r!=null&&!teams.Contains(r.Team))teams.Add(r.Team);meeting=string.Join("·",teams)+" 회의";meetingLine=(r!=null&&r.Active?r.Name:"Evaluator")+": "+RoleLine("writing-3")+(Collaboration.round>0?" · 검토 "+Collaboration.round+"/"+Math.Max(Collaboration.round,Collaboration.max_rounds)+"회":"");meetingStatus=LiveStatus(reviewer);}
  Pipeline.SetData("총괄자 · "+managerName,(title.Length>0?title+" → ":"")+state,workers,meeting,meetingLine,meetingStatus,"");Pipeline.Invalidate();}
 public string WorkStatusText(){DateTime upd;bool fresh=Collaboration!=null&&DateTime.TryParse(Collaboration.updated_at,null,System.Globalization.DateTimeStyles.AdjustToUniversal|System.Globalization.DateTimeStyles.AssumeUniversal,out upd)&&(!ChatSince.HasValue||upd>=ChatSince.Value);
  bool live=fresh&&!CollaborationStale&&Collaboration.status!=null&&!new[]{"completed","blocked","failed"}.Contains(Collaboration.status);
  if(live){int n=Collaboration.members==null?0:Collaboration.members.Count(x=>x.Key!="manager"&&x.Value.status=="working");return n>0?"작업 중 · "+n+"명 일하는 중":"작업 중";}
  if(ChatSince.HasValue)return "작업 중 · 총괄자가 지시를 분석하는 중";return null;}
 string LiveStatus(CollaborationMember live){return CollaborationStale&&(live.status=="working"||live.status=="waiting")?"disconnected":live.status;}
 public void ReadCollaboration(){try{string file=Path.Combine(ProjectRoot(),".small-lab-runs","collaboration","current.json");if(!File.Exists(file)){if(Collaboration!=null){Collaboration=null;RefreshRoster();SelectMember(Selected);}return;}var snapshot=Json.Deserialize<CollaborationSnapshot>(File.ReadAllText(file));DateTime updated;CollaborationStale=!DateTime.TryParse(snapshot.updated_at,null,System.Globalization.DateTimeStyles.RoundtripKind,out updated)||(DateTime.UtcNow-updated.ToUniversalTime()).TotalSeconds>90;Collaboration=snapshot;}catch{CollaborationStale=true;}RefreshRoster();ShowCollaborationStatus();}
 void ShowCollaborationStatus(){var m=DisplayMembers.FirstOrDefault(a=>a.Id==Selected);if(m==null)return;BackendBox.Text=m.Backend;ModelBox.Text=m.Model;StatusBox.Text=StateLabel(m.Status);LocationBox.Text=StateLabel(m.Location);CollaborationMember live;if(Collaboration!=null&&Collaboration.members!=null&&Collaboration.members.TryGetValue(Selected,out live))Connection.Text="실제 실행: "+StateLabel(LiveStatus(live))+"\n"+(live.agent_id??"담당자 시작 대기")+"\n"+(live.task??"");else Connection.Text="현재 배정된 업무 없음 · 휴게실\n실행 환경은 업무 지시 창에서 설정합니다.";}
 public void OpenCollaboration(){new CollaborationWindow(ProjectRoot()).Show(this);}

 public ChatBar Chat;public UsageGauge Gauge;System.Diagnostics.Process PaperRunner;public LiteraturePanel Literature;public bool ShowingLiterature;Label OutputInfo;public bool WorkerPanelsEnabled=true;public State Data;public string Selected="manager";public Office Floor;string StatePath;DateTime Stamp;bool Loading=false;Panel Side;ListBox Roster;Label Info,Connection,Headline;TextBox NameBox,ModelBox,FolderBox,TaskBox;TextBox BackendBox,StatusBox,LocationBox;Button SaveButton;Timer Clock;JavaScriptSerializer Json=new JavaScriptSerializer();
 static Color Ink=Color.FromArgb(37,58,58),Green=Color.FromArgb(43,111,98);
 public Main(string statePath){StatePath=statePath;Text="Small Lab — Research Office";Width=1530;Height=1010;MinimumSize=new Size(1180,850);StartPosition=FormStartPosition.CenterScreen;Font=new Font("Malgun Gothic",9);BackColor=Color.FromArgb(245,247,243);
 Data=Defaults();if(File.Exists(StatePath)){try{Data=ReadState(StatePath);}catch(Exception ex){MessageBox.Show("상태 파일을 읽지 못했습니다. 원본은 보존하고 기본 상태를 표시합니다.\n"+ex.Message);StatePath=Path.Combine(Path.GetDirectoryName(StatePath),"recovered-state.json");}}
 var menu=new MenuStrip();var fileMenu=new ToolStripMenuItem("파일");var editMenu=new ToolStripMenuItem("편집");menu.Items.Add(fileMenu);menu.Items.Add(editMenu);var modeMenu=new ToolStripMenuItem("모드");menu.Items.Add(modeMenu);var aiMenu=new ToolStripMenuItem("AI 연결");menu.Items.Add(aiMenu);
fileMenu.DropDownItems.Add("출력 및 보관 위치 설정",null,(s,e)=>{new SettingsWindow(ProjectRoot(),"paths").ShowDialog(this);Paths.Load(null,null);if(OutputInfo!=null)OutputInfo.Text="연구자료(PPT·Word 등): "+Paths.OutputRoot;});
fileMenu.DropDownItems.Add("사용자 글쓰기 특성",null,(s,e)=>new SettingsWindow(ProjectRoot(),"style").ShowDialog(this));
editMenu.DropDownItems.Add("메일 API 추가",null,(s,e)=>new SettingsWindow(ProjectRoot(),"mail").ShowDialog(this));
editMenu.DropDownItems.Add("계산 서버 추가",null,(s,e)=>new SettingsWindow(ProjectRoot(),"server").ShowDialog(this));
modeMenu.DropDownItems.Add("업무 지시 / 실행 창 (자세히)",null,(s,e)=>new ExecutionWindow(ProjectRoot()).Show(this));
modeMenu.DropDownItems.Add("논문 자동 처리 · ON/OFF 및 현황",null,(s,e)=>new PaperWindow(ProjectRoot()).Show(this));
aiMenu.DropDownItems.Add("Claude 계정 연결",null,(s,e)=>{using(var w=new ClaudeAccountWindow(ProjectRoot()))w.ShowDialog(this);ReadUsage();});aiMenu.DropDownItems.Add("ChatGPT 계정 연결",null,(s,e)=>new ExecutionWindow(ProjectRoot(),"accounts").Show(this));aiMenu.DropDownItems.Add(new ToolStripSeparator());aiMenu.DropDownItems.Add("직원별 AI · 모델 고르기 (GPT / Claude)",null,(s,e)=>new ExecutionWindow(ProjectRoot(),"modes").Show(this));
MainMenuStrip=menu;Controls.Add(menu); Panel top=new Panel{Dock=DockStyle.Top,Height=48,BackColor=Color.FromArgb(35,61,57)};top.Paint+=(s,e)=>{using(var f=new Font("Segoe UI",16,FontStyle.Bold))e.Graphics.DrawString("small lab",f,Brushes.White,20,9);using(var f=new Font("Malgun Gothic",9))e.Graphics.DrawString("연구가 이어지는 작은 오피스",f,new SolidBrush(Color.FromArgb(180,208,197)),150,16);};Controls.Add(top);
 // 머리줄은 얇게: 업무 지시는 아래 채팅창, AI 연결은 메뉴의 AI 연결로 옮겼다.
 UsageLabel=new Label{Left=Width-700,Top=6,Width=495,Height=36,Anchor=AnchorStyles.Top|AnchorStyles.Right,ForeColor=Color.FromArgb(211,228,212),TextAlign=ContentAlignment.MiddleRight,Text="계정 토큰: 조회 불가\n오늘 관측된 사용량 사용량: 기록 없음"};top.Controls.Add(UsageLabel);UsageLabel.Visible=false;Gauge=new UsageGauge{Top=5,Left=Width-640,Anchor=AnchorStyles.Top|AnchorStyles.Right};top.Controls.Add(Gauge);
 var collaborationButton=new Button{Text="실제 작업 기록",Width=155,Height=28,Top=10,Left=Width-190,Anchor=AnchorStyles.Top|AnchorStyles.Right,BackColor=Color.FromArgb(237,242,235),FlatStyle=FlatStyle.Flat};top.Controls.Add(collaborationButton);collaborationButton.Click+=(s,e)=>OpenCollaboration();
 Side=new Panel{Dock=DockStyle.Fill,BackColor=Color.FromArgb(250,251,248),AutoScroll=true,Padding=new Padding(18)};Panel right=new Panel{Dock=DockStyle.Right,Width=358};Controls.Add(right);right.Controls.Add(Side);Literature=new LiteraturePanel{Visible=false};Literature.Back+=(s,e)=>ShowMemberEditor();right.Controls.Add(Literature);Floor=new Office(this);Controls.Add(Floor);Floor.BringToFront();top.SendToBack();menu.SendToBack();Chat=new ChatBar(ProjectRoot);Controls.Add(Chat);Controls.SetChildIndex(Chat,1);Shown+=(s,e)=>{if(WorkerPanelsEnabled){PaperRunner=PaperWindow.StartRunner(ProjectRoot());ChatBar.CleanupAttachments(ProjectRoot(),Paths.AttachmentDays);}};FormClosed+=(s,e)=>{try{if(PaperRunner!=null&&!PaperRunner.HasExited)PaperRunner.Kill();}catch{}};
 Panel footer=new Panel{Dock=DockStyle.Bottom,Height=92,BackColor=Color.FromArgb(242,246,241)};right.Controls.Add(footer);footer.SendToBack();footer.Paint+=(s,e)=>{using(var p=new Pen(Color.FromArgb(214,224,215)))e.Graphics.DrawLine(p,0,0,footer.Width,0);};
 int y=12;Headline=LabelAt("PEOPLE & WORKSPACE",18,y,310,24,11,true);y+=27;Info=LabelAt("",18,y,316,20,9,false);y+=23;
 Roster=new ListBox{Left=18,Top=y,Width=310,Height=92,BorderStyle=BorderStyle.FixedSingle,IntegralHeight=false,BackColor=Color.FromArgb(242,246,241)};Side.Controls.Add(Roster);Roster.SelectedIndexChanged+=(s,e)=>{if(!Loading&&Roster.SelectedItem!=null)SelectMember(((Item)Roster.SelectedItem).Id);};y+=100;
 Connection=LabelAt("AI 미연결 · 로컬 설정 / 상태 표시",18,y,315,38,9,true);Connection.ForeColor=Color.FromArgb(151,113,59);Connection.Cursor=Cursors.Hand;Connection.Click+=(s,e)=>OpenCollaboration();y+=42;
 LabelAt("사원 이름",18,y,310,18,8,false);y+=19;NameBox=TextAt(y);y+=31;
 LabelAt("실행 환경 (자동)",18,y,148,18,8,false);LabelAt("사용 모델 (자동)",180,y,148,18,8,false);y+=19;
 BackendBox=new TextBox{Left=18,Top=y,Width=148,ReadOnly=true};Side.Controls.Add(BackendBox);ModelBox=new TextBox{Left=180,Top=y,Width=148,ReadOnly=true};Side.Controls.Add(ModelBox);y+=31;
 LabelAt("상태 (자동)",18,y,148,18,8,false);LabelAt("위치 / 행동 (자동)",180,y,148,18,8,false);y+=19;
 StatusBox=new TextBox{Left=18,Top=y,Width=148,ReadOnly=true};Side.Controls.Add(StatusBox);LocationBox=new TextBox{Left=180,Top=y,Width=148,ReadOnly=true};Side.Controls.Add(LocationBox);y+=31;
 FolderBox=new TextBox{ReadOnly=true};
 LabelAt("현재 업무",18,y,310,18,8,false);y+=19;TaskBox=TextAt(y);TaskBox.Multiline=true;TaskBox.Height=52;TaskBox.ScrollBars=ScrollBars.Vertical;y+=60;
 Button send=ButtonAt("업무 실행 창으로 보내기",18,y,310,30);send.Click+=(s,e)=>QueueTask();y+=36;
 SaveButton=ButtonAt("설정 저장",18,y,310,32);SaveButton.BackColor=Green;SaveButton.ForeColor=Color.White;SaveButton.Click+=(s,e)=>SaveSelected();y+=42;
 // 남는 공간: 업무 흐름도(총괄자 → 담당자 → 팀 회의). 패널 높이에 맞춰 늘어난다.
 LabelAt("업무 흐름",18,y,310,18,8,true);y+=20;Pipeline=new PipelineView{Left=18,Top=y,Width=310,Height=240};Side.Controls.Add(Pipeline);
 Side.Resize+=(s,e)=>{Pipeline.Height=Math.Max(200,Side.ClientSize.Height-Pipeline.Top-12);};
 var tips=new ToolTip();tips.SetToolTip(BackendBox,"실제 환경과 모델은 업무 실행 창에서 선택합니다.");tips.SetToolTip(ModelBox,"실제 환경과 모델은 업무 실행 창에서 선택합니다.");tips.SetToolTip(StatusBox,"상태와 위치는 실행 기록에 따라 자동 표시됩니다.");tips.SetToolTip(LocationBox,"상태와 위치는 실행 기록에 따라 자동 표시됩니다.");
 Button outOpen=ButtonAt("연구자료 열기",18,10,100,29);outOpen.Click+=(s,e)=>{Directory.CreateDirectory(Paths.OutputRoot);LibraryIndex.Reveal(Paths.OutputRoot);};Button outChange=ButtonAt("연구자료 변경",123,10,100,29);outChange.Click+=(s,e)=>ChangeOutput();Button folder=ButtonAt("상태 파일 위치",228,10,100,29);folder.Click+=(s,e)=>System.Diagnostics.Process.Start("explorer.exe",Path.GetDirectoryName(StatePath));
 OutputInfo=LabelAt("연구자료(PPT·Word 등): "+Paths.OutputRoot,18,46,310,40,7.5f,false);OutputInfo.ForeColor=Color.FromArgb(122,135,127);OutputInfo.AutoEllipsis=true;tips.SetToolTip(OutputInfo,Paths.OutputRoot);
 foreach(Control c in new Control[]{outOpen,outChange,folder,OutputInfo})footer.Controls.Add(c);
  RefreshRoster();SelectMember(Selected);ReadUsage();ReadCollaboration();if(!File.Exists(StatePath))SaveState();Stamp=File.GetLastWriteTimeUtc(StatePath);
 Clock=new Timer{Interval=100};Clock.Tick+=(s,e)=>{Floor.Tick++;Floor.UpdateWander();Floor.Invalidate();if(Floor.Tick%20==0)ReloadExternal();if(Floor.Tick%5==0)UpdatePipeline();};Clock.Start();
 }
 Label LabelAt(string t,int x,int y,int w,int h,float size,bool bold){Label l=new Label{Text=t,Left=x,Top=y,Width=w,Height=h,ForeColor=Ink,Font=new Font("Malgun Gothic",size,bold?FontStyle.Bold:FontStyle.Regular)};Side.Controls.Add(l);return l;}
 TextBox TextAt(int y){var t=new TextBox{Left=18,Top=y,Width=310,Height=27,BorderStyle=BorderStyle.FixedSingle};Side.Controls.Add(t);return t;}
 ComboBox ComboAt(int x,int y,int w,string[] values){var c=new ComboBox{Left=x,Top=y,Width=w,DropDownStyle=ComboBoxStyle.DropDownList};c.Items.AddRange(values.Select(StateLabel).ToArray());Side.Controls.Add(c);return c;}
 Button ButtonAt(string text,int x,int y,int w,int h){var b=new Button{Text=text,Left=x,Top=y,Width=w,Height=h,FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(237,242,235),ForeColor=Ink};b.FlatAppearance.BorderColor=Color.FromArgb(210,222,212);Side.Controls.Add(b);return b;}
 class Item {public string Id,Text;public override string ToString(){return Text;}}
 void RefreshRoster(){var fresh=DisplayMembers.Where(a=>a.Active).Select(m=>new Item{Id=m.Id,Text=(m.Status=="working"?"● ":"○ ")+m.Name+"  /  "+StateLabel(m.Status)}).ToList();
  // 주기적인 갱신 때 목록을 지우고 다시 채우면 스크롤이 맨 위로 튄다. 바뀐 줄만 고치고 스크롤 위치를 유지한다.
  bool same=Roster.Items.Count==fresh.Count;for(int i=0;same&&i<fresh.Count;i++)same=((Item)Roster.Items[i]).Id==fresh[i].Id;
  Loading=true;int top=Roster.TopIndex;Roster.BeginUpdate();
  if(same){for(int i=0;i<fresh.Count;i++)if(((Item)Roster.Items[i]).Text!=fresh[i].Text)Roster.Items[i]=fresh[i];}
  else{Roster.Items.Clear();foreach(var it in fresh)Roster.Items.Add(it);}
  try{if(top<Roster.Items.Count)Roster.TopIndex=top;}catch{}Roster.EndUpdate();Info.Text=Data.Members.Count(a=>a.Active)+"명 배치  ·  "+(Data.Members.Count-Data.Members.Count(a=>a.Active))+"석 비어 있음";for(int i=0;i<Roster.Items.Count;i++)if(((Item)Roster.Items[i]).Id==Selected&&Roster.SelectedIndex!=i)Roster.SelectedIndex=i;try{if(top<Roster.Items.Count&&Roster.TopIndex!=top)Roster.TopIndex=top;}catch{}Loading=false;}
 void ChangeOutput(){using(var d=new FolderBrowserDialog{Description="PPT·Word 등 연구자료를 저장할 폴더",SelectedPath=Paths.OutputRoot})if(d.ShowDialog(this)==DialogResult.OK){if(!Paths.IsWritable(d.SelectedPath)){MessageBox.Show(this,"이 폴더에는 쓸 수 없습니다. 다른 폴더를 골라 주세요.","Small Lab");return;}try{Paths.SaveOutputRoot(d.SelectedPath);OutputInfo.Text="연구자료(PPT·Word 등): "+Paths.OutputRoot;MessageBox.Show(this,"연구자료 폴더를 바꿨습니다. 기존 파일은 옮기지 않았습니다.","Small Lab");}catch(Exception ex){MessageBox.Show(this,"설정을 저장하지 못했습니다.\n"+ex.Message,"Small Lab");}}}
 public void ShowLiterature(){ShowingLiterature=true;Literature.Visible=true;Literature.BringToFront();Side.Visible=false;Literature.Reload();Floor.Invalidate();}
 public void ShowMemberEditor(){if(!ShowingLiterature)return;ShowingLiterature=false;Side.Visible=true;Literature.Visible=false;Floor.Invalidate();}
 public void SelectMember(string id){bool changed=Selected!=id;var m=Data.Members.FirstOrDefault(a=>a.Id==id);if(m==null)return;Selected=id;Loading=true;NameBox.Text=m.Active?m.Name:m.Role;BackendBox.Text=m.Backend;ModelBox.Text=m.Model;FolderBox.Text=m.Folder;StatusBox.Text=StateLabel(m.Status);TaskBox.Text=m.Task;LocationBox.Text=StateLabel(m.Location);Headline.Text=m.Team+" / "+m.Role;Connection.Text="AI 미연결 · 로컬 설정 / 상태 표시\n스킬: "+(Implemented.Contains(m.Id)||m.Id=="manager"?Path.GetFileName(Path.GetDirectoryName(WorkerSkill(m.Id))):"미배정 (아직 구현 전)");SaveButton.Text=m.Active?"설정 저장":"이 자리에 사원 배치";for(int i=0;i<Roster.Items.Count;i++)if(((Item)Roster.Items[i]).Id==id)Roster.SelectedIndex=i;Loading=false;ShowCollaborationStatus();Floor.Invalidate();if(changed&&WorkerPanelsEnabled&&Selected.StartsWith("writing-")&&Collaboration!=null&&Collaboration.members!=null&&Collaboration.members.ContainsKey(Selected))OpenCollaboration();if(changed&&WorkerPanelsEnabled&&(id=="operations-2"||id=="experiment-0"))OpenWorkerPanel();}
 public string WorkerSkill(string memberId){string[] writing={"small-lab-writing-architect","small-lab-korean-scientific-writer","small-lab-scientific-english-translator","small-lab-writing-evaluator","small-lab-writing-pipeline"};if(memberId.StartsWith("writing-")){int index=int.Parse(memberId.Substring(8));return "skills/"+writing[index]+"/SKILL.md";}if(memberId=="literature-0")return "skills/small-lab-reference-manager/SKILL.md";if(memberId=="figures-1")return "skills/small-lab-origin-plotter/SKILL.md";if(memberId=="presentation-1")return "skills/scientific-ppt-builder/SKILL.md";if(memberId=="presentation-2")return "skills/ppt-formatting-qa/SKILL.md";if(memberId=="literature-2")return "skills/small-lab-paper-mapper/SKILL.md";return memberId=="operations-2"?"skills/small-lab-scheduler/SKILL.md":memberId=="experiment-0"?"skills/small-lab-research-recorder/SKILL.md":memberId=="literature-1"?"skills/small-lab/scientific-reading/SKILL.md":"skills/small-lab/SKILL.md";}
 public void OpenWorkerPanel(string panel=null){if(panel==null&&(Selected=="literature-1"||Selected=="literature-0"||Selected=="writing-3"||Selected=="writing-4")){new ExecutionWindow(ProjectRoot()).Show(this);return;}try{string root=AppDomain.CurrentDomain.BaseDirectory;if(!File.Exists(Path.Combine(root,"scripts","start-workers.ps1")))root=Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;string script=Path.Combine(root,"scripts","start-workers.ps1");if(!File.Exists(script))throw new FileNotFoundException("Worker panel launcher not found.");string worker=panel??(Selected.StartsWith("writing-")?(new[]{"architect","korean","translator","evaluator","pipeline"})[int.Parse(Selected.Substring(8))]:Selected=="operations-2"?"scheduler":"recorder");var info=new System.Diagnostics.ProcessStartInfo("powershell.exe","-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \""+script+"\" -Worker "+worker);info.UseShellExecute=false;info.CreateNoWindow=true;info.WindowStyle=System.Diagnostics.ProcessWindowStyle.Hidden;System.Diagnostics.Process.Start(info);}catch(Exception ex){MessageBox.Show(ex.Message,"Small Lab");}}
 public bool SaveSelected(){var m=Data.Members.First(a=>a.Id==Selected);if(string.IsNullOrWhiteSpace(NameBox.Text)){MessageBox.Show("사원 이름을 입력해 주세요.");return false;}if(BackendBox.Text=="Codex"&&FolderBox.Text.Length>0&&!Directory.Exists(FolderBox.Text)){MessageBox.Show("작업 폴더가 존재하지 않습니다.");return false;}var old=Json.Serialize(Data);m.Active=true;m.Name=NameBox.Text.Trim();m.Task=TaskBox.Text;try{SaveState();RefreshRoster();SelectMember(m.Id);return true;}catch(Exception ex){Data=Json.Deserialize<State>(old);MessageBox.Show("저장하지 못했습니다.\n"+ex.Message);return false;}}
 public static string StateCode(string label){foreach(string code in new[]{"idle","queued","working","waiting","blocked","done","desk","meeting","approval","handoff","break"})if(StateLabel(code)==label)return code;return label;}
 public static string StateLabel(string value){switch(value){case "idle":return "대기";case "queued":return "지시서 전달 대기";case "working":return "작업 중";case "waiting":return "자료 대기";case "blocked":return "확인 필요";case "done":return "완료";case "desk":return "책상";case "meeting":return "공동 검토";case "approval":return "총괄자 확인";case "handoff":return "자료 전달";case "break":return "휴식";default:return value;}}
 public string ProjectRoot(){string root=AppDomain.CurrentDomain.BaseDirectory;if(!Directory.Exists(Path.Combine(root,"skills")))root=Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;return root;}
 void ReadRuntimePreferences(){try{string file=Path.Combine(ProjectRoot(),".small-lab-runs","execution","settings.json");if(File.Exists(file))RuntimeSettings=Json.Deserialize<Dictionary<string,object>>(File.ReadAllText(file));}catch{}}
 void ApplyRuntimePreference(Member member){string role=member.Id=="manager"?"coordinator":member.Id=="literature-1"?"reader":member.Id=="writing-0"?"architect":member.Id=="writing-1"?"writer":member.Id=="writing-3"?"reviewer":member.Id=="literature-0"?"references":"";if(role.Length==0)return;object rows,value;if(!RuntimeSettings.TryGetValue("roles",out rows))return;var roles=rows as Dictionary<string,object>;if(roles==null||!roles.TryGetValue(role,out value))return;var selected=value as Dictionary<string,object>;if(selected==null)return;object env,model;if(selected.TryGetValue("environment",out env))member.Backend=BackendLabel(env.ToString());if(selected.TryGetValue("model",out model))member.Model=model==null?"":model.ToString();}
 public void ReadUsage(){ReadRuntimePreferences();try{string file=Path.Combine(ProjectRoot(),".small-lab-runs","office","usage-summary.json");if(File.Exists(file)){Usage u=Json.Deserialize<Usage>(File.ReadAllText(file));TokenUsage=u.date==DateTime.UtcNow.AddHours(9).ToString("yyyy-MM-dd")?u:new Usage();}UsageLabel.Text=(TokenUsage.account_quota_label??"계정 토큰: 조회 불가")+"\n오늘 관측된 사용량: "+(TokenUsage.observed?TokenUsage.total_tokens.ToString("N0")+" tokens":"기록 없음")+" · 전체 계정 사용량과 별개";if(Gauge!=null){Gauge.Note=TokenUsage.observed?"오늘 Small Lab에서 쓴 양 "+TokenUsage.total_tokens.ToString("N0")+" 토큰":"";Gauge.Load(ProjectRoot());}}catch{UsageLabel.Text="계정 토큰: 조회 불가\nAPI 사용 기록을 읽지 못했습니다.";}Floor.Invalidate();}
 public static string BackendLabel(string id){return id=="chatgpt-plan"?"Chat":id=="codex-cli"?"Codex":id=="claude-code"?"Claude":"미연결";}
 public bool IsTired(string memberId){long value;return TokenUsage.by_member!=null&&TokenUsage.by_member.TryGetValue(memberId,out value)&&value>=TokenUsage.dark_circle_threshold;}
 public void QueueTask(){var window=new ExecutionWindow(ProjectRoot());window.SetInstruction(TaskBox.Text);window.Show(this);}
 public void VerifyConfiguration(){WorkerPanelsEnabled=false;if(Data.Members.Count!=25||Floor.Rooms.Count!=10||!BackendBox.ReadOnly||!StatusBox.ReadOnly||!LocationBox.ReadOnly||!ModelBox.ReadOnly)throw new Exception("Office automatic state controls");SelectMember("literature-1");if(!File.Exists(Path.Combine(ProjectRoot(),WorkerSkill(Selected))))throw new Exception("Reader binding");UpdatePipeline();NameBox.Text="Reader";SaveSelected();using(var execution=new ExecutionWindow(ProjectRoot()))execution.VerifyConfiguration();}
 public void SaveState(){Directory.CreateDirectory(Path.GetDirectoryName(StatePath));string temp=StatePath+".tmp";File.WriteAllText(temp,Json.Serialize(Data),new UTF8Encoding(false));if(File.Exists(StatePath))File.Replace(temp,StatePath,StatePath+".bak");else File.Move(temp,StatePath);Stamp=File.GetLastWriteTimeUtc(StatePath);}
 void ReloadExternal(){ReadUsage();ReadCollaboration();if(!File.Exists(StatePath))return;DateTime now=File.GetLastWriteTimeUtc(StatePath);if(now==Stamp)return;try{Data=ReadState(StatePath);Stamp=now;RefreshRoster();SelectMember(Selected);}catch{Connection.Text="외부 상태 파일 오류 · 이전 상태 유지";}}
 State ReadState(string path){State d=Json.Deserialize<State>(File.ReadAllText(path));if(d==null||d.Version!=1||d.Members==null||!(d.Members.Count==25||d.Members.Count==26))throw new Exception("지원하지 않는 상태 형식");State expected=Defaults();if(d.Members.Select(a=>a.Id).Distinct().Count()!=d.Members.Count)throw new Exception("중복 사원 ID");
  d.Members.RemoveAll(a=>a.Id=="literature-3");
  foreach(var m in d.Members){var seat=expected.Members.FirstOrDefault(a=>a.Id==m.Id);if(seat==null)continue;if(m.Role!=seat.Role){if(m.Name==m.Role)m.Name=seat.Role;m.Role=seat.Role;}m.Team=seat.Team;}
  foreach(var seat in expected.Members)if(!d.Members.Any(a=>a.Id==seat.Id))d.Members.Add(seat);
  if(d.Staffing<StaffingVersion){foreach(var m in d.Members)if(Implemented.Contains(m.Id))m.Active=true;d.Staffing=StaffingVersion;}
  foreach(var m in d.Members){var seat=expected.Members.FirstOrDefault(a=>a.Id==m.Id);if(seat==null||!(new[]{"idle","queued","working","waiting","blocked","done"}).Contains(m.Status)||!(new[]{"desk","meeting","approval","handoff","break"}).Contains(m.Location)||!(new[]{"Chat","Codex","Claude","미연결"}).Contains(m.Backend))throw new Exception("잘못된 사원 상태");}
  return d;}
 void Export(){var m=Data.Members.First(a=>a.Id==Selected);if(!m.Active){MessageBox.Show("먼저 사원을 배치해 주세요.");return;}using(var d=new SaveFileDialog{Filter="Markdown|*.md",FileName=m.Id+"-task.md"})if(d.ShowDialog()==DialogResult.OK){File.WriteAllText(d.FileName,"# Small Lab task\n\nWorker: "+m.Name+"\nRole: "+m.Role+"\nBackend: "+m.Backend+"\nModel preference: "+m.Model+"\nWorking directory: "+m.Folder+"\n\n## Task\n"+m.Task+"\n\n## Skill\n"+("Read "+WorkerSkill(m.Id)+" and its references.")+"\n\nThis is a task brief, not proof of execution. Report observed status and artifact paths truthfully.\n",new UTF8Encoding(false));MessageBox.Show("작업 지시서를 저장했습니다. 선택한 환경에서 실행할 때 사용하세요.");}}
 public static State Defaults(){State d=new State();string[][] roles={new[]{"Architect","Writer","Translator","Evaluator","Pipeline"},new[]{"Planner","Origin","Corel","Reviewer"},new[]{"Planner","Maker","Formatter"},new[]{"Recorder","Analyst","Fitter"},new[]{"Developer","Operator","Interpreter"},new[]{"Searcher","Scientific Reader","Mapper"},new[]{"Mail","Admin","Scheduler"}};string[] teams={"논문 작성팀","그림 제작팀","발표 제작팀","실험 · 분석팀","계산팀","문헌팀","행정 · 일정팀"};string[] ids={"writing","figures","presentation","experiment","computation","literature","operations"};for(int t=0;t<7;t++)for(int i=0;i<roles[t].Length;i++)d.Members.Add(new Member{Id=ids[t]+"-"+i,Name=roles[t][i],Role=roles[t][i],Team=teams[t],Active=Implemented.Contains(ids[t]+"-"+i)});d.Members.Add(new Member{Id="manager",Name="총괄자",Role="Manager",Team="총괄자실",Active=true});d.Staffing=StaffingVersion;return d;}
 // 스킬이 구현된 자리. 새 버전에서 스킬이 생기면 여기에 추가하고 StaffingVersion을 올리면 기존 사용자도 자동 배치된다.
 public static readonly string[] Implemented={"writing-0","writing-1","writing-2","writing-3","writing-4","figures-1","presentation-0","presentation-1","presentation-2","experiment-0","literature-0","literature-1","literature-2","operations-2"};
 public const int StaffingVersion=3;
 public void Snapshot(string path){using(var bmp=new Bitmap(ClientSize.Width,ClientSize.Height)){DrawToBitmap(bmp,new Rectangle(Point.Empty,ClientSize));bmp.Save(path,System.Drawing.Imaging.ImageFormat.Png);}}
}
public static class Program {
 [STAThread] public static int Main(string[] args){Application.EnableVisualStyles();Application.AddMessageFilter(new SelectAllFilter());Application.SetCompatibleTextRenderingDefault(false);string state=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SmallLab","office-state.json");string project=AppDomain.CurrentDomain.BaseDirectory;string localState=Path.Combine(project,".small-lab-runs","office","office-state.json");if(!File.Exists(localState)&&Directory.GetParent(project.TrimEnd(Path.DirectorySeparatorChar))!=null)localState=Path.Combine(Directory.GetParent(project.TrimEnd(Path.DirectorySeparatorChar)).FullName,".small-lab-runs","office","office-state.json");if(File.Exists(localState))state=localState;for(int i=0;i<args.Length-1;i++)if(args[i]=="--state")state=Path.GetFullPath(args[i+1]);
 string lib=null,output=null;for(int i=0;i<args.Length-1;i++){if(args[i]=="--library")lib=Path.GetFullPath(args[i+1]);if(args[i]=="--output")output=Path.GetFullPath(args[i+1]);}Paths.Load(lib,output);
 if(args.Contains("--library-test"))return LibraryTest.Run();
 if(args.Length==2&&args[0]=="--write-default-state"){File.WriteAllText(args[1],new JavaScriptSerializer().Serialize(SmallLab.Main.Defaults()),new UTF8Encoding(false));return 0;} if(args.Contains("--self-test")){string path=Path.Combine(Path.GetTempPath(),"small-lab-test-"+Guid.NewGuid()+".json");try{using(var f=new Main(path)){if(f.Data.Members.Count!=25||f.Data.Members.Count(a=>a.Active)!=SmallLab.Main.Implemented.Length+1)throw new Exception("Seat count");f.ShowLiterature();Application.DoEvents();if(!f.ShowingLiterature)throw new Exception("Literature panel");f.ShowMemberEditor();f.Show();Application.DoEvents();f.VerifyConfiguration();string id="literature-1";f.SelectMember(id);f.Data.Members.First(a=>a.Id==id).Task="검증 · Unicode";f.SaveState();var data=new JavaScriptSerializer().Deserialize<State>(File.ReadAllText(path));if(data.Members.First(a=>a.Id==id).Task!="검증 · Unicode")throw new Exception("Persistence");f.Snapshot(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"office-preview.png"));f.Close();}File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"self-test.txt"),"PASS: 25 seats; "+(SmallLab.Main.Implemented.Length+1)+" active; Unicode JSON persistence; dropdown initialization; UI editing; form rendering; screenshot; "+LibraryTest.Check()+"; "+ChatBar.SelfTest(AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar)),Encoding.UTF8);return 0;}catch(Exception ex){File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"self-test.txt"),ex.ToString());return 1;}finally{if(File.Exists(path))File.Delete(path);if(File.Exists(path+".bak"))File.Delete(path+".bak");}}
 int snapshotOption=Array.IndexOf(args,"--snapshot");if(snapshotOption>=0&&snapshotOption+1<args.Length){using(var f=new Main(state)){f.WorkerPanelsEnabled=false;f.Show();Application.DoEvents();f.Snapshot(Path.GetFullPath(args[snapshotOption+1]));f.Close();}return 0;}
 if(args.Contains("--papers")){string root=AppDomain.CurrentDomain.BaseDirectory;if(!Directory.Exists(Path.Combine(root,"skills")))root=Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;Application.Run(new PaperWindow(root));return 0;}
 if(args.Contains("--modes")){string root=AppDomain.CurrentDomain.BaseDirectory;if(!Directory.Exists(Path.Combine(root,"skills")))root=Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;Application.Run(new ExecutionWindow(root,"modes"));return 0;}
 if(args.Contains("--claude-account")){Application.Run(new ClaudeAccountWindow(AppDomain.CurrentDomain.BaseDirectory));return 0;}
 if(args.Contains("--execution")){string root=AppDomain.CurrentDomain.BaseDirectory;if(!Directory.Exists(Path.Combine(root,"skills")))root=Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;Application.Run(new ExecutionWindow(root));return 0;} if(args.Contains("--preview")){string root=AppDomain.CurrentDomain.BaseDirectory;if(!Directory.Exists(Path.Combine(root,"skills")))root=Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;Application.Run(new PreviewWindow(root));return 0;} if(args.Contains("--collaboration")){string root=AppDomain.CurrentDomain.BaseDirectory;if(!Directory.Exists(Path.Combine(root,"skills")))root=Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;Application.Run(new CollaborationWindow(root));return 0;}  try{Paths.Ensure();}catch(Exception ex){MessageBox.Show("문헌 라이브러리 폴더를 만들지 못했습니다.\n"+ex.Message,"Small Lab");}
 Application.Run(new Main(state));return 0; }
}
// 여러 줄 글상자는 Windows 기본으로 Ctrl+A(전체 선택)가 안 되므로, 프로그램 전체에서 Ctrl+A를 글상자 전체 선택으로 처리한다.
class SelectAllFilter : IMessageFilter {
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern short GetKeyState(int key);
 public bool PreFilterMessage(ref Message m){
  if(m.Msg!=0x0100||(int)m.WParam!=(int)Keys.A)return false;
  try{if((GetKeyState(0x11)&0x8000)==0)return false;}catch{return false;}
  var box=Control.FromHandle(m.HWnd) as TextBoxBase;if(box==null)return false;box.SelectAll();return true;
 }
}
}
