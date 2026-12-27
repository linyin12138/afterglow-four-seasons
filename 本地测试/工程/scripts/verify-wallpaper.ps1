$ErrorActionPreference='Stop'
$project=(Get-Item -LiteralPath (Join-Path $PSScriptRoot '..')).FullName
$path=Join-Path $project 'verification/waterlife'
$zip=Join-Path $path 'download-offline.zip'
if((Get-FileHash -LiteralPath $zip).Hash -ne (Get-FileHash -LiteralPath (Join-Path $project 'dist/downloads/afterglow-wallpaper-x64.zip')).Hash){throw 'Wrong archive'}
$root=Join-Path $path ('verified-'+[guid]::NewGuid().ToString('N').Substring(0,8))
[IO.Compression.ZipFile]::ExtractToDirectory($zip,$root,[Text.Encoding]::UTF8)
if((Get-ChildItem -LiteralPath $root -Recurse -File).Count -ne 13){throw 'Unexpected zip entry'}
foreach($n in 'scene-song.m4a','scene-spring.m4a','scene-summer.m4a','scene-winter.m4a','season-journey.mp3'){
 if((Get-FileHash -LiteralPath (Join-Path $root "资源/assets/$n")).Hash -ne (Get-FileHash -LiteralPath (Join-Path $project "dist/assets/$n")).Hash){throw "Recording mismatch $n"}
}
$exe=Join-Path $root '启动余晖壁纸.exe'
if((Get-FileHash -LiteralPath $exe).Hash -ne (Get-FileHash -LiteralPath (Join-Path $path 'wallpaper-build/启动余晖壁纸.exe')).Hash){throw 'Executable mismatch'}
$p=Start-Process -FilePath $exe -WindowStyle Hidden -ArgumentList '--self-test' -PassThru
if(-not $p.WaitForExit(48000)){$p.Kill();throw 'Wallpaper test did not finish'}
$log=Join-Path $root '验证/desktop-direct.log'
Get-Content -LiteralPath $log -Encoding utf8
Copy-Item -LiteralPath $log -Destination (Join-Path $path 'wallpaper-native.log') -Force
if($p.ExitCode -ne 0){throw "Native test failed $($p.ExitCode)"}

