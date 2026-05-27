# Publish And Video

## Public access status

Stable public demo URL:

- [ProofFlow AI public deployment](https://proofflow-ai-six.vercel.app)

This is the current judge-facing deployment on Vercel. It is the correct link
to use in the submission form and demo materials.

## Public deployment behavior

The current public deployment is configured with the required Walrus and Sui
testnet environment variables. In the latest verified public run, it was able
to:

- load readiness successfully
- write a real proof bundle to Walrus testnet
- submit a real Sui canary execution transaction
- submit a real Sui proof-anchor transaction

Do not use older long-form Vercel deployment URLs as the primary public link,
because some of them may be protected or may point at an outdated build.

## Current final video

The current recommended upload file is:

- `artifacts/proofflow-demo-submission.mp4`

This is the cleaned final submission export: `720p`, `H.264`, `AAC`, and
browser-upload friendly.

## One-command video packaging

If `ffmpeg` is available and working, run:

```bash
powershell -ExecutionPolicy Bypass -File scripts/make-minute-demo.ps1
```

Expected output:

- `artifacts/proofflow-demo-minute.mp4`
- `artifacts/proofflow-demo-minute-720p.mp4`

Then create the upload-ready final file with:

```bash
powershell -ExecutionPolicy Bypass -File scripts/make-submission-video.ps1
```

Expected output:

- `artifacts/proofflow-demo-submission.mp4`

## Current video target

The current recommended format is a concise 60-second judge-facing walkthrough
that shows:

- mission launch
- Walrus proof bundle
- live Sui execution result
- live Sui anchor result
- replay verification

## Recording note

Record against the stable Vercel URL above, not an old tunnel or protected
preview deployment. If the network is slow, regenerate the clip instead of
submitting a run that hides the execution or anchor panels.
