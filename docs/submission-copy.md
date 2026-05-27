# Submission Copy

## Project title

ProofFlow AI

## Primary track

Agentic Web

## One-line pitch

ProofFlow AI is a verifiable execution layer for AI agents on Sui, combining
Walrus-backed proof storage with replayable execution records and live onchain
context.

## Short description

ProofFlow AI turns AI agent behavior into evidence. Instead of asking judges to
trust a chatbot output, the system records the mission timeline, seals the proof
bundle to Walrus, rechecks the output against live Sui testnet state, and
surfaces the full execution trail in a replayable interface.

This project is submitted to the Agentic Web track. Walrus is used as the proof
storage layer, and DeepBook is integrated as live market context for the trading
scenario.

## Full project description

AI agents are getting more capable, but they are still hard to trust when they
take actions on behalf of users. Most agent demos stop at a chat interface or a
tool call log. ProofFlow AI focuses on the missing layer: verifiable execution.

In ProofFlow AI, a user request becomes a structured mission. The system shows
how research, strategy, execution, storage, and verification fit together in a
single flow. Each mission produces a proof bundle that includes the scenario,
prompt, mission timeline, hashes, verifier signature, and network-linked
references. That bundle is uploaded to Walrus testnet and can be read back from
the aggregator for verification.

The demo also reads live Sui testnet data, including chain identifier, latest
checkpoint, epoch information, reference gas price, and object state. Judges can
trigger a second-pass verification to re-read the Walrus blob and re-check the
associated Sui blob object state live during the demo.

To move beyond a mock-only execution story, the current build supports a real
canary execution path on Sui testnet. When configured with a testnet signer, the
app emits a small real SUI transfer as a conservative execution proof. The repo
also includes a real proof-anchor path that submits a proof summary to Sui
testnet through a minimal Move package that has already been published on
testnet. DeepBook is currently integrated as live market and pool context, which
grounds the trading scenario in real onchain data even though full DeepBook
order execution is not yet the default path.

For accuracy, the current arb scenario should be described as a `SUI/DBUSDC`
context on DeepBook testnet. Circle faucet can provide `USDC` on Sui testnet
for wallet setup, but that asset is not the same as the current `DBUSDC`
settlement side used in the live market snapshot path.

The key idea is simple: AI actions should be inspectable, replayable, and
auditable. ProofFlow AI is built around that idea from the start.

## Problem statement

Current AI agent systems have four major trust gaps:

- Users cannot easily verify whether an agent acted correctly.
- Multi-step agent workflows are hard to audit after the fact.
- Offchain outputs are easy to lose, tamper with, or overclaim.
- Demos often claim automation without a trustworthy execution record.

ProofFlow AI addresses these gaps by treating every mission as a proof-producing
workflow rather than a one-shot assistant response.

## Why it matters

- It upgrades AI demos from "look what the model said" to "here is what the
  system did, stored, and verified."
- It makes Walrus central to the product instead of a side attachment.
- It creates a credible path from agent UX to onchain accountability.
- It gives judges a live verification moment instead of a static claim.

## Key features

- Multi-agent mission flow for research, strategy, execution, and verification
- Proof bundle generation with hashes and verifier signature
- Live Walrus testnet upload and aggregator readback verification
- Live Sui testnet state reads and object re-checks
- Real Sui testnet canary execution for a conservative transaction trail
- Real Sui proof anchor path backed by a published minimal Move package
- DeepBook testnet market snapshot integration for live execution context
- Replay-oriented dashboard designed for a hackathon demo
- Circle faucet compatibility note for future `USDC` wallet setup

## Tech stack

- Next.js
- React
- TypeScript
- Sui testnet JSON-RPC
- Walrus testnet publisher and aggregator APIs
- DeepBook testnet SDK integration
- Optional Sui Move proof anchor

## What is real today

- Walrus proof upload is live on testnet
- Walrus aggregator readback verification is live
- Sui testnet snapshot reads are live
- Sui blob object re-check is live
- Canary execution can emit a real Sui testnet transaction when signer
  environment variables are configured
- Proof anchor can emit a real Sui testnet transaction when signer environment
  variables are configured
- The proof-anchor Move package is already published on Sui testnet
- DeepBook live market snapshot reads are live
- The current live arb quote asset is `DBUSDC`, not Circle faucet `USDC`

## Honest disclosure

The current version should be described honestly as a hybrid live prototype.

- DeepBook order execution is not yet the default live execution path
- End-user wallet approval flow is not yet complete
- The current public deployment is configured for live anchor transactions, but
  any fresh deployment must carry the same signer environment variables
- The canary execution path is intentionally conservative and should not be
  described as full autonomous trading
- Circle faucet `USDC` should not be presented as the active DeepBook testnet
  settlement asset in the current build

## Why this fits Agentic Web

ProofFlow AI is fundamentally an Agentic Web project because the core problem is
not storage alone or trading alone. The core problem is making AI agents
trustworthy when they take actions. Walrus and DeepBook are important ecosystem
integrations, but the main product thesis is a verifiable execution layer for AI
agents.

## Ecosystem integrations

- Walrus: immutable proof storage and replayable evidence bundles
- DeepBook: live pool and market context for execution-oriented scenarios
- Sui: chain state verification, real canary execution, and real proof anchoring

## Judge-facing highlights

- This is not a generic chatbot demo.
- The product has a visible verification climax built into the UI.
- Walrus is part of the core workflow, not a side feature.
- The build already touches real Sui and Walrus testnet infrastructure.
- The submission is explicit about what is live and what is still staged.

## Video alignment note

The current final demo video should match the following claims exactly:

- the mission writes a real proof bundle to Walrus testnet
- the mission shows a real Sui canary execution transaction
- the mission shows a real Sui proof-anchor transaction
- `Verify execution` performs a live replay check against Walrus and Sui
- DeepBook is shown as live market context, not as default live order execution

## Short demo narration

ProofFlow AI is our Agentic Web submission for Sui Overflow 2026.

The core idea is that AI agents should not only act, they should act in a way
that can be verified. In this demo, a mission flows through research, strategy,
execution, storage, and verification. The resulting proof bundle is uploaded to
Walrus testnet, linked to live Sui testnet state, and presented in a replayable
interface.

Instead of asking users to trust the output, ProofFlow AI gives them evidence:
hashes, timeline records, storage references, and live verification steps. That
is the value of the project. It turns AI behavior into something inspectable and
auditable.

## Very short form for submission cards

ProofFlow AI is a verifiable AI agent execution layer on Sui. It stores proof
bundles on Walrus, reads live Sui testnet state, and gives judges a replayable
verification flow instead of a trust-me chatbot demo.
