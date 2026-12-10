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
public class PreviewWindow:Form {
 TextBox Input,Output;Label Notice;ListBox Teams;Dictionary<string,object> Plan;readonly string Root;readonly JavaScriptSerializer Json=new JavaScriptSerializer{MaxJsonLength=32000000};
 static IEnumerable<Dictionary<string,object>> Rows(Dictionary<string,object> d,string k){if(!d.ContainsKey(k)||!(d[k] is IEnumerable))yield break;foreach(object v in (IEnumerable)d[k]){var row=v as Dictionary<string,object>;if(row!=null)yield return row;}}
 static string S(Dictionary<string,object>d,string k){return d.ContainsKey(k)&&d[k]!=null?d[k].ToString():"";}
 public PreviewWindow(string root){Root=root;Text="Small Lab — 업무 배정 미리보기 (실행하지 않음)";Width=1100;Height=820;MinimumSize=new Size(850,650);StartPosition=FormStartPosition.CenterParent;Font=new Font("Malgun Gothic",9);
 var top=new Panel{Dock=DockStyle.Top,Height=275};Controls.Add(top);top.Controls.Add(new Label{Text="새 지시를 팀별 업무·요구사항·전달 프롬프트로 나눠 보는 화면입니다. 실제 작성이나 직원 실행은 하지 않습니다.",Left=16,Top=14,Width=1020,Height=28,Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right});
 Input=new TextBox{Left=16,Top=50,Width=1040,Height=125,Multiline=true,ScrollBars=ScrollBars.Vertical,Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right};top.Controls.Add(Input);
 var copy=new Button{Text="Codex에 보낼 배정 요청 복사",Left=16,Top=187,Width=240,Height=32};top.Controls.Add(copy);copy.Click+=(s,e)=>{if(string.IsNullOrWhiteSpace(Input.Text)){Notice.Text="위 입력창에 업무 지시를 먼저 입력하세요.";return;}try{Clipboard.SetText("skills/small-lab-task-dispatcher/SKILL.md와 references를 읽고 다음 원문을 Preview Mode로 배정해줘. 원문을 보존하고 팀별 프롬프트 전문과 dispatch-plan.json을 생성해줘. 실제 직원이나 배정된 업무는 실행하지 마.\n\n"+Input.Text);Notice.Text="배정 요청을 복사했습니다. 이 프로젝트의 Codex에 붙여넣고 실제 분석 JSON을 가져오세요.";}catch(Exception ex){Notice.Text=ex.Message;}};
 var import=new Button{Text="실제 배정 JSON 가져오기",Left=270,Top=187,Width=210,Height=32};top.Controls.Add(import);import.Click+=(s,e)=>{using(var dialog=new OpenFileDialog{Filter="배정 결과 JSON|*.json"})if(dialog.ShowDialog()==DialogResult.OK){try{LoadPlan(File.ReadAllText(dialog.FileName));}catch(Exception ex){Notice.Text="가져오기 실패: "+ex.Message;}}};
 Notice=new Label{Text="배정과 실행은 업무 지시 창에서 Chat 또는 Codex를 선택하세요.",Left=16,Top=231,Width=1040,Height=40,Anchor=AnchorStyles.Top|AnchorStyles.Left|AnchorStyles.Right};top.Controls.Add(Notice);
 Teams=new ListBox{Dock=DockStyle.Left,Width=230};Controls.Add(Teams);Teams.SelectedIndexChanged+=(s,e)=>ShowTeam();Output=new TextBox{Dock=DockStyle.Fill,Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Both,WordWrap=true,Text="아직 배정안이 없습니다.\r\n\r\n위에 업무를 입력해 배정 요청을 복사하세요.\r\n완료한 제안서와 검토 이력은 오피스의 ‘실제 작업 기록’에서 확인합니다."};Controls.Add(Output);Output.BringToFront();}
 public void LoadPlan(string text){var d=Json.Deserialize<Dictionary<string,object>>(text);if(d==null||S(d,"mode")!="preview"||!d.ContainsKey("original_user_prompt")||!d.ContainsKey("tasks")||!d.ContainsKey("requirements")||!d.ContainsKey("team_prompts"))throw new Exception("Preview 배정 결과 형식이 아닙니다.");Plan=d;Teams.Items.Clear();Teams.Items.Add("요구사항·업무·의존성 전체");foreach(var team in Rows(d,"team_prompts"))Teams.Items.Add(S(team,"assigned_team_id"));Input.Text=S(d,"original_user_prompt");Teams.SelectedIndex=0;Notice.Text="가져온 배정안입니다. 파일 가져오기만으로 모델 실행이나 배정의 정확성을 검증한 것은 아닙니다. 직원은 실행하지 않았습니다.";}
 void ShowTeam(){if(Plan==null)return;if(Teams.SelectedIndex<=0){Output.Text=Json.Serialize(Plan);return;}var p=Rows(Plan,"team_prompts").FirstOrDefault(t=>S(t,"assigned_team_id")==Teams.SelectedItem.ToString());Output.Text=p==null?"프롬프트 없음":S(p,"generated_team_prompt").Replace("\n","\r\n");}
}
}
