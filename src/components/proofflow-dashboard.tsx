"use client";

import { useEffect, useRef, useState, useTransition } from "react";

type ScenarioId = "arb-scout" | "audit-trail" | "grant-triage";
type MissionPhase = "idle" | "running" | "sealed" | "verified";
type TimelineStatus = "pending" | "active" | "done";

type Scenario = {
  id: ScenarioId;
  name: string;
  primaryTrack: string;
  integrations: string;
  prompt: string;
  outcome: string;
  badge: string;
  details: Record<string, string>;
  chips: string[];
};

type TimelineItem = {
  title: string;
  detail: string;
  channel: string;
  status: TimelineStatus;
  proof: string;
};

type ProofBundle = {
  taskHash: string;
  routeHash: string;
  walrusCid: string;
  verifierSig: string;
  settlementHash: string;
};

type WalrusResult = {
  publisherUrl: string;
  aggregatorUrl: string;
  blobId: string;
  blobObjectId: string | null;
  storageObjectId: string | null;
  registeredEpoch: number | null;
  certifiedEpoch: number | null;
  storageStartEpoch: number | null;
  storageEndEpoch: number | null;
  storageCost: number | null;
  responseKind: "newlyCreated" | "alreadyCertified";
  uploadVerified: boolean;
  readbackStatus: number | null;
  readbackPath: "blobId" | "objectId" | null;
  readbackHash: string | null;
  contentHash: string;
};

type SuiSnapshot = {
  rpcUrl: string;
  chainIdentifier: string;
  latestCheckpoint: string;
  epoch: string;
  protocolVersion: string;
  referenceGasPrice: string;
  epochStartTimestampMs: string;
  epochDurationMs: string;
  validatorCount: number;
  sampleValidator: string;
};

type DeepBookSnapshot = {
  network: "testnet";
  poolKey: string;
  poolId: string;
  baseCoin: string;
  quoteCoin: string;
  midPrice: number | null;
  tickSize: number | null;
  lotSize: number | null;
  minSize: number | null;
  takerFee: number | null;
  makerFee: number | null;
  baseVaultBalance: number | null;
  quoteVaultBalance: number | null;
  deepVaultBalance: number | null;
  fetchedAt: string;
  status: "live" | "failed";
  error: string | null;
};

type ExecutionResult =
  | {
      status: "disabled";
      reason: string;
      sender: string | null;
      recipient: string | null;
      amountMist: number | null;
    }
  | {
      status: "submitted";
      sender: string;
      recipient: string;
      amountMist: number;
      digest: string;
      checkpoint: string | null;
      executedAt: string;
    }
  | {
      status: "failed";
      sender: string | null;
      recipient: string | null;
      amountMist: number | null;
      reason: string;
    };

type AnchorResult =
  | {
      status: "disabled";
      reason: string;
      packageId: string | null;
      sender: string | null;
    }
  | {
      status: "submitted";
      packageId: string;
      sender: string;
      digest: string;
      checkpoint: string | null;
      objectChangesCount: number;
    }
  | {
      status: "failed";
      packageId: string | null;
      sender: string | null;
      reason: string;
    };

type ReadinessSnapshot = {
  checkedAt: string;
  rpcUrl: string;
  execution: {
    wallet: {
      configured: boolean;
      address: string | null;
      state: "ready" | "warning" | "blocked";
      detail: string;
    };
    recipient: {
      configured: boolean;
      address: string | null;
      valid: boolean;
      state: "ready" | "warning" | "blocked";
      detail: string;
    };
    balance: {
      address: string | null;
      totalMist: string | null;
      totalSui: string | null;
      state: "ready" | "warning" | "blocked";
      detail: string;
    };
    amountMist: number;
    amountSui: string;
    state: "ready" | "warning" | "blocked";
    items: Array<{
      label: string;
      state: "ready" | "warning" | "blocked";
      detail: string;
    }>;
  };
  anchor: {
    wallet: {
      configured: boolean;
      address: string | null;
      state: "ready" | "warning" | "blocked";
      detail: string;
    };
    package: {
      configured: boolean;
      packageId: string | null;
      found: boolean;
      objectType: string | null;
      state: "ready" | "warning" | "blocked";
      detail: string;
    };
    balance: {
      address: string | null;
      totalMist: string | null;
      totalSui: string | null;
      state: "ready" | "warning" | "blocked";
      detail: string;
    };
    state: "ready" | "warning" | "blocked";
    items: Array<{
      label: string;
      state: "ready" | "warning" | "blocked";
      detail: string;
    }>;
  };
};

type ProofApiResponse = {
  phase: "sealed" | "verified";
  bundle: ProofBundle;
  walrus: WalrusResult;
  sui: SuiSnapshot;
  deepBook: DeepBookSnapshot;
  readiness: ReadinessSnapshot;
  proofPayload: {
    sealedAt: string;
    missionStartedAt: string;
  };
};

type ExecutionApiResponse = {
  readiness: ReadinessSnapshot;
  sui: SuiSnapshot;
  execution: ExecutionResult;
  checkedAt: string;
};

type AnchorApiResponse = {
  readiness: ReadinessSnapshot;
  sui: SuiSnapshot;
  anchor: AnchorResult;
  checkedAt: string;
};

type LiveSnapshot = {
  walrus: WalrusResult | null;
  sui: SuiSnapshot | null;
  deepBook: DeepBookSnapshot | null;
  execution: ExecutionResult | null;
  anchor: AnchorResult | null;
  readiness: ReadinessSnapshot | null;
  sealedAt: string | null;
  readinessCheckedAt: string | null;
};

type SuiObjectSnapshot = {
  rpcUrl: string;
  objectId: string;
  found: boolean;
  objectType: string | null;
  objectDigest: string | null;
  version: string | null;
  previousTransaction: string | null;
  registeredEpoch: number | null;
  certifiedEpoch: number | null;
};

type VerificationSnapshot = {
  verified: boolean;
  checkedAt: string;
  walrusReadback: {
    aggregatorUrl: string;
    readbackStatus: number | null;
    readbackPath: "blobId" | "objectId" | null;
    readbackHash: string | null;
    uploadVerified: boolean;
  };
  sui: SuiSnapshot;
  suiObject: SuiObjectSnapshot | null;
};

const STEP_ORDER = [
  { key: "intake", title: "Intake", channel: "Policy Engine" },
  { key: "research", title: "Research", channel: "Research Agent" },
  { key: "strategy", title: "Strategy", channel: "Strategy Agent" },
  { key: "execution", title: "Execution", channel: "Execution Agent" },
  { key: "walrus", title: "Walrus Seal", channel: "Walrus" },
  { key: "verify", title: "Verification", channel: "Verifier" },
] as const;

const SCENARIOS: Record<ScenarioId, Scenario> = {
  "arb-scout": {
    id: "arb-scout",
    name: "DeepBook Arb Scout",
    primaryTrack: "Agentic Web",
    integrations: "Walrus, DeepBook",
    prompt: "Find a low-risk SUI/DBUSDC spread on DeepBook testnet and prepare the smallest safe route.",
    outcome: "A signed trade plan with a replayable execution trace.",
    badge: "Best demo impact",
    details: {
      intake: "Normalize the request and lock the risk envelope.",
      research: "Scan liquidity, spread, and recent market context.",
      strategy: "Choose a conservative route with fallback exits.",
      execution: "Prepare a DeepBook route and simulate settlement.",
      walrus: "Persist evidence, hashes, and snapshots in Walrus.",
      verify: "Recompute the trace and compare the output to the request.",
    },
    chips: ["DeFi", "Execution", "Proof"],
  },
  "audit-trail": {
    id: "audit-trail",
    name: "Audit Trail",
    primaryTrack: "Agentic Web",
    integrations: "Walrus",
    prompt: "Verify an agent action log and publish a tamper-proof evidence bundle.",
    outcome: "Signed verdict, immutable audit pack, and reviewer-ready summary.",
    badge: "Strong Walrus story",
    details: {
      intake: "Check whether the request fits the policy and approval scope.",
      research: "Collect citations, references, and source artifacts.",
      strategy: "Produce a decision tree and a confidence report.",
      execution: "Emit a signed remediation plan instead of a transfer.",
      walrus: "Store the evidence bundle and reference digest on Walrus.",
      verify: "Validate the bundle, the signatures, and the final recommendation.",
    },
    chips: ["Compliance", "Memory", "Audit"],
  },
  "grant-triage": {
    id: "grant-triage",
    name: "Grant Triage",
    primaryTrack: "Agentic Web",
    integrations: "Walrus-ready proof layer",
    prompt: "Rank incoming proposals, explain the rationale, and emit a signed recommendation.",
    outcome: "Decision memo plus a retraceable scoring trail.",
    badge: "Strong product thesis",
    details: {
      intake: "Normalize the grant brief and extract constraints.",
      research: "Collect the relevant project facts and market context.",
      strategy: "Score impact, feasibility, and execution risk.",
      execution: "Route the recommendation to the review queue.",
      walrus: "Seal the scoring artifact so judges can replay the logic.",
      verify: "Check that the final memo matches the evidence trail.",
    },
    chips: ["Decisioning", "Ranking", "Trace"],
  },
};

const CHECKLIST = [
  {
    label: "Built during the official hackathon window.",
    status: "todo",
    copy: "This must be true in the final submission description and team disclosure.",
  },
  {
    label: "Public GitHub repo during judging.",
    status: "done",
    copy: "The repository exists and should remain judge-accessible through the review period.",
  },
  {
    label: "Demo video under 5 minutes.",
    status: "todo",
    copy: "The script is ready, but the final recording still needs to be produced.",
  },
  {
    label: "Deployed to testnet or mainnet.",
    status: "partial",
    copy: "A stable public deployment is live, but production-grade polish and judge rehearsals still matter.",
  },
  {
    label: "At least one teammate ready for KYC.",
    status: "todo",
    copy: "This is an operational requirement outside the codebase and still needs confirmation.",
  },
  {
    label: "One primary track chosen for submission.",
    status: "done",
    copy: "This repo is positioned for Agentic Web, with Walrus and DeepBook framed as integrations.",
  },
] as const;

const SIGNALS = [
  {
    title: "Why it feels like a winner",
    copy: "It is not a chat UI. It is a multi-agent system with a visible proof layer and a demo-friendly climax.",
  },
  {
    title: "Why Walrus matters",
    copy: "Walrus is the immutable evidence store, not a side feature. The proof bundle is part of the product.",
  },
  {
    title: "Why judges will care",
    copy: "The project already touches real Sui testnet and real Walrus storage instead of stopping at mock data.",
  },
];

const COMPLIANCE_GAPS = [
  "Replace simulated execution settlement with real DeepBook or Sui transaction execution.",
  "Do not describe Circle faucet USDC as the current DeepBook testnet settlement asset unless the route is upgraded from DBUSDC to a matching USDC pool.",
  "Deploy the full app before shortlist review and Demo Day.",
  "Prepare package ID and submission assets for judges if any on-chain package is published.",
  "Disclose any reused code, templates, or remaining simulated components in the final submission.",
];

const FUNDING_STEPS = [
  {
    title: "Circle faucet gives you real testnet USDC",
    copy:
      "The Circle faucet supports Sui Testnet and can fund a wallet with 20 test USDC every 2 hours for demo setup.",
  },
  {
    title: "Current DeepBook testnet path still uses DBUSDC",
    copy:
      "This build reads the live SUI_DBUSDC pool on DeepBook testnet, so the quote asset in the market context is DBUSDC, not Circle USDC.",
  },
  {
    title: "What that means for the demo",
    copy:
      "Circle faucet USDC is useful for wallet prep and future mainnet-aligned routing, but it does not yet replace the current DBUSDC settlement path in this repository.",
  },
] as const;

function formatChecklistStatus(status: (typeof CHECKLIST)[number]["status"]) {
  if (status === "done") {
    return "OK";
  }

  if (status === "partial") {
    return "~";
  }

  return "!";
}

function makeTimeline(scenario: Scenario): TimelineItem[] {
  return STEP_ORDER.map((step) => ({
    title: step.title,
    channel: step.channel,
    detail: scenario.details[step.key],
    status: "pending",
    proof: "pending",
  }));
}

function makeProofBundle(): ProofBundle {
  return {
    taskHash: "pending",
    routeHash: "pending",
    walrusCid: "pending",
    verifierSig: "pending",
    settlementHash: "pending",
  };
}

function makeLiveSnapshot(): LiveSnapshot {
  return {
    walrus: null,
    sui: null,
    deepBook: null,
    execution: null,
    anchor: null,
    readiness: null,
    sealedAt: null,
    readinessCheckedAt: null,
  };
}

function getOverallReadiness(
  readiness: ReadinessSnapshot | null | undefined
): "READY" | "WARN" | "BLOCK" | "TBA" {
  if (!readiness) {
    return "TBA";
  }

  if (readiness.execution.state === "ready" && readiness.anchor.state === "ready") {
    return "READY";
  }

  if (readiness.execution.state === "blocked" || readiness.anchor.state === "blocked") {
    return "BLOCK";
  }

  return "WARN";
}

function formatNullable(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "pending";
  }

  return String(value);
}

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function shortUrl(value: string) {
  if (value.length <= 40) {
    return value;
  }

  return `${value.slice(0, 26)}...${value.slice(-10)}`;
}

function formatDateTime(value: string | null) {
  if (!value) {
    return "pending";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatTimestamp(value: string | null) {
  if (!value) {
    return "pending";
  }

  const date = new Date(Number(value));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatMist(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return "pending";
  }

  return `${(value / 1_000_000_000).toFixed(6)} SUI`;
}

function formatReadinessState(value: "ready" | "warning" | "blocked" | null | undefined) {
  if (value === "ready") {
    return "READY";
  }

  if (value === "warning") {
    return "WARN";
  }

  if (value === "blocked") {
    return "BLOCKED";
  }

  return "pending";
}

export function ProofFlowDashboard() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("arb-scout");
  const [phase, setPhase] = useState<MissionPhase>("idle");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [timeline, setTimeline] = useState<TimelineItem[]>(() => makeTimeline(SCENARIOS["arb-scout"]));
  const [bundle, setBundle] = useState<ProofBundle>(() => makeProofBundle());
  const [journal, setJournal] = useState<string[]>(["Ready to run a verifiable mission."]);
  const [liveSnapshot, setLiveSnapshot] = useState<LiveSnapshot>(() => makeLiveSnapshot());
  const [verification, setVerification] = useState<VerificationSnapshot | null>(null);
  const [missionError, setMissionError] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [isPending, startTransition] = useTransition();
  const runTokenRef = useRef(0);

  const scenario = SCENARIOS[scenarioId];

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadReadiness() {
      try {
        const response = await fetch("/api/readiness", {
          cache: "no-store",
        });

        const payload = (await response.json()) as ReadinessSnapshot | { error: string };

        if (!response.ok || !("execution" in payload)) {
          throw new Error("error" in payload ? payload.error : "Readiness API failed.");
        }

        if (cancelled) {
          return;
        }

        setLiveSnapshot((current) => ({
          ...current,
          readiness: payload,
          readinessCheckedAt: payload.checkedAt,
        }));
        setJournal((current) => {
          if (current.some((line) => line.startsWith("Chain readiness loaded:"))) {
            return current;
          }

          return [
            ...current,
            `Chain readiness loaded: execution ${payload.execution.state}, anchor ${payload.anchor.state}.`,
          ];
        });
      } catch (error) {
        if (cancelled) {
          return;
        }

        const message = error instanceof Error ? error.message : "Readiness preload failed.";
        setJournal((current) => {
          if (current.some((line) => line.startsWith("Chain readiness preload failed:"))) {
            return current;
          }

          return [...current, `Chain readiness preload failed: ${message}`];
        });
      }
    }

    void loadReadiness();

    return () => {
      cancelled = true;
    };
  }, []);

  function resetScenario(nextScenarioId: ScenarioId) {
    runTokenRef.current += 1;
    setScenarioId(nextScenarioId);
    setPhase("idle");
    setRunning(false);
    setProgress(0);
    setTimeline(makeTimeline(SCENARIOS[nextScenarioId]));
    setBundle(makeProofBundle());
    setLiveSnapshot(makeLiveSnapshot());
    setVerification(null);
    setMissionError(null);
    setVerifyError(null);
    setVerifying(false);
    setJournal([
      SCENARIOS[nextScenarioId].prompt,
      "The mission is waiting for a run command.",
    ]);
  }

  function selectScenario(nextScenarioId: ScenarioId) {
    startTransition(() => {
      resetScenario(nextScenarioId);
    });
  }

  function markStep(index: number, status: TimelineStatus, proof: string) {
    setTimeline((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex < index && status !== "pending") {
          return item.status === "done" ? item : { ...item, status: "done" };
        }

        if (itemIndex === index) {
          return {
            ...item,
            status,
            proof,
          };
        }

        return item;
      })
    );
  }

  function appendJournal(entries: string[]) {
    setJournal((current) => [...current.slice(-4), ...entries]);
  }

  async function runMission() {
    if (running) {
      return;
    }

    const token = runTokenRef.current + 1;
    runTokenRef.current = token;
    const missionStartedAt = new Date().toISOString();

    setRunning(true);
    setPhase("running");
    setProgress(4);
    setTimeline(makeTimeline(scenario));
    setBundle(makeProofBundle());
    setLiveSnapshot(makeLiveSnapshot());
    setVerification(null);
    setMissionError(null);
    setVerifyError(null);
    setJournal([
      `Mission selected: ${scenario.name}`,
      scenario.prompt,
      "Booting the agent mesh.",
    ]);

    const stepCopy = [
      "policy envelope locked",
      "market and context scan complete",
      "route draft prepared",
      "execution payload staged",
    ];

    for (let index = 0; index < 4; index += 1) {
      if (token !== runTokenRef.current) {
        return;
      }

      markStep(index, "active", stepCopy[index]);
      setJournal((current) => [
        ...current.slice(-4),
        `${STEP_ORDER[index].channel}: ${stepCopy[index]}`,
      ]);
      setProgress(Math.round(((index + 1) / STEP_ORDER.length) * 100));

      await pause(520);

      if (token !== runTokenRef.current) {
        return;
      }

      markStep(index, "done", stepCopy[index]);
    }

    if (token !== runTokenRef.current) {
      return;
    }

    markStep(4, "active", "uploading to Walrus testnet");
    appendJournal(["Walrus: publishing the proof bundle to testnet."]);
    setProgress(82);
    let proofSealed = false;

    try {
      const response = await fetch("/api/proof", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          scenarioId: scenario.id,
          scenarioName: scenario.name,
          prompt: scenario.prompt,
          missionStartedAt,
          timeline: STEP_ORDER.map((step) => ({
            title: step.title,
            channel: step.channel,
            detail: scenario.details[step.key],
          })),
        }),
      });

      const payload = (await response.json()) as ProofApiResponse | { error: string };

      if (!response.ok || !("bundle" in payload)) {
        throw new Error("error" in payload ? payload.error : "Proof API failed.");
      }

      if (token !== runTokenRef.current) {
        return;
      }

      const walrusProof = payload.walrus.uploadVerified
        ? `blob ${payload.walrus.blobId.slice(0, 18)} read back`
        : `blob ${payload.walrus.blobId.slice(0, 18)} pending readback`;

      markStep(4, "done", walrusProof);
      proofSealed = true;
      setBundle(payload.bundle);
      setLiveSnapshot({
        walrus: payload.walrus,
        sui: payload.sui,
        deepBook: payload.deepBook,
        execution: null,
        anchor: null,
        readiness: payload.readiness,
        sealedAt: payload.proofPayload.sealedAt,
        readinessCheckedAt: payload.readiness.checkedAt,
      });
      setPhase("sealed");
      setProgress(88);
      appendJournal([
        `Walrus blob stored: ${payload.walrus.blobId}`,
        `Sui checkpoint observed: ${payload.sui.latestCheckpoint}`,
        payload.deepBook.status === "live"
          ? `DeepBook ${payload.deepBook.poolKey} mid-price: ${payload.deepBook.midPrice}`
          : `DeepBook snapshot: ${payload.deepBook.status}`,
        `Execution readiness: ${payload.readiness.execution.state}`,
        `Anchor readiness: ${payload.readiness.anchor.state}`,
      ]);

      markStep(5, "active", "submitting canary transfer on Sui testnet");
      appendJournal(["Execution Agent: sending a real canary transaction on Sui testnet."]);
      setProgress(92);

      if (token !== runTokenRef.current) {
        return;
      }

      const executionResponse = await fetch("/api/execution", {
        method: "POST",
      });

      const executionPayload = (await executionResponse.json()) as
        | ExecutionApiResponse
        | { error: string };

      if (!executionResponse.ok || !("execution" in executionPayload)) {
        throw new Error("error" in executionPayload ? executionPayload.error : "Execution API failed.");
      }

      if (token !== runTokenRef.current) {
        return;
      }

      setLiveSnapshot((current) => ({
        ...current,
        sui: executionPayload.sui,
        execution: executionPayload.execution,
        readiness: executionPayload.readiness,
        readinessCheckedAt: executionPayload.readiness.checkedAt,
      }));
      appendJournal([
        executionPayload.execution.status === "submitted"
          ? `Sui canary execution tx: ${executionPayload.execution.digest}`
          : `Sui canary execution: ${executionPayload.execution.status}`,
      ]);

      const executionProof =
        executionPayload.execution.status === "submitted"
          ? `tx ${executionPayload.execution.digest.slice(0, 18)} checkpoint ${formatNullable(
              executionPayload.execution.checkpoint
            )}`
          : executionPayload.execution.status === "failed"
            ? "canary transfer failed"
            : executionPayload.execution.reason;

      markStep(5, "active", executionProof);
      setProgress(96);

      const shouldAttemptAnchor =
        executionPayload.readiness.anchor.state === "ready";

      if (shouldAttemptAnchor) {
        appendJournal(["Verifier: submitting proof anchor transaction on Sui testnet."]);
        markStep(5, "active", "execution confirmed, anchoring proof on Sui testnet");

        const anchorResponse = await fetch("/api/anchor", {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({
            scenarioId: scenario.id,
            verifierSig: payload.bundle.verifierSig,
            walrus: {
              blobId: payload.walrus.blobId,
              blobObjectId: payload.walrus.blobObjectId,
              contentHash: payload.walrus.contentHash,
            },
          }),
        });

        const anchorPayload = (await anchorResponse.json()) as AnchorApiResponse | { error: string };

        if (!anchorResponse.ok || !("anchor" in anchorPayload)) {
          throw new Error("error" in anchorPayload ? anchorPayload.error : "Anchor API failed.");
        }

        if (token !== runTokenRef.current) {
          return;
        }

        setLiveSnapshot((current) => ({
          ...current,
          sui: anchorPayload.sui,
          anchor: anchorPayload.anchor,
          readiness: anchorPayload.readiness,
          readinessCheckedAt: anchorPayload.readiness.checkedAt,
        }));
        appendJournal([
          anchorPayload.anchor.status === "submitted"
            ? `Sui proof anchor tx: ${anchorPayload.anchor.digest}`
            : `Sui proof anchor: ${anchorPayload.anchor.status}`,
        ]);

        const anchorProof =
          anchorPayload.anchor.status === "submitted"
            ? `anchor ${anchorPayload.anchor.digest.slice(0, 18)} checkpoint ${formatNullable(
                anchorPayload.anchor.checkpoint
              )}`
            : anchorPayload.anchor.status === "failed"
              ? "proof anchor failed"
              : anchorPayload.anchor.reason;

        markStep(5, "done", anchorProof);
      } else {
        markStep(5, "done", `${executionProof}; anchor skipped`);
        appendJournal([
          `Proof anchor skipped: readiness is ${executionPayload.readiness.anchor.state}.`,
        ]);
      }

      if (token !== runTokenRef.current) {
        return;
      }

      setProgress(100);
      setPhase(payload.walrus.uploadVerified ? "verified" : "sealed");
      appendJournal([
        payload.walrus.uploadVerified
          ? "Aggregator readback matched the uploaded proof bundle."
          : "Walrus upload completed, but readback is still catching up.",
        payload.walrus.uploadVerified
          ? "Verifier replay matched the request."
          : "Verification remains partial until readback catches up.",
      ]);
    } catch (error) {
      if (token !== runTokenRef.current) {
        return;
      }

      const message = error instanceof Error ? error.message : "Mission failed.";
      setMissionError(message);
      if (proofSealed) {
        markStep(5, "done", "verification blocked");
        setPhase("sealed");
      } else {
        markStep(4, "done", "walrus upload failed");
        markStep(5, "done", "verification blocked");
        setPhase("idle");
      }
      appendJournal([`Mission error: ${message}`]);
    } finally {
      if (token === runTokenRef.current) {
        setRunning(false);
      }
    }
  }

  async function verifyExecution() {
    if (verifying || !liveSnapshot.walrus) {
      return;
    }

    setVerifying(true);
    setVerifyError(null);

    try {
      const response = await fetch("/api/proof/verify", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          walrus: {
            blobId: liveSnapshot.walrus.blobId,
            blobObjectId: liveSnapshot.walrus.blobObjectId,
            contentHash: liveSnapshot.walrus.contentHash,
          },
        }),
      });

      const payload = (await response.json()) as VerificationSnapshot | { error: string };

      if (!response.ok || !("verified" in payload)) {
        throw new Error("error" in payload ? payload.error : "Verify API failed.");
      }

      setVerification(payload);
      setPhase(payload.verified ? "verified" : "sealed");
      setJournal((current) => [
        ...current.slice(-4),
        payload.verified
          ? "Verify execution rechecked Walrus and Sui successfully."
          : "Verify execution ran, but the proof is not fully confirmed yet.",
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Verify execution failed.";
      setVerifyError(message);
    } finally {
      setVerifying(false);
    }
  }

  const phaseLabel =
    phase === "idle" ? "READY" : phase === "running" ? "RUNNING" : phase === "sealed" ? "SEALED" : "VERIFIED";
  const overallReadiness = getOverallReadiness(liveSnapshot.readiness);

  return (
    <div className="dashboard">
      <section className="container hero">
        <article className="card card-pad">
          <div className="eyebrow-row">
            <span className="eyebrow">Sui Overflow 2026</span>
            <span className="eyebrow alt">Agentic Web first</span>
            <span className="eyebrow warn">Walrus proof layer</span>
          </div>
          <h1 className="hero-title" style={{ marginTop: 18 }}>
            ProofFlow AI makes every agent decision replayable.
          </h1>
          <p className="hero-copy">
            A multi-agent demo that turns execution into evidence. The system plans,
            acts, stores the proof bundle on Walrus testnet, and lets judges inspect
            live Sui network state instead of mock-only outputs.
          </p>
          <div className="button-row" style={{ marginTop: 22 }}>
            <button
              className="button primary"
              type="button"
              onClick={runMission}
              disabled={running}
              data-testid="run-mission"
            >
              {running ? "Mission running" : "Run demo mission"}
            </button>
            <button
              className="button secondary"
              type="button"
              onClick={verifyExecution}
              disabled={running || verifying || !liveSnapshot.walrus}
              data-testid="verify-execution"
            >
              {verifying ? "Verifying execution" : "Verify execution"}
            </button>
            <button
              className="button secondary"
              type="button"
              onClick={() => resetScenario(scenarioId)}
              data-testid="reset-mission"
            >
              Reset mission
            </button>
          </div>
          <div className="phase-row">
            <span className="phase-chip">
              <strong>phase</strong>
              {phaseLabel}
            </span>
            <span className="phase-chip">
              <strong>track</strong>
              {scenario.primaryTrack}
            </span>
            <span className="phase-chip">
              <strong>integrations</strong>
              {scenario.integrations}
            </span>
            <span className="phase-chip">
              <strong>judge fit</strong>
              {scenario.badge}
            </span>
          </div>
          <div className="stat-grid" style={{ marginTop: 26 }}>
            <div className="stat">
              <div className="stat-label">Agents</div>
              <div className="stat-value">4</div>
              <div className="stat-copy">Research, strategy, execution, and verification.</div>
            </div>
            <div className="stat">
              <div className="stat-label">Proof depth</div>
              <div className="stat-value">6</div>
              <div className="stat-copy">Timeline stages plus a live Walrus storage receipt.</div>
            </div>
            <div className="stat">
              <div className="stat-label">Walrus</div>
              <div className="stat-value">{liveSnapshot.walrus ? "LIVE" : "READY"}</div>
              <div className="stat-copy">The public build is configured to write real proof bundles to Walrus testnet.</div>
            </div>
            <div className="stat">
              <div className="stat-label">Sui anchor</div>
              <div className="stat-value">
                {liveSnapshot.anchor?.status === "submitted"
                  ? "LIVE"
                  : liveSnapshot.anchor?.status === "failed"
                    ? "ERR"
                    : liveSnapshot.readiness?.anchor.state === "ready"
                      ? "READY"
                      : "OPT"}
              </div>
              <div className="stat-copy">
                Proof summaries can be anchored on Sui testnet when the signer and package checks pass.
              </div>
            </div>
            <div className="stat">
              <div className="stat-label">Chain readiness</div>
              <div className="stat-value">{overallReadiness}</div>
              <div className="stat-copy">
                First-load health check for signer, balance, recipient, and proof-anchor package.
              </div>
            </div>
          </div>
        </article>

        <aside className="hero-rail">
          <div className="card card-pad">
            <div className="section-head">
              <div className="section-kicker">Mission brief</div>
              <h2 className="panel-title">{scenario.name}</h2>
            </div>
            <p className="panel-copy">{scenario.prompt}</p>
            <div className="mission-list">
              <div className="mission-card">
                <strong>Primary track</strong>
                <span>{scenario.primaryTrack}</span>
              </div>
              <div className="mission-card">
                <strong>Ecosystem integrations</strong>
                <span>{scenario.integrations}</span>
              </div>
              <div className="mission-card">
                <strong>Expected outcome</strong>
                <span>{scenario.outcome}</span>
              </div>
              <div className="mission-card">
                <strong>Why it is competitive</strong>
                <span>It is a real product story, not a generic chatbot, and the proof layer is part of the UX.</span>
              </div>
            </div>
          </div>

          <div className="card card-pad">
            <div className="section-head">
              <div className="section-kicker">Scenario switcher</div>
              <h2 className="panel-title">Choose the story the judges will see</h2>
            </div>
            <div className="scenario-grid">
              {(Object.values(SCENARIOS) as Scenario[]).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`scenario-card ${item.id === scenarioId ? "active" : ""}`}
                  onClick={() => selectScenario(item.id)}
                  data-testid={`scenario-${item.id}`}
                >
                  <div className="scenario-title">{item.name}</div>
                  <div className="scenario-meta">
                    {item.primaryTrack} primary track, {item.integrations} integrations
                  </div>
                  <div className="chip-row">
                    {item.chips.map((chip) => (
                      <span className="tag" key={chip}>
                        {chip}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
            <p className="mini-note" style={{ marginTop: 14 }}>
              {isPending
                ? "Switching scenario..."
                : "Choose one primary track only. Present Walrus and DeepBook as integrations."}
            </p>
          </div>
        </aside>
      </section>

      <section className="container section-grid">
        <div className="card feed" data-testid="live-proof-feed">
          <div className="section-head">
            <div className="section-kicker">Live proof feed</div>
            <h2 className="section-title">Watch the mission turn into evidence</h2>
            <p className="section-desc">
              The timeline below keeps the demo readable while the backend performs a real
              Walrus upload and checks live Sui testnet state.
            </p>
          </div>

          <div className="progress-wrap">
            <div className="progress-head">
              <span className="progress-label">Mission progress</span>
              <span className="progress-label">{progress}%</span>
            </div>
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="timeline">
            {timeline.map((item) => (
              <div className={`timeline-item ${item.status}`} key={item.title}>
                <span className="timeline-dot" aria-hidden="true" />
                <div className="timeline-main">
                  <div className="timeline-title">
                    {item.title}
                    <span className="tag">{item.channel}</span>
                  </div>
                  <div className="timeline-copy">{item.detail}</div>
                </div>
                <div className="timeline-proof">{item.proof}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="stack">
          <div className="proof-bundle" data-testid="proof-bundle">
            <div className="section-head">
              <div className="section-kicker">Proof bundle</div>
              <h2 className="section-title">Walrus stores the receipt, not just the result</h2>
            </div>

            <div className="bundle-grid">
              <div className="bundle-item">
                <div className="bundle-label">Task hash</div>
                <div className="bundle-value">{bundle.taskHash}</div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Route hash</div>
                <div className="bundle-value">{bundle.routeHash}</div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Walrus CID</div>
                <div className="bundle-value">{bundle.walrusCid}</div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Verifier sig</div>
                <div className="bundle-value">{bundle.verifierSig}</div>
              </div>
              <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
                <div className="bundle-label">Settlement hash</div>
                <div className="bundle-value">{bundle.settlementHash}</div>
              </div>
            </div>

            {missionError ? (
              <div className="alert error" style={{ marginTop: 16 }}>
                {missionError}
              </div>
            ) : null}

            {verifyError ? (
              <div className="alert error" style={{ marginTop: 16 }}>
                {verifyError}
              </div>
            ) : null}

            <div className="journal">
              {journal.map((line, index) => (
                <div className="journal-entry" key={`${line}-${index}`}>
                  {line}
                </div>
              ))}
            </div>
          </div>

          <div className="score-panel" data-testid="network-snapshot">
            <div className="section-head">
              <div className="section-kicker">Live network snapshot</div>
              <h2 className="section-title">Real Walrus write plus real Sui checkpoint</h2>
            </div>
            <div className="bundle-grid">
              <div className="bundle-item">
                <div className="bundle-label">Sui chain id</div>
                <div className="bundle-value">{liveSnapshot.sui?.chainIdentifier || "pending"}</div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Latest checkpoint</div>
                <div className="bundle-value">{liveSnapshot.sui?.latestCheckpoint || "pending"}</div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Walrus blob id</div>
                <div className="bundle-value">{liveSnapshot.walrus?.blobId || "pending"}</div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Readback status</div>
                <div className="bundle-value">
                  {liveSnapshot.walrus?.readbackStatus?.toString() || "pending"}
                </div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Readback path</div>
                <div className="bundle-value">{liveSnapshot.walrus?.readbackPath || "pending"}</div>
              </div>
              <div className="bundle-item">
                <div className="bundle-label">Walrus object id</div>
                <div className="bundle-value">{liveSnapshot.walrus?.blobObjectId || "pending"}</div>
              </div>
              <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
                <div className="bundle-label">Sealed at</div>
                <div className="bundle-value">{formatDateTime(liveSnapshot.sealedAt)}</div>
              </div>
            </div>
            <div className="mission-list" style={{ marginTop: 16 }}>
              <div className="mission-card">
                <strong>Walrus publisher</strong>
                <span>{liveSnapshot.walrus ? shortUrl(liveSnapshot.walrus.publisherUrl) : "waiting for upload"}</span>
              </div>
              <div className="mission-card">
                <strong>Walrus aggregator</strong>
                <span>{liveSnapshot.walrus ? shortUrl(liveSnapshot.walrus.aggregatorUrl) : "waiting for readback"}</span>
              </div>
              <div className="mission-card">
                <strong>Sui RPC</strong>
                <span>{liveSnapshot.sui ? shortUrl(liveSnapshot.sui.rpcUrl) : "waiting for chain snapshot"}</span>
              </div>
              <div className="mission-card">
                <strong>Execution status</strong>
                <span>
                  {liveSnapshot.execution
                    ? liveSnapshot.execution.status === "submitted"
                      ? `submitted on testnet`
                      : `${liveSnapshot.execution.status}: ${
                          "reason" in liveSnapshot.execution ? liveSnapshot.execution.reason : "pending"
                        }`
                    : "execution not attempted yet"}
                </span>
              </div>
              <div className="mission-card">
                <strong>Anchor status</strong>
                <span>
                  {liveSnapshot.anchor
                    ? liveSnapshot.anchor.status === "submitted"
                      ? `submitted on testnet`
                      : `${liveSnapshot.anchor.status}: ${
                          "reason" in liveSnapshot.anchor ? liveSnapshot.anchor.reason : "pending"
                        }`
                    : "anchor not attempted yet"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" data-testid="execution-layer">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Execution layer</div>
            <h2 className="section-title">Controlled Sui testnet execution</h2>
            <p className="section-desc">
              This upgrade replaces mock-only execution with an optional canary transfer on Sui testnet.
              It is intentionally conservative so the demo can show a real transaction without overclaiming
              that full automated trading is already complete.
            </p>
          </div>
          <div className="bundle-grid">
            <div className="bundle-item">
              <div className="bundle-label">Execution state</div>
              <div className="bundle-value">{liveSnapshot.execution?.status || "disabled"}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Sender</div>
              <div className="bundle-value">
                {liveSnapshot.execution?.sender || "set PROOFFLOW_EXECUTION_PRIVATE_KEY"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Recipient</div>
              <div className="bundle-value">
                {liveSnapshot.execution?.recipient || "set PROOFFLOW_EXECUTION_RECIPIENT"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Amount</div>
              <div className="bundle-value">
                {formatMist(liveSnapshot.execution?.amountMist)}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Execution digest</div>
              <div className="bundle-value">
                {liveSnapshot.execution?.status === "submitted" ? liveSnapshot.execution.digest : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Execution checkpoint</div>
              <div className="bundle-value">
                {liveSnapshot.execution?.status === "submitted"
                  ? formatNullable(liveSnapshot.execution.checkpoint)
                  : "pending"}
              </div>
            </div>
            <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
              <div className="bundle-label">Execution note</div>
              <div className="bundle-value">
                {liveSnapshot.execution
                  ? "reason" in liveSnapshot.execution
                    ? liveSnapshot.execution.reason
                    : `Canary transfer executed at ${formatDateTime(liveSnapshot.execution.executedAt)}.`
                  : "Execution path is optional and currently inactive."}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" data-testid="readiness-layer">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Chain readiness</div>
            <h2 className="section-title">What still blocks real Sui testnet execution</h2>
            <p className="section-desc">
              This diagnostic layer shows the live public environment state. It checks whether the configured
              signer, recipient, balance, and proof-anchor package are ready for real testnet transactions.
            </p>
          </div>
          <div className="bundle-grid">
            <div className="bundle-item">
              <div className="bundle-label">Execution readiness</div>
              <div className="bundle-value">
                {formatReadinessState(liveSnapshot.readiness?.execution.state)}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Anchor readiness</div>
              <div className="bundle-value">
                {formatReadinessState(liveSnapshot.readiness?.anchor.state)}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Execution signer</div>
              <div className="bundle-value">
                {liveSnapshot.readiness?.execution.wallet.address || "set PROOFFLOW_EXECUTION_PRIVATE_KEY"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Execution recipient</div>
              <div className="bundle-value">
                {liveSnapshot.readiness?.execution.recipient.address || "set PROOFFLOW_EXECUTION_RECIPIENT"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Execution balance</div>
              <div className="bundle-value">
                {liveSnapshot.readiness?.execution.balance.totalSui
                  ? `${liveSnapshot.readiness.execution.balance.totalSui} SUI`
                  : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Canary amount</div>
              <div className="bundle-value">
                {liveSnapshot.readiness?.execution.amountSui
                  ? `${liveSnapshot.readiness.execution.amountSui} SUI`
                  : "0.001000 SUI"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Anchor signer</div>
              <div className="bundle-value">
                {liveSnapshot.readiness?.anchor.wallet.address || "set PROOFFLOW_TESTNET_PRIVATE_KEY"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Anchor package</div>
              <div className="bundle-value">
                {liveSnapshot.readiness?.anchor.package.packageId || "set PROOFFLOW_ANCHOR_PACKAGE_ID"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Anchor package found</div>
              <div className="bundle-value">
                {liveSnapshot.readiness ? (liveSnapshot.readiness.anchor.package.found ? "yes" : "no") : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Anchor balance</div>
              <div className="bundle-value">
                {liveSnapshot.readiness?.anchor.balance.totalSui
                  ? `${liveSnapshot.readiness.anchor.balance.totalSui} SUI`
                  : "pending"}
              </div>
            </div>
            <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
              <div className="bundle-label">Readiness checked at</div>
              <div className="bundle-value">
                {liveSnapshot.readinessCheckedAt ? formatDateTime(liveSnapshot.readinessCheckedAt) : "pending"}
              </div>
            </div>
            <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
              <div className="bundle-label">Execution checklist</div>
              <div className="bundle-value">
                {liveSnapshot.readiness
                  ? liveSnapshot.readiness.execution.items
                      .map((item) => `${item.label}: ${item.detail}`)
                      .join(" | ")
                  : "Run a mission to evaluate live execution readiness."}
              </div>
            </div>
            <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
              <div className="bundle-label">Anchor checklist</div>
              <div className="bundle-value">
                {liveSnapshot.readiness
                  ? liveSnapshot.readiness.anchor.items
                      .map((item) => `${item.label}: ${item.detail}`)
                      .join(" | ")
                  : "Run a mission to evaluate proof-anchor readiness."}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" data-testid="funding-layer">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Funding setup</div>
            <h2 className="section-title">How Circle faucet fits into this build</h2>
            <p className="section-desc">
              Circle faucet is the cleanest way to get test USDC for a Sui demo wallet, but the current
              DeepBook testnet route in this repository still points at a DBUSDC quote asset. This section
              makes that distinction explicit so the product story stays accurate.
            </p>
          </div>
          <div className="mission-list">
            {FUNDING_STEPS.map((item) => (
              <div className="mission-card" key={item.title}>
                <strong>{item.title}</strong>
                <span>{item.copy}</span>
              </div>
            ))}
            <div className="mission-card">
              <strong>Circle faucet URL</strong>
              <span>https://faucet.circle.com/</span>
            </div>
          </div>
        </div>
      </section>

      <section className="container" data-testid="deepbook-layer">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">DeepBook live context</div>
            <h2 className="section-title">Real market snapshot from DeepBook testnet</h2>
            <p className="section-desc">
              DeepBook execution is still not wired as a live order path yet, but the demo now reads real
              market structure and vault context from DeepBook testnet to ground the strategy story.
              For the arb scenario, the live quote asset currently comes from the `SUI_DBUSDC` pool.
            </p>
          </div>
          <div className="bundle-grid">
            <div className="bundle-item">
              <div className="bundle-label">Snapshot state</div>
              <div className="bundle-value">{liveSnapshot.deepBook?.status || "pending"}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Pool key</div>
              <div className="bundle-value">{liveSnapshot.deepBook?.poolKey || "pending"}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Base asset</div>
              <div className="bundle-value">{liveSnapshot.deepBook?.baseCoin || "pending"}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Quote asset</div>
              <div className="bundle-value">{liveSnapshot.deepBook?.quoteCoin || "pending"}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Pool id</div>
              <div className="bundle-value">{liveSnapshot.deepBook?.poolId || "pending"}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Mid price</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.midPrice)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Tick size</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.tickSize)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Min size</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.minSize)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Taker fee</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.takerFee)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Maker fee</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.makerFee)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Base vault</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.baseVaultBalance)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Quote vault</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.quoteVaultBalance)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Deep vault</div>
              <div className="bundle-value">{formatNullable(liveSnapshot.deepBook?.deepVaultBalance)}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Fetched at</div>
              <div className="bundle-value">
                {liveSnapshot.deepBook ? formatDateTime(liveSnapshot.deepBook.fetchedAt) : "pending"}
              </div>
            </div>
            <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
              <div className="bundle-label">DeepBook note</div>
              <div className="bundle-value">
                {liveSnapshot.deepBook
                  ? liveSnapshot.deepBook.error ||
                    `Live DeepBook snapshot is available for strategy context. Current pair: ${liveSnapshot.deepBook.baseCoin}/${liveSnapshot.deepBook.quoteCoin}.`
                  : "DeepBook snapshot will appear after the next mission run."}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" data-testid="anchor-layer">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Optional on-chain anchor</div>
            <h2 className="section-title">Proof anchor status on Sui testnet</h2>
            <p className="section-desc">
              This layer is optional by design. When a testnet private key and published package ID are configured,
              the API can emit a real Sui transaction that anchors the proof summary on-chain.
            </p>
          </div>
          <div className="bundle-grid">
            <div className="bundle-item">
              <div className="bundle-label">Anchor state</div>
              <div className="bundle-value">{liveSnapshot.anchor?.status || "disabled"}</div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Package id</div>
              <div className="bundle-value">
                {liveSnapshot.anchor?.packageId || "set PROOFFLOW_ANCHOR_PACKAGE_ID"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Sender</div>
              <div className="bundle-value">
                {liveSnapshot.anchor?.sender || "set PROOFFLOW_TESTNET_PRIVATE_KEY"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Transaction digest</div>
              <div className="bundle-value">
                {liveSnapshot.anchor?.status === "submitted" ? liveSnapshot.anchor.digest : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Anchor checkpoint</div>
              <div className="bundle-value">
                {liveSnapshot.anchor?.status === "submitted"
                  ? formatNullable(liveSnapshot.anchor.checkpoint)
                  : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Object changes</div>
              <div className="bundle-value">
                {liveSnapshot.anchor?.status === "submitted"
                  ? formatNullable(liveSnapshot.anchor.objectChangesCount)
                  : "pending"}
              </div>
            </div>
            <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
              <div className="bundle-label">Anchor note</div>
              <div className="bundle-value">
                {liveSnapshot.anchor
                  ? "reason" in liveSnapshot.anchor
                    ? liveSnapshot.anchor.reason
                    : "Proof summary was submitted to testnet."
                  : "Proof anchor is optional and currently inactive."}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container" data-testid="verification-layer">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Replay verification</div>
            <h2 className="section-title">Second-pass proof check for judges</h2>
            <p className="section-desc">
              This panel re-reads the Walrus blob and re-checks the corresponding Sui blob object so
              judges can trigger a live verification moment during the demo.
            </p>
          </div>
          <div className="bundle-grid">
            <div className="bundle-item">
              <div className="bundle-label">Verification status</div>
              <div className="bundle-value">
                {verification ? (verification.verified ? "verified" : "partial") : "not run"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Checked at</div>
              <div className="bundle-value">
                {verification ? formatDateTime(verification.checkedAt) : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Walrus re-read</div>
              <div className="bundle-value">
                {verification
                  ? `${formatNullable(verification.walrusReadback.readbackStatus)} via ${formatNullable(
                      verification.walrusReadback.readbackPath
                    )}`
                  : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Sui object found</div>
              <div className="bundle-value">
                {verification?.suiObject ? (verification.suiObject.found ? "yes" : "no") : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Object version</div>
              <div className="bundle-value">
                {verification?.suiObject ? formatNullable(verification.suiObject.version) : "pending"}
              </div>
            </div>
            <div className="bundle-item">
              <div className="bundle-label">Previous tx</div>
              <div className="bundle-value">
                {verification?.suiObject
                  ? formatNullable(verification.suiObject.previousTransaction)
                  : "pending"}
              </div>
            </div>
            <div className="bundle-item" style={{ gridColumn: "1 / -1" }}>
              <div className="bundle-label">Sui object type</div>
              <div className="bundle-value">
                {verification?.suiObject
                  ? formatNullable(verification.suiObject.objectType)
                  : "pending"}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container grid-two">
        <div className="checklist">
          <div className="section-head">
            <div className="section-kicker">Submission checklist</div>
            <h2 className="section-title">Build toward the judging rules, not just the demo</h2>
            <p className="section-desc">
              The repository now includes live Walrus writes, live Sui testnet activity, and a public deployment,
              but several competition requirements still need non-demo follow-through.
            </p>
          </div>
          <div className="checklist-list">
            {CHECKLIST.map((item) => (
              <div className="check-item" key={item.label}>
                <div className="check-mark">{formatChecklistStatus(item.status)}</div>
                <div>
                  <strong>{item.label}</strong>
                  <div className="check-copy">{item.copy}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="note-panel">
          <div className="section-head">
            <div className="section-kicker">What is real now</div>
            <h2 className="section-title">This build has crossed out of mock-only territory</h2>
          </div>
          <div className="mission-list">
            <div className="mission-card">
              <strong>Sui testnet</strong>
              <span>
                Reads the live chain identifier, latest checkpoint, protocol version, gas price,
                and validator sample from testnet RPC.
              </span>
            </div>
            <div className="mission-card">
              <strong>Walrus testnet</strong>
              <span>
                Uploads the proof payload to a live publisher and retries aggregator readback to
                confirm the content hash when possible.
              </span>
            </div>
            <div className="mission-card">
              <strong>Still simulated</strong>
              <span>
                DeepBook order execution and full user-facing wallet flow remain staged for the next
                integration pass, even though optional server-side Sui anchoring and canary execution are now wired in.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="container">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Judge signals</div>
            <h2 className="section-title">Why this version is more credible</h2>
          </div>
          <div className="grid-three">
            {SIGNALS.map((signal) => (
              <div className="signal-card" key={signal.title}>
                <div className="signal-title">{signal.title}</div>
                <div className="signal-copy">{signal.copy}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Still required</div>
            <h2 className="section-title">What must change before this becomes a compliant final submission</h2>
            <p className="section-desc">
              The public demo is live now, but the project still needs a few accuracy and submission hardening steps.
            </p>
          </div>
          <div className="checklist-list">
            {COMPLIANCE_GAPS.map((item) => (
              <div className="check-item" key={item}>
                <div className="check-mark">!</div>
                <div>
                  <strong>{item}</strong>
                  <div className="check-copy">This should be completed and reflected in the repo before final judging.</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container footer-card">
        <div className="section-head">
          <div className="section-kicker">Build note</div>
          <h2 className="section-title">ProofFlow AI is now a hybrid demo with live storage</h2>
        </div>
        <p className="footer-copy">
          This repository keeps the polished judging narrative, but the proof layer now touches
          real Walrus and real Sui testnet infrastructure through a live public deployment. That makes
          the demo materially stronger while keeping execution risk under control for the next iteration.
        </p>
        <p className="fine-print">
          Live today: Walrus upload, Walrus readback retry, Sui testnet state reads, optional
          Sui canary execution, and live DeepBook market snapshots. Still staged: user wallet
          signatures, DeepBook order execution, and final production settlement flow.
          Latest epoch start: {formatTimestamp(liveSnapshot.sui?.epochStartTimestampMs || null)}.
        </p>
      </section>
    </div>
  );
}
