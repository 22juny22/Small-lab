using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Drawing.Drawing2D;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Web.Script.Serialization;

namespace SmallLab {
// Claude 구독 사용량을 배터리처럼 보여 준다. 값은 Claude Code가 작업할 때마다 알려 주는 5시간·주간 사용률
// (.small-lab-runs/office/claude-limits.json)이고, 남은 양 = 100% - 사용률. 아직 작업 전이면 회색 배터리로 둔다.
public class UsageGauge : Control {
 public double? FiveHour,SevenDay;public DateTime? FiveReset,SevenReset;public string Note="";public bool Dark=true;DateTime Updated;
 readonly ToolTip Tip=new ToolTip();
 public UsageGauge(){DoubleBuffered=true;Cursor=Cursors.Hand;Height=40;Width=430;Click+=(s,e)=>{try{Process.Start(new ProcessStartInfo("https://claude.ai/settings/usage"){UseShellExecute=true});}catch{}};}
 public void Load(string root){
  try{string file=Path.Combine(root,".small-lab-runs","office","claude-limits.json");
   if(!File.Exists(file)){FiveHour=SevenDay=null;}else{
    var d=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(File.ReadAllText(file));
    FiveHour=Util(d,"five_hour");SevenDay=Util(d,"seven_day");FiveReset=Reset(d,"five_hour");SevenReset=Reset(d,"seven_day");
    DateTime u;Updated=DateTime.TryParse(d.ContainsKey("updated_at")?Convert.ToString(d["updated_at"]):"",out u)?u.ToLocalTime():DateTime.MinValue;
    // 초기화 시각이 지난 창은 다시 가득 찬 것으로 본다.
    if(FiveReset.HasValue&&FiveReset.Value<DateTime.Now)FiveHour=0;if(SevenReset.HasValue&&SevenReset.Value<DateTime.Now)SevenDay=0;}
  }catch{FiveHour=SevenDay=null;}
  Tip.SetToolTip(this,(FiveHour.HasValue||SevenDay.HasValue?"Claude 구독 남은 사용량 (Claude Code가 마지막으로 알려 준 값"+(Updated>DateTime.MinValue?", "+Updated.ToString("M/d HH:mm"):"")+")\n":"Claude로 한 번 작업하면 남은 사용량이 표시됩니다.\n")+(Note.Length>0?Note+"\n":"")+"누르면 claude.ai 사용량 페이지가 열립니다.");
  Invalidate();
 }
 static double? Util(Dictionary<string,object> d,string k){object v;if(!d.TryGetValue(k,out v))return null;var w=v as Dictionary<string,object>;if(w==null||!w.ContainsKey("utilization")||w["utilization"]==null)return null;double x=Convert.ToDouble(w["utilization"]);if(x>1.5)x/=100;return Math.Max(0,Math.Min(1,x));}
 static DateTime? Reset(Dictionary<string,object> d,string k){object v;if(!d.TryGetValue(k,out v))return null;var w=v as Dictionary<string,object>;if(w==null||!w.ContainsKey("resets_at")||w["resets_at"]==null)return null;try{long s=Convert.ToInt64(w["resets_at"]);if(s>100000000000)s/=1000;return new DateTime(1970,1,1,0,0,0,DateTimeKind.Utc).AddSeconds(s).ToLocalTime();}catch{return null;}}
 protected override void OnPaint(PaintEventArgs e){
  var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;Color ink=Dark?Color.FromArgb(226,238,229):Color.FromArgb(38,52,47),soft=Dark?Color.FromArgb(160,190,176):Color.FromArgb(122,135,127);
  using(var f=new Font("Malgun Gothic",8.5f,FontStyle.Bold))using(var b=new SolidBrush(ink))g.DrawString("Claude",f,b,0,4);
  // 폭이 좁으면(계정 창 등) 5시간·이번 주를 두 줄로 나눠 칸 밖으로 튀어나가지 않게 한다.
  if(Width<400){float x1=56;Battery(g,ref x1,"5시간",FiveHour,FiveReset,ink,soft,true);g.TranslateTransform(0,21);float x2=56;Battery(g,ref x2,"이번 주",SevenDay,SevenReset,ink,soft,false);g.ResetTransform();if(!FiveHour.HasValue&&!SevenDay.HasValue)using(var f=new Font("Malgun Gothic",7.5f))using(var b=new SolidBrush(soft))g.DrawString("첫 작업 후 표시",f,b,0,23);return;}
  float x=56;Battery(g,ref x,"5시간",FiveHour,FiveReset,ink,soft,true);x+=14;Battery(g,ref x,"이번 주",SevenDay,SevenReset,ink,soft,false);
  using(var f=new Font("Malgun Gothic",7.5f))using(var b=new SolidBrush(soft))g.DrawString(FiveHour.HasValue||SevenDay.HasValue?Note:"첫 작업 후 남은 양이 표시됩니다"+(Note.Length>0?" · "+Note:""),f,b,0,23);
 }
 void Battery(Graphics g,ref float x,string label,double? used,DateTime? reset,Color ink,Color soft,bool shortWindow){
  using(var f=new Font("Malgun Gothic",8f))using(var b=new SolidBrush(soft)){g.DrawString(label,f,b,x,4);x+=g.MeasureString(label,f).Width+5;}
  float w=46,h=16,y=3;double left=used.HasValue?1-used.Value:0;
  Color fill=!used.HasValue?Color.FromArgb(120,140,135):left>0.5?Color.FromArgb(92,190,120):left>0.2?Color.FromArgb(232,180,70):Color.FromArgb(220,90,70);
  using(var p=new Pen(ink,1.5f))g.DrawRectangle(p,x,y,w,h);using(var b=new SolidBrush(ink))g.FillRectangle(b,x+w+1,y+4,3,h-8);
  if(used.HasValue){using(var b=new SolidBrush(fill))g.FillRectangle(b,x+2,y+2,(float)((w-3)*left),h-3);}
  string t=used.HasValue?Math.Round(left*100)+"%":"—";
  using(var f=new Font("Malgun Gothic",8f,FontStyle.Bold))using(var b=new SolidBrush(ink)){g.DrawString(t,f,b,x+w+7,3);x+=w+7+g.MeasureString(t,f).Width+5;}
  if(used.HasValue&&reset.HasValue){string r=shortWindow?reset.Value.ToString("HH:mm")+" 충전":reset.Value.ToString("M/d")+" 충전";using(var f=new Font("Malgun Gothic",7f))using(var b=new SolidBrush(soft)){g.DrawString(r,f,b,x,6);x+=g.MeasureString(r,f).Width;}}
 }
}
}
