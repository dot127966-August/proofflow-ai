# Sui Anchor Deployment

This repository now includes a minimal Sui Move package for the optional proof
anchor layer:

- package path: `sui/proof-anchor`
- module: `proof_anchor::proof_anchor`
- entry function:
  `anchor(scenario_id, content_hash, blob_id, blob_object_id, verifier_sig)`

## What it does

The Move package emits a `ProofAnchored` event on Sui testnet. It is intentionally
minimal so the demo can anchor proof summaries on-chain without introducing extra
state-management complexity.

## Current deployed package

The proof-anchor package has already been published on Sui testnet for this
repository.

- package ID:
  `0x7e360706505ef4a35301b50b207937da8dec3810e6e9ccfae5971cc5dc1ec736`
- publish tx digest:
  `AahAiGJe6FsFpErD1P2t1TdWxvgZxEWPNJoUFA1eiaeH`

## Republish steps

1. Install the Sui CLI on a machine where you control a testnet wallet.
2. Request or fund testnet SUI for the deployer address.
3. From the repo root, switch into `sui/proof-anchor`.
4. Build the package:

```bash
sui move build
```

5. Publish to Sui testnet:

```bash
sui client publish --gas-budget 100000000
```

6. Copy the published package ID from the publish output.
7. Export or prepare an `ED25519` private key in `suiprivkey...` format for the
   same wallet or another funded wallet authorized to send the anchor transaction.
8. Create `/.env.local` in the app root and set:

```bash
PROOFFLOW_ANCHOR_PACKAGE_ID=<published_package_id>
PROOFFLOW_TESTNET_PRIVATE_KEY=<suiprivkey...>
```

9. Restart the Next.js app and run a mission again.

## Expected runtime behavior after configuration

- `/api/anchor` will attempt a real Sui testnet transaction calling:
  `<packageId>::proof_anchor::anchor`
- the dashboard will display:
  - `submitted` anchor state
  - sender address
  - transaction digest
  - checkpoint when available

## Safety note

This anchor path is server-signed for demo simplicity. It should be presented as a
testnet demo anchor, not as a final production wallet architecture.
