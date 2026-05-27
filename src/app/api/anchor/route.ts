import { NextResponse } from "next/server";

import { anchorProofOnSui } from "@/lib/proof-anchor";
import { getSuiReadinessSnapshot } from "@/lib/sui-readiness";
import { getSuiNetworkSnapshot } from "@/lib/sui-testnet";

type AnchorRequest = {
  scenarioId: string;
  walrus: {
    blobId: string;
    blobObjectId?: string | null;
    contentHash: string;
  };
  verifierSig: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnchorRequest;

    if (
      !body.scenarioId ||
      !body.verifierSig ||
      !body.walrus?.blobId ||
      !body.walrus?.contentHash
    ) {
      return NextResponse.json(
        { error: "Invalid anchor payload." },
        { status: 400 }
      );
    }

    const anchor = await anchorProofOnSui({
      contentHash: body.walrus.contentHash,
      blobId: body.walrus.blobId,
      blobObjectId: body.walrus.blobObjectId || null,
      scenarioId: body.scenarioId,
      verifierSig: body.verifierSig,
    });

    const [readiness, sui] = await Promise.all([
      getSuiReadinessSnapshot(),
      getSuiNetworkSnapshot(),
    ]);

    return NextResponse.json({
      readiness,
      sui,
      anchor,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown anchor API error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
