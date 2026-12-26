param([string]$SDK,[string]$Out)
$ErrorActionPreference='Stop'
$SDK=(Resolve-Path $SDK).Path
$Out=[System.IO.Path]::GetFullPath($Out)
$lib="$SDK\lib\net462\Microsoft.Web.WebView2"
$loader="$SDK\runtimes\win-x64\native\WebView2Loader.dll"
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /out:$Out /win32icon:"$PSScriptRoot\..\..\..\windows\Star.ico" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:"${lib}.Core.dll" /r:"${lib}.WinForms.dll" "/resource:${lib}.Core.dll,Microsoft.Web.WebView2.Core.dll" "/resource:${lib}.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll" "/resource:$loader,WebView2Loader.dll" "/resource:$PSScriptRoot\..\dist\index.html,index.html" "$PSScriptRoot\Star.cs"
if($LASTEXITCODE){throw 'Compiler failure'}
