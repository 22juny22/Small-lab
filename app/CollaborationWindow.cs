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
 static string StateName(string s){switch(s){case "completed":case "pass":return "완료";case "working":return "작업 중";case "revision_required":case "revise":return "수정 요청";case "blocked":return "확인 필요";case "failed":return "실패";case "queued":return "선행 업무 대기";case "created":return "시작 대기";case "completed_with_limitations":return "제한사항이 있는 완료";case "partial":return "부분 완료";case "cancelled":return "취소";case "skipped":return "건너뜀";default:return s;}}
 static string Role(string s){switch(s){case "architect":return "구조 설계";case "references":return "Paper Searcher";case "writer":return "한국어 작성";case "reviewer":return "독립 검토";case "reader":return "Paper Reader";case "planner":return "PPT Planner";case "presenter":return "PPT Maker";case "formatter":return "PPT Formatter";case "auditor":return "Evaluation Auditor";case "translator":return "English Translator";default:return s;}}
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
 static Dictionary<string,object> D(Dictionary<string,object> d,string k){return d!=null&&d.ContainsKey(k)?d[k] as Dictionary<string,object>:null;}
 static string DispatchName(string s){switch(s){case "assigned":return "배정됨";case "deferred":return "보류(개수 제한)";case "no_runtime":return "실행 환경 없음";case "needs_user_or_unimplemented":return "사용자 지원 필요";case "none":return "없음";default:return s;}}
 static string Dur(string a,string b){DateTime x,y;if(!DateTime.TryParse(a,out x))return "";if(!DateTime.TryParse(b,out y))y=DateTime.Now;var t=y-x;return t.TotalMinutes>=1?((int)t.TotalMinutes)+"분 "+t.Seconds+"초":t.Seconds+"초";}
 static string Tokens(Dictionary<string,object> a){var u=D(D(a,"metadata"),"usage");if(u==null)return "";return " · 토큰 입력 "+S(u,"input_tokens")+" / 출력 "+S(u,"output_tokens");}
 void LoadSelected(){var item=Runs.SelectedItem as Entry;if(item==null)return;try{SelectedPath=item.File;string raw=File.ReadAllText(item.File);var d=Json.Deserialize<Dictionary<string,object>>(raw);var tasks=Rows(d,"tasks").ToList();var reviews=Rows(d,"reviews").ToList();var artifacts=Rows(d,"artifacts").ToList();
  var final=artifacts.LastOrDefault(a=>S(a,"role")=="planner")??artifacts.LastOrDefault(a=>S(a,"role")=="writer")??artifacts.LastOrDefault(a=>S(a,"role")=="reader")??artifacts.LastOrDefault(a=>S(a,"role")=="references");
  var deck=artifacts.LastOrDefault(a=>S(a,"role")=="formatter")??artifacts.LastOrDefault(a=>S(a,"role")=="presenter");
  Result.Text=final!=null?(deck!=null?S(deck,"content")+"\r\n\r\n":"")+S(final,"content").Replace("\n","\r\n"):"아직 결과물이 제출되지 않았습니다. ‘담당자·진행 순서’에서 현재 업무를 확인하세요.";
  Original.Text=S(d,"original_user_prompt");var ex=D(d,"execution");var pol=D(ex,"policy");var outcome=D(d,"outcome");
  int working=tasks.Count(t=>S(t,"status")=="working"),waiting=tasks.Count(t=>S(t,"status")=="queued"),done=tasks.Count(t=>S(t,"status")=="completed");
  Summary.Text=StateName(S(d,"status"))+" · 진행 중 "+working+" · 대기 "+waiting+" · 완료 "+done+" · 검토 "+reviews.Count+"회"+(pol!=null?" · "+S(pol,"quality_mode")+(S(pol,"parallel")=="False"?" 순차":" 병렬"):"")+(ex!=null&&S(ex,"peak_concurrency").Length>0?" · 최대 동시 "+S(ex,"peak_concurrency"):"")+" · 경과 "+Dur(S(d,"created_at"),S(ex,"finished_at"))+" · "+S(d,"run_id");
  var flow=new StringBuilder();
  if(working>0){flow.AppendLine("■ 지금 동시에 진행 중");foreach(var t in tasks.Where(t=>S(t,"status")=="working"))flow.AppendLine("  · "+S(t,"title")+" ("+Dur(S(t,"started_at"),"")+" 경과)");flow.AppendLine();}
  if(waiting>0){flow.AppendLine("■ 선행 업무를 기다리는 작업");foreach(var t in tasks.Where(t=>S(t,"status")=="queued"))flow.AppendLine("  · "+S(t,"title"));flow.AppendLine();}
  flow.AppendLine("■ 담당자별 작업 목록");foreach(var g in tasks.GroupBy(t=>S(t,"role"))){flow.AppendLine("["+Role(g.Key)+"]");foreach(var t in g){var art=artifacts.FirstOrDefault(a=>S(a,"task_id")==S(t,"task_id"));var budget=D(t,"budget");flow.AppendLine("  "+StateName(S(t,"status"))+" · "+S(t,"title")+(S(t,"dynamic")=="True"?" · 추가 배정":"")+" · "+Dur(S(t,"started_at"),S(t,"completed_at"))+(budget!=null?" · 예산 "+S(budget,"relative")+(S(budget,"reasoning_effort").Length>0?" · 추론 "+S(budget,"reasoning_effort"):""):"")+(art!=null?Tokens(art)+(S(art,"version").Length>0?" · v"+S(art,"version"):""):"")+(S(t,"error").Length>0?"\r\n     사유: "+S(t,"error"):""));}}
  var dispatch=Rows(d,"dispatch").ToList();if(dispatch.Count>0){flow.AppendLine();flow.AppendLine("■ 작업 중 추가 배정된 업무");foreach(var x in dispatch)flow.AppendLine("  · ["+DispatchName(S(x,"status"))+"] "+S(x,"team")+" "+S(x,"task_id")+" "+S(x,"purpose")+(S(x,"reason").Length>0?" — "+S(x,"reason"):""));}
  if(ex!=null){var tok=D(ex,"tokens");flow.AppendLine();flow.AppendLine("■ 실행 정보");flow.AppendLine("  수정 회차 "+S(ex,"revision_rounds")+" · 평가에 쓴 시간 "+(S(ex,"review_ms").Length>0?(Convert.ToDouble(S(ex,"review_ms"))/1000).ToString("0.#")+"초":"-")+" · 감사 "+S(ex,"audit_calls")+"회"+(tok!=null?" · 확인된 토큰 입력 "+S(tok,"input")+" / 출력 "+S(tok,"output"):""));}
  Flow.Text=flow.ToString();
  var review=new StringBuilder();if(outcome!=null){review.AppendLine("최종: "+StateName(S(outcome,"status"))+(S(outcome,"summary").Length>0?" · "+S(outcome,"summary"):""));foreach(var l in (outcome.ContainsKey("limitations")&&outcome["limitations"] is IEnumerable?((IEnumerable)outcome["limitations"]).Cast<object>():new object[0]))review.AppendLine("  남은 문제: "+l);review.AppendLine();}
  int round=0;foreach(var r in reviews){round++;review.AppendLine("검토 "+round+"회: "+StateName(S(r,"verdict"))+(S(r,"incremental")=="True"?" (바뀐 부분 중심 재검토)":""));foreach(var issue in Rows(r,"issues")){review.AppendLine("  "+S(issue,"issue_id")+" / "+S(issue,"severity")+" / "+S(issue,"status")+" / 담당 "+Role(S(issue,"owner_role"))+(S(issue,"location").Length>0?" / 위치 "+S(issue,"location"):""));review.AppendLine("  "+S(issue,"description"));if(S(issue,"fix").Length>0)review.AppendLine("  수정 방향: "+S(issue,"fix"));}review.AppendLine();}
  Review.Text=review.Length>0?review.ToString():"아직 독립 검토 결과가 없습니다.";Raw.Text=raw;Stamp=File.GetLastWriteTimeUtc(item.File);}catch(Exception ex){Summary.Text="기록을 읽지 못했습니다: "+ex.Message;}}
}
}
