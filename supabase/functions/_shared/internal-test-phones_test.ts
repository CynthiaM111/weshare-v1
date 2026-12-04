import {
  isInternalTestPhone,
  shouldMockMoMoPayment,
} from "./internal-test-phones.ts";
import { assertEquals } from "./test-assert.ts";

Deno.test("isInternalTestPhone accepts +250780000001–006", () => {
  assertEquals(isInternalTestPhone("+250780000001"), true);
  assertEquals(isInternalTestPhone("+250780000006"), true);
  assertEquals(isInternalTestPhone("250780000003"), true);
  assertEquals(isInternalTestPhone("+250780000007"), false);
  assertEquals(isInternalTestPhone("+250781234567"), false);
});

Deno.test("shouldMockMoMoPayment requires OTP_DEV_BYPASS", () => {
  Deno.env.delete("OTP_DEV_BYPASS");
  assertEquals(shouldMockMoMoPayment("+250780000001"), false);

  Deno.env.set("OTP_DEV_BYPASS", "true");
  assertEquals(shouldMockMoMoPayment("+250780000001"), true);
  assertEquals(shouldMockMoMoPayment("+250781234567"), false);
  Deno.env.delete("OTP_DEV_BYPASS");
});
