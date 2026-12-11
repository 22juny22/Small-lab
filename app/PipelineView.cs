using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Linq;
using System.Windows.Forms;

namespace SmallLab {
// 오른쪽 패널의 업무 흐름도: 총괄자 → 담당자별 한 줄 업무 → 다시 모여 팀 회의(검토).
// 내용이 상자보다 크면 끌어서(드래그) 또는 휠로 움직여 본다.
public class PipelineView : Control {
 public class Node { public string Name,Team,Line,Status; }
 public string Head="",HeadLine="",Meeting="",MeetingLine="",MeetingStatus="",Empty="";
 public List<Node> Workers=new List<Node>();
 public int Tick;
 float panX,panY;bool down,center=true;Point last;SizeF content;int lastCount=-1;
 const float BoxW=150,BoxH=62,Gap=12,Top=10;
 public PipelineView(){DoubleBuffered=true;ResizeRedraw=true;Resize+=(s,e)=>{center=true;};BackColor=Color.FromArgb(244,247,242);Font=new Font("Malgun Gothic",8);
  MouseDown+=(s,e)=>{if(e.Button==MouseButtons.Left){down=true;last=e.Location;Focus();}};
  MouseUp+=(s,e)=>{down=false;};
  MouseMove+=(s,e)=>{Cursor=content.Width>Width||content.Height>Height?Cursors.SizeAll:Cursors.Default;if(!down)return;panX+=e.X-last.X;panY+=e.Y-last.Y;last=e.Location;Clamp();Invalidate();};
  MouseWheel+=(s,e)=>{if((ModifierKeys&Keys.Shift)!=0)panX+=e.Delta/3f;else panY+=e.Delta/3f;Clamp();Invalidate();};}
 void Clamp(){float minX=Math.Min(0,Width-content.Width-10),minY=Math.Min(0,Height-content.Height-10);panX=Math.Max(minX,Math.Min(0,panX));panY=Math.Max(minY,Math.Min(0,panY));}
 public void SetData(string head,string headLine,List<Node> workers,string meeting,string meetingLine,string meetingStatus,string empty){
  string sig=head+headLine+meeting+meetingLine+meetingStatus+empty+string.Join("|",workers.Select(w=>w.Name+w.Line+w.Status));
  string old=Head+HeadLine+Meeting+MeetingLine+MeetingStatus+Empty+string.Join("|",Workers.Select(w=>w.Name+w.Line+w.Status));
  if(workers.Count!=lastCount){center=true;lastCount=workers.Count;}Head=head;HeadLine=headLine;Workers=workers;Meeting=meeting;MeetingLine=meetingLine;MeetingStatus=meetingStatus;Empty=empty;if(sig!=old)Clamp();Invalidate();}
 static Color StatusColor(string s){switch(s){case "working":return Color.FromArgb(43,140,112);case "done":return Color.FromArgb(120,150,140);case "blocked":return Color.FromArgb(205,120,70);default:return Color.FromArgb(170,178,172);}}
 static string StatusText(string s){switch(s){case "working":return "작업 중";case "done":return "완료";case "blocked":return "확인 필요";case "waiting":return "차례 대기";default:return "대기";}}
 void Box(Graphics g,RectangleF r,string title,string line,string status,bool strong){
  using(var b=new SolidBrush(Color.FromArgb(20,0,0,0)))g.FillRectangle(b,r.X+2,r.Y+2,r.Width,r.Height);
  using(var b=new SolidBrush(strong?Color.FromArgb(43,111,98):Color.White))g.FillRectangle(b,r);
  using(var p=new Pen(strong?Color.FromArgb(43,111,98):Color.FromArgb(205,216,208)))g.DrawRectangle(p,r.X,r.Y,r.Width,r.Height);
  Color ink=strong?Color.White:Color.FromArgb(37,58,58),soft=strong?Color.FromArgb(205,232,222):Color.FromArgb(96,112,106);
  if(status!=null){var c=StatusColor(status);using(var b=new SolidBrush(c))g.FillRectangle(b,r.X,r.Y,4,r.Height);
   using(var f=new Font("Malgun Gothic",7f,FontStyle.Bold)){string t=StatusText(status);var sz=g.MeasureString(t,f);var chip=new RectangleF(r.Right-sz.Width-8,r.Y+4,sz.Width+4,sz.Height);using(var b=new SolidBrush(Color.FromArgb(strong?60:30,c)))g.FillRectangle(b,chip);using(var b=new SolidBrush(strong?Color.White:c))g.DrawString(t,f,b,chip.X+2,chip.Y);}}
  using(var f=new Font("Malgun Gothic",8.5f,FontStyle.Bold))using(var b=new SolidBrush(ink))g.DrawString(title,f,b,new RectangleF(r.X+9,r.Y+4,r.Width-62,18),new StringFormat{Trimming=StringTrimming.EllipsisCharacter,FormatFlags=StringFormatFlags.NoWrap});
  using(var f=new Font("Malgun Gothic",7.8f))using(var b=new SolidBrush(soft))g.DrawString(line,f,b,new RectangleF(r.X+9,r.Y+22,r.Width-14,r.Height-24),new StringFormat{Trimming=StringTrimming.EllipsisCharacter});
 }
 void Link(Graphics g,PointF a,PointF b,string status){using(var p=new Pen(status=="working"?Color.FromArgb(43,140,112):status=="done"?Color.FromArgb(140,165,155):Color.FromArgb(190,198,192),status=="working"?2f:1.5f)){if(status=="working"){p.DashPattern=new float[]{4,3};p.DashOffset=-Tick*0.6f;}
  float mid=(a.Y+b.Y)/2;g.DrawLines(p,new[]{a,new PointF(a.X,mid),new PointF(b.X,mid),b});}
  using(var br=new SolidBrush(Color.FromArgb(150,165,158)))g.FillPolygon(br,new[]{new PointF(b.X-4,b.Y-6),new PointF(b.X+4,b.Y-6),new PointF(b.X,b.Y)});}
 protected override void OnPaint(PaintEventArgs e){base.OnPaint(e);var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;g.TextRenderingHint=System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
  using(var p=new Pen(Color.FromArgb(214,224,215)))g.DrawRectangle(p,0,0,Width-1,Height-1);
  if(Workers.Count==0&&Head.Length==0){using(var b=new SolidBrush(Color.FromArgb(122,135,127)))g.DrawString(Empty,Font,b,new RectangleF(12,12,Width-24,Height-24));content=SizeF.Empty;return;}
  int n=Math.Max(1,Workers.Count);float rowW=n*BoxW+(n-1)*Gap;float cw=Math.Max(Width-20,rowW+20);
  float headW=Math.Min(Math.Max(220,Width-40),cw-20),meetW=headW;
  float yHead=Top,yRow=yHead+BoxH+34,yMeet=yRow+BoxH+34;bool hasMeet=Meeting.Length>0;
  content=new SizeF(cw+10,(hasMeet?yMeet+BoxH:Workers.Count>0?yRow+BoxH:yHead+BoxH)+14);
  if(center){panX=Math.Min(0,(Width-content.Width)/2);panY=0;center=false;}Clamp();
  g.TranslateTransform(panX,panY);
  var head=new RectangleF(cw/2-headW/2+10,yHead,headW,BoxH);
  float x0=cw/2-rowW/2+10;var boxes=Workers.Select((w,i)=>new RectangleF(x0+i*(BoxW+Gap),yRow,BoxW,BoxH)).ToList();
  var meet=new RectangleF(cw/2-meetW/2+10,yMeet,meetW,BoxH);
  for(int i=0;i<boxes.Count;i++){Link(g,new PointF(head.X+head.Width/2,head.Bottom),new PointF(boxes[i].X+BoxW/2,boxes[i].Y),Workers[i].Status=="waiting"?"":Workers[i].Status);
   if(hasMeet)Link(g,new PointF(boxes[i].X+BoxW/2,boxes[i].Bottom),new PointF(meet.X+meet.Width/2,meet.Y),Workers[i].Status=="done"?(MeetingStatus=="working"?"working":"done"):"");}
  Box(g,head,Head,HeadLine,null,true);
  for(int i=0;i<boxes.Count;i++)Box(g,boxes[i],Workers[i].Name,Workers[i].Line+"\n"+Workers[i].Team,Workers[i].Status,false);
  if(hasMeet)Box(g,meet,Meeting,MeetingLine,MeetingStatus,false);
  g.ResetTransform();
  if(content.Width>Width||content.Height>Height){using(var f=new Font("Malgun Gothic",7f))using(var b=new SolidBrush(Color.FromArgb(150,122,135,127)))g.DrawString("끌어서 움직여 보기",f,b,Width-84,3);}
 }
}
}
