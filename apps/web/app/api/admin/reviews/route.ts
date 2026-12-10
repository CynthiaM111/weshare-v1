import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/admin-api";
import { getReviewsSummary } from "@/lib/reviews-admin";

export async function GET(request: Request) {
  if (!requireAdminSession()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const days = Math.min(365, Math.max(1, Number(searchParams.get("days") ?? "30") || 30));

  try {
    const summary = await getReviewsSummary(days);
    return NextResponse.json(summary);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load reviews";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
