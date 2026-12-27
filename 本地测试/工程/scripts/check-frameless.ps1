param([string]$Root)
$ErrorActionPreference='Stop'
if(-not $Root){$Root=(Get-Item -LiteralPath (Join-Path $PSScriptRoot '..\..')).FullName}
$tasks=[ordered]@{
 '一键悬浮窗.exe'='float-direct.log'
 '一键桌面模式.exe'='desktop-direct.log'
 '余晖-无边框本地版.exe'='desktop.log'
}
foreach($name in $tasks.Keys){
 $viewer=Join-Path $Root $name
 if(-not (Test-Path -LiteralPath $viewer)){throw "Missing $viewer"}
 $process=Start-Process -FilePath $viewer -ArgumentList '--self-test' -WindowStyle Hidden -PassThru
 if(-not $process.WaitForExit(40000)){ $process.Kill(); throw 'Native test timed out' }
 $log=Join-Path $Root ('工程\verification\local-20261218\'+$tasks[$name])
 Get-Content -LiteralPath $log -Encoding UTF8
 if($process.ExitCode -ne 0){throw "WebView2 self-test exited with $($process.ExitCode)"}
}