import { useMemo, useState } from "react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CircleDollarSign, FilePlus2, ReceiptText, Trash2, Wallet } from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { currency, dateLabel } from "../utils/format";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Notice, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

export default function FinancePage() {
  const { members, bills, payments, addBill, removeBill, recordPayment, notify } = useAssociation();
  const [dialog, setDialog] = useState("");
  const [deletingBill, setDeletingBill] = useState(null);
  const [printPayment, setPrintPayment] = useState(null);
  const visibleBills = bills;
  const searchableBills = visibleBills.map((bill) => ({ ...bill, memberName: members.find((member) => member.id === bill.memberId)?.name ?? bill.memberName ?? "" }));
  const visiblePayments = payments;
  const outstanding = visibleBills.reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paid), 0);
  const collected = visibleBills.reduce((sum, bill) => sum + bill.paid, 0);

  const makeBill = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const member = members.find((item) => item.id === form.get("memberId"));
    const category = String(form.get("category"));
    const customDescription = String(form.get("description")).trim();
    if (category === "Other" && !customDescription) {
      notify("Bill not created", "Add a description for an Other charge.");
      return;
    }
    addBill({
      memberId: member.id,
      memberName: member.name,
      category,
      description: category === "Other" ? customDescription : `${category} · ${customDescription || member.name}`,
      amount: Number(form.get("amount")),
      due: String(form.get("due")),
    });
    setDialog("");
  };

  const makePayment = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const saved = recordPayment(String(form.get("billId")), Number(form.get("amount")), String(form.get("method")));
    if (saved) setDialog("");
  };

  const printReceipt = (payment) => {
    setPrintPayment(payment);
    document.body.classList.add("printing");
    window.setTimeout(() => window.print(), 80);
  };

  useEffect(() => {
    const reset = () => {
      document.body.classList.remove("printing");
      setPrintPayment(null);
    };
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);

  const columns = useMemo(() => [
    { key: "id", label: "Bill", sortable: true, render: (bill) => <><p className="font-semibold text-ink">{bill.id}</p><p className="mt-1 text-[10px] text-slate-400">{bill.category}</p></> },
    { key: "memberId", label: "Member", sortable: true, render: (bill) => members.find((member) => member.id === bill.memberId)?.name ?? bill.memberName ?? "Member" },
    { key: "description", label: "Charge", sortable: true },
    { key: "due", label: "Due date", sortable: true, render: (bill) => dateLabel(bill.due) },
    { key: "amount", label: "Amount", sortable: true, render: (bill) => currency(bill.amount) },
    { key: "paid", label: "Paid", sortable: true, render: (bill) => currency(bill.paid) },
    { key: "balance", label: "Balance", sortable: true, sortValue: (bill) => bill.amount - bill.paid, render: (bill) => <span className="font-semibold">{currency(Math.max(0, bill.amount - bill.paid))}</span> },
    { key: "status", label: "Status", sortable: true, render: (bill) => <Badge>{bill.status}</Badge> },
    { key: "actions", label: "", render: (bill) => bill.paid === 0 ? <button aria-label={`Delete bill ${bill.id}`} title="Delete unpaid bill" onClick={() => setDeletingBill(bill)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={14} /></button> : <span className="text-[10px] text-slate-400">History retained</span> },
  ], [members, removeBill]);

  const paymentColumns = [
    { key: "receiptNo", label: "Receipt number", sortable: true, render: (payment) => <><p className="font-semibold text-ink">{payment.receiptNo}</p><p className="mt-1 text-[10px] text-slate-400">{payment.id}</p></> },
    { key: "date", label: "Date", sortable: true, render: (payment) => dateLabel(payment.date) },
    { key: "memberId", label: "Member", render: (payment) => members.find((member) => member.id === payment.memberId)?.name ?? "Member" },
    { key: "amount", label: "Amount", sortable: true, render: (payment) => currency(payment.amount) },
    { key: "method", label: "Method", sortable: true },
    { key: "verification", label: "Verification", render: () => <Badge tone="amber">Unverified</Badge> },
    { key: "print", label: "", render: (payment) => <Button variant="secondary" className="min-h-8 px-2.5 text-xs" onClick={() => printReceipt(payment)}><ReceiptText size={13} />Print</Button> },
  ];

  return <>
    <PageHeading title="Finance" description="Manage membership dues, levies, rent, other charges and payment records." action={<><Button variant="secondary" disabled={!members.length} title={!members.length ? "Register a member before creating a bill" : undefined} onClick={() => setDialog("bill")}><FilePlus2 size={15} />Create bill</Button><Button disabled={!visibleBills.some((bill) => bill.amount > bill.paid)} title={!visibleBills.some((bill) => bill.amount > bill.paid) ? "Create a bill before recording a payment" : undefined} onClick={() => setDialog("payment")}><Wallet size={15} />Record payment</Button></>} />
    <div className="mb-4"><Notice>Payment entries are manual records only. No money is accepted or processed, and receipts are not proof of payment.</Notice></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3"><MetricCard icon={CircleDollarSign} label="Outstanding balance" value={currency(outstanding)} detail="Calculated from current bills" tone="amber" /><MetricCard icon={Wallet} label="Collected" value={currency(collected)} detail="Unverified payment entries" /><MetricCard icon={ReceiptText} label="Payment records" value={String(visiblePayments.length)} detail="Printable receipt records" tone="blue" /></div>
    <Panel title="Bills & charges" description="Membership dues, levies, rent and other association charges.">
      <DataTable rows={searchableBills} columns={columns} searchFields={["id", "category", "description", "memberName"]} statusKey="status" statusOptions={["Pending", "Partially paid", "Paid", "Overdue"]} emptyText="No bills match this view." />
    </Panel>
    <div className="mt-5"><Panel title="Transaction history" description="Receipt references are unique local identifiers; transactions are not verified.">
      <DataTable rows={visiblePayments} columns={paymentColumns} searchFields={["id", "receiptNo", "method", "verification"]} emptyText="No payment transactions are recorded yet." pageSize={6} />
    </Panel></div>
    {dialog === "bill" && <Dialog title="Create a bill" description="Create a local association charge. No payment is processed." onClose={() => setDialog("")}>
      <form onSubmit={makeBill} className="space-y-4">
        <FormField label="Member"><select name="memberId" required className={inputClass} defaultValue=""><option value="" disabled>Select a member</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.memberNo}</option>)}</select></FormField>
        <FormField label="Charge type"><select name="category" className={inputClass}><option>Membership dues</option><option>Workshop levy</option><option>Rent</option><option>Other</option></select></FormField>
        <FormField label="Description"><input name="description" className={inputClass} placeholder="e.g. Annual dues or October workshop rent" /></FormField>
        <div className="grid gap-3 sm:grid-cols-2"><FormField label="Amount (GH₵)"><input name="amount" required type="number" min="0.01" step="0.01" className={inputClass} placeholder="500" /></FormField><FormField label="Due date"><input name="due" required type="date" className={inputClass} min={new Date().toISOString().slice(0, 10)} /></FormField></div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setDialog("")}>Cancel</Button><Button type="submit">Save bill</Button></div>
      </form>
    </Dialog>}
    {dialog === "payment" && <Dialog title="Record a payment entry" description="This records a manual, unverified entry only; it does not process money." onClose={() => setDialog("")}>
      <form onSubmit={makePayment} className="space-y-4">
        <FormField label="Open bill"><select name="billId" required className={inputClass} defaultValue=""><option value="" disabled>Select an open bill</option>{visibleBills.filter((bill) => bill.amount > bill.paid).map((bill) => <option key={bill.id} value={bill.id}>{bill.id} · {members.find((member) => member.id === bill.memberId)?.name} · {currency(bill.amount - bill.paid)} due</option>)}</select></FormField>
        <FormField label="Amount received (GH₵)"><input name="amount" required type="number" min="0.01" step="0.01" className={inputClass} placeholder="250" /></FormField>
        <FormField label="Recorded method"><select name="method" className={inputClass}><option>Mobile money</option><option>Cash</option><option>Bank transfer</option></select></FormField>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setDialog("")}>Cancel</Button><Button type="submit">Record payment entry</Button></div>
      </form>
    </Dialog>}
    {deletingBill && <ConfirmDialog title="Delete unpaid bill?" description={`Remove ${deletingBill.id} from this browser? Bills with a payment history are retained.`} confirmText="Delete bill" onCancel={() => setDeletingBill(null)} onConfirm={() => { removeBill(deletingBill.id); setDeletingBill(null); }} />}
    {printPayment && createPortal(<section className="print-receipt mx-auto hidden max-w-xl border-2 border-slate-800 p-10 text-slate-900">
      <div className="border-b-2 border-slate-800 pb-5 text-center"><img src="/gnag-zone5-logo.png" alt="GNAG Zone 5" className="mx-auto mb-3 h-16 w-16 object-contain" /><h1 className="text-xl font-bold">National Association of Garages</h1><p className="text-sm">Zone 5 · Ghana</p></div>
      <div className="py-5 text-center"><h2 className="text-lg font-bold uppercase tracking-widest">Payment entry receipt</h2><p className="mt-2 font-mono text-sm">{printPayment.receiptNo}</p></div>
      <div className="space-y-3 border-y border-slate-300 py-5 text-sm"><div className="flex justify-between"><span>Member</span><strong>{members.find((member) => member.id === printPayment.memberId)?.name ?? "Member"}</strong></div><div className="flex justify-between"><span>Member number</span><strong>{members.find((member) => member.id === printPayment.memberId)?.memberNo ?? "—"}</strong></div><div className="flex justify-between"><span>Bill</span><strong>{bills.find((bill) => bill.id === printPayment.billId)?.description ?? "Association charge"}</strong></div><div className="flex justify-between"><span>Payment date</span><strong>{dateLabel(printPayment.date)}</strong></div><div className="flex justify-between"><span>Method</span><strong>{printPayment.method}</strong></div><div className="flex justify-between text-base"><span>Amount recorded</span><strong>{currency(printPayment.amount)}</strong></div></div>
      <p className="mt-5 text-center text-xs font-bold uppercase text-rose-700">Unverified local record · not proof of payment</p>
    </section>, document.body)}
  </>;
}
