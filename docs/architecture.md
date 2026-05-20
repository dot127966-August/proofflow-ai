# Architecture

```mermaid
flowchart LR
  U[User Prompt] --> O[Orchestrator]
  O --> R[Research Agent]
  O --> S[Strategy Agent]
  O --> E[Execution Agent]
  R --> P[Proof Bundle]
  S --> P
  E --> P
  P --> W[Walrus Storage]
  P --> V[Verifier]
  E --> D[DeepBook / Settlement Path]
  V --> UI[Replayable UI]
  W --> UI
```

## Core idea

- The UI is the product.
- The proof bundle is the moat.
- Walrus stores the evidence, hashes, and replay data.
- DeepBook is the optional high-energy execution path.

