using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace SmallLab {

// Where Small Lab keeps its files.
// Library (Deep Reader HTML/JSON and maps) lives inside the install folder and is managed by the app.
// Output (PPT, Word and other research deliverables) lives in a folder the user picks in the installer.
public static class Paths {
 public static string AppDir=AppDomain.CurrentDomain.BaseDirectory;
 public static string LibraryRoot,OutputRoot;
 public static string ConfigFile{get{return Path.Combine(AppDir,"config","settings.ini");}}
 public static string Papers{get{return Path.Combine(LibraryRoot,"Papers");}}
 public static string Unread{get{return Path.Combine(LibraryRoot,"Unread paper");}}
 public static string Maps{get{return Path.Combine(LibraryRoot,"Maps");}}
 public static string MapperScript{get{return Path.Combine(AppDir,"mapper","cli.mjs");}}
 public static void Load(string libraryOverride,string outputOverride){
  var ini=ReadIni(ConfigFile);string v;
  LibraryRoot=libraryOverride??(ini.TryGetValue("LibraryRoot",out v)&&v.Length>0?v:Path.Combine(AppDir,"Library"));
  string saved=LocationsOutput();
  OutputRoot=outputOverride??(saved.Length>0?saved:ini.TryGetValue("OutputRoot",out v)&&v.Length>0?v:Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),"Small Lab Output"));
 }
 static string LocationsFile{get{return Path.Combine(AppDir,".small-lab-runs","preferences","locations.json");}}
 static string LocationsOutput(){try{if(!File.Exists(LocationsFile))return "";var d=new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(File.ReadAllText(LocationsFile,Encoding.UTF8));string v;return d!=null&&d.TryGetValue("output",out v)&&v!=null?v.Trim():"";}catch{return "";}}
 public static void Ensure(){foreach(var d in new[]{Papers,Unread,Maps,OutputRoot})Directory.CreateDirectory(d);}
 // 채팅 첨부파일 보관함과 보관 기간(마지막으로 쓴 뒤 며칠 지나면 지울지). 기본 15일.
 public static string Attachments{get{return Path.Combine(AppDir,"Temp","첨부파일");}}
 public static int AttachmentDays{get{string v;int d;return ReadIni(ConfigFile).TryGetValue("AttachmentDays",out v)&&int.TryParse(v,out d)&&d>=1&&d<=3650?d:15;}}
 public static void SaveSetting(string key,string value){var ini=ReadIni(ConfigFile);ini[key]=value;Directory.CreateDirectory(Path.GetDirectoryName(ConfigFile));
  var sb=new StringBuilder("[Paths]\r\n");foreach(var kv in ini)sb.Append(kv.Key+"="+kv.Value+"\r\n");
  string tmp=ConfigFile+".tmp";File.WriteAllText(tmp,sb.ToString(),new UTF8Encoding(false));if(File.Exists(ConfigFile))File.Delete(ConfigFile);File.Move(tmp,ConfigFile);}
 public static void SaveOutputRoot(string path){
  SaveSetting("OutputRoot",path);OutputRoot=path;
  if(File.Exists(LocationsFile)){var js=new JavaScriptSerializer();var d=js.Deserialize<Dictionary<string,string>>(File.ReadAllText(LocationsFile,Encoding.UTF8))??new Dictionary<string,string>();d["output"]=path;string t2=LocationsFile+".tmp";File.WriteAllText(t2,js.Serialize(d),new UTF8Encoding(false));File.Delete(LocationsFile);File.Move(t2,LocationsFile);}
 }
 static Dictionary<string,string> ReadIni(string file){
  var d=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);if(!File.Exists(file))return d;
  foreach(var raw in File.ReadAllLines(file,Encoding.UTF8)){var l=raw.Trim();if(l.Length==0||l.StartsWith("[")||l.StartsWith(";"))continue;int i=l.IndexOf('=');if(i>0)d[l.Substring(0,i).Trim()]=l.Substring(i+1).Trim();}
  return d;
 }
 public static bool IsWritable(string dir){try{Directory.CreateDirectory(dir);string t=Path.Combine(dir,".smalllab-write-test");File.WriteAllText(t,"ok");File.Delete(t);return true;}catch{return false;}}
}

public class PaperEntry {
 public string Key,HtmlPath,JsonPath,Title="",Year="",Doi="",Problem="";public DateTime Modified;public bool GraphOk;
 public string Display{get{return Title.Length>0?Title:Path.GetFileName(Key);}}
}

public static class LibraryIndex {
 // Pairs Reader outputs that share a file name: "paper.html" + "paper.json". Searches Papers and up to two folder levels below it.
 public static List<PaperEntry> Scan(string papersDir){
  var map=new Dictionary<string,PaperEntry>(StringComparer.OrdinalIgnoreCase);
  if(!Directory.Exists(papersDir))return new List<PaperEntry>();
  foreach(var f in Files(papersDir,0)){
   string ext=Path.GetExtension(f).ToLowerInvariant();if(ext!=".html"&&ext!=".htm"&&ext!=".json")continue;
   string key=Path.Combine(Path.GetDirectoryName(f),Path.GetFileNameWithoutExtension(f));PaperEntry e;
   if(!map.TryGetValue(key,out e)){e=new PaperEntry{Key=key};map[key]=e;}
   if(ext==".json")e.JsonPath=f;else e.HtmlPath=f;
   var t=File.GetLastWriteTime(f);if(t>e.Modified)e.Modified=t;
  }
  var list=map.Values.Where(e=>e.HtmlPath!=null||IsReaderGraph(e.JsonPath)).ToList();
  foreach(var e in list)ReadGraph(e);
  return list.OrderByDescending(e=>e.Modified).ToList();
 }
 static IEnumerable<string> Files(string dir,int depth){
  string[] files;try{files=Directory.GetFiles(dir);}catch{yield break;}
  foreach(var f in files)yield return f;
  if(depth>=2)yield break;
  string[] dirs;try{dirs=Directory.GetDirectories(dir);}catch{yield break;}
  foreach(var d in dirs){if(Path.GetFileName(d).StartsWith("."))continue;foreach(var f in Files(d,depth+1))yield return f;}
 }
 static bool IsReaderGraph(string path){if(path==null)return false;try{using(var r=new StreamReader(path,Encoding.UTF8)){var buf=new char[4096];int n=r.Read(buf,0,buf.Length);return new string(buf,0,n).Contains("\"schema_version\"");}}catch{return false;}}
 static JavaScriptSerializer Json(){return new JavaScriptSerializer{MaxJsonLength=int.MaxValue,RecursionLimit=1000};}
 public static void ReadGraph(PaperEntry e){
  if(e.JsonPath==null){e.Problem="JSON 없음 (지도에 쓸 수 없음)";return;}
  try{
   var fi=new FileInfo(e.JsonPath);if(fi.Length>64L*1024*1024){e.Problem="JSON이 64 MB를 넘음";return;}
   var root=Json().DeserializeObject(File.ReadAllText(e.JsonPath,Encoding.UTF8)) as Dictionary<string,object>;
   if(root==null){e.Problem="JSON 형식 아님";return;}
   object v;string schema=root.TryGetValue("schema_version",out v)?Convert.ToString(v):"";
   var paper=root.TryGetValue("paper",out v)?v as Dictionary<string,object>:null;
   if(paper!=null){e.Title=Str(paper,"title");e.Year=Str(paper,"year");e.Doi=Str(paper,"doi");}
   bool nodes=root.TryGetValue("nodes",out v)&&v is object[],edges=root.TryGetValue("edges",out v)&&v is object[];
   if(schema!="1.0"&&schema!="2.0")e.Problem="Reader graph 1.0/2.0 아님";
   else if(e.Title.Length==0)e.Problem="논문 제목 없음";
   else if(!nodes||!edges)e.Problem="nodes/edges 없음";
   else e.GraphOk=true;
  }catch(Exception ex){e.Problem="JSON 읽기 실패: "+ex.Message;}
 }
 static string Str(Dictionary<string,object> d,string k){object v;return d.TryGetValue(k,out v)&&v!=null?Convert.ToString(v).Trim():"";}
 public static string NormDoi(string d){d=(d??"").Trim().ToLowerInvariant();foreach(var p in new[]{"https://doi.org/","http://doi.org/","https://dx.doi.org/","http://dx.doi.org/","doi:"})if(d.StartsWith(p))d=d.Substring(p.Length).Trim();return d.StartsWith("10.")?d:"";}

 // Builds the private manifest that skills/small-lab-paper-mapper/scripts/cli.mjs expects.
 // Only Reader graphs are supplied: no reference lists or analyst-reviewed relations are invented here,
 // so the map shows concept candidates until verified references/relations are added by the Literature team.
 public static string BuildManifest(List<PaperEntry> papers,string libraryRoot,string manifestPath,List<string> notes){
  var chosen=new List<PaperEntry>();var byDoi=new Dictionary<string,PaperEntry>();
  foreach(var e in papers.Where(p=>p.GraphOk).OrderByDescending(p=>p.Modified)){
   string d=NormDoi(e.Doi);
   if(d.Length>0){if(byDoi.ContainsKey(d)){notes.Add("같은 DOI의 이전 분석 제외: "+Path.GetFileName(e.JsonPath));continue;}byDoi[d]=e;}
   chosen.Add(e);
  }
  if(chosen.Count<2)throw new Exception("지도에는 Reader JSON이 있는 논문이 2편 이상 필요합니다. (현재 "+chosen.Count+"편)");
  if(chosen.Count>200)throw new Exception("한 번에 200편까지 지도로 만들 수 있습니다.");
  var ids=new HashSet<string>();var list=new List<object>();
  foreach(var e in chosen.OrderBy(p=>p.Display)){
   string id=Slug(Path.GetFileName(e.Key));string baseId=id;int n=2;while(!ids.Add(id))id=baseId+"-"+(n++);
   string sha;using(var h=SHA256.Create())using(var s=File.OpenRead(e.JsonPath))sha=BitConverter.ToString(h.ComputeHash(s)).Replace("-","").ToLowerInvariant();
   var p=new Dictionary<string,object>{{"paper_id",id},{"analysis_id",id+"-"+sha.Substring(0,8)},{"graph_path",Rel(libraryRoot,e.JsonPath)},{"reference_coverage","unknown"},{"references",new object[0]}};
   if(e.HtmlPath!=null)p["html_path"]=Rel(libraryRoot,e.HtmlPath);
   list.Add(p);
  }
  string manifestDir=Path.GetDirectoryName(manifestPath);Directory.CreateDirectory(manifestDir);
  var manifest=new Dictionary<string,object>{{"workspace_root",Rel(manifestDir,libraryRoot,true)},{"title","Small Lab 문헌 지도"},{"mode","integrated"},{"papers",list},{"citing_works",new object[0]},{"relations",new object[0]}};
  File.WriteAllText(manifestPath,Json().Serialize(manifest),new UTF8Encoding(false));
  notes.Add(chosen.Count+"편으로 지도 생성");
  return manifestPath;
 }
 static string Slug(string s){var sb=new StringBuilder();foreach(char c in s){if(char.IsLetterOrDigit(c)||c=='-'||c=='_')sb.Append(c);else if(sb.Length>0&&sb[sb.Length-1]!='-')sb.Append('-');}var r=sb.ToString().Trim('-');return r.Length==0?"paper":r.Length>60?r.Substring(0,60):r;}
 static string Rel(string baseDir,string path,bool dir=false){
  var b=new Uri(Path.GetFullPath(baseDir).TrimEnd(Path.DirectorySeparatorChar)+Path.DirectorySeparatorChar);
  var t=new Uri(Path.GetFullPath(path).TrimEnd(Path.DirectorySeparatorChar)+(dir?Path.DirectorySeparatorChar.ToString():""));
  string r=Uri.UnescapeDataString(b.MakeRelativeUri(t).ToString());return dir?(r.TrimEnd('/').Length==0?".":r.TrimEnd('/')):r;
 }

 public static string FindNode(){
  var c=new List<string>{Path.Combine(Paths.AppDir,"runtime","node.exe")};
  foreach(var d in (Environment.GetEnvironmentVariable("PATH")??"").Split(Path.PathSeparator)){try{if(d.Trim().Length>0){c.Add(Path.Combine(d.Trim().Trim('"'),"node.exe"));c.Add(Path.Combine(d.Trim().Trim('"'),"node"));}}catch{}}
  foreach(var root in new[]{Environment.GetEnvironmentVariable("ProgramFiles"),Environment.GetEnvironmentVariable("ProgramFiles(x86)"),Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs")})if(!string.IsNullOrEmpty(root))c.Add(Path.Combine(root,"nodejs","node.exe"));
  return c.FirstOrDefault(File.Exists);
 }
 public static string LatestMap(){
  if(!Directory.Exists(Paths.Maps))return null;
  return Directory.GetDirectories(Paths.Maps,"map-*").OrderByDescending(d=>d,StringComparer.Ordinal).Select(d=>Path.Combine(d,"map.html")).FirstOrDefault(File.Exists);
 }
 // Runs Paper Mapper on every valid Reader graph in the library. Returns the new map.html path.
 public static string RunMapper(List<PaperEntry> papers,List<string> notes){
  string node=FindNode();if(node==null)throw new Exception("Node.js를 찾지 못했습니다. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 시도해 주세요.");
  if(!File.Exists(Paths.MapperScript))throw new Exception("Mapper 파일이 없습니다: "+Paths.MapperScript);
  string stamp=DateTime.Now.ToString("yyyyMMdd-HHmmss");
  string manifest=BuildManifest(papers,Paths.LibraryRoot,Path.Combine(Paths.Maps,".manifests","map-"+stamp+".json"),notes);
  string outDir=Path.Combine(Paths.Maps,"map-"+stamp);
  var psi=new ProcessStartInfo(node,Q(Paths.MapperScript)+" "+Q(manifest)+" "+Q(outDir)){UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8,WorkingDirectory=Paths.LibraryRoot};
  using(var p=Process.Start(psi)){
   var err=Task.Factory.StartNew(()=>p.StandardError.ReadToEnd());string stdout=p.StandardOutput.ReadToEnd();
   if(!p.WaitForExit(300000)){try{p.Kill();}catch{}throw new Exception("Mapper가 5분 안에 끝나지 않았습니다.");}
   string stderr=err.Result;
   Directory.CreateDirectory(Path.Combine(Paths.Maps,".logs"));File.WriteAllText(Path.Combine(Paths.Maps,".logs","map-"+stamp+".log"),"exit "+p.ExitCode+"\r\n"+stdout+"\r\n"+stderr,new UTF8Encoding(false));
   if(p.ExitCode!=0)throw new Exception("Mapper 실행 실패: "+(stderr.Trim().Length>0?stderr.Trim():"exit "+p.ExitCode));
  }
  string html=Path.Combine(outDir,"map.html");if(!File.Exists(html))throw new Exception("map.html이 만들어지지 않았습니다.");
  return html;
 }
 static string Q(string s){return "\""+s.Replace("\"","\\\"")+"\"";}
 public static void Open(string path){Process.Start(new ProcessStartInfo(path){UseShellExecute=true});}
 public static void Reveal(string path){Process.Start("explorer.exe",File.Exists(path)?"/select,\""+path+"\"":"\""+path+"\"");}

 // Copies Reader outputs into Papers. Never overwrites without asking.
 public static int Import(IEnumerable<string> sources,Func<string,bool> confirmOverwrite){
  int n=0;Directory.CreateDirectory(Paths.Papers);
  foreach(var s in sources){
   string dest=Path.Combine(Paths.Papers,Path.GetFileName(s.TrimEnd(Path.DirectorySeparatorChar)));
   if(Path.GetFullPath(dest).Equals(Path.GetFullPath(s),StringComparison.OrdinalIgnoreCase))continue;
   bool exists=File.Exists(dest)||Directory.Exists(dest);if(exists&&!confirmOverwrite(Path.GetFileName(dest)))continue;
   if(Directory.Exists(s))CopyDir(s,dest);else File.Copy(s,dest,true);n++;
  }
  return n;
 }
 static void CopyDir(string src,string dst){Directory.CreateDirectory(dst);foreach(var f in Directory.GetFiles(src))File.Copy(f,Path.Combine(dst,Path.GetFileName(f)),true);foreach(var d in Directory.GetDirectories(src))CopyDir(d,Path.Combine(dst,Path.GetFileName(d)));}
}

// Right-hand panel shown when the Literature Team room is clicked: the team's output storage (Reader HTML/JSON) and Paper Mapper.
public class LiteraturePanel : Panel {
 ListView List;Label Status,PathInfo;Button MapButton;List<PaperEntry> Entries=new List<PaperEntry>();bool Busy;public event EventHandler Back;
 static Color Ink=Color.FromArgb(37,58,58),Green=Color.FromArgb(43,111,98),Soft=Color.FromArgb(237,242,235),Gold=Color.FromArgb(174,146,76);
 public LiteraturePanel(){
  Dock=DockStyle.Fill;BackColor=Color.FromArgb(250,251,248);Padding=new Padding(18,16,18,14);Font=new Font("Malgun Gothic",9);
  var head=new Panel{Dock=DockStyle.Top,Height=64};
  var title=new Label{Text="문헌팀 / 결과물",Left=0,Top=0,Width=220,Height=26,ForeColor=Ink,Font=new Font("Malgun Gothic",11,FontStyle.Bold)};
  var back=Btn("← 사원 설정",226,0,96,26);back.Font=new Font("Malgun Gothic",8);back.Click+=(s,e)=>{if(Back!=null)Back(this,EventArgs.Empty);};
  var sub=new Label{Text="Paper Reader가 만든 논문 HTML · 더블클릭하면 열립니다",Left=0,Top=32,Width=322,Height=20,ForeColor=Color.FromArgb(122,135,127)};
  var bar=new Panel{Height=4,Dock=DockStyle.Bottom,BackColor=Gold};
  head.Controls.Add(title);head.Controls.Add(back);head.Controls.Add(sub);head.Controls.Add(bar);
  List=new ListView{Dock=DockStyle.Fill,View=View.Details,FullRowSelect=true,HideSelection=false,BorderStyle=BorderStyle.FixedSingle,MultiSelect=false,HeaderStyle=ColumnHeaderStyle.Nonclickable,ShowItemToolTips=true,BackColor=Color.FromArgb(242,246,241)};
  List.Columns.Add("논문",232);List.Columns.Add("연도",56);
  List.DoubleClick+=(s,e)=>OpenSelected();List.KeyDown+=(s,e)=>{if(e.KeyCode==Keys.Enter)OpenSelected();};
  var menu=new ContextMenuStrip();menu.Items.Add("HTML 열기",null,(s,e)=>OpenSelected());menu.Items.Add("폴더에서 보기",null,(s,e)=>{var p=SelectedEntry();if(p!=null)LibraryIndex.Reveal(p.HtmlPath??p.JsonPath);});List.ContextMenuStrip=menu;
  var bottom=new Panel{Dock=DockStyle.Bottom,Height=206};
  Status=new Label{Left=0,Top=8,Width=322,Height=36,ForeColor=Ink,Font=new Font("Malgun Gothic",8.5f,FontStyle.Bold)};
  MapButton=Btn("Paper Mapper — 논문 지도 열기",0,48,322,36);MapButton.BackColor=Green;MapButton.ForeColor=Color.White;MapButton.Click+=(s,e)=>RunMapper();
  var imp=Btn("Reader 결과 가져오기",0,92,157,30);imp.Click+=(s,e)=>ImportFiles();
  var impDir=Btn("폴더째 가져오기",165,92,157,30);impDir.Click+=(s,e)=>ImportFolder();
  var open=Btn("저장공간 열기",0,128,157,30);open.Click+=(s,e)=>LibraryIndex.Reveal(Paths.Papers);
  var refresh=Btn("새로고침",165,128,157,30);refresh.Click+=(s,e)=>Reload();
  PathInfo=new Label{Left=0,Top=164,Width=322,Height=42,ForeColor=Color.FromArgb(122,135,127),Font=new Font("Malgun Gothic",7.5f)};
  foreach(Control c in new Control[]{Status,MapButton,imp,impDir,open,refresh,PathInfo})bottom.Controls.Add(c);
  Controls.Add(List);Controls.Add(bottom);Controls.Add(head);List.BringToFront();
 }
 Button Btn(string t,int x,int y,int w,int h){var b=new Button{Text=t,Left=x,Top=y,Width=w,Height=h,FlatStyle=FlatStyle.Flat,BackColor=Soft,ForeColor=Ink};b.FlatAppearance.BorderColor=Color.FromArgb(210,222,212);return b;}
 void Say(string t){MessageBox.Show(this,t,"Small Lab");}
 PaperEntry SelectedEntry(){return List.SelectedItems.Count>0?(PaperEntry)List.SelectedItems[0].Tag:null;}
 void UpdatePaths(){string node=LibraryIndex.FindNode();PathInfo.Text="저장공간: "+Paths.Papers+"\nNode.js: "+(node??"없음 — Paper Mapper를 쓰려면 nodejs.org에서 LTS 설치");}
 public void Reload(){
  if(Busy||!IsHandleCreated)return;Busy=true;Status.Text="저장공간을 읽는 중…";
  Task.Factory.StartNew(()=>{try{Paths.Ensure();}catch{}return LibraryIndex.Scan(Paths.Papers);}).ContinueWith(t=>{if(IsHandleCreated)BeginInvoke((Action)(()=>{
   Busy=false;if(t.IsFaulted){Status.Text="저장공간을 읽지 못했습니다: "+t.Exception.GetBaseException().Message;return;}
   Entries=t.Result;List.BeginUpdate();List.Items.Clear();
   foreach(var e in Entries){var it=new ListViewItem(new[]{e.Display,e.Year}){Tag=e,ToolTipText=e.Display+(e.Doi.Length>0?"\nDOI "+e.Doi:"")+"\n"+(e.GraphOk?"지도에 사용 가능":e.Problem)};if(!e.GraphOk)it.ForeColor=Color.FromArgb(150,120,70);List.Items.Add(it);}
   List.EndUpdate();int ok=Entries.Count(e=>e.GraphOk);
   Status.Text=Entries.Count==0?"아직 논문이 없습니다. Reader 결과를 가져오거나 저장공간에 넣어 주세요.":"논문 "+Entries.Count+"편 · 지도에 쓸 수 있는 분석 "+ok+"편";UpdatePaths();
  }));});
 }
 void OpenSelected(){var p=SelectedEntry();if(p==null)return;if(p.HtmlPath==null){Say("이 분석에는 HTML이 없습니다.");return;}LibraryIndex.Open(p.HtmlPath);}
 bool AskOverwrite(string name){return MessageBox.Show(this,name+" 이(가) 이미 저장공간에 있습니다. 덮어쓸까요?","Small Lab",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes;}
 void ImportFiles(){using(var d=new OpenFileDialog{Multiselect=true,Title="Paper Reader 결과 선택 (HTML과 같은 이름의 JSON을 함께)",Filter="Paper Reader 결과 (*.html;*.json)|*.html;*.htm;*.json|모든 파일|*.*"})if(d.ShowDialog(this)==DialogResult.OK){try{int n=LibraryIndex.Import(d.FileNames,AskOverwrite);Status.Text=n+"개 파일을 가져왔습니다.";}catch(Exception ex){Say("가져오지 못했습니다.\n"+ex.Message);}Reload();}}
 void ImportFolder(){using(var d=new FolderBrowserDialog{Description="Reader 결과 폴더 (HTML·JSON·그림 파일이 든 폴더)"})if(d.ShowDialog(this)==DialogResult.OK){try{int n=LibraryIndex.Import(new[]{d.SelectedPath},AskOverwrite);Status.Text=n>0?"폴더를 가져왔습니다.":"가져온 항목이 없습니다.";}catch(Exception ex){Say("가져오지 못했습니다.\n"+ex.Message);}Reload();}}
 // Builds a fresh map from the current storage and opens it. If nothing changed since the last map, opens the last one.
 void RunMapper(){
  if(Busy)return;string latest=LibraryIndex.LatestMap();
  if(latest!=null&&Entries.Count>0&&File.GetLastWriteTime(latest)>Entries.Max(e=>e.Modified)){LibraryIndex.Open(latest);Status.Text="바뀐 논문이 없어 최신 지도를 열었습니다.";return;}
  var snapshot=Entries.ToList();Busy=true;MapButton.Enabled=false;Status.Text="Paper Mapper 실행 중…";var notes=new List<string>();
  Task.Factory.StartNew(()=>LibraryIndex.RunMapper(snapshot,notes)).ContinueWith(t=>BeginInvoke((Action)(()=>{
   Busy=false;MapButton.Enabled=true;
   if(t.IsFaulted){Status.Text="지도를 만들지 못했습니다.";Say(t.Exception.GetBaseException().Message);return;}
   Status.Text="지도를 만들었습니다 · "+string.Join(" · ",notes);LibraryIndex.Open(t.Result);
  })));
 }
}
}

namespace SmallLab {
// Non-GUI checks for the library index, manifest and (when Node is available) a real Paper Mapper run.
public static class LibraryTest {
 static string Graph(string title,string doi,string term){
  return "{\"schema_version\":\"2.0\",\"paper\":{\"title\":\""+title+"\",\"doi\":\""+doi+"\",\"authors\":[\"Synthetic author\"],\"year\":\"2026\",\"journal\":\"Synthetic\"},\"summary\":\"Synthetic only\",\"core_thesis\":\"Synthetic only\",\"core_concepts\":[{\"term\":\""+term+"\"}],\"source_verification\":{\"status\":\"unverified\"},\"nodes\":[{\"id\":\"A1\",\"type\":\"argument\",\"title\":\"Claim\",\"summary\":\"Example\",\"source_locations\":[]}],\"edges\":[]}";
 }
 public static string Check(){
  string saveLib=Paths.LibraryRoot,saveOut=Paths.OutputRoot,root=Path.Combine(Path.GetTempPath(),"small-lab-library-test-"+Guid.NewGuid().ToString("N"));
  try{
   Paths.LibraryRoot=Path.Combine(root,"Library 한글");Paths.OutputRoot=Path.Combine(root,"Output");Paths.Ensure();
   File.WriteAllText(Path.Combine(Paths.Papers,"paper-one.json"),Graph("검증 논문 하나","10.1234/one","shared concept"),new UTF8Encoding(false));
   File.WriteAllText(Path.Combine(Paths.Papers,"paper-one.html"),"<!doctype html><title>one</title>",new UTF8Encoding(false));
   Directory.CreateDirectory(Path.Combine(Paths.Papers,"paper two"));
   File.WriteAllText(Path.Combine(Paths.Papers,"paper two","report.json"),Graph("Paper Two","https://doi.org/10.1234/two","Shared Concept"),new UTF8Encoding(false));
   File.WriteAllText(Path.Combine(Paths.Papers,"paper two","report.html"),"<!doctype html><title>two</title>",new UTF8Encoding(false));
   File.WriteAllText(Path.Combine(Paths.Papers,"notes.json"),"{\"not\":\"a graph\"}",new UTF8Encoding(false));
   var list=LibraryIndex.Scan(Paths.Papers);
   if(list.Count!=2||list.Count(e=>e.GraphOk)!=2)throw new Exception("Library scan: "+list.Count+" entries");
   var notes=new List<string>();string m=LibraryIndex.BuildManifest(list,Paths.LibraryRoot,Path.Combine(Paths.Maps,".manifests","test.json"),notes);
   var j=new JavaScriptSerializer().DeserializeObject(File.ReadAllText(m)) as Dictionary<string,object>;
   if((string)j["workspace_root"]!="../.."||((object[])j["papers"]).Length!=2)throw new Exception("Manifest shape");
   foreach(Dictionary<string,object> p in (object[])j["papers"])if(!File.Exists(Path.Combine(Paths.LibraryRoot,(string)p["graph_path"])))throw new Exception("Manifest path "+p["graph_path"]);
   string result="library scan; manifest";
   if(LibraryIndex.FindNode()!=null&&File.Exists(Paths.MapperScript)){string html=LibraryIndex.RunMapper(list,notes);if(!File.ReadAllText(html).Contains("검증 논문 하나"))throw new Exception("Map content");result+="; mapper run";}
   else result+="; mapper run skipped (no Node.js or mapper files)";
   if(LibraryIndex.LatestMap()==null&&result.EndsWith("mapper run"))throw new Exception("Latest map");
   return result;
  }finally{Paths.LibraryRoot=saveLib;Paths.OutputRoot=saveOut;try{Directory.Delete(root,true);}catch{}}
 }
 public static int Run(){string f=Path.Combine(Paths.AppDir,"library-test.txt");try{File.WriteAllText(f,"PASS: "+Check(),Encoding.UTF8);return 0;}catch(Exception ex){File.WriteAllText(f,"FAIL: "+ex,Encoding.UTF8);return 1;}}
}
}
