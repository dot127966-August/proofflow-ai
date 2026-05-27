# Build Disclosure

## Current repository status

This repository currently represents a submission prototype and demo shell.

Implemented now:

- Next.js demo experience
- scenario-driven mission flow
- server-side proof sealing API
- live Sui testnet reads
- live Walrus testnet uploads
- Walrus aggregator readback retry and hash comparison
- optional Sui testnet canary execution
- live DeepBook testnet market snapshot reads
- optional Sui testnet anchor transaction path
- minimal Move package scaffold for a proof anchor event
- published proof-anchor package on Sui testnet
- on-demand replay verification against Walrus and Sui object state
- replay-oriented UI for demo storytelling
- explicit disclosure that the current arb pool is `SUI_DBUSDC`, not Circle
  faucet `USDC`

Not yet implemented in this repository:

- real DeepBook transaction execution
- Circle faucet `USDC` wired into a matching DeepBook `USDC` settlement route
- live LLM orchestration and external tool execution
- production hardening beyond the current public judge-facing deployment

## Why this disclosure matters

Sui Overflow 2026 requires teams to clearly disclose pre-existing work and not
misrepresent simulated or previously completed work as hackathon-complete
 functionality.

## Required before final submission

- Replace simulated execution settlement with actual transaction execution flow
- Decide whether the canary execution is sufficient for submission or whether it
  must be upgraded to a real DeepBook order path before final judging
- Publish or deploy the project in a way that judges can verify
- Include the published proof-anchor package ID in final submission materials
- Update README and demo script so claims match the actual implementation

## Pre-existing work statement

At the moment, this repository should be presented as hackathon-period prototype
work only. If any external templates, boilerplate, or prior components are reused,
they should be disclosed explicitly in the final submission description and demo
video.
