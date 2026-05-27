import { createHash } from "node:crypto";

import { NextResponse } from "next/server";

import { getDeepBookMarketSnapshot } from "@/lib/deepbook-market";
import { getSuiReadinessSnapshot } from "@/lib/sui-readiness";
import { getSuiNetworkSnapshot } from "@/lib/sui-testnet";
import { uploadProofToWalrus } from "@/lib/walrus";

type ProofRequest = {
  scenarioId: string;
  scenarioName: string;
  prompt: string;
  missionStartedAt?: string;
  timeline: Array<{
    title: string;
    channel: string;
    detail: string;
  }>;
};

function sha256Hex(input: string) {
  return createHash("sha256").update(input).digest("hex");
}

function shortHash(hex: string) {
  return `0x${hex.slice(0, 10)}${hex.slice(-8)}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ProofRequest;

    if (!body.scenarioId || !body.scenarioName || !body.prompt || !Array.isArray(body.timeline)) {
      return NextResponse.json(
        { error: "Invalid proof request payload." },
        { status: 400 }
      );
    }

    const serverTime = new Date().toISOString();
    const missionStartedAt = body.missionStartedAt || serverTime;

    const proofPayload = {
      scenarioId: body.scenarioId,
      scenarioName: body.scenarioName,
      prompt: body.prompt,
      missionStartedAt,
      sealedAt: serverTime,
      timeline: body.timeline,
    };

    const serializedProof = JSON.stringify(proofPayload);
    const taskDigest = sha256Hex(`${body.scenarioId}:${body.prompt}`);
    const routeDigest = sha256Hex(
      `${body.scenarioId}:${body.timeline.map((item) => item.title).join(">")}`
    );
    const settlementDigest = sha256Hex(serializedProof);

    const [sui, walrus, deepBook, readiness] = await Promise.all([
      getSuiNetworkSnapshot(),
      uploadProofToWalrus(serializedProof),
      getDeepBookMarketSnapshot(body.scenarioId === "arb-scout" ? "SUI_DBUSDC" : "WAL_SUI"),
      getSuiReadinessSnapshot(),
    ]);

    const verified = walrus.uploadVerified;
    const verifierSig = `sui_${sui.chainIdentifier}_${settlementDigest.slice(0, 16)}`;

    return NextResponse.json({
      phase: verified ? "verified" : "sealed",
      bundle: {
        taskHash: shortHash(taskDigest),
        routeHash: shortHash(routeDigest),
        walrusCid: `walrus://${walrus.blobId}`,
        verifierSig,
        settlementHash: shortHash(settlementDigest),
      },
      walrus,
      sui,
      deepBook,
      readiness,
      proofPayload,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown proof API error.";
    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}
