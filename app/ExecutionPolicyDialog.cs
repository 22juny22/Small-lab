using System;
using System.Collections;
using System.Collections.Generic;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;

namespace SmallLab {
// 실행 설정: 작업 모드(Quick/Standard/Deep), 병렬 실행, 동시 실행 수, 최대 수정 횟수, 회차별 예산, 변경 부분 재검토.
// 기본값으로 바로 쓸 수 있고, 바꾼 값만 settings.json의 execution_policy에 저장한다.
public class ExecutionPolicyDialog:Form {
 public Dictionary<string,object> Policy=new Dictionary<string,object>();
 ComboBox Mode;CheckBox Parallel,Adaptive,Incremental;NumericUpDown MaxAll,MaxRole,MaxRevisions;TextBox Budgets;Label Hint;
 static readonly string[] Modes={"quick","standard","deep"};
 static readonly string[] ModeNames={"Quick — 간단한 작업·내부 초안 (수정 1회)","Standard — 일반 연구 업무 (수정 2회, 기본값)","Deep — 최종 투고·중요 과제 (수정 3회)"};
 static object Get(Dictionary<string,object> d,string k){return d!=null&&d.ContainsKey(k)?d[k]:null;}
 static int Int(object v,int d){try{return v==null?d:Convert.ToInt32(v);}catch{return d;}}
 static bool Bool(object v,bool d){return v is bool?(bool)v:d;}
 public static string Describe(Dictionary<string,object> p){p=p??new Dictionary<string,object>();int k=Array.IndexOf(Modes,(Get(p,"quality_mode")??"standard").ToString());if(k<0)k=1;
  return new[]{"Quick","Standard","Deep"}[k]+(Bool(Get(p,"parallel"),true)?" · 병렬 "+Int(Get(p,"max_concurrency"),4)+"개":" · 순차 실행")+(Get(p,"max_revisions")!=null?" · 수정 최대 "+Int(Get(p,"max_revisions"),2)+"회":"");}
 public ExecutionPolicyDialog(Dictionary<string,object> current){Text="실행 설정";Width=560;Height=470;FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=false;MinimizeBox=false;StartPosition=FormStartPosition.CenterParent;Font=new Font("Malgun Gothic",9);
  current=current??new Dictionary<string,object>();int y=16;
  Controls.Add(new Label{Text="평소에는 기본값(Standard)으로 두면 됩니다. 과학적 정확성·데이터·필수 인용·명시한 요구사항은 모드와 관계없이 지킵니다.",Left=16,Top=y,Width=510,Height=36});y+=44;
  Controls.Add(new Label{Text="작업 모드",Left=16,Top=y+4,Width=140});Mode=new ComboBox{Left=170,Top=y,Width=350,DropDownStyle=ComboBoxStyle.DropDownList};Mode.Items.AddRange(ModeNames);int mi=Array.IndexOf(Modes,(Get(current,"quality_mode")??"standard").ToString());Mode.SelectedIndex=mi<0?1:mi;Controls.Add(Mode);y+=36;
  Parallel=new CheckBox{Text="서로 기다릴 필요 없는 업무는 동시에 실행 (병렬 실행)",Left=16,Top=y,Width=500,Checked=Bool(Get(current,"parallel"),true)};Controls.Add(Parallel);y+=30;
  Controls.Add(new Label{Text="최대 동시 실행 업무",Left=34,Top=y+4,Width=200});MaxAll=new NumericUpDown{Left=260,Top=y,Width=70,Minimum=1,Maximum=16,Value=Int(Get(current,"max_concurrency"),4)};Controls.Add(MaxAll);y+=32;
  Controls.Add(new Label{Text="같은 담당자 최대 동시 실행",Left=34,Top=y+4,Width=220});MaxRole=new NumericUpDown{Left=260,Top=y,Width=70,Minimum=1,Maximum=16,Value=Int(Get(current,"max_per_role"),3)};Controls.Add(MaxRole);y+=36;
  Controls.Add(new Label{Text="최대 수정 횟수 (0 = 모드 기본값)",Left=16,Top=y+4,Width=240});MaxRevisions=new NumericUpDown{Left=260,Top=y,Width=70,Minimum=0,Maximum=10,Value=Get(current,"max_revisions")==null?0:Int(Get(current,"max_revisions"),0)};Controls.Add(MaxRevisions);y+=36;
  Adaptive=new CheckBox{Text="수정할수록 작업 예산 줄이기 (Adaptive Budget)",Left=16,Top=y,Width=500,Checked=Bool(Get(current,"adaptive_budget"),true)};Controls.Add(Adaptive);y+=30;
  Controls.Add(new Label{Text="회차별 예산 % (최초, 1차, 2차, 3차)",Left=34,Top=y+4,Width=220});var b=Get(current,"budgets") as IEnumerable;Budgets=new TextBox{Left=260,Top=y,Width=150,Text=b!=null&&!(b is string)?string.Join(", ",b.Cast<object>().Select(x=>Math.Round(Convert.ToDouble(x)*100).ToString())):"100, 50, 25, 10"};Controls.Add(Budgets);y+=36;
  Incremental=new CheckBox{Text="재검토는 바뀐 부분과 남은 문제 중심으로 (Incremental Review)",Left=16,Top=y,Width=500,Checked=Bool(Get(current,"incremental_review"),true)};Controls.Add(Incremental);y+=36;
  Hint=new Label{Left=16,Top=y,Width=510,Height=34,ForeColor=Color.FromArgb(120,90,30)};Controls.Add(Hint);y+=40;
  var ok=new Button{Text="저장",Left=330,Top=y,Width=90,Height=30,DialogResult=DialogResult.None};var cancel=new Button{Text="취소",Left=430,Top=y,Width=90,Height=30,DialogResult=DialogResult.Cancel};var reset=new Button{Text="기본값",Left=16,Top=y,Width=90,Height=30};Controls.Add(ok);Controls.Add(cancel);Controls.Add(reset);AcceptButton=ok;CancelButton=cancel;
  Parallel.CheckedChanged+=(s,e)=>{MaxAll.Enabled=MaxRole.Enabled=Parallel.Checked;};Adaptive.CheckedChanged+=(s,e)=>{Budgets.Enabled=Adaptive.Checked;};MaxAll.Enabled=MaxRole.Enabled=Parallel.Checked;Budgets.Enabled=Adaptive.Checked;
  reset.Click+=(s,e)=>{Mode.SelectedIndex=1;Parallel.Checked=true;MaxAll.Value=4;MaxRole.Value=3;MaxRevisions.Value=0;Adaptive.Checked=true;Budgets.Text="100, 50, 25, 10";Incremental.Checked=true;};
  ok.Click+=(s,e)=>{var parts=Budgets.Text.Split(new[]{',',' ','/'},StringSplitOptions.RemoveEmptyEntries);var list=new List<double>();foreach(var x in parts){double v;if(!double.TryParse(x.Trim().TrimEnd('%'),out v)||v<5||v>100){Hint.Text="회차별 예산은 5~100 사이 숫자를 쉼표로 적어 주세요. 예: 100, 50, 25, 10";return;}list.Add(Math.Round(v/100.0,2));}if(list.Count==0){Hint.Text="회차별 예산을 하나 이상 적어 주세요.";return;}
   Policy=new Dictionary<string,object>{{"quality_mode",Modes[Mode.SelectedIndex]},{"parallel",Parallel.Checked},{"max_concurrency",(int)MaxAll.Value},{"max_per_role",(int)MaxRole.Value},{"adaptive_budget",Adaptive.Checked},{"budgets",list.Cast<object>().ToArray()},{"incremental_review",Incremental.Checked}};if(MaxRevisions.Value>0)Policy["max_revisions"]=(int)MaxRevisions.Value;DialogResult=DialogResult.OK;Close();};}
}
}
