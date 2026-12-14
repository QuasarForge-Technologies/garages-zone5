// Single source for money calculations shown across the workspace.
// Amounts are handled in whole pesewas internally so sums never drift.

const toPesewas = (value) => Math.round((Number(value) || 0) * 100);
const fromPesewas = (pesewas) => pesewas / 100;

/** Unpaid balance of one bill, never negative. */
export function billBalance(bill) {
  return fromPesewas(Math.max(0, toPesewas(bill.amount) - toPesewas(bill.paid)));
}

/** Whether a bill still has money owed. */
export function billIsOpen(bill) {
  return toPesewas(bill.amount) > toPesewas(bill.paid);
}

/** Totals across a list of bills. */
export function billTotals(bills = []) {
  let billed = 0;
  let collected = 0;
  let outstanding = 0;
  let openCount = 0;
  for (const bill of bills) {
    billed += toPesewas(bill.amount);
    collected += toPesewas(bill.paid);
    const balance = Math.max(0, toPesewas(bill.amount) - toPesewas(bill.paid));
    outstanding += balance;
    if (balance > 0) openCount += 1;
  }
  return {
    billed: fromPesewas(billed),
    collected: fromPesewas(collected),
    outstanding: fromPesewas(outstanding),
    openCount,
  };
}

/** Total of payment records. */
export function paymentsTotal(payments = []) {
  return fromPesewas(payments.reduce((sum, payment) => sum + toPesewas(payment.amount), 0));
}

/** Outstanding balance for one member across their bills. */
export function memberBalance(memberId, bills = []) {
  return billTotals(bills.filter((bill) => bill.memberId === memberId)).outstanding;
}

/** Amount that may still be paid against a bill (used to validate payment entry). */
export function maxPayable(bill) {
  return billBalance(bill);
}
