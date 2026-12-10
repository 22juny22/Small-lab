using System;
using System.Drawing;
using System.Drawing.Drawing2D;

namespace SmallLab {

// Team-specific furniture for the 2D office. Every room is 310 x 224 px; seats sit in rows starting 70 px from the top,
// so each team's props go on the wall strip between the room title and the window, or in the free floor below the seats.
public static class Decor {
 static void R(Graphics g,Color c,float x,float y,float w,float h){using(var b=new SolidBrush(c))g.FillRectangle(b,x,y,w,h);}
 static void E(Graphics g,Color c,float x,float y,float w,float h){using(var b=new SolidBrush(c))g.FillEllipse(b,x,y,w,h);}
 static void L(Graphics g,Color c,float w,float x1,float y1,float x2,float y2){using(var p=new Pen(c,w))g.DrawLine(p,x1,y1,x2,y2);}
 static void Lines(Graphics g,Color c,float w,PointF[] pts){using(var p=new Pen(c,w){LineJoin=LineJoin.Round})g.DrawLines(p,pts);}
 static readonly Color Wood=Color.FromArgb(150,115,84),WoodDark=Color.FromArgb(118,88,63),Paper=Color.FromArgb(252,251,246),Ink=Color.FromArgb(70,84,86),Shadow=Color.FromArgb(40,30,40,40);
 static readonly Color[] Spines={Color.FromArgb(120,146,176),Color.FromArgb(186,120,98),Color.FromArgb(214,178,102),Color.FromArgb(104,150,128),Color.FromArgb(160,130,170),Color.FromArgb(200,150,140),Color.FromArgb(92,110,128),Color.FromArgb(176,166,120)};

 public static void Draw(Graphics g,RectangleF q,string team,bool busy,int tick){
  switch(team){
   case "문헌팀":Literature(g,q);break;
   case "그림 제작팀":Figures(g,q);break;
   case "발표 제작팀":Presentation(g,q,busy);break;
   case "논문 작성팀":Writing(g,q);break;
   case "실험 · 분석팀":Experiment(g,q,busy,tick);break;
   case "계산팀":Computation(g,q,busy,tick);break;
   case "행정 · 일정팀":Operations(g,q);break;
   case "총괄자실":Director(g,q);break;
   case "공동 검토실":Meeting(g,q,busy);break;
   case "휴게실":Lounge(g,q,tick);break;
  }
 }

 // A shelf unit packed with book spines of varying height and colour; a few lean or lie flat.
 static void Bookcase(Graphics g,float x,float y,float w,float h,int shelves,int seed){
  R(g,Shadow,x+3,y+3,w,h);R(g,WoodDark,x,y,w,h);float sh=(h-4)/shelves;var rnd=new Random(seed);
  for(int s=0;s<shelves;s++){float sy=y+2+s*sh;R(g,Color.FromArgb(92,70,52),x+3,sy,w-6,sh-3);float bx=x+4;
   while(bx<x+w-6){float bw=3+rnd.Next(3),bh=sh-6-rnd.Next(5);if(bx+bw>x+w-4)break;
    if(rnd.Next(11)==0&&bx+bh<x+w-5){R(g,Spines[rnd.Next(Spines.Length)],bx,sy+sh-3-bw,bh,bw);bx+=bh+1;continue;}
    R(g,Spines[rnd.Next(Spines.Length)],bx,sy+sh-3-bh,bw,bh);R(g,Color.FromArgb(60,255,255,255),bx,sy+sh-3-bh+2,bw,1);bx+=bw+(rnd.Next(6)==0?3:0.6f);}
   R(g,Wood,x+2,sy+sh-3,w-4,3);}
  R(g,Wood,x,y,w,3);R(g,Wood,x,y,3,h);R(g,Wood,x+w-3,y,3,h);
 }
 static void BookStack(Graphics g,float x,float y,int n,int seed){var rnd=new Random(seed);for(int i=0;i<n;i++){float w=20+rnd.Next(6);R(g,Spines[(i+seed)%Spines.Length],x+rnd.Next(4),y-(i+1)*4,w,4);R(g,Paper,x+rnd.Next(4)+w-3,y-(i+1)*4+1,2,2);}}

 static void Literature(Graphics g,RectangleF q){
  // Row of full bookcases, a library ladder and a loose stack of books.
  Bookcase(g,q.X+12,q.Y+146,74,66,3,3);Bookcase(g,q.X+90,q.Y+146,74,66,3,7);Bookcase(g,q.X+168,q.Y+146,74,66,3,11);
  BookStack(g,q.X+248,q.Y+212,4,2);
  // Ladder leaning on the middle case
  L(g,Color.FromArgb(170,130,90),2,q.X+150,q.Y+140,q.X+160,q.Y+214);L(g,Color.FromArgb(170,130,90),2,q.X+160,q.Y+140,q.X+170,q.Y+214);
  for(int k=0;k<5;k++)L(g,Color.FromArgb(170,130,90),1.5f,q.X+151+k*1.9f,q.Y+150+k*14,q.X+161+k*1.9f,q.Y+150+k*14);
 }

 // Easel with a canvas; the canvas shows a small plot of the given kind.
 static void Easel(Graphics g,float x,float y,int kind,Color accent){
  float cw=50,ch=40;
  L(g,WoodDark,2.5f,x+cw/2,y-8,x+cw/2,y+ch+26);L(g,Wood,2.5f,x+6,y+ch+26,x+cw/2,y-4);L(g,Wood,2.5f,x+cw-6,y+ch+26,x+cw/2,y-4);
  R(g,Wood,x-2,y+ch,cw+4,4);
  R(g,Shadow,x+2,y+2,cw,ch);R(g,Paper,x,y,cw,ch);using(var p=new Pen(Color.FromArgb(205,198,182),1))g.DrawRectangle(p,x,y,cw,ch);
  L(g,Ink,1,x+7,y+6,x+7,y+ch-6);L(g,Ink,1,x+7,y+ch-6,x+cw-5,y+ch-6);
  if(kind==0)Lines(g,accent,1.6f,new[]{new PointF(x+8,y+ch-9),new PointF(x+16,y+ch-12),new PointF(x+22,y+ch-22),new PointF(x+27,y+9),new PointF(x+32,y+ch-20),new PointF(x+40,y+ch-11),new PointF(x+45,y+ch-9)});
  else if(kind==1){float[] hs={10,18,14,24,20};for(int i=0;i<hs.Length;i++)R(g,Color.FromArgb(200-i*18,accent),x+10+i*7,y+ch-6-hs[i],5,hs[i]);}
  else{var rnd=new Random(5);for(int i=0;i<14;i++){float px=x+10+i*2.5f,py=y+ch-9-i*1.8f+rnd.Next(-4,5);E(g,accent,px,py,3,3);}L(g,Color.FromArgb(190,80,70),1,x+9,y+ch-8,x+44,y+8);}
 }
 static void Figures(Graphics g,RectangleF q){
  Easel(g,q.X+124,q.Y+150,0,Color.FromArgb(64,110,170));Easel(g,q.X+192,q.Y+150,1,Color.FromArgb(186,110,80));
  // Framed plot poster on the wall and a jar of brushes
  R(g,Shadow,q.X+175,q.Y+17,52,34);R(g,Color.FromArgb(120,98,80),q.X+173,q.Y+15,52,34);R(g,Paper,q.X+176,q.Y+18,46,28);
  Lines(g,Color.FromArgb(140,100,170),1.3f,new[]{new PointF(q.X+179,q.Y+42),new PointF(q.X+188,q.Y+36),new PointF(q.X+196,q.Y+38),new PointF(q.X+205,q.Y+26),new PointF(q.X+218,q.Y+22)});
  R(g,Color.FromArgb(150,168,176),q.X+258,q.Y+198,12,14);for(int k=0;k<3;k++)L(g,new[]{Color.FromArgb(186,110,80),Color.FromArgb(64,110,170),Color.FromArgb(214,178,102)}[k],2,q.X+260+k*4,q.Y+198,q.X+256+k*6,q.Y+184);
 }

 public static void Laptop(Graphics g,float x,float y,bool on){
  // x,y = desk top-left (desk is 77 x 28). Laptop sits in the middle of the desk.
  R(g,Color.FromArgb(120,132,136),x+22,y+11,34,4);
  if(on){R(g,Color.FromArgb(60,72,78),x+24,y-8,30,19);R(g,Color.FromArgb(206,226,240),x+26,y-6,26,15);R(g,Color.FromArgb(46,93,140),x+26,y-6,26,3);R(g,Color.FromArgb(150,170,190),x+28,y+0,14,1.5f);R(g,Color.FromArgb(150,170,190),x+28,y+3,18,1.5f);}
  else R(g,Color.FromArgb(80,92,96),x+22,y+9,34,3);
 }
 static void Presentation(Graphics g,RectangleF q,bool busy){
  // Projection screen on the floor area and a ceiling projector; the slide shows only while the team is working.
  float sx=q.X+30,sy=q.Y+148,sw=170,sh=58;
  L(g,Color.FromArgb(110,118,120),2,sx+10,sy+sh,sx+10,sy+sh+10);L(g,Color.FromArgb(110,118,120),2,sx+sw-10,sy+sh,sx+sw-10,sy+sh+10);
  R(g,Color.FromArgb(90,96,100),sx-4,sy-4,sw+8,5);R(g,Shadow,sx+3,sy+3,sw,sh);R(g,busy?Color.FromArgb(250,250,247):Color.FromArgb(226,228,224),sx,sy,sw,sh);
  if(busy){
   R(g,Color.FromArgb(31,56,92),sx,sy,sw,10);R(g,Color.FromArgb(64,182,180),sx,sy+10,sw,2);
   R(g,Color.FromArgb(255,255,255),sx+6,sy+3,60,4);
   for(int i=0;i<3;i++){E(g,Color.FromArgb(31,56,92),sx+8,sy+19+i*9,3,3);R(g,Color.FromArgb(160,170,178),sx+14,sy+19+i*9,50-i*8,3);}
   float[] hs={12,20,16,28};for(int i=0;i<hs.Length;i++)R(g,i==3?Color.FromArgb(64,182,180):Color.FromArgb(31,56,92),sx+100+i*14,sy+sh-6-hs[i],9,hs[i]);
   L(g,Color.FromArgb(160,170,178),1,sx+96,sy+sh-6,sx+156,sy+sh-6);
   using(var b=new SolidBrush(Color.FromArgb(28,255,245,190))){g.FillPolygon(b,new[]{new PointF(q.X+236,q.Y+170),new PointF(sx+sw,sy),new PointF(sx+sw,sy+sh)});}
  }
  // Projector on a small stand
  R(g,Color.FromArgb(110,118,120),q.X+236,q.Y+176,3,30);R(g,Color.FromArgb(70,80,84),q.X+224,q.Y+164,26,13);E(g,busy?Color.FromArgb(255,240,170):Color.FromArgb(150,160,160),q.X+220,q.Y+166,8,8);
 }

 static void Writing(Graphics g,RectangleF q){
  // Cork board with drafts pinned and a filing cabinet with manuscript stacks.
  R(g,Shadow,q.X+168,q.Y+16,62,38);R(g,Color.FromArgb(196,160,114),q.X+166,q.Y+14,62,38);using(var p=new Pen(Color.FromArgb(150,115,84),2))g.DrawRectangle(p,q.X+166,q.Y+14,62,38);
  float[][] notes={new float[]{170,18},new float[]{188,21},new float[]{206,17},new float[]{176,34},new float[]{198,33},new float[]{214,32}};
  Color[] nc={Paper,Color.FromArgb(250,236,160),Paper,Color.FromArgb(200,226,240),Paper,Color.FromArgb(244,200,200)};
  for(int i=0;i<notes.Length;i++){R(g,nc[i],q.X+notes[i][0],q.Y+notes[i][1],13,15);for(int k=0;k<3;k++)R(g,Color.FromArgb(170,176,178),q.X+notes[i][0]+2,q.Y+notes[i][1]+4+k*3.5f,9-k*2,1);E(g,Color.FromArgb(190,70,60),q.X+notes[i][0]+5,q.Y+notes[i][1]-1,3,3);}
  R(g,Shadow,q.X+222,q.Y+168,40,46);R(g,Color.FromArgb(150,162,166),q.X+219,q.Y+165,40,46);for(int k=0;k<3;k++){R(g,Color.FromArgb(128,140,144),q.X+221,q.Y+168+k*14,36,12);R(g,Color.FromArgb(220,224,222),q.X+235,q.Y+173+k*14,8,2);}
  for(int k=0;k<5;k++)R(g,k%2==0?Paper:Color.FromArgb(238,236,228),q.X+223+(k%2),q.Y+160-k*2.2f,30,2.2f);
  L(g,Color.FromArgb(200,60,60),1.2f,q.X+228,q.Y+150,q.X+240,q.Y+158);
 }

 static void Experiment(Graphics g,RectangleF q,bool busy,int tick){
  // Lab bench with glassware, a microscope and an oscilloscope showing a trace.
  float bx=q.X+14,by=q.Y+176;R(g,Shadow,bx+3,by+3,236,34);R(g,Color.FromArgb(214,218,214),bx,by,236,8);R(g,Color.FromArgb(150,160,160),bx,by+8,236,26);for(int k=0;k<4;k++)R(g,Color.FromArgb(132,142,142),bx+6+k*58,by+12,52,18);
  Color[] liq={Color.FromArgb(120,190,200),Color.FromArgb(200,140,180),Color.FromArgb(170,200,120)};
  for(int i=0;i<3;i++){float fx=bx+12+i*26;using(var b=new SolidBrush(Color.FromArgb(120,230,240,245)))g.FillPolygon(b,new[]{new PointF(fx+5,by-22),new PointF(fx+11,by-22),new PointF(fx+11,by-14),new PointF(fx+17,by),new PointF(fx-1,by),new PointF(fx+5,by-14)});
   using(var b=new SolidBrush(liq[i]))g.FillPolygon(b,new[]{new PointF(fx+2,by-8),new PointF(fx+14,by-8),new PointF(fx+17,by),new PointF(fx-1,by)});
   using(var p=new Pen(Color.FromArgb(150,170,180),1))g.DrawPolygon(p,new[]{new PointF(fx+5,by-22),new PointF(fx+11,by-22),new PointF(fx+11,by-14),new PointF(fx+17,by),new PointF(fx-1,by),new PointF(fx+5,by-14)});
   if(busy){int ph=(tick/3+i*4)%12;E(g,Color.FromArgb(200,255,255,255),fx+7,by-10-ph,3,3);}}
  // test-tube rack
  R(g,Wood,bx+92,by-6,34,6);for(int i=0;i<5;i++){R(g,Color.FromArgb(230,240,244),bx+95+i*6,by-22,4,18);R(g,liq[i%3],bx+95+i*6,by-12,4,8);}
  // microscope
  float mx=bx+140;Color mc=Color.FromArgb(70,80,84),ml=Color.FromArgb(110,122,126);
  R(g,mc,mx,by-4,28,4);R(g,mc,mx+20,by-26,5,23);L(g,mc,4,mx+22,by-26,mx+14,by-24);
  R(g,Color.FromArgb(200,205,205),mx+3,by-12,20,3);R(g,ml,mx+10,by-16,4,4);
  L(g,mc,6,mx+14,by-24,mx+9,by-36);R(g,ml,mx+5,by-40,8,4);
  // oscilloscope
  float ox=bx+176;R(g,Color.FromArgb(84,96,100),ox,by-30,52,30);R(g,Color.FromArgb(24,44,40),ox+4,by-26,32,22);var pts=new PointF[16];for(int i=0;i<16;i++)pts[i]=new PointF(ox+5+i*2,by-15+(float)Math.Sin((i+(busy?tick*0.4:0))*0.8)*6);Lines(g,Color.FromArgb(120,240,160),1.2f,pts);
  for(int k=0;k<3;k++)E(g,Color.FromArgb(200,205,205),ox+40,by-26+k*8,6,6);
  // safety sign on the wall
  using(var b=new SolidBrush(Color.FromArgb(232,196,74)))g.FillPolygon(b,new[]{new PointF(q.X+200,q.Y+16),new PointF(q.X+216,q.Y+44),new PointF(q.X+184,q.Y+44)});R(g,Ink,q.X+199,q.Y+25,2,10);R(g,Ink,q.X+199,q.Y+38,2,2);
 }

 static void Computation(Graphics g,RectangleF q,bool busy,int tick){
  // Server racks with status LEDs (they blink while the team is working) and a code poster.
  for(int r=0;r<3;r++){float x=q.X+16+r*46,y=q.Y+146;R(g,Shadow,x+3,y+3,40,68);R(g,Color.FromArgb(52,60,66),x,y,40,68);
   for(int u=0;u<7;u++){R(g,Color.FromArgb(72,82,88),x+3,y+4+u*9,34,7);for(int k=0;k<3;k++){bool lit=busy?((tick/4+u*3+k*5+r*7)%5!=0):(k==0);E(g,lit?(k==2?Color.FromArgb(240,180,80):Color.FromArgb(110,220,150)):Color.FromArgb(60,72,70),x+6+k*5,y+6+u*9,3,3);}R(g,Color.FromArgb(96,108,114),x+24,y+6+u*9,10,2);}}
  // cables to a terminal
  using(var p=new Pen(Color.FromArgb(70,100,150),2)){g.DrawBezier(p,q.X+150,q.Y+200,q.X+170,q.Y+214,q.X+190,q.Y+214,q.X+205,q.Y+196);}
  R(g,Color.FromArgb(52,60,66),q.X+196,q.Y+170,46,30);R(g,Color.FromArgb(22,30,34),q.X+199,q.Y+173,40,22);
  for(int k=0;k<4;k++)R(g,k==3&&busy&&tick/5%2==0?Color.FromArgb(22,30,34):Color.FromArgb(110,220,150),q.X+202,q.Y+176+k*5,(k*9+11)%30+6,2);R(g,Color.FromArgb(110,118,120),q.X+214,q.Y+200,10,8);
  R(g,Shadow,q.X+172,q.Y+17,56,34);R(g,Color.FromArgb(34,44,50),q.X+170,q.Y+15,56,34);
  Color[] cc={Color.FromArgb(240,180,80),Color.FromArgb(130,200,240),Color.FromArgb(240,180,80),Color.FromArgb(200,140,220)};
  for(int i=0;i<4;i++)R(g,cc[i],q.X+174+(i>0?5:0)+(i>2?5:0),q.Y+20+i*7,30-(i%2)*8,2.5f);
 }

 static void Operations(Graphics g,RectangleF q){
  // Wall calendar, filing cabinets, a printer and a mail tray.
  R(g,Shadow,q.X+180,q.Y+15,44,38);R(g,Paper,q.X+178,q.Y+13,44,38);R(g,Color.FromArgb(190,80,70),q.X+178,q.Y+13,44,9);
  for(int r=0;r<4;r++)for(int c=0;c<6;c++){bool mark=(r==1&&c==3)||(r==2&&c==1);R(g,mark?Color.FromArgb(190,80,70):Color.FromArgb(200,204,200),q.X+181+c*7,q.Y+25+r*6.3f,5,4);}
  for(int k=0;k<2;k++){float x=q.X+16+k*44;R(g,Shadow,x+3,q.Y+153,40,60);R(g,Color.FromArgb(160,170,160),x,q.Y+150,40,60);for(int d=0;d<3;d++){R(g,Color.FromArgb(140,152,140),x+3,q.Y+153+d*19,34,16);R(g,Color.FromArgb(224,226,220),x+15,q.Y+159+d*19,10,3);R(g,Paper,x+6,q.Y+155+d*19,9,4);}}
  float px=q.X+112,py=q.Y+180;R(g,Shadow,px+3,py+3,56,30);R(g,Color.FromArgb(220,222,218),px,py,56,30);R(g,Color.FromArgb(180,184,180),px+4,py+4,48,6);R(g,Paper,px+10,py-8,36,10);R(g,Color.FromArgb(110,220,150),px+46,py+18,4,4);
  R(g,Color.FromArgb(150,115,84),q.X+184,q.Y+192,48,18);for(int k=0;k<4;k++){R(g,k%2==0?Paper:Color.FromArgb(230,240,250),q.X+188+k*2,q.Y+186-k*2,38,10);}
  using(var p=new Pen(Color.FromArgb(150,160,170),1)){g.DrawLine(p,q.X+190,q.Y+180,q.X+207,q.Y+186);g.DrawLine(p,q.X+224,q.Y+180,q.X+207,q.Y+186);}
 }

 static void Director(Graphics g,RectangleF q){
  // Rug, a sofa for visitors and a bookcase with a trophy.
  using(var b=new SolidBrush(Color.FromArgb(200,170,150)))g.FillEllipse(b,q.X+128,q.Y+150,128,52);using(var p=new Pen(Color.FromArgb(176,140,120),3))g.DrawEllipse(p,q.X+136,q.Y+155,112,42);
  R(g,Shadow,q.X+142,q.Y+163,92,30);R(g,Color.FromArgb(70,120,112),q.X+138,q.Y+160,92,12);R(g,Color.FromArgb(86,140,130),q.X+138,q.Y+170,92,16);R(g,Color.FromArgb(70,120,112),q.X+134,q.Y+164,8,24);R(g,Color.FromArgb(70,120,112),q.X+226,q.Y+164,8,24);
  E(g,Color.FromArgb(232,214,160),q.X+150,q.Y+168,18,12);
  Bookcase(g,q.X+128,q.Y+64,72,74,3,19);
  R(g,Color.FromArgb(214,178,80),q.X+214,q.Y+110,14,4);R(g,Color.FromArgb(214,178,80),q.X+219,q.Y+98,4,12);E(g,Color.FromArgb(230,196,92),q.X+212,q.Y+84,18,16);R(g,Color.FromArgb(110,90,70),q.X+210,q.Y+114,22,6);
 }

 static void Lounge(Graphics g,RectangleF q,int tick){
  // Long lounge along the bottom: rugs with sofas and coffee tables, a coffee bar and a bookshelf. People on a break sit here.
  for(int k=0;k<3;k++){float x=q.X+40+k*330;
   using(var b=new SolidBrush(Color.FromArgb(214,196,170)))g.FillEllipse(b,x,q.Y+60,250,86);using(var p=new Pen(Color.FromArgb(196,172,140),3))g.DrawEllipse(p,x+10,q.Y+66,230,74);
   Color sofa=new[]{Color.FromArgb(120,146,176),Color.FromArgb(186,120,98),Color.FromArgb(104,150,128)}[k];
   R(g,Shadow,x+38,q.Y+74,176,18);R(g,sofa,x+34,q.Y+70,176,14);R(g,Color.FromArgb(40,255,255,255),x+34,q.Y+70,176,3);
   R(g,sofa,x+26,q.Y+76,10,34);R(g,sofa,x+208,q.Y+76,10,34);
   R(g,Shadow,x+88,q.Y+113,72,22);R(g,Wood,x+85,q.Y+110,72,20);E(g,Paper,x+98,q.Y+114,9,7);E(g,Color.FromArgb(120,90,70),x+99.5f,q.Y+115,6,4);R(g,Spines[k],x+125,q.Y+115,22,4);}
  // Coffee bar with steam
  float bx=q.Right-262;R(g,Shadow,bx+3,q.Y+33,100,30);R(g,WoodDark,bx,q.Y+30,100,30);R(g,Color.FromArgb(70,80,84),bx+10,q.Y+12,26,22);R(g,Color.FromArgb(200,60,50),bx+16,q.Y+18,6,4);
  for(int i=0;i<3;i++){float sy=q.Y+8-((tick/2+i*7)%14);E(g,Color.FromArgb(120,255,255,255),bx+18+i*3,sy,5,5);}
  for(int i=0;i<4;i++){E(g,Paper,bx+46+i*12,q.Y+36,9,8);}
  Bookcase(g,q.Right-150,q.Y+76,74,70,3,23);
 }
 static void Meeting(Graphics g,RectangleF q,bool busy){
  // Whiteboard with a sketched diagram on the wall.
  R(g,Shadow,q.X+168,q.Y+16,62,38);R(g,Color.FromArgb(252,253,252),q.X+166,q.Y+14,62,38);using(var p=new Pen(Color.FromArgb(150,160,164),2))g.DrawRectangle(p,q.X+166,q.Y+14,62,38);
  using(var p=new Pen(Color.FromArgb(60,110,170),1.3f)){g.DrawRectangle(p,q.X+172,q.Y+20,14,9);g.DrawRectangle(p,q.X+206,q.Y+20,14,9);g.DrawRectangle(p,q.X+189,q.Y+38,14,9);g.DrawLine(p,q.X+186,q.Y+25,q.X+206,q.Y+25);g.DrawLine(p,q.X+180,q.Y+29,q.X+193,q.Y+38);g.DrawLine(p,q.X+212,q.Y+29,q.X+200,q.Y+38);}
  R(g,Color.FromArgb(190,80,70),q.X+180,q.Y+52,8,2);R(g,Color.FromArgb(60,110,170),q.X+192,q.Y+52,8,2);
  // Coffee cups on the table
  E(g,Paper,q.X+120,q.Y+105,9,7);E(g,Paper,q.X+178,q.Y+125,9,7);E(g,Color.FromArgb(120,90,70),q.X+121.5f,q.Y+106,6,4);E(g,Color.FromArgb(120,90,70),q.X+179.5f,q.Y+126,6,4);
 }
}
}
