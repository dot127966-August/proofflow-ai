$artifactsDir = Join-Path $PSScriptRoot "..\\artifacts"
$rawVideoPath = Join-Path $artifactsDir "minute-demo-raw.webm"
$wavPath = Join-Path $artifactsDir "demo-narration-minute-current.wav"
$finalVideoPath = Join-Path $artifactsDir "proofflow-demo-minute.mp4"
$uploadVideoPath = Join-Path $artifactsDir "proofflow-demo-minute-720p.mp4"
$ffmpegPath = Join-Path $env:LOCALAPPDATA "Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.1.1-full_build\\bin\\ffmpeg.exe"
$nodeScript = Join-Path $PSScriptRoot "record-minute-demo.mjs"
$voiceScript = Join-Path $PSScriptRoot "demo-narration-minute.ps1"

if (-not (Test-Path $ffmpegPath)) {
  throw "Working ffmpeg binary not found."
}

New-Item -ItemType Directory -Force -Path $artifactsDir | Out-Null

powershell.exe -ExecutionPolicy Bypass -File $voiceScript | Out-Null

node $nodeScript

if (-not (Test-Path $rawVideoPath)) {
  throw "Raw browser recording was not generated."
}

$muxArgs = @(
  "-y",
  "-i", $rawVideoPath,
  "-i", $wavPath,
  "-c:v", "libx264",
  "-preset", "medium",
  "-crf", "22",
  "-pix_fmt", "yuv420p",
  "-c:a", "aac",
  "-b:a", "160k",
  "-shortest",
  "-movflags", "+faststart",
  $finalVideoPath
)

& $ffmpegPath @muxArgs | Out-Null

$uploadArgs = @(
  "-y",
  "-i", $finalVideoPath,
  "-vf", "scale=1280:720",
  "-c:v", "libx264",
  "-preset", "medium",
  "-crf", "27",
  "-c:a", "aac",
  "-b:a", "96k",
  "-movflags", "+faststart",
  $uploadVideoPath
)

& $ffmpegPath @uploadArgs | Out-Null

Get-ChildItem -LiteralPath $artifactsDir | Where-Object { $_.Name -like "proofflow-demo-minute*" -or $_.Name -like "demo-narration-minute*" } | Select-Object Name,Length,LastWriteTime
