# ProofFlow AI

ProofFlow AI is a verifiable AI agent execution layer on Sui. It stores proof
bundles on Walrus, reads live Sui testnet state, emits a conservative real Sui
canary execution transaction, anchors proof summaries onchain, and gives judges
a replayable verification flow instead of a trust-me chatbot demo.

This repository is positioned for the `Agentic Web` primary track, with
`Walrus`, `Sui`, and `DeepBook` as ecosystem integrations.

## What the demo shows

ProofFlow AI turns an agent mission into evidence.

The current build shows:

- a scenario-driven multi-agent workflow
- a real Walrus testnet proof upload
- Walrus aggregator readback verification
- live Sui testnet chain and object reads
- a real Sui canary execution transaction
- a real Sui proof-anchor transaction
- a replay-oriented verification step for judges
- live DeepBook market context for the `SUI_DBUSDC` testnet scenario

## Why it matters

Most AI agent demos stop at a chat response or an unverified tool log.
ProofFlow AI focuses on the trust layer: making actions inspectable,
replayable, and auditable.

Instead of asking users to believe an output, the app gives them:

- hashes
- timeline records
- Walrus storage references
- live Sui checkpoints
- real execution and anchor transaction digests

## What is real today

- Walrus proof upload is live on testnet
- Walrus readback verification is live
- Sui network snapshot reads are live
- Sui object re-checks are live
- canary execution can emit a real Sui testnet transaction
- proof anchor can emit a real Sui testnet transaction
- the proof-anchor Move package is already published on Sui testnet
- DeepBook market snapshot reads are live

## Honest disclosure

This repository should be described honestly as a hybrid live prototype.

- DeepBook is currently used as live market context, not default live order execution
- end-user wallet approval flow is not yet complete
- the canary execution path is intentionally conservative and should not be framed as full autonomous trading
- the current public deployment is configured for live anchor transactions, but any new deployment must carry the same signer environment variables
- the current arb scenario uses `SUI_DBUSDC`, so the quote asset is `DBUSDC`, not Circle faucet `USDC`

## Primary track and integrations

- Primary track: `Agentic Web`
- Proof storage: `Walrus`
- Onchain verification and execution: `Sui`
- Live market context: `DeepBook`

## Demo flow

1. Choose a scenario.
2. Run the mission.
3. Watch the mission seal into a Walrus-backed proof bundle.
4. Inspect live Sui execution and anchor results.
5. Click `Verify execution` to replay the proof check.

## Run locally

```bash
npm install
npm run dev
```

Optional environment setup:

```bash
copy .env.example .env.local
```

Then fill in the values you want in `.env.local`.

## Environment variables

- `SUI_RPC_URL`
- `WALRUS_PUBLISHER_URL`
- `WALRUS_AGGREGATOR_URL`
- `WALRUS_STORAGE_EPOCHS`
- `WALRUS_READBACK_RETRIES`
- `WALRUS_READBACK_DELAY_MS`
- `PROOFFLOW_ANCHOR_PACKAGE_ID`
- `PROOFFLOW_TESTNET_PRIVATE_KEY`
- `PROOFFLOW_EXECUTION_PRIVATE_KEY`
- `PROOFFLOW_EXECUTION_RECIPIENT`
- `PROOFFLOW_EXECUTION_AMOUNT_MIST`

If the execution and anchor signer values are empty, those live transaction
paths stay disabled while the rest of the demo still works.

## Submission assets

- Final upload video: [artifacts/proofflow-demo-submission.mp4](artifacts/proofflow-demo-submission.mp4)
- Video upload copy: [docs/video-upload-copy.md](docs/video-upload-copy.md)
- Submission copy: [docs/submission-copy.md](docs/submission-copy.md)
- Demo script: [docs/demo-script.md](docs/demo-script.md)

## Supporting docs

- Architecture: [docs/architecture.md](docs/architecture.md)
- Build disclosure: [docs/build-disclosure.md](docs/build-disclosure.md)
- Submission checklist: [docs/submission-checklist.md](docs/submission-checklist.md)
- Sui anchor deployment: [docs/sui-anchor-deployment.md](docs/sui-anchor-deployment.md)
- Testnet funding guide: [docs/testnet-funding-guide.md](docs/testnet-funding-guide.md)

## DeepBook and Circle faucet note

Circle faucet can provide `USDC` on Sui testnet for wallet setup:

- https://faucet.circle.com/

But the current live arb scenario reads the `SUI_DBUSDC` pool on DeepBook
testnet, so `USDC` and `DBUSDC` should not be conflated in submission claims.
