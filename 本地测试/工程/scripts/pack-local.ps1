param([Parameter(Mandatory=$true)][string]$Destination,[Parameter(Mandatory=$true)][string]$VerifyDirectory)
$ErrorActionPreference='Stop'
$project=(Get-Item -LiteralPath (Join-Path $PSScriptRoot '..')).FullName
$root=(Get-Item -LiteralPath (Join-Path $project '..')).FullName
$testFolder=[IO.Path]::GetFullPath($VerifyDirectory)
$zipName=[IO.Path]::GetFullPath($Destination)
if((Test-Path -LiteralPath $zipName) -or (Test-Path -LiteralPath $testFolder)){throw 'Choose a fresh archive and extraction folder'}
if([IO.Path]::GetExtension($zipName) -ne '.zip'){throw 'Expected a zip file'}
if((Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'LOCAL_ONLY_DO_NOT_DEPLOY.json') | ConvertFrom-Json).publish_allowed -ne $false){throw 'Local preview only'}
$files=@('先读我-使用方法.txt','余晖-无边框本地版.exe','一键悬浮窗.exe','一键桌面模式.exe','点我打开-余晖本地后台测试版.html','面向夕阳-逐帧慢放.html','和小猫坐一会-逐帧预览.html','LOCAL_ONLY_DO_NOT_DEPLOY.json')
foreach($f in 'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','NOTICE.txt','LICENSE.txt'){$files+=('工程/desktop/runtime/'+$f)}
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$arc=[IO.Compression.ZipFile]::Open($zipName,[IO.Compression.ZipArchiveMode]::Create,[Text.Encoding]::UTF8)
try {
 foreach($rel in $files){
  $null=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($arc,(Join-Path $root $rel),$rel,[IO.Compression.CompressionLevel]::Optimal)
 }
} finally {$arc.Dispose()}
[IO.Compression.ZipFile]::ExtractToDirectory($zipName,$testFolder,[Text.Encoding]::UTF8)
$entries=foreach($f in $files){
 $src=Get-Item -LiteralPath (Join-Path $root $f)
 $target=Get-Item -LiteralPath (Join-Path $testFolder $f)
 $sha=(Get-FileHash -LiteralPath $src.FullName -Algorithm SHA256).Hash
 if($sha -ne (Get-FileHash -LiteralPath $target.FullName -Algorithm SHA256).Hash){throw ('Hash mismatch '+$f)}
 [PSCustomObject]@{file=$f;bytes=$src.Length;sha256=$sha}
}
if((Get-ChildItem -LiteralPath $testFolder -Recurse -File).Count -ne $files.Count){throw 'Unexpected file'}
$report=Join-Path $project 'verification/local-20261218/zip.json'
[PSCustomObject]@{file=[IO.Path]::GetFileName($zipName);sha256=(Get-FileHash -LiteralPath $zipName).Hash;bytes=(Get-Item -LiteralPath $zipName).Length;verified=$files.Count;files=$entries} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $report -Encoding UTF8
Write-Output "Verified $($files.Count) files in $zipName"

