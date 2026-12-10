import { NextResponse } from "next/server";

import { requireAdminSession } from "@/lib/admin-api";
import { setReviewHidden } from "@/lib/reviews-admin";

type Params = { params: { id: string } };

export async function POST(request: Request, { params }: Params) {
  if (!requireAdminSession()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { hidden?: unknown; reason?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (typeof body.hidden !== "boolean") {
    return NextResponse.json({ error: "hidden must be true or false" }, { status: 400 });
  }

  try {
    await setReviewHidden(params.id, body.hidden, body.reason);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
