import { NextResponse } from "next/server";

import { getSuiBlobObjectSnapshot, getSuiNetworkSnapshot } from "@/lib/sui-testnet";
import { verifyWalrusReadback } from "@/lib/walrus";

type VerifyRequest = {
  walrus: {
    blobId: string;
    blobObjectId?: string | null;
    contentHash: string;
  };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VerifyRequest;

    if (!body.walrus?.blobId || !body.walrus?.contentHash) {
      return NextResponse.json(
        { error: "Invalid verify payload." },
        { status: 400 }
      );
    }

    const [walrusReadback, sui] = await Promise.all([
      verifyWalrusReadback({
        blobId: body.walrus.blobId,
        blobObjectId: body.walrus.blobObjectId || null,
        expectedContentHash: body.walrus.contentHash,
      }),
      getSuiNetworkSnapshot(),
    ]);

    const suiObject = body.walrus.blobObjectId
      ? await getSuiBlobObjectSnapshot(body.walrus.blobObjectId)
      : null;

    const verified =
      walrusReadback.uploadVerified && (suiObject ? suiObject.found : true);

    return NextResponse.json({
      verified,
      checkedAt: new Date().toISOString(),
      walrusReadback,
      sui,
      suiObject,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown verify API error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
