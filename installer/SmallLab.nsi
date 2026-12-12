; Small Lab installer (NSIS 3, Unicode).
; Build: makensis /DVERSION=0.2.0 /DSRC=<folder with SmallLab.exe and mapper\> installer\SmallLab.nsi
; Program and the managed Literature Library go to the install folder (per-user, no admin needed).
; PPT, Word and other research deliverables go to a separate output folder picked on its own page.

Unicode true
ManifestDPIAware true
!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"

!ifndef VERSION
  !define VERSION "0.0.0-dev"
!endif
!ifndef SRC
  !define SRC "..\dist"
!endif
!ifndef OUTFILE
  !define OUTFILE "..\dist\SmallLab-Setup-${VERSION}.exe"
!endif

!define APPNAME "Small Lab"
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\SmallLab"

Name "${APPNAME}"
OutFile "${OUTFILE}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Small Lab"
InstallDirRegKey HKCU "Software\SmallLab" "InstallDir"
BrandingText "Small Lab ${VERSION}"
SetCompressor /SOLID lzma

VIProductVersion "0.0.0.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileDescription" "${APPNAME} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "22juny22"

Var OutputDir
Var OutputField

!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Small Lab 설치"
!define MUI_WELCOMEPAGE_TEXT "AI 기반 가상 연구실 Small Lab을 설치합니다.$\r$\n$\r$\n다음 단계에서 두 가지 위치를 정합니다.$\r$\n$\r$\n• 설치 위치: 프로그램과 문헌 라이브러리(Deep Reader HTML·JSON, Paper Mapper 지도)가 저장되는 곳$\r$\n• 연구자료 위치: PPT·Word 등 연구 결과물을 저장할 폴더$\r$\n$\r$\n관리자 권한 없이 현재 사용자 계정에 설치됩니다."
!insertmacro MUI_PAGE_WELCOME
!define MUI_DIRECTORYPAGE_TEXT_TOP "Small Lab 프로그램과 문헌 라이브러리(Library 폴더)를 설치할 위치를 고르세요.$\r$\n다시 설치하거나 업데이트해도 Library 폴더의 분석 결과는 지워지지 않습니다."
!define MUI_DIRECTORYPAGE_TEXT_DESTINATION "설치 위치"
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE CheckInstallDir
!insertmacro MUI_PAGE_DIRECTORY
Page custom OutputPage OutputPageLeave
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\SmallLab.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Small Lab 실행"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Korean"

Function .onInit
  ReadINIStr $OutputDir "$INSTDIR\config\settings.ini" "Paths" "OutputRoot"
  ${If} $OutputDir == ""
    StrCpy $OutputDir "$DOCUMENTS\Small Lab Output"
  ${EndIf}
FunctionEnd

Function CheckInstallDir
  ClearErrors
  CreateDirectory "$INSTDIR"
  FileOpen $0 "$INSTDIR\.write-test" w
  ${If} ${Errors}
    MessageBox MB_ICONEXCLAMATION "이 위치에는 쓸 수 없습니다. 관리자 권한이 필요한 폴더(예: Program Files) 말고 다른 위치를 골라 주세요."
    Abort
  ${EndIf}
  FileClose $0
  Delete "$INSTDIR\.write-test"
  ReadINIStr $1 "$INSTDIR\config\settings.ini" "Paths" "OutputRoot"
  ${If} $1 != ""
    StrCpy $OutputDir $1
  ${EndIf}
FunctionEnd

Function OutputPage
  !insertmacro MUI_HEADER_TEXT "연구자료 저장 위치" "PPT·Word 등 연구 결과물을 저장할 폴더를 고르세요."
  nsDialogs::Create 1018
  Pop $0
  ${NSD_CreateLabel} 0 0 100% 36u "Small Lab 직원들이 만든 발표 자료, 원고 등은 이 폴더에 저장합니다. 문헌 라이브러리와는 따로 관리되며, 프로그램을 지워도 이 폴더는 남습니다. 나중에 앱 오른쪽의 '연구자료 폴더 변경'으로 바꿀 수 있습니다."
  Pop $0
  ${NSD_CreateGroupBox} 0 44u 100% 36u "연구자료 폴더"
  Pop $0
  ${NSD_CreateDirRequest} 8u 58u 228u 13u "$OutputDir"
  Pop $OutputField
  ${NSD_CreateBrowseButton} 242u 57u 50u 15u "찾아보기..."
  Pop $0
  ${NSD_OnClick} $0 BrowseOutput
  nsDialogs::Show
FunctionEnd

Function BrowseOutput
  ${NSD_GetText} $OutputField $1
  nsDialogs::SelectFolderDialog "연구자료를 저장할 폴더" "$1"
  Pop $1
  ${If} $1 != error
    ${NSD_SetText} $OutputField $1
  ${EndIf}
FunctionEnd

Function OutputPageLeave
  ${NSD_GetText} $OutputField $OutputDir
  ${If} $OutputDir == ""
    MessageBox MB_ICONEXCLAMATION "연구자료 폴더를 정해 주세요."
    Abort
  ${EndIf}
  ClearErrors
  CreateDirectory "$OutputDir"
  FileOpen $0 "$OutputDir\.write-test" w
  ${If} ${Errors}
    MessageBox MB_ICONEXCLAMATION "이 폴더에는 쓸 수 없습니다. 다른 폴더를 골라 주세요."
    Abort
  ${EndIf}
  FileClose $0
  Delete "$OutputDir\.write-test"
FunctionEnd

!macro StopRunningSmallLab
  ; 설치 폴더에서 실행 중인 Small Lab과 그 node.exe를 닫아야 파일을 바꿀 수 있다.
  ; 설치 프로그램은 32비트라 Get-Process의 Path로는 64비트 node.exe 경로를 못 읽는다. WMI(ExecutablePath)로 찾는다.
  nsExec::Exec `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$$d='$INSTDIR\'; Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { ($$_.Name -eq 'node.exe' -or $$_.Name -eq 'SmallLab.exe') -and $$_.ExecutablePath -and $$_.ExecutablePath.StartsWith($$d, [StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { Stop-Process -Id $$_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep -Milliseconds 1500"`
  Pop $0
  ; 그래도 잡혀 있으면(백신 검사 등) 실행 중인 파일도 이름은 바꿀 수 있으므로 옆으로 치워 두고 새 파일을 넣는다.
  Delete "$INSTDIR\runtime\node.exe.old"
  Delete "$INSTDIR\SmallLab.exe.old"
  IfFileExists "$INSTDIR\runtime\node.exe" 0 +2
  Rename "$INSTDIR\runtime\node.exe" "$INSTDIR\runtime\node.exe.old"
  IfFileExists "$INSTDIR\SmallLab.exe" 0 +2
  Rename "$INSTDIR\SmallLab.exe" "$INSTDIR\SmallLab.exe.old"
!macroend

Section "Small Lab" SecMain
  !insertmacro StopRunningSmallLab
  ; Program files are replaced on every install; Library and .small-lab-runs (work records, settings) are never touched here.
  RMDir /r "$INSTDIR\skills"
  RMDir /r "$INSTDIR\shared"
  RMDir /r "$INSTDIR\scripts"
  SetOutPath "$INSTDIR"
  File "${SRC}\SmallLab.exe"
  File /r "${SRC}\skills"
  File /r "${SRC}\shared"
  File /r "${SRC}\scripts"
  ; config: 팀 구성 파일은 새로 넣고, settings.ini(사용자 설정)는 설치 파일에 넣지 않는다.
  ; 아래 WriteINIStr이 결과물 폴더 한 줄만 고치므로 이미 있는 다른 설정은 그대로 남는다.
  SetOutPath "$INSTDIR\config"
  File /r /x settings.ini "${SRC}\config\*.*"
  RMDir /r "$INSTDIR\runtime"
  !if /FileExists "${SRC}\runtime\node.exe"
  SetOutPath "$INSTDIR\runtime"
  File /r "${SRC}\runtime\*.*"
  !endif
  SetOutPath "$INSTDIR\mapper"
  File "${SRC}\mapper\cli.mjs"
  File "${SRC}\mapper\mapper.mjs"
  File "${SRC}\mapper\render.mjs"

  ; Managed Literature Library (kept on update and, unless the user agrees, on uninstall)
  CreateDirectory "$INSTDIR\Library\Papers"
  CreateDirectory "$INSTDIR\Library\Unread paper"
  CreateDirectory "$INSTDIR\Library\Maps"
  CreateDirectory "$OutputDir"

  CreateDirectory "$INSTDIR\config"
  WriteINIStr "$INSTDIR\config\settings.ini" "Paths" "OutputRoot" "$OutputDir"

  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Small Lab"
  CreateShortcut "$SMPROGRAMS\Small Lab\Small Lab.lnk" "$INSTDIR\SmallLab.exe"
  CreateShortcut "$SMPROGRAMS\Small Lab\Small Lab 제거.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Small Lab.lnk" "$INSTDIR\SmallLab.exe"

  WriteRegStr HKCU "Software\SmallLab" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTKEY}" "Publisher" "22juny22"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\SmallLab.exe"
  WriteRegStr HKCU "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UNINSTKEY}" "EstimatedSize" $0
SectionEnd

Section "Uninstall"
  !insertmacro StopRunningSmallLab
  Delete "$INSTDIR\SmallLab.exe.old"
  Delete "$INSTDIR\SmallLab.exe"
  Delete "$INSTDIR\self-test.txt"
  Delete "$INSTDIR\library-test.txt"
  Delete "$INSTDIR\office-preview.png"
  RMDir /r "$INSTDIR\mapper"
  RMDir /r "$INSTDIR\runtime"
  RMDir /r "$INSTDIR\Temp"
  RMDir /r "$INSTDIR\config"
  RMDir /r "$INSTDIR\skills"
  RMDir /r "$INSTDIR\shared"
  RMDir /r "$INSTDIR\scripts"
  Delete "$SMPROGRAMS\Small Lab\Small Lab.lnk"
  Delete "$SMPROGRAMS\Small Lab\Small Lab 제거.lnk"
  RMDir "$SMPROGRAMS\Small Lab"
  Delete "$DESKTOP\Small Lab.lnk"
  DeleteRegKey HKCU "${UNINSTKEY}"
  DeleteRegKey HKCU "Software\SmallLab"

  ${If} ${FileExists} "$INSTDIR\Library\*.*"
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "문헌 라이브러리(Deep Reader 분석 결과와 지도)와 작업 기록·AI 연결 정보(.small-lab-runs)도 삭제할까요?$\r$\n$\r$\n$INSTDIR\Library$\r$\n$INSTDIR\.small-lab-runs$\r$\n$\r$\n'아니요'를 누르면 그대로 남겨 두고, 다시 설치하면 이어서 쓸 수 있습니다. 삭제하면 되돌릴 수 없습니다." /SD IDNO IDYES removeLibrary
    Goto keepLibrary
    removeLibrary:
      RMDir /r "$INSTDIR\Library"
      RMDir /r "$INSTDIR\.small-lab-runs"
    keepLibrary:
  ${EndIf}
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
