import { NextResponse } from "next/server";

import { executeCanaryTransferOnSui } from "@/lib/sui-execution";
import { getSuiReadinessSnapshot } from "@/lib/sui-readiness";
import { getSuiNetworkSnapshot } from "@/lib/sui-testnet";

export async function POST() {
  try {
    const execution = await executeCanaryTransferOnSui();
    const [readiness, sui] = await Promise.all([
      getSuiReadinessSnapshot(),
      getSuiNetworkSnapshot(),
    ]);

    return NextResponse.json({
      readiness,
      sui,
      execution,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown execution API error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
