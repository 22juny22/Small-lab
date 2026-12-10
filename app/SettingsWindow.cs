using System;
using System.IO;
using System.Text;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Collections.Generic;

namespace SmallLab {
public class SettingsWindow : Form {
 readonly string root,kind,file;
 readonly Dictionary<string,string> values;
 readonly Dictionary<string,TextBox> boxes=new Dictionary<string,TextBox>();
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 public SettingsWindow(string projectRoot,string section){
  root=projectRoot;kind=section;file=Path.Combine(root,".small-lab-runs","preferences","locations.json");
  values=File.Exists(file)?json.Deserialize<Dictionary<string,string>>(File.ReadAllText(file)):new Dictionary<string,string>();
  Text=section=="style"?"사용자 글쓰기 특성":section=="server"?"계산 서버":section=="mail"?"메일 API":"파일 위치";
  Width=610;Height=section=="style"?490:section=="paths"?470:420;StartPosition=FormStartPosition.CenterParent;AutoScroll=true;
  var panel=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Padding=new Padding(16)};Controls.Add(panel);
  if(section=="paths"){
   string current;if(!values.TryGetValue("output",out current)||string.IsNullOrWhiteSpace(current))values["output"]=Paths.OutputRoot;
   Field(panel,"output","연구 데이터 및 결과물 폴더");
   Note(panel,"PPT·Word 등 직원들이 만든 결과물이 저장되는 폴더입니다. 설치할 때 고른 폴더가 기본값이며, 오른쪽 패널의 ‘연구자료 폴더 변경’과 같은 설정입니다. 논문 분석 HTML과 논문 지도는 여기와 별개로 설치 폴더의 Library에 보관됩니다.");
   Field(panel,"secret_store","비밀 정보 보관 폴더");
   Note(panel,"메일 API와 계산 서버의 로그인 정보(인증 파일, SSH 키 등)를 보관할 폴더의 경로를 설정합니다. 설치 폴더 밖, 본인 계정만 접근할 수 있는 위치를 권장합니다. 이 창에는 경로만 저장되며, 로그인 정보 자체는 이 설정 파일에 기록되지 않습니다.");
  }else if(section=="style"){
   panel.Controls.Add(new Label{Text="사용자의 글쓰기 패턴을 읽을 만한 파일들이 있는 디렉토리를 설정합니다.",Width=550,Height=42});
   if(!values.ContainsKey("writing_samples"))values["writing_samples"]=Path.Combine(root,"users");
   Directory.CreateDirectory(Path.Combine(root,"users"));
   Field(panel,"writing_samples","사용자 글쓰기 참고 파일 폴더");  }else if(section=="mail"){
   Field(panel,"mail_provider","메일 서비스 이름");Field(panel,"mail_endpoint","메일 API 주소 (HTTPS)");Field(panel,"mail_secret_ref","인증 파일 경로 또는 Windows 자격 증명 이름");
  }else if(section=="server"){
   Field(panel,"server_name","서버 이름");Field(panel,"server_host","호스트 주소");Field(panel,"server_port","SSH 포트 (기본 22)");Field(panel,"server_user","사용자 ID");Field(panel,"server_secret_ref","SSH 키 경로 또는 Windows 자격 증명 이름");
  }
  var save=new Button{Text="저장",Width=110,Height=32};panel.Controls.Add(save);save.Click+=(s,e)=>Save();
 }
 void Note(FlowLayoutPanel panel,string text){panel.Controls.Add(new Label{Text=text,AutoSize=true,MaximumSize=new System.Drawing.Size(540,0),ForeColor=System.Drawing.Color.FromArgb(110,124,118),Margin=new Padding(3,2,3,14)});}
 string StylePath(){return Path.Combine(root,".small-lab-runs","preferences","writing-style.md");}
 void Field(FlowLayoutPanel panel,string key,string label){panel.Controls.Add(new Label{Text=label,Width=540,Height=20});string current;values.TryGetValue(key,out current);var box=new TextBox{Width=540,Text=current??""};boxes[key]=box;
if(key=="output"||key=="secret_store"||key=="writing_samples"){
 var row=new Panel{Width=550,Height=34};box.Width=430;row.Controls.Add(box);
 var browse=new Button{Text="찾아보기…",Left=438,Width=102,Height=27};row.Controls.Add(browse);
 browse.Click+=(sender,args)=>{using(var dialog=new FolderBrowserDialog()){dialog.Description=label;if(Directory.Exists(box.Text))dialog.SelectedPath=box.Text;if(dialog.ShowDialog(this)==DialogResult.OK)box.Text=dialog.SelectedPath;}};
 panel.Controls.Add(row);
}else panel.Controls.Add(box);}
 void Save(){
  try{
   Directory.CreateDirectory(Path.GetDirectoryName(file));
   if(false){}
   else {
    foreach(var pair in boxes){var value=pair.Value.Text.Trim();if(pair.Key=="server_port"&&value.Length>0){int port;if(!int.TryParse(value,out port)||port<1||port>65535)throw new Exception("포트는 1~65535 사이 숫자여야 합니다.");}
     if(pair.Key=="output"&&value.Length>0&&!Paths.IsWritable(value))throw new Exception("연구 데이터 및 결과물 폴더에 쓸 수 없습니다. 다른 폴더를 골라 주세요.");
     if(pair.Key=="mail_endpoint"&&value.Length>0&&!value.StartsWith("https://",StringComparison.OrdinalIgnoreCase))throw new Exception("메일 API 주소는 HTTPS를 사용해야 합니다.");
     if(pair.Key=="secret_store"&&value.Length>0&&Path.GetFullPath(value).StartsWith(Path.GetFullPath(root)+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new Exception("비밀 정보 보관 폴더는 프로젝트 폴더 밖으로 지정하세요.");
     values[pair.Key]=value;
    }
    var temp=file+".tmp";File.WriteAllText(temp,json.Serialize(values),new UTF8Encoding(false));if(File.Exists(file))File.Delete(file);File.Move(temp,file);
    if(kind=="paths"){string output;if(values.TryGetValue("output",out output)&&output.Length>0)Paths.SaveOutputRoot(output);}
   }
   DialogResult=DialogResult.OK;Close();
  }catch(Exception ex){MessageBox.Show(ex.Message,"저장 실패");}
 }
}
}
