# Final Submission Checklist

Use this as the direct copy source for the hackathon submission form.

## Final links

- GitHub repo:
  `https://github.com/dot127966-August/proofflow-ai`
- Final video file:
  `artifacts/proofflow-demo-submission.mp4`
- Public deployment URL:
  `https://proofflow-ai-six.vercel.app`

## Primary track

`Agentic Web`

## Project title

`ProofFlow AI`

## One-line pitch

ProofFlow AI is a verifiable execution layer for AI agents on Sui, combining
Walrus-backed proof storage with replayable execution records and live onchain
context.

## Short description

ProofFlow AI turns AI agent behavior into evidence. Instead of asking judges to
trust a chatbot output, the system records the mission timeline, seals the proof
bundle to Walrus, rechecks the output against live Sui testnet state, and
surfaces the full execution trail in a replayable interface.

## Recommended full description

ProofFlow AI is our Agentic Web submission for Sui Overflow 2026. It focuses on
the missing trust layer for AI agents: verifiable execution.

In the demo, a mission flows through research, strategy, execution, storage,
and verification. The resulting proof bundle is uploaded to Walrus testnet,
linked to live Sui testnet state, and surfaced in a replayable interface.

The current build performs a real Walrus upload, reads live Sui testnet state,
can emit a small real Sui canary execution transaction, and can submit a real
Sui proof-anchor transaction through a published Move package on testnet. Judges
can then trigger a second-pass replay check that re-reads Walrus and re-checks
Sui live.

DeepBook is used as live market context for the `SUI_DBUSDC` testnet scenario.
It should not be described as full default live order execution in the current
build.

## Ecosystem integrations

- Walrus
- Sui
- DeepBook

## Honest disclosure

- Walrus proof upload is live on testnet.
- Sui chain and object verification reads are live on testnet.
- The canary execution path is real but intentionally conservative.
- The proof-anchor transaction path is real and uses a published testnet Move package.
- DeepBook is currently live market context, not default live order execution.
- The current arb scenario uses `SUI_DBUSDC`, so the quote asset is `DBUSDC`, not Circle faucet `USDC`.

## Video upload copy

### Title

ProofFlow AI | Agentic Web Demo on Sui

### Description

ProofFlow AI is our Agentic Web submission for Sui Overflow 2026. The demo
shows a verifiable AI agent workflow that writes a real proof bundle to Walrus
testnet, reads live Sui testnet state, emits a conservative real Sui canary
execution transaction, and submits a real Sui proof-anchor transaction. The
final replay step re-reads Walrus and re-checks Sui so judges can verify the
result live instead of trusting a chatbot output.

DeepBook is used here as live market context for the `SUI_DBUSDC` testnet
scenario. It should not be interpreted as default live order execution in the
current build.

## Final manual checks before submit

- Confirm the GitHub repo is public.
- Upload `artifacts/proofflow-demo-submission.mp4`.
- Paste the real public deployment URL.
- Verify the public deployment loads and can run one mission.
- Confirm at least one teammate is ready for KYC if needed.
