import { parseDepositCallback, parsePawapayEntityStatus } from "./pawapay-parse.ts";
import { assertEquals } from "./test-assert.ts";

Deno.test("parsePawapayEntityStatus unwraps FOUND responses", () => {
  assertEquals(
    parsePawapayEntityStatus({
      status: "FOUND",
      data: { status: "COMPLETED" },
    }),
    "COMPLETED",
  );
});

Deno.test("parsePawapayEntityStatus returns NOT_FOUND", () => {
  assertEquals(parsePawapayEntityStatus({ status: "NOT_FOUND" }), "NOT_FOUND");
});

Deno.test("parsePawapayEntityStatus falls back to wrapper or UNKNOWN", () => {
  assertEquals(parsePawapayEntityStatus({ status: "PENDING" }), "PENDING");
  assertEquals(parsePawapayEntityStatus({}), "UNKNOWN");
});

Deno.test("parseDepositCallback reads top-level depositId and nested status", () => {
  assertEquals(
    parseDepositCallback({
      depositId: "dep-1",
      data: { status: "COMPLETED" },
    }),
    { depositId: "dep-1", status: "COMPLETED" },
  );
});

Deno.test("parseDepositCallback falls back to nested depositId and top-level status", () => {
  assertEquals(
    parseDepositCallback({
      status: "FAILED",
      data: { depositId: "dep-2" },
    }),
    { depositId: "dep-2", status: "FAILED" },
  );
});
