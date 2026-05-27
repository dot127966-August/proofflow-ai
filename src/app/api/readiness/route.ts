import { NextResponse } from "next/server";

import { getSuiReadinessSnapshot } from "@/lib/sui-readiness";

export async function GET() {
  try {
    const readiness = await getSuiReadinessSnapshot();

    return NextResponse.json(readiness);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown readiness API error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
