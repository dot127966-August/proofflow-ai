Add-Type -AssemblyName System.Speech

$scriptText = @"
This is ProofFlow AI, our Agentic Web submission for Sui Overflow 2026.

This is not a chatbot demo.
It is a visible control room for a verifiable agent mission.

We launch DeepBook Arb Scout and run the mission.
The app moves through intake, research, strategy, and execution,
then seals the proof bundle to Walrus testnet.

The proof bundle shows the task hash, route hash, Walrus CID,
verifier signature, and settlement hash.
Those values come from a real proof run, not mock data.

The network panel shows the Walrus blob id, readback status,
and the latest Sui checkpoint.

The execution panel shows a real canary transaction on Sui testnet,
including a live digest and checkpoint.

The anchor panel shows a second real Sui testnet transaction
that records the proof summary onchain.

Finally, Verify Execution replays the check by re-reading Walrus
and checking Sui again in front of the judges.

ProofFlow AI makes AI execution replayable, auditable, and trustworthy.
"@

$artifactsDir = Join-Path $PSScriptRoot "..\\artifacts"
$output = Join-Path $artifactsDir "demo-narration-minute-current.wav"

New-Item -ItemType Directory -Force -Path $artifactsDir | Out-Null

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice = $synth.GetInstalledVoices() |
  Where-Object { $_.VoiceInfo.Name -eq "Microsoft Zira Desktop" } |
  Select-Object -First 1

if ($voice) {
  $synth.SelectVoice($voice.VoiceInfo.Name)
}

$synth.Rate = 0
$synth.Volume = 100
$synth.SetOutputToWaveFile($output)
$synth.Speak($scriptText)
$synth.Dispose()

Write-Output $output
