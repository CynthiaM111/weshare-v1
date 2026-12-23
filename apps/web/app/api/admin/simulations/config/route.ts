import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/admin-api";
import { saveSimulationConfig } from "@/lib/health-admin";

export async function POST(request: Request) {
  if (!requireAdminSession()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    targetSuite?: "core" | "secondary" | "full";
    enabledFeatures?: { core: string[]; secondary: string[] };
    virtualUsers?: number;
    networkProfile?: "wifi" | "4g_rwanda" | "3g_rwanda";
    deviceTiers?: string[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    await saveSimulationConfig({
      targetSuite: body.targetSuite ?? "full",
      enabledFeatures: body.enabledFeatures ?? {
        core: ["search", "booking", "cancel", "driver_summary"],
        secondary: ["reviews", "momo_mock", "gps_mock", "push_mock"],
      },
      virtualUsers: Number(body.virtualUsers ?? 25),
      networkProfile: body.networkProfile ?? "4g_rwanda",
      deviceTiers: body.deviceTiers ?? ["budget_android", "mid_android", "ios"],
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to save config";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
