using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Drawing;
using System.Collections;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Web.Script.Serialization;

namespace SmallLab {
public class CollaborationWindow:Form {
 readonly string Root;readonly JavaScriptSerializer Json=new JavaScriptSerializer{MaxJsonLength=32000000};
 ComboBox Runs;Label Summary;TextBox Result,Flow,Review,Original,Raw;Timer Clock;string SelectedPath="";DateTime Stamp;
 class Entry {public string File,Title;public override string ToString(){return Title;}}
 static string S(Dictionary<string,object> d,string key){return d.ContainsKey(key)&&d[key]!=null?d[key].ToString():"";}
 static IEnumerable<Dictionary<string,object>> Rows(Dictionary<string,object> d,string key){if(!d.ContainsKey(key)||!(d[key] is IEnumerable))yield break;foreach(object value in (IEnumerable)d[key]){var row=value as Dictionary<string,object>;if(row!=null)yield return row;}}
 static string StateName(string s){switch(s){case "completed":case "pass":return "완료";case "working":return "작업 중";case "revision_required":case "revise":return "수정 요청";case "blocked":return "확인 필요";case "failed":return "실패";case "queued":return "배정 대기";case "created":return "시작 대기";default:return s;}}
 static string Role(string s){switch(s){case "architect":return "구조 설계";case "references":return "근거·인용";case "writer":return "한국어 작성";case "reviewer":return "독립 검토";default:return s;}}
 TextBox Page(TabControl tabs,string name){var page=new TabPage(name);var box=new TextBox{Dock=DockStyle.Fill,Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Both,WordWrap=true,Font=new Font("Malgun Gothic",10),BackColor=Color.White};page.Controls.Add(box);tabs.TabPages.Add(page);return box;}
 public CollaborationWindow(string root){Root=root;Text="Small Lab — 실제 작업 기록";Width=1150;Height=850;MinimumSize=new Size(850,650);StartPosition=FormStartPosition.CenterParent;Font=new Font("Malgun Gothic",9);
 var top=new Panel{Dock=DockStyle.Top,Height=115,Padding=new Padding(14)};Controls.Add(top);
 var help=new Label{Text="실제 담당자가 만든 결과물과 검토·수정 이력입니다. 기록을 여는 것만으로 새 작업을 실행하지 않습니다.",Dock=DockStyle.Top,Height=27};top.Controls.Add(help);
 Runs=new ComboBox{Left=15,Top=44,Width=800,DropDownStyle=ComboBoxStyle.DropDownList,Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right};top.Controls.Add(Runs);Runs.SelectedIndexChanged+=(s,e)=>LoadSelected();
 var refresh=new Button{Text="기록 새로고침",Left=830,Top=42,Width=130,Height=30,Anchor=AnchorStyles.Top|AnchorStyles.Right};top.Controls.Add(refresh);refresh.Click+=(s,e)=>ReloadList();
 Summary=new Label{Left=15,Top=80,Width=1040,Height=28,Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right};top.Controls.Add(Summary);
 var tabs=new TabControl{Dock=DockStyle.Fill};Controls.Add(tabs);tabs.BringToFront();Result=Page(tabs,"최종 결과물");Flow=Page(tabs,"담당자·진행 순서");Review=Page(tabs,"검토·수정 이력");Original=Page(tabs,"사용자 원문");Raw=Page(tabs,"전체 실행 기록");
 ReloadList();Clock=new Timer{Interval=2000};Clock.Tick+=(s,e)=>{if(SelectedPath.Length>0&&File.Exists(SelectedPath)&&File.GetLastWriteTimeUtc(SelectedPath)!=Stamp)LoadSelected();};Clock.Start();FormClosed+=(s,e)=>Clock.Dispose();}
 void ReloadList(){string keep=SelectedPath;Runs.Items.Clear();string dir=Path.Combine(Root,".small-lab-runs","collaboration");if(Directory.Exists(dir))foreach(string sub in Directory.GetDirectories(dir,"RUN-*" ).OrderByDescending(x=>File.Exists(Path.Combine(x,"run.json"))?File.GetLastWriteTimeUtc(Path.Combine(x,"run.json")):DateTime.MinValue)){string file=Path.Combine(sub,"run.json");try{var d=Json.Deserialize<Dictionary<string,object>>(File.ReadAllText(file));Runs.Items.Add(new Entry{File=file,Title=S(d,"title")+" / "+StateName(S(d,"status"))});}catch{}}
 if(Runs.Items.Count==0){Runs.Items.Add("아직 담당자가 제출한 결과물이 없습니다.");Runs.SelectedIndex=0;Runs.Enabled=false;Summary.Text="오피스 아래 채팅창에서 총괄자에게 지시하면 여기에 기록이 쌓입니다.";foreach(var box in new[]{Result,Flow,Review,Original,Raw})box.Text="";return;}Runs.Enabled=true;int index=0;for(int i=0;i<Runs.Items.Count;i++)if(((Entry)Runs.Items[i]).File==keep)index=i;Runs.SelectedIndex=index;}
 void LoadSelected(){var item=Runs.SelectedItem as Entry;if(item==null)return;try{SelectedPath=item.File;string raw=File.ReadAllText(item.File);var d=Json.Deserialize<Dictionary<string,object>>(raw);var tasks=Rows(d,"tasks").ToList();var reviews=Rows(d,"reviews").ToList();var artifacts=Rows(d,"artifacts").ToList();var final=artifacts.LastOrDefault(a=>S(a,"role")=="writer");Result.Text=final!=null?S(final,"content").Replace("\n","\r\n"):"작성자가 아직 원고를 제출하지 않았습니다. ‘담당자·진행 순서’에서 현재 업무를 확인하세요.";
 Original.Text=S(d,"original_user_prompt");Summary.Text=StateName(S(d,"status"))+" · 실제 담당자 "+tasks.Select(t=>S(t,"agent_id")).Where(x=>x.Length>0).Distinct().Count()+"명 · 검토 "+reviews.Count+"회 · "+S(d,"run_id");
 var flow=new StringBuilder();foreach(var t in tasks){flow.AppendLine(Role(S(t,"role"))+" / "+StateName(S(t,"status")));flow.AppendLine(S(t,"title"));flow.AppendLine("담당자: "+S(t,"agent_id"));flow.AppendLine("작업 ID: "+S(t,"task_id"));flow.AppendLine();}Flow.Text=flow.ToString();
 var review=new StringBuilder();int round=0;foreach(var r in reviews){round++;review.AppendLine("검토 "+round+"회: "+StateName(S(r,"verdict")));review.AppendLine("검토자: "+S(r,"reviewer_agent_id"));foreach(var issue in Rows(r,"issues")){review.AppendLine(S(issue,"issue_id")+" / "+S(issue,"severity")+" / "+S(issue,"status"));review.AppendLine(S(issue,"description"));review.AppendLine(S(issue,"required_change"));}review.AppendLine();}Review.Text=review.Length>0?review.ToString():"아직 독립 검토 결과가 없습니다.";Raw.Text=raw;Stamp=File.GetLastWriteTimeUtc(item.File);}catch(Exception ex){Summary.Text="기록을 읽지 못했습니다: "+ex.Message;}}
}
}
