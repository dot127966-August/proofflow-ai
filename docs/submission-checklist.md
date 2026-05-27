# Submission Checklist

- Project work materially completed during the official hackathon build window.
- One primary track selected for final submission.
- Repo is public during judging, or judge-accessible if organizers request access.
- Demo video is 5 minutes or less.
- Project is deployed to Sui testnet or mainnet before shortlisting / Demo Day review.
- At least one teammate is ready to complete KYC for prizes.
- Team is available to attend the virtual Demo Day if shortlisted.
- Package ID is prepared if the project deploys an on-chain package.
- Existing code, templates, or reused components are clearly disclosed.
- No teammate is in an OFAC-sanctioned region.

## Suggested submission story

- Primary track: `Agentic Web`
- Ecosystem integration: `Walrus`
- Optional execution layer: `DeepBook`

## Important rule interpretation

- Choose exactly one primary track.
- Walrus and DeepBook should be described as integrations, not additional primary tracks.
- If the repo stays private, judges may still need temporary access.
- If any part of the work is simulated in the demo, that must be disclosed honestly.
- Do not conflate `USDC` and `DBUSDC` in DeepBook-related claims. If the demo
  reads `SUI_DBUSDC` on testnet, the quote asset is `DBUSDC`, even if the team
  also uses Circle faucet `USDC` elsewhere in the flow.

## Current repo gap after the latest integration pass

- Live Sui testnet reads are present.
- Live Walrus testnet uploads are present.
- Real Sui canary execution is present and can produce a real testnet
  transaction if signer env vars are configured.
- DeepBook live market snapshot reads are present.
- The Sui proof-anchor package is already published on testnet, and the current
  public deployment is configured to emit live anchor transactions.
- DeepBook or other on-chain execution is still simulated and must not be overstated.
- Circle faucet can fund a Sui testnet wallet with `USDC`, but that does not by
  itself enable the current `SUI_DBUSDC` DeepBook demo path.
- A stable public deployment now exists and should be used in all submission materials:
  `https://proofflow-ai-six.vercel.app`
