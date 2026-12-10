using System;
using System.Drawing;
using System.Drawing.Drawing2D;

namespace SmallLab {

// Corridors, outer walls, doors and hallway furniture around the 3 x 3 rooms of the office.
public static class Building {
 static readonly Color FloorC=Color.FromArgb(234,228,216),TileC=Color.FromArgb(224,217,203),RunnerC=Color.FromArgb(206,190,168),RunnerEdge=Color.FromArgb(188,170,146),
  WallC=Color.FromArgb(104,116,114),RoomWall=Color.FromArgb(140,152,150),Wood=Color.FromArgb(150,115,84),Shadow=Color.FromArgb(40,30,40,40),Leaf=Color.FromArgb(104,145,115),LeafDark=Color.FromArgb(84,124,96),Pot=Color.FromArgb(172,135,105);
 static void R(Graphics g,Color c,float x,float y,float w,float h){using(var b=new SolidBrush(c))g.FillRectangle(b,x,y,w,h);}
 static void E(Graphics g,Color c,float x,float y,float w,float h){using(var b=new SolidBrush(c))g.FillEllipse(b,x,y,w,h);}
 static void Txt(Graphics g,string t,float x,float y,float size,Color c,bool bold=false){using(var f=new Font("Malgun Gothic",size,bold?FontStyle.Bold:FontStyle.Regular))using(var b=new SolidBrush(c))g.DrawString(t,f,b,x,y);}

 // Corridor centre lines (between room columns and rows).
 public static float ColGap(int i){return Office.Edge+Office.RoomW*(i+1)+Office.Corridor*i+Office.Corridor/2;}
 public static float RowGap(int i){return Office.Edge+Office.RoomH*(i+1)+Office.Corridor*i+Office.Corridor/2;}

 public static void Floor(Graphics g,Office o){
  float W=Office.WorldW,H=Office.WorldH,inset=18;
  R(g,Color.FromArgb(50,40,50,50),inset+6,inset+8,W-2*inset,H-2*inset);
  R(g,FloorC,inset,inset,W-2*inset,H-2*inset);
  using(var p=new Pen(TileC,1)){for(float x=inset;x<W-inset;x+=29)g.DrawLine(p,x,inset,x,H-inset);for(float y=inset;y<H-inset;y+=29)g.DrawLine(p,inset,y,W-inset,y);}
  // Carpet runners along the corridors
  for(int i=0;i<3;i++){float y=RowGap(i);R(g,RunnerC,inset+20,y-20,W-2*inset-40,40);using(var p=new Pen(RunnerEdge,2)){g.DrawLine(p,inset+20,y-16,W-inset-20,y-16);g.DrawLine(p,inset+20,y+16,W-inset-20,y+16);}}
  for(int i=0;i<2;i++){float x=ColGap(i);R(g,RunnerC,x-20,inset+20,40,H-2*inset-20);using(var p=new Pen(RunnerEdge,2)){g.DrawLine(p,x-16,inset+20,x-16,H-inset);g.DrawLine(p,x+16,inset+20,x+16,H-inset);}}
  // Outer wall with the entrance at the bottom centre
  float ex=W/2,ew=84;
  using(var p=new Pen(WallC,10)){g.DrawLine(p,inset,inset,W-inset,inset);g.DrawLine(p,inset,inset,inset,H-inset);g.DrawLine(p,W-inset,inset,W-inset,H-inset);g.DrawLine(p,inset-5,H-inset,ex-ew/2,H-inset);g.DrawLine(p,ex+ew/2,H-inset,W-inset+5,H-inset);}
  R(g,Color.FromArgb(150,130,110),ex-ew/2+6,H-inset-14,ew-12,22);Txt(g,"ENTRANCE",ex-27,H-inset-11,7.5f,Color.FromArgb(246,240,228),true);
  // Glass panels on the outer wall
  using(var p=new Pen(Color.FromArgb(180,214,222),4)){for(int i=0;i<3;i++){float x=Office.Edge+i*(Office.RoomW+Office.Corridor)+Office.RoomW/2;g.DrawLine(p,x-60,inset,x+60,inset);}}
  // Planters where corridors cross
  for(int i=0;i<2;i++)for(int j=0;j<3;j++)Planter(g,ColGap(i),RowGap(j));
  // Hallway furniture
  Bench(g,ColGap(0)+26,Office.Edge+Office.RoomH/2-28,true);Bench(g,ColGap(1)-42,Office.Edge+Office.RoomH*1.5f+Office.Corridor-28,true);Bench(g,ColGap(0)+26,Office.Edge+Office.RoomH*2.5f+Office.Corridor*2-28,true);
  WaterCooler(g,ColGap(1)+26,Office.Edge+Office.RoomH/2-20);
  Vending(g,ColGap(1)+26,Office.Edge+Office.RoomH*2.5f+Office.Corridor*2-32);
  NoticeBoard(g,W/2-40,inset+8);
  Plant(g,inset+14,inset+14);Plant(g,W-inset-44,inset+14);Plant(g,inset+14,H-inset-50);Plant(g,W-inset-44,H-inset-50);
 }

 static void Planter(Graphics g,float cx,float cy){E(g,Shadow,cx-19,cy-15,42,36);E(g,Pot,cx-20,cy-18,40,36);E(g,Color.FromArgb(120,92,70),cx-16,cy-14,32,28);for(int k=0;k<6;k++){double a=k*Math.PI/3;E(g,k%2==0?Leaf:LeafDark,cx-9+(float)Math.Cos(a)*8,cy-12+(float)Math.Sin(a)*7,18,16);}E(g,Color.FromArgb(222,160,170),cx-3,cy-6,6,6);}
 static void Plant(Graphics g,float x,float y){R(g,Pot,x+8,y+20,16,14);E(g,Leaf,x,y,22,26);E(g,LeafDark,x+10,y+4,20,22);}
 static void Bench(Graphics g,float x,float y,bool vertical){if(vertical){R(g,Shadow,x+3,y+3,16,56);R(g,Wood,x,y,16,56);for(int k=0;k<4;k++)R(g,Color.FromArgb(128,96,70),x,y+3+k*14,16,2);}else{R(g,Shadow,x+3,y+3,56,16);R(g,Wood,x,y,56,16);}}
 static void WaterCooler(Graphics g,float x,float y){R(g,Shadow,x+3,y+3,18,34);R(g,Color.FromArgb(226,230,230),x,y+12,18,26);E(g,Color.FromArgb(150,200,230),x+1,y,16,16);R(g,Color.FromArgb(120,170,210),x+6,y+20,6,3);}
 static void Vending(Graphics g,float x,float y){R(g,Shadow,x+3,y+3,26,56);R(g,Color.FromArgb(186,80,70),x,y,26,56);R(g,Color.FromArgb(232,236,236),x+3,y+4,14,40);for(int r=0;r<4;r++)for(int c=0;c<2;c++)R(g,new[]{Color.FromArgb(240,180,80),Color.FromArgb(110,170,220),Color.FromArgb(120,200,140)}[(r+c)%3],x+5+c*6,y+7+r*9,4,6);R(g,Color.FromArgb(60,64,66),x+19,y+20,4,10);}
 static void NoticeBoard(Graphics g,float x,float y){R(g,Shadow,x+3,y+3,80,26);R(g,Color.FromArgb(196,160,114),x,y,80,26);using(var p=new Pen(Color.FromArgb(150,115,84),2))g.DrawRectangle(p,x,y,80,26);
  Color[] c={Color.FromArgb(252,251,246),Color.FromArgb(250,236,160),Color.FromArgb(200,226,240),Color.FromArgb(244,200,200),Color.FromArgb(252,251,246)};for(int i=0;i<5;i++)R(g,c[i],x+4+i*15,y+4+(i%2)*3,12,15);}

 // Room walls with a door toward the nearest corridor: left column opens right, right column opens left, middle column opens down.
 public static void Walls(Graphics g,Office o,Room r){
  var q=r.Rect;int col=o.Rooms.IndexOf(r)%3;
  using(var p=new Pen(RoomWall,4))g.DrawRectangle(p,q.X,q.Y,q.Width,q.Height);
  float dw=38;
  if(r.Name=="휴게실"){foreach(float cx in new[]{ColGap(0),ColGap(1)}){float dx=cx-dw/2,dy=q.Y;R(g,FloorC,dx,dy-3,dw,6);using(var p=new Pen(Wood,3))g.DrawLine(p,dx,dy,dx+24,dy-24);}return;}
  if(col==1){float dx=q.X+q.Width/2-dw/2,dy=q.Bottom;R(g,FloorC,dx,dy-3,dw,6);using(var p=new Pen(Wood,3))g.DrawLine(p,dx,dy,dx+24,dy+24);R(g,Color.FromArgb(170,140,112),dx+4,dy+8,dw-8,10);}
  else{float dx=col==0?q.Right:q.X,dy=q.Y+q.Height/2+6;R(g,FloorC,dx-3,dy,6,dw);using(var p=new Pen(Wood,3))g.DrawLine(p,dx,dy,dx+(col==0?24:-24),dy+24);R(g,Color.FromArgb(170,140,112),col==0?dx+8:dx-18,dy+4,10,dw-8);}
 }
}
}
