$ErrorActionPreference='Stop'
$project=(Get-Item -LiteralPath (Join-Path $PSScriptRoot '..')).FullName
if((Get-Content -Raw -LiteralPath (Join-Path $project '../LOCAL_ONLY_DO_NOT_DEPLOY.json') -Encoding utf8 | ConvertFrom-Json).publish_allowed -ne $false){throw 'Only for local preview'}
$build=Join-Path $project 'verification/waterlife/wallpaper-build'
$dest=Join-Path $project 'dist/downloads'
foreach($item in $dest,(Join-Path $build '资源/runtime')){New-Item -ItemType Directory -Force -Path $item | Out-Null}
foreach($script in 'build-desktop.mjs','build-offline.mjs'){
 & node (Join-Path $PSScriptRoot $script) --wallpaper
 if($LASTEXITCODE -ne 0){throw "Failed to build $script"}
}
$files=@('启动余晖壁纸.exe','资源/余晖-动态壁纸.html','使用说明.txt')
$tracks=@('scene-song.m4a','scene-spring.m4a','scene-summer.m4a','scene-winter.m4a','season-journey.mp3')
New-Item -ItemType Directory -Path (Join-Path $build '资源/assets') -Force|Out-Null
foreach($name in $tracks){
 $rel='资源/assets/'+$name
 Copy-Item -LiteralPath (Join-Path $project "dist/assets/$name") -Destination (Join-Path $build $rel) -Force
 $files+=$rel
}
foreach($f in 'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','NOTICE.txt','LICENSE.txt'){
 $rel='资源/runtime/'+$f
 Copy-Item -LiteralPath (Join-Path $project ('desktop/runtime/'+$f)) -Destination (Join-Path $build $rel) -Force
 $files+=$rel
}
@'
余晖 · 四季漫步
Windows 10 / 11 64 位动态壁纸

1. 请先把整个 ZIP 解压到一个固定文件夹，保留其中的「资源」目录。
2. 双击「启动余晖壁纸.exe」，风景会显示在桌面图标后面。
3. 双击任务栏通知区的余晖图标，或再打开一次同一个 EXE，可回到普通窗口。
4. 在普通窗口中可切换四季、人物、音乐与展示方式。点右上角「更多」里的桌面图标即可重新铺到桌面。
5. 右键通知区图标选择退出。退出后原来的系统壁纸仍会保留。

此版本在本机运行，无需登录，不自动设置开机启动。需要 Microsoft Edge WebView2 运行时。
未做代码签名。若系统限制运行，也可直接双击「资源」里的 HTML 在浏览器观看。
'@ | Set-Content -Encoding utf8BOM -LiteralPath (Join-Path $build '使用说明.txt')
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=Join-Path $dest 'afterglow-wallpaper-x64.zip'
$tmp=Join-Path $build ('package-'+[guid]::NewGuid().ToString('N')+'.zip')
$zip=[IO.Compression.ZipFile]::Open($tmp,[IO.Compression.ZipArchiveMode]::Create,[Text.Encoding]::UTF8)
try{
 foreach($rel in $files){
  $method=if($rel.StartsWith("资源/assets/")){[IO.Compression.CompressionLevel]::NoCompression}else{[IO.Compression.CompressionLevel]::Optimal}
  $null=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $build $rel),$rel,$method)
 }
}finally{$zip.Dispose()}
$test=[IO.Compression.ZipFile]::OpenRead($tmp)
try{
 if($test.Entries.Count -ne $files.Count){throw 'Archive incomplete'}
 foreach($file in $test.Entries){
  $data=$file.Open()
  try{$actual=(Get-FileHash -InputStream $data -Algorithm SHA256).Hash}finally{$data.Dispose()}
  $source=(Get-FileHash -LiteralPath (Join-Path $build $file.FullName) -Algorithm SHA256).Hash
  if($actual -ne $source){throw ('Wallpaper mismatch '+$file.FullName)}
 }
}finally{$test.Dispose()}
[IO.File]::Move($tmp,$archive,$true)
Get-Item -LiteralPath $archive | Select-Object Name,Length
& node (Join-Path $PSScriptRoot 'build-offline.mjs')
if($LASTEXITCODE -ne 0){throw 'Failed to embed wallpaper archive'}

