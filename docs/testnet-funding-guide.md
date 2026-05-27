# Testnet Funding Guide

This guide explains how to prepare demo funds for the current ProofFlow AI
build without overstating what is already live.

## 1. Sui testnet gas

The current repository already needs testnet `SUI` for:

- optional canary execution
- optional proof anchor transaction
- any future testnet wallet-based demo flow

You should fund the signer wallet that will be used for:

- `PROOFFLOW_EXECUTION_PRIVATE_KEY`
- `PROOFFLOW_TESTNET_PRIVATE_KEY`

## 2. Circle faucet USDC

Circle faucet:

- URL: `https://faucet.circle.com/`
- network: `Sui Testnet`
- current faucet rule observed on May 26, 2026: `20 USDC` per address every `2 hours`

This is useful for:

- preparing a demo wallet with recognizable stablecoin funds
- future wallet UX demos
- future migration to a matching `USDC` trading route

## 3. Important asset distinction

The current arb scenario in this repository reads the live DeepBook testnet
pool:

- `SUI_DBUSDC`

That means:

- base asset: `SUI`
- quote asset: `DBUSDC`

Circle faucet issues:

- `USDC`

These are not the same asset in the current DeepBook integration.

## 4. What is live today

Live today:

- Sui testnet chain reads
- Walrus testnet uploads
- Walrus readback verification
- optional Sui canary execution
- optional Sui proof anchor
- DeepBook testnet market snapshot reads

Not live yet:

- DeepBook order execution as the default path
- Circle faucet `USDC` routed into a matching DeepBook `USDC` settlement flow
- end-user wallet approval flow in the production-style UX

## 5. Safe demo wording

Use wording like:

- "We use Circle faucet to prepare Sui testnet USDC for wallet-based demos."
- "Our current DeepBook testnet market context is the live `SUI_DBUSDC` pool."
- "USDC funding and DBUSDC market settlement are separate in the current build."

Avoid wording like:

- "Circle faucet USDC is already the asset used in our current DeepBook testnet execution path."

## 6. Best next upgrade

The best next technical upgrade is one of:

1. Keep the current testnet route and use real Sui canary execution plus proof
   anchoring as the live execution evidence.
2. Research and switch to a real `USDC`-quoted pool on the network where you
   want the final execution demo to run.
3. Add wallet-level deposit and balance display for Circle faucet `USDC` even
   before full trading execution is complete.

## 7. How to use the new readiness checks

The app now includes:

- dashboard section: `Chain readiness`
- API endpoint: `GET /api/readiness`

These checks tell you whether:

- the execution signer key is valid
- the execution recipient address is valid
- the execution signer has enough `SUI` for the canary transfer
- the anchor signer key is valid
- the anchor package ID exists on Sui testnet
- the anchor signer has enough `SUI` to submit the anchor transaction

Recommended flow:

1. Fill `.env.local` with your testnet values.
2. Start the app.
3. Run one mission.
4. Inspect the `Chain readiness` panel before expecting live transactions.
