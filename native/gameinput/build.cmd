@echo off
rem Ultra Hero: buduje native\gameinput\build\gameinput.node (Visual Studio Build Tools z C++ i Windows SDK).
rem SPDX-License-Identifier: GPL-3.0-or-later
setlocal
set "VS="
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
for /f "usebackq delims=" %%i in (`call "%VSWHERE%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VS=%%i"
if "%VS%"=="" (echo Brak Visual Studio Build Tools z C++. & exit /b 1)
call "%VS%\VC\Auxiliary\Build\vcvars64.bat" >nul || exit /b 1
cd /d "%~dp0"
if not exist build mkdir build
cl /nologo /LD /O2 /EHsc /std:c++17 /utf-8 /W3 gameinput_addon.cpp /Fobuild\ /Febuild\gameinput.node /link gameinput.lib cfgmgr32.lib || exit /b 1
del build\gameinput.exp build\gameinput.lib build\gameinput_addon.obj 2>nul
echo Zbudowano: %~dp0build\gameinput.node
