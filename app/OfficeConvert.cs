using System;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Runtime.InteropServices;

namespace SmallLab {
// 예전 형식(.doc .ppt .xls .rtf)을 PC에 설치된 Word·PowerPoint·Excel로 docx/pptx/xlsx 사본으로 바꾼다.
// 원본은 읽기 전용으로 열고 건드리지 않는다. Office가 없거나 실패하면 null을 돌려준다.
public static class OfficeConvert {
 public static bool IsLegacy(string file){string e=Path.GetExtension(file).ToLowerInvariant();return e==".doc"||e==".rtf"||e==".ppt"||e==".xls";}
 public static string Convert(string file,string outDir,int timeoutMs=120000){
  if(Environment.OSVersion.Platform!=PlatformID.Win32NT||!IsLegacy(file))return null;
  string ext=Path.GetExtension(file).ToLowerInvariant();string target=Path.Combine(outDir,Path.GetFileNameWithoutExtension(file)+(ext==".ppt"?".pptx":ext==".xls"?".xlsx":".docx"));
  Directory.CreateDirectory(outDir);string result=null;Exception error=null;
  var t=new Thread(()=>{try{result=Run(Path.GetFullPath(file),target,ext);}catch(Exception ex){error=ex;}});t.SetApartmentState(ApartmentState.STA);t.IsBackground=true;t.Start();
  if(!t.Join(timeoutMs))return null;return error==null&&result!=null&&File.Exists(result)?result:null;
 }
 static object Call(object o,string name,params object[] a){return o.GetType().InvokeMember(name,BindingFlags.InvokeMethod,null,o,a);}
 static object Get(object o,string name){return o.GetType().InvokeMember(name,BindingFlags.GetProperty,null,o,null);}
 static void Set(object o,string name,object v){try{o.GetType().InvokeMember(name,BindingFlags.SetProperty,null,o,new[]{v});}catch{}}
 static string Run(string file,string target,string ext){
  string prog=ext==".ppt"?"PowerPoint.Application":ext==".xls"?"Excel.Application":"Word.Application";
  Type type=Type.GetTypeFromProgID(prog);if(type==null)return null;object app=null,doc=null;
  try{app=Activator.CreateInstance(type);Set(app,"DisplayAlerts",ext==".ppt"?(object)1:(object)false);
   if(ext==".ppt"){doc=Call(Get(app,"Presentations"),"Open",file,-1,0,0);Call(doc,"SaveAs",target,24);Call(doc,"Close");}
   else if(ext==".xls"){Set(app,"Visible",false);doc=Call(Get(app,"Workbooks"),"Open",file,0,true);Call(doc,"SaveAs",target,51);Call(doc,"Close",false);}
   else{Set(app,"Visible",false);doc=Call(Get(app,"Documents"),"Open",file,false,true,false);Call(doc,"SaveAs2",target,16);Call(doc,"Close",false);}
   doc=null;return target;}
  finally{try{if(doc!=null)Call(doc,"Close",false);}catch{}try{if(app!=null)Call(app,"Quit");}catch{}if(doc!=null)try{Marshal.FinalReleaseComObject(doc);}catch{}if(app!=null)try{Marshal.FinalReleaseComObject(app);}catch{}}
 }
}
}
