@echo off
setlocal
echo === 积木 MG 打包脚本 ===
set ROOT=%~dp0
set DIST=%ROOT%release\积木MG
set ELECTRON=%ROOT%node_modules\electron\dist\electron.exe

echo 1. 创建发行目录...
if exist "%DIST%" rmdir /s /q "%DIST%"
mkdir "%DIST%"

echo 2. 复制构建产物...
xcopy /e /i /q "%ROOT%dist" "%DIST%\dist"

echo 3. 复制 package.json...
copy /y "%ROOT%package.json" "%DIST%\package.json" >nul

echo 4. 复制 LICENSE（可选）...
if exist "%ROOT%LICENSE" copy /y "%ROOT%LICENSE" "%DIST%\LICENSE" >nul

echo 5. 创建启动脚本...
echo @echo off > "%DIST%\积木MG.bat"
echo cd /d "%%~dp0" >> "%DIST%\积木MG.bat"
echo "%ELECTRON%" . >> "%DIST%\积木MG.bat"

echo === 打包完成 ===
echo 可执行目录: %DIST%
echo 启动方式: 双击 "积木MG.bat"
pause