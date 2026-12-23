import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/admin-api";
import { queueSimulationRun } from "@/lib/health-admin";

export async function POST(request: Request) {
  if (!requireAdminSession()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let name: string | undefined;
  try {
    const body = (await request.json()) as { name?: string };
    name = body.name;
  } catch {
    // optional body
  }

  try {
    const id = await queueSimulationRun(name);
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to queue simulation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
