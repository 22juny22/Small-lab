using System;
using System.IO;
using System.Text;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Linq;
using System.Drawing;

namespace SmallLab {
public class SettingsWindow : Form { NumericUpDown AttachDays;
 readonly string root,kind,file;
 readonly Dictionary<string,string> values;
 readonly Dictionary<string,TextBox> boxes=new Dictionary<string,TextBox>();
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 public SettingsWindow(string projectRoot,string section){
  root=projectRoot;kind=section;file=Path.Combine(root,".small-lab-runs","preferences","locations.json");
  values=File.Exists(file)?json.Deserialize<Dictionary<string,string>>(File.ReadAllText(file)):new Dictionary<string,string>();
  Text=section=="style"?"사용자 글쓰기 특성":section=="server"?"계산 서버":section=="mail"?"메일 API":"파일 위치";
  Width=610;Height=section=="style"?720:section=="paths"?600:420;StartPosition=FormStartPosition.CenterParent;AutoScroll=true;
  var panel=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Padding=new Padding(16)};Controls.Add(panel);
  if(section=="paths"){
   string current;if(!values.TryGetValue("output",out current)||string.IsNullOrWhiteSpace(current))values["output"]=Paths.OutputRoot;
   Field(panel,"output","연구 데이터 및 결과물 폴더");
   Note(panel,"PPT·Word 등 직원들이 만든 결과물이 저장되는 폴더입니다. 설치할 때 고른 폴더가 기본값이며, 오른쪽 패널의 ‘연구자료 폴더 변경’과 같은 설정입니다. 논문 분석 HTML과 논문 지도는 여기와 별개로 설치 폴더의 Library에 보관됩니다.");
   Field(panel,"secret_store","비밀 정보 보관 폴더");
   Note(panel,"메일 API와 계산 서버의 로그인 정보(인증 파일, SSH 키 등)를 보관할 폴더의 경로를 설정합니다. 설치 폴더 밖, 본인 계정만 접근할 수 있는 위치를 권장합니다. 이 창에는 경로만 저장되며, 로그인 정보 자체는 이 설정 파일에 기록되지 않습니다.");
   panel.Controls.Add(new Label{Text="채팅 첨부파일 보관 기간",AutoSize=true,Font=new System.Drawing.Font(Font,System.Drawing.FontStyle.Bold),Margin=new Padding(3,4,3,4)});
   var row=new FlowLayoutPanel{AutoSize=true,WrapContents=false,Margin=new Padding(0)};
   AttachDays=new NumericUpDown{Minimum=1,Maximum=365,Value=Paths.AttachmentDays,Width=70};row.Controls.Add(AttachDays);row.Controls.Add(new Label{Text="일 동안 쓰지 않은 첨부파일은 자동으로 지웁니다.",AutoSize=true,Margin=new Padding(6,6,12,3)});
   var clear=new Button{Text="지금 비우기",AutoSize=true};row.Controls.Add(clear);panel.Controls.Add(row);
   var usage=new Label{AutoSize=true,ForeColor=System.Drawing.Color.FromArgb(110,124,118),Margin=new Padding(3,4,3,2)};panel.Controls.Add(usage);Action showUsage=()=>{long bytes=0;int count=0;try{if(Directory.Exists(Paths.Attachments))foreach(var f in Directory.GetFiles(Paths.Attachments,"*",SearchOption.AllDirectories)){if(Path.GetFileName(f)=="meta.json"||Path.GetFileName(f)=="text.txt")continue;bytes+=new FileInfo(f).Length;count++;}}catch{}usage.Text="지금 보관 중: 파일 "+count+"개 · "+(bytes/1048576.0).ToString("0.0")+" MB  ("+Paths.Attachments+")";};showUsage();
   clear.Click+=(s,e)=>{if(MessageBox.Show(this,"보관 중인 채팅 첨부파일 사본을 모두 지웁니다.\n원본 파일과 결과물, 작업 기록은 지워지지 않습니다.","첨부파일 비우기",MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return;try{if(Directory.Exists(Paths.Attachments))Directory.Delete(Paths.Attachments,true);}catch(Exception ex){MessageBox.Show(this,ex.Message,"첨부파일 비우기");}showUsage();};
   Note(panel,"같은 파일을 여러 번 보내도 한 번만 저장됩니다. 원본 파일과 직원들이 만든 결과물, 작업 기록은 지우지 않습니다.");
  }else if(section=="style"){
   panel.Controls.Add(new Label{Text="사용자의 글쓰기 패턴을 읽을 만한 파일들이 있는 디렉토리를 설정합니다.",Width=550,Height=42});
   string samples;if(!values.TryGetValue("writing_samples",out samples)||string.IsNullOrWhiteSpace(samples)||samples.TrimEnd('\\','/').Equals(Path.Combine(root,"users"),StringComparison.OrdinalIgnoreCase))values["writing_samples"]=Path.Combine(root,"Samples");
   Field(panel,"writing_samples","사용자 글쓰기 참고 파일 폴더");
   Note(panel,"직접 쓴 논문·보고서·수정본처럼 글쓰기 습관을 참고할 파일을 모아 두는 폴더입니다. 기본값은 Small Lab 설치 폴더의 Samples입니다.");
   BuildUploader(panel);  }else if(section=="mail"){
   Field(panel,"mail_provider","메일 서비스 이름");Field(panel,"mail_endpoint","메일 API 주소 (HTTPS)");Field(panel,"mail_secret_ref","인증 파일 경로 또는 Windows 자격 증명 이름");
  }else if(section=="server"){
   Field(panel,"server_name","서버 이름");Field(panel,"server_host","호스트 주소");Field(panel,"server_port","SSH 포트 (기본 22)");Field(panel,"server_user","사용자 ID");Field(panel,"server_secret_ref","SSH 키 경로 또는 Windows 자격 증명 이름");
  }
  var save=new Button{Text="저장",Width=110,Height=32};panel.Controls.Add(save);save.Click+=(s,e)=>Save();
 }
 // Writing samples: drop or pick files, then "업로드" copies them into the samples folder (never moves or deletes the originals).
 readonly List<string> pending=new List<string>();ListBox PendingList,Existing;Label UploadStatus;
 static Button Btn(string text,int width){return new Button{Text=text,Width=width,Height=30,Margin=new Padding(0,0,8,0),FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(237,242,235)};}
 void BuildUploader(FlowLayoutPanel panel){
  var drop=new Label{Text="여기에 파일을 끌어다 놓으세요\n여러 개도 가능하며, 폴더를 놓으면 안의 파일을 모두 담습니다",Width=540,Height=72,TextAlign=ContentAlignment.MiddleCenter,BorderStyle=BorderStyle.FixedSingle,BackColor=Color.FromArgb(242,246,241),ForeColor=Color.FromArgb(70,90,86),AllowDrop=true,Margin=new Padding(3,6,3,6)};
  DragEventHandler enter=(s,e)=>{e.Effect=e.Data.GetDataPresent(DataFormats.FileDrop)?DragDropEffects.Copy:DragDropEffects.None;};
  DragEventHandler dropped=(s,e)=>{var items=e.Data.GetData(DataFormats.FileDrop) as string[];if(items!=null)AddPending(items);};
  drop.DragEnter+=enter;drop.DragDrop+=dropped;AllowDrop=true;DragEnter+=enter;DragDrop+=dropped;panel.AllowDrop=true;panel.DragEnter+=enter;panel.DragDrop+=dropped;
  panel.Controls.Add(drop);
  panel.Controls.Add(new Label{Text="올릴 파일",Width=540,Height=18});
  PendingList=new ListBox{Width=540,Height=86,HorizontalScrollbar=true,IntegralHeight=false};panel.Controls.Add(PendingList);
  var row=new FlowLayoutPanel{Width=550,Height=36,WrapContents=false};
  var pick=Btn("파일 선택…",120);pick.Click+=(s,e)=>{using(var d=new OpenFileDialog{Multiselect=true,Title="글쓰기 참고 파일 선택"})if(d.ShowDialog(this)==DialogResult.OK)AddPending(d.FileNames);};
  var clear=Btn("목록 비우기",110);clear.Click+=(s,e)=>{pending.Clear();RefreshPending();};
  var upload=Btn("업로드",120);upload.BackColor=Color.FromArgb(43,111,98);upload.ForeColor=Color.White;upload.Click+=(s,e)=>Upload();
  row.Controls.Add(pick);row.Controls.Add(clear);row.Controls.Add(upload);panel.Controls.Add(row);
  UploadStatus=new Label{Width=540,Height=34,ForeColor=Color.FromArgb(43,111,98)};panel.Controls.Add(UploadStatus);
  panel.Controls.Add(new Label{Text="폴더에 있는 파일",Width=540,Height=18});
  Existing=new ListBox{Width=540,Height=96,HorizontalScrollbar=true,IntegralHeight=false};panel.Controls.Add(Existing);
  var open=Btn("폴더 열기",120);open.Click+=(s,e)=>{string dir=SamplesDir();if(dir.Length==0)return;Directory.CreateDirectory(dir);System.Diagnostics.Process.Start("explorer.exe","\""+dir+"\"");};panel.Controls.Add(open);
  boxes["writing_samples"].TextChanged+=(s,e)=>RefreshExisting();RefreshExisting();
 }
 string SamplesDir(){return boxes["writing_samples"].Text.Trim();}
 void AddPending(IEnumerable<string> items){foreach(var p in items){if(Directory.Exists(p)){foreach(var f in Directory.GetFiles(p,"*",SearchOption.AllDirectories))if(!pending.Contains(f))pending.Add(f);}else if(File.Exists(p)&&!pending.Contains(p))pending.Add(p);}RefreshPending();}
 void RefreshPending(){PendingList.Items.Clear();foreach(var f in pending)PendingList.Items.Add(Path.GetFileName(f)+"   —   "+Path.GetDirectoryName(f));UploadStatus.Text=pending.Count>0?pending.Count+"개 파일이 대기 중입니다. ‘업로드’를 누르면 폴더에 복사합니다.":"";}
 void RefreshExisting(){if(Existing==null)return;Existing.Items.Clear();string dir=SamplesDir();try{if(dir.Length>0&&Directory.Exists(dir))foreach(var f in Directory.GetFiles(dir).OrderBy(x=>x))Existing.Items.Add(Path.GetFileName(f));}catch{}if(Existing.Items.Count==0)Existing.Items.Add("(아직 파일이 없습니다)");}
 void Upload(){
  if(pending.Count==0){UploadStatus.Text="먼저 파일을 끌어다 놓거나 ‘파일 선택…’으로 고르세요.";return;}
  string dir=SamplesDir();if(dir.Length==0){MessageBox.Show(this,"참고 파일 폴더를 정해 주세요.","Small Lab");return;}
  try{Directory.CreateDirectory(dir);int copied=0,skipped=0;
   foreach(var f in pending.ToList()){string dest=Path.Combine(dir,Path.GetFileName(f));if(Path.GetFullPath(dest).Equals(Path.GetFullPath(f),StringComparison.OrdinalIgnoreCase)){skipped++;continue;}
    if(File.Exists(dest)){var answer=MessageBox.Show(this,Path.GetFileName(f)+" 이(가) 이미 있습니다. 덮어쓸까요?","Small Lab",MessageBoxButtons.YesNoCancel,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2);if(answer==DialogResult.Cancel)break;if(answer==DialogResult.No){skipped++;continue;}}
    File.Copy(f,dest,true);copied++;pending.Remove(f);}
   values["writing_samples"]=dir;Directory.CreateDirectory(Path.GetDirectoryName(file));var temp=file+".tmp";File.WriteAllText(temp,json.Serialize(values),new UTF8Encoding(false));if(File.Exists(file))File.Delete(file);File.Move(temp,file);
   RefreshPending();RefreshExisting();UploadStatus.Text=copied+"개 파일을 올렸습니다"+(skipped>0?" · "+skipped+"개 건너뜀":"")+". 원본 파일은 그대로 있습니다.";
  }catch(Exception ex){MessageBox.Show(this,"업로드하지 못했습니다.\n"+ex.Message,"Small Lab");}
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
    if(kind=="paths"){string output;if(values.TryGetValue("output",out output)&&output.Length>0)Paths.SaveOutputRoot(output);if(AttachDays!=null)Paths.SaveSetting("AttachmentDays",((int)AttachDays.Value).ToString());}
   }
   DialogResult=DialogResult.OK;Close();
  }catch(Exception ex){MessageBox.Show(ex.Message,"저장 실패");}
 }
}
}
