import { test } from "node:test";
import assert from "node:assert/strict";
import { billBalance, billIsOpen, billTotals, paymentsTotal, memberBalance, maxPayable } from "./finance.js";

test("balance is amount minus paid and never negative", () => {
  assert.equal(billBalance({ amount: 150, paid: 50 }), 100);
  assert.equal(billBalance({ amount: 150, paid: 150 }), 0);
  assert.equal(billBalance({ amount: 100, paid: 120 }), 0);
});

test("float inputs sum exactly to pesewas", () => {
  // 0.1 + 0.2 is 0.30000000000000004 in floating point
  assert.equal(billBalance({ amount: 0.3, paid: 0.1 }), 0.2);
  assert.equal(paymentsTotal([{ amount: 0.1 }, { amount: 0.2 }]), 0.3);
});

test("totals agree: billed - collected = outstanding", () => {
  const bills = [
    { amount: 150, paid: 40.25 },
    { amount: 150, paid: 0 },
    { amount: 99.99, paid: 99.99 },
    { amount: 0.3, paid: 0 },
  ];
  const t = billTotals(bills);
  assert.equal(t.billed, 400.29);
  assert.equal(t.collected, 140.24);
  assert.equal(t.outstanding, 260.05);
  assert.equal(t.billed - t.collected, t.outstanding);
  assert.equal(t.openCount, 3);
});

test("open-bill checks match balances", () => {
  assert.equal(billIsOpen({ amount: 10, paid: 9.99 }), true);
  assert.equal(billIsOpen({ amount: 10, paid: 10 }), false);
  assert.equal(maxPayable({ amount: 10, paid: 4 }), 6);
});

test("member balance only counts that member's bills", () => {
  const bills = [
    { memberId: "A", amount: 150, paid: 50 },
    { memberId: "A", amount: 100, paid: 0 },
    { memberId: "B", amount: 500, paid: 0 },
  ];
  assert.equal(memberBalance("A", bills), 200);
  assert.equal(memberBalance("C", bills), 0);
});

test("empty inputs are zero", () => {
  assert.deepEqual(billTotals([]), { billed: 0, collected: 0, outstanding: 0, openCount: 0 });
  assert.equal(paymentsTotal(undefined), 0);
});
