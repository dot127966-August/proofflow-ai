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
    prompt: "Find a low-risk SUI/USDC spread and prepare the smallest safe route.",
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
  "Built during the official hackathon window.",
  "Public GitHub repo during judging.",
  "Demo video under 5 minutes.",
  "Deployed to testnet or mainnet.",
  "At least one teammate ready for KYC.",
  "One primary track chosen for submission.",
];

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
    copy: "The project can map cleanly to the rubric if the live integrations are completed before final submission.",
  },
];

const COMPLIANCE_GAPS = [
  "Replace simulated proof generation with live Sui and Walrus integrations.",
  "Deploy to Sui testnet or mainnet before shortlist review and Demo Day.",
  "Prepare package ID and submission assets for judges if any on-chain package is published.",
  "Disclose any reused code, templates, or simulated components in the final submission.",
];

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

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function sha256Hex(input: string) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const view = new Uint8Array(digest);
  return Array.from(view, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function shortHash(hex: string) {
  return `0x${hex.slice(0, 10)}${hex.slice(-8)}`;
}

function shortCid(hex: string) {
  return `walrus://pf-${hex.slice(0, 8)}-${hex.slice(8, 16)}-${hex.slice(16, 24)}`;
}

function journalLine(prefix: string, digest: string) {
  return `${prefix} :: ${digest.slice(0, 12)}`;
}

export function ProofFlowDashboard() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("arb-scout");
  const [phase, setPhase] = useState<MissionPhase>("idle");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [timeline, setTimeline] = useState<TimelineItem[]>(() => makeTimeline(SCENARIOS["arb-scout"]));
  const [bundle, setBundle] = useState<ProofBundle>(() => makeProofBundle());
  const [journal, setJournal] = useState<string[]>([
    "Ready to run a verifiable mission.",
  ]);
  const [isPending, startTransition] = useTransition();
  const runTokenRef = useRef(0);

  const scenario = SCENARIOS[scenarioId];

  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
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

  async function runMission() {
    if (running) {
      return;
    }

    const token = runTokenRef.current + 1;
    runTokenRef.current = token;
    setRunning(true);
    setPhase("running");
    setProgress(4);
    setTimeline(makeTimeline(scenario));
    setJournal([
      `Mission selected: ${scenario.name}`,
      scenario.prompt,
      "Booting the agent mesh.",
    ]);

    const seed = `${scenario.id}:${scenario.prompt}:${Date.now()}`;
    const routeDigest = await sha256Hex(`${seed}:route`);
    const taskDigest = await sha256Hex(`${seed}:task`);
    const settlementDigest = await sha256Hex(`${seed}:settlement`);

    let log: string[] = [
      `Mission selected: ${scenario.name}`,
      scenario.prompt,
    ];

    for (let index = 0; index < STEP_ORDER.length; index += 1) {
      if (token !== runTokenRef.current) {
        return;
      }

      const step = STEP_ORDER[index];
      const stepDigest = await sha256Hex(`${seed}:${step.key}:${index}`);

      setTimeline((current) =>
        current.map((item, itemIndex) => {
          if (itemIndex < index) {
            return { ...item, status: "done" };
          }
          if (itemIndex === index) {
            return {
              ...item,
              status: "active",
              proof: journalLine(step.channel, stepDigest),
            };
          }
          return item;
        })
      );

      log = [...log.slice(-4), `${step.channel}: ${journalLine(step.title, stepDigest)}`];
      setJournal(log);
      setProgress(Math.round(((index + 1) / STEP_ORDER.length) * 100));

      await pause(index === STEP_ORDER.length - 1 ? 520 : 620);

      if (token !== runTokenRef.current) {
        return;
      }

      setTimeline((current) =>
        current.map((item, itemIndex) =>
          itemIndex === index
            ? {
                ...item,
                status: "done",
                proof: journalLine(step.channel, stepDigest),
              }
            : item
        )
      );
      log = [...log.slice(-4), `${step.title} sealed with ${stepDigest.slice(0, 14)}`];
      setJournal(log);
    }

    if (token !== runTokenRef.current) {
      return;
    }

    setBundle({
      taskHash: shortHash(taskDigest),
      routeHash: shortHash(routeDigest),
      walrusCid: shortCid(settlementDigest),
      verifierSig: `sig_${settlementDigest.slice(0, 18)}`,
      settlementHash: shortHash(settlementDigest),
    });
    setPhase("sealed");
    setJournal((current) => [...current.slice(-4), "Walrus sealed the proof bundle.", "Verifier replay matched the request."]);
    setPhase("verified");
    setRunning(false);
  }

  const phaseLabel =
    phase === "idle" ? "READY" : phase === "running" ? "RUNNING" : phase === "sealed" ? "SEALED" : "VERIFIED";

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
            acts, seals the trace in Walrus, and gives judges a proof bundle instead of
            a slide deck.
          </p>
          <div className="button-row" style={{ marginTop: 22 }}>
            <button className="button primary" type="button" onClick={runMission} disabled={running}>
              {running ? "Mission running" : "Run demo mission"}
            </button>
            <button className="button secondary" type="button" onClick={() => resetScenario(scenarioId)}>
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
              <div className="stat-copy">Each step produces a digest and a replayable trail.</div>
            </div>
            <div className="stat">
              <div className="stat-label">Demo target</div>
              <div className="stat-value">2m</div>
              <div className="stat-copy">Short enough for judges, strong enough to feel real.</div>
            </div>
              <div className="stat">
                <div className="stat-label">Deployment</div>
                <div className="stat-value">TBA</div>
                <div className="stat-copy">Still needs real testnet or mainnet deployment before submission.</div>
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
        <div className="card feed">
          <div className="section-head">
            <div className="section-kicker">Live proof feed</div>
            <h2 className="section-title">Watch the mission turn into evidence</h2>
            <p className="section-desc">
              The timeline below is the core demo. It shows agent reasoning, tool use,
              Walrus storage, and the final verification pass.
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
          <div className="proof-bundle">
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

            <div className="journal">
              {journal.map((line, index) => (
                <div className="journal-entry" key={`${line}-${index}`}>
                  {line}
                </div>
              ))}
            </div>
          </div>

          <div className="score-panel">
            <div className="section-head">
              <div className="section-kicker">Judge signals</div>
              <h2 className="section-title">Why this shape wins the room</h2>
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
        </div>
      </section>

      <section className="container grid-two">
        <div className="checklist">
          <div className="section-head">
            <div className="section-kicker">Submission checklist</div>
            <h2 className="section-title">Build toward the judging rules, not just the demo</h2>
            <p className="section-desc">
              This mirrors the handbook so the prototype can be turned into a real
              hackathon submission with minimal rework, but several compliance items still
              require live implementation.
            </p>
          </div>
          <div className="checklist-list">
            {CHECKLIST.map((item) => (
              <div className="check-item" key={item}>
                <div className="check-mark">OK</div>
                <div>
                  <strong>{item}</strong>
                  <div className="check-copy">Ready to map to the actual submission flow.</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="note-panel">
          <div className="section-head">
            <div className="section-kicker">Execution plan</div>
            <h2 className="section-title">Prototype today, real SDKs tomorrow</h2>
          </div>
          <p className="panel-copy">
            The current build is a polished submission prototype with deterministic proof
            generation in the browser. The next step is to wire in the live Sui and
            Walrus SDKs, then swap the simulated route path for a real testnet or mainnet flow.
          </p>
          <div className="mission-list" style={{ marginTop: 18 }}>
            <div className="mission-card">
              <strong>Agentic Web</strong>
              <span>Multi-agent orchestration, tool routing, and a clean demo narrative.</span>
            </div>
            <div className="mission-card">
              <strong>Walrus</strong>
              <span>Immutable storage for hashes, evidence, and replayable receipts.</span>
            </div>
            <div className="mission-card">
              <strong>DeepBook</strong>
              <span>Optional execution route for a high-energy trading or settlement demo.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="container">
        <div className="card card-pad">
          <div className="section-head">
            <div className="section-kicker">Still required</div>
            <h2 className="section-title">What must change before this becomes a compliant final submission</h2>
            <p className="section-desc">
              The current repository is submission-ready in presentation quality, but not
              yet submission-complete in technical compliance.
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
          <h2 className="section-title">ProofFlow AI is ready to become the submission repo</h2>
        </div>
        <p className="footer-copy">
          This repo is initialized as a clean, separate Git project so you can keep the
          hackathon work isolated from the existing workspace. The demo is intentionally
          structured to fit the Overflow rubric, but it still needs the live integrations
          and deployment required for a compliant final submission.
        </p>
        <p className="fine-print">
          Demo mode uses deterministic SHA-256 proof strings in the browser. Replace the
          simulated storage and settlement adapters with live Sui and Walrus integrations
          before final submission, and disclose any simulated behavior honestly in the final demo.
        </p>
      </section>
    </div>
  );
}
