; 积木 MG - 单文件便携启动器（离线，缓存 makensis 编译，无需联网）
; 行为：双击即把完整 app 解压到 %LOCALAPPDATA%\积木MG-portable 并运行；
;       首次解压约 1~2s，后续直接运行（秒开）。不写注册表、不建快捷方式。
; 说明：NSIS 的 File 命令无法解析中文文件名，故用目录级递归 File /r 打入中文命名的 exe。
Unicode true
SetCompressor /SOLID lzma

!define APPNAME "积木 MG"
!define EXE "积木 MG.exe"
!define CACHE "$LOCALAPPDATA\积木MG-portable"

Name "${APPNAME} Portable"
OutFile "D:\project\PersonCreate\MG\app\release\积木 MG Portable.exe"
RequestExecutionLevel user
SilentInstall silent
AutoCloseWindow true

Section
  ; 已解压过则跳过，直接运行（保证后续秒开）
  IfFileExists "${CACHE}\win-unpacked\${EXE}" run_app
  SetOutPath "${CACHE}"
  File /r "D:\project\PersonCreate\MG\app\release\app-dist\win-unpacked"
  run_app:
  ExecWait '"${CACHE}\win-unpacked\${EXE}"'
SectionEnd
