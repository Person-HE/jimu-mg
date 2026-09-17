; 积木 MG - 离线 NSIS 安装包脚本（缓存 makensis 编译，无需联网）
; 源：app/release/app-dist/win-unpacked （electron-builder --dir 离线产出，含 积木 MG.exe + resources/app.asar）
; 说明：NSIS 的 File 命令无法解析中文文件名，故用目录级递归 File /r，
;       应用会落在 $INSTDIR\win-unpacked\ 下，快捷方式指向该层即可。
;       .onInit 显式解析 /D= 命令行参数，确保静默安装可自定义目标目录。
Unicode true
SetCompressor /SOLID lzma

!define APPNAME "积木 MG"
!define APPVERSION "0.1.0"
!define EXE "积木 MG.exe"
!define PUBLISHER "jimu-mg"
!define INSTALL_DIR "$LOCALAPPDATA\Programs\积木MG"

Name "${APPNAME}"
OutFile "D:\project\PersonCreate\MG\app\release\积木 MG Setup ${APPVERSION}.exe"
InstallDir "${INSTALL_DIR}"
RequestExecutionLevel user

!include "MUI2.nsh"
!include "FileFunc.nsh"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

; 显式解析命令行 /D= 路径，确保静默安装可指定目标目录（NSIS 自动处理在含目录页时不靠谱）
Function .onInit
  ${GetParameters} $R0
  ${GetOptions} $R0 "/D=" $R1
  IfErrors +2 0
  StrCpy $INSTDIR $R1
FunctionEnd

Section "Install"
  SetOutPath "$INSTDIR"
  ; 递归打包整个 win-unpacked（目录级枚举可正确包含中文命名的 exe 与全部运行时）
  File /r "D:\project\PersonCreate\MG\app\release\app-dist\win-unpacked"

  ; 应用实际位于 $INSTDIR\win-unpacked\ 下
  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\win-unpacked\${EXE}"
  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\win-unpacked\${EXE}"

  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayVersion" "${APPVERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "UninstallString" "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "InstallLocation" "$INSTDIR"
SectionEnd

Section "Uninstall"
  RMDir /r "$INSTDIR"
  Delete "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk"
  RMDir "$SMPROGRAMS\${APPNAME}"
  Delete "$DESKTOP\${APPNAME}.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}"
SectionEnd
