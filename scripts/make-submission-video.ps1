$artifactsDir = Join-Path $PSScriptRoot "..\\artifacts"
$sourceVideoPath = Join-Path $artifactsDir "proofflow-demo-minute.mp4"
$submissionVideoPath = Join-Path $artifactsDir "proofflow-demo-submission.mp4"
$ffmpegPath = Join-Path $env:LOCALAPPDATA "Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.1.1-full_build\\bin\\ffmpeg.exe"

if (-not (Test-Path $ffmpegPath)) {
  throw "Working ffmpeg binary not found."
}

if (-not (Test-Path $sourceVideoPath)) {
  throw "Source minute demo video not found."
}

$args = @(
  "-y",
  "-i", $sourceVideoPath,
  "-vf", "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2",
  "-r", "24",
  "-c:v", "libx264",
  "-preset", "slow",
  "-profile:v", "high",
  "-level", "4.0",
  "-pix_fmt", "yuv420p",
  "-crf", "28",
  "-maxrate", "1800k",
  "-bufsize", "3600k",
  "-c:a", "aac",
  "-b:a", "96k",
  "-movflags", "+faststart",
  $submissionVideoPath
)

& $ffmpegPath @args | Out-Null

Get-Item -LiteralPath $submissionVideoPath | Select-Object Name,Length,LastWriteTime
