/** Tiny assert helpers so Deno tests need no remote std imports. */
export function assertEquals(actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`assertEquals failed:\n  actual:   ${a}\n  expected: ${e}`);
  }
}
