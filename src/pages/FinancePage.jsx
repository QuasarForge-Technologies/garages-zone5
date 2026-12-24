import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  Check,
  CheckSquare,
  CircleDollarSign,
  FilePlus2,
  Filter,
  Mail,
  Phone,
  Plus,
  ReceiptText,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  User,
  Users,
  Wallet,
  X,
Printer
} from "lucide-react";
import { useAuth } from "../hooks/AuthProvider";
import { useAssociation } from "../hooks/AssociationProvider";
import { ASSOCIATION_CONTACT } from "../components/ContactDetails";
import { billBalance, billIsOpen, billTotals } from "../utils/finance";
import { currency, dateLabel, getInitials } from "../utils/format";
import { scrollToId } from "../utils/navigation";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

const BILL_CATEGORIES = [
  "Land rent",
  "Business operating Permit",
  "Property rate",
  "Dues/Subscription",
  "Office upkeep",
  "Development levy",
  "Arrears",
  "20% interest",
];

export default function FinancePage() {
  const { members, workshops, bills, payments, addBill, addBatchBills, removeBill, recordMemberPayment, notify } = useAssociation();
  const { user } = useAuth();
  const isChairman = user?.role === "Chairman";
  const [dialog, setDialog] = useState("");
  const [deletingBill, setDeletingBill] = useState(null);
  const [printPayment, setPrintPayment] = useState(null);
  const [openMemberKey, setOpenMemberKey] = useState("");
  const [printStatement, setPrintStatement] = useState(null); // { memberId } where memberId is "all" or a member id
  const [statementMemberId, setStatementMemberId] = useState("all");

  // Bill creation form mode and state
  const [billMode, setBillMode] = useState("multi"); // "multi" | "single"
  const [billMemberId, setBillMemberId] = useState("");
  const [billPayerName, setBillPayerName] = useState("");
  const [billEmail, setBillEmail] = useState("");
  const [billPhone, setBillPhone] = useState("");
  const [billCategory, setBillCategory] = useState(BILL_CATEGORIES[0]);
  const [selectedCategories, setSelectedCategories] = useState(() => new Set([BILL_CATEGORIES[0]]));
  const [categoryAmounts, setCategoryAmounts] = useState(() =>
    Object.fromEntries(BILL_CATEGORIES.map((c) => [c, 150]))
  );
  const [billDescription, setBillDescription] = useState("");
  const [billDue, setBillDue] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [uniformAmount, setUniformAmount] = useState(150);
  const [workshopFilter, setWorkshopFilter] = useState("all");
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState(new Set());
  const [allocations, setAllocations] = useState({}); // { [memberId]: { amount: number, email: string, phone: string } }

  // Payment form state
  const [paymentMemberId, setPaymentMemberId] = useState("");
  const [paymentEmail, setPaymentEmail] = useState("");
  const [paymentPhone, setPaymentPhone] = useState("");

  const visibleBills = bills;

  const cents = (value) => Math.round(value * 100) / 100;
  // One row per member: their cumulative balance across all bills. Bills with no member link group by name.
  const memberKeyOf = (bill) => bill.memberId || `name:${bill.memberName || "Unknown"}`;
  const memberBalances = useMemo(() => {
    const groups = new Map();
    for (const bill of visibleBills) {
      const key = memberKeyOf(bill);
      const member = members.find((item) => item.id === bill.memberId);
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          name: member?.name ?? bill.memberName ?? "Member",
          memberNo: member?.memberNo ?? "",
          billCount: 0,
          billed: 0,
          paid: 0,
          owed: 0,
          nextDue: "",
        });
      }
      const g = groups.get(key);
      g.billCount += 1;
      g.billed = cents(g.billed + bill.amount);
      g.paid = cents(g.paid + bill.paid);
      g.owed = cents(g.owed + billBalance(bill));
      if (billIsOpen(bill) && (!g.nextDue || bill.due < g.nextDue)) g.nextDue = bill.due;
    }
    return [...groups.values()].sort((a, b) => b.owed - a.owed || a.name.localeCompare(b.name));
  }, [visibleBills, members]);
  const openMember = memberBalances.find((item) => item.key === openMemberKey);
  const openMemberBills = openMember ? visibleBills.filter((bill) => memberKeyOf(bill) === openMember.key) : [];
  const searchableBills = visibleBills.map((bill) => ({
    ...bill,
    memberName: members.find((member) => member.id === bill.memberId)?.name ?? bill.memberName ?? "",
  }));
  const visiblePayments = payments;
  const { outstanding, collected } = billTotals(visibleBills);

  // Sync bill dialog member selection (single mode)

  // Sync payment dialog bill selection
  // A member's cumulative balance: everything still owed across all their open bills.
  const memberOwed = (memberId) =>
    billTotals(bills.filter((bill) => bill.memberId === memberId && billIsOpen(bill))).outstanding;
  const membersWhoOwe = members.filter((member) => memberOwed(member.id) > 0);
  const paymentOwed = paymentMemberId ? memberOwed(paymentMemberId) : 0;

  const handlePaymentMemberChange = (memberId) => {
    setPaymentMemberId(memberId);
    const m = members.find((item) => item.id === memberId);
    if (m) {
      setPaymentEmail(m.email || "");
      setPaymentPhone(m.phone || "");
    }
  };

  // Choosing a registered member fills in their name and contact details; typing a name instead makes a bill with no member.
  const handleBillMemberChange = (memberId) => {
    setBillMemberId(memberId);
    const m = members.find((item) => item.id === memberId);
    setBillPayerName(m?.name || "");
    setBillEmail(m?.email || "");
    setBillPhone(m?.phone || "");
  };

  const openBillDialog = () => {
    setBillMemberId("");
    setBillPayerName("");
    setBillEmail("");
    setBillPhone("");
    setBillCategory(BILL_CATEGORIES[0]);
    setSelectedCategories(new Set([BILL_CATEGORIES[0]]));
    setCategoryAmounts(Object.fromEntries(BILL_CATEGORIES.map((c) => [c, 150])));
    setBillDescription("");
    const d = new Date();
    d.setDate(d.getDate() + 14);
    setBillDue(d.toISOString().slice(0, 10));

    // Initialize allocations for each member
    const initialAlloc = {};
    const initialSelected = new Set();
    members.forEach((m) => {
      initialAlloc[m.id] = {
        amount: 150,
        email: m.email || "",
        phone: m.phone || "",
      };
      initialSelected.add(m.id);
    });
    setAllocations(initialAlloc);
    setSelectedMemberIds(initialSelected);
    setUniformAmount(150);
    setWorkshopFilter("all");
    setMemberSearch("");
    setBillMode("multi");
    setDialog("bill");
  };

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (workshopFilter !== "all" && m.workshopId !== workshopFilter) return false;
      if (memberSearch.trim()) {
        const q = memberSearch.toLowerCase();
        const matchName = m.name?.toLowerCase().includes(q);
        const matchNo = m.memberNo?.toLowerCase().includes(q);
        const matchPhone = m.phone?.includes(q);
        if (!matchName && !matchNo && !matchPhone) return false;
      }
      return true;
    });
  }, [members, workshopFilter, memberSearch]);

  const toggleSelectMember = (id) => {
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      filteredMembers.forEach((m) => next.add(m.id));
      return next;
    });
  };

  const deselectAllFiltered = () => {
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      filteredMembers.forEach((m) => next.delete(m.id));
      return next;
    });
  };

  const applyUniformAmount = () => {
    const amt = Number(uniformAmount);
    if (!amt || amt <= 0) {
      notify("Invalid amount", "Enter a positive amount to apply to all selected members.");
      return;
    }
    setAllocations((prev) => {
      const next = { ...prev };
      selectedMemberIds.forEach((id) => {
        next[id] = {
          ...next[id],
          amount: amt,
        };
      });
      return next;
    });
    notify("Amount applied", `Set GH₵ ${amt.toFixed(2)} for ${selectedMemberIds.size} selected member(s).`);
  };

  const updateMemberAllocation = (id, field, value) => {
    setAllocations((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value,
      },
    }));
  };

  const toggleCategory = (cat) => {
    const next = new Set(selectedCategories);
    if (next.has(cat)) next.delete(cat);
    else next.add(cat);
    setSelectedCategories(next);
    setBillCategory(Array.from(next)[0] || BILL_CATEGORIES[0]);
  };

  const selectAllCategories = () => {
    setSelectedCategories(new Set(BILL_CATEGORIES));
    setBillCategory(BILL_CATEGORIES[0]);
  };

  const clearAllCategories = () => {
    setSelectedCategories(new Set());
  };

  const handleDropdownCategoryChange = (cat) => {
    setBillCategory(cat);
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      next.add(cat);
      return next;
    });
  };

  const updateCategoryAmount = (cat, val) => {
    setCategoryAmounts((prev) => ({ ...prev, [cat]: val }));
  };

  const selectedCategoryList = useMemo(
    () => BILL_CATEGORIES.filter((c) => selectedCategories.has(c)),
    [selectedCategories]
  );

  const selectedCategoriesTotal = useMemo(
    () => selectedCategoryList.reduce((sum, cat) => sum + (Number(categoryAmounts[cat]) || 0), 0),
    [selectedCategoryList, categoryAmounts]
  );

  const totalAllocatedAmount = useMemo(() => {
    if (selectedCategoryList.length > 1) {
      return selectedMemberIds.size * selectedCategoriesTotal;
    }
    return Array.from(selectedMemberIds).reduce((sum, id) => {
      const amt = Number(allocations[id]?.amount) || 0;
      return sum + amt;
    }, 0);
  }, [selectedMemberIds, allocations, selectedCategoryList.length, selectedCategoriesTotal]);

  const openPaymentDialog = () => {
    const firstMember = members.find((item) => memberOwed(item.id) > 0);
    setPaymentMemberId(firstMember?.id || "");
    setPaymentEmail(firstMember?.email || "");
    setPaymentPhone(firstMember?.phone || "");
    setDialog("payment");
  };

  const makeBill = async (event) => {
    event.preventDefault();

    if (selectedCategoryList.length === 0) {
      notify("No bill category selected", "Please select at least one bill category.");
      return;
    }

    for (const cat of selectedCategoryList) {
      const catAmt = Number(categoryAmounts[cat]);
      if (!catAmt || catAmt <= 0) {
        notify("Invalid category amount", `Enter a valid amount greater than 0 for "${cat}".`);
        return;
      }
    }

    if (billMode === "single") {
      const form = new FormData(event.currentTarget);
      // A registered member (if chosen) links the bill; otherwise the bill is raised for the typed name.
      const payerName = String(form.get("payerName") || billPayerName).trim();
      if (!payerName) {
        notify("Name required", "Choose a member or type a name.");
        return;
      }
      const member = { id: billMemberId, name: payerName };
      const customDescription = billDescription.trim();
      const targetEmail = String(form.get("memberEmail") || billEmail).trim();
      const targetPhone = String(form.get("memberPhone") || billPhone).trim();
      const targetDue = String(form.get("due") || billDue);

      if (selectedCategoryList.length === 1) {
        const cat = selectedCategoryList[0];
        const ok = await addBill({
          memberId: member.id,
          memberName: member.name,
          category: cat,
          description: customDescription ? `${cat} · ${customDescription}` : `${cat} · ${member.name}`,
          amount: Number(categoryAmounts[cat]),
          due: targetDue,
          memberEmail: targetEmail,
          memberPhone: targetPhone,
        });
        if (ok) setDialog("");
      } else {
        const billsPayload = selectedCategoryList.map((cat) => ({
          memberId: member.id,
          memberName: member.name,
          amount: Number(categoryAmounts[cat]),
          memberEmail: targetEmail,
          memberPhone: targetPhone,
          description: customDescription ? `${cat} · ${customDescription}` : `${cat} · ${member.name}`,
        }));
        const ok = await addBatchBills({
          category: "",
          description: customDescription || "Multiple categories",
          due: targetDue,
          bills: billsPayload,
        });
        if (ok) setDialog("");
      }
    } else {
      if (selectedMemberIds.size === 0) {
        notify("No members selected", "Please select at least one member to assign a bill.");
        return;
      }

      const selectedList = members.filter((m) => selectedMemberIds.has(m.id));
      let billsPayload = [];

      if (selectedCategoryList.length === 1) {
        const cat = selectedCategoryList[0];
        for (const m of selectedList) {
          const amt = Number(allocations[m.id]?.amount);
          if (!amt || amt <= 0) {
            notify("Invalid allocation", `Please specify a valid amount greater than 0 for ${m.name}.`);
            return;
          }
        }
        billsPayload = selectedList.map((m) => {
          const alloc = allocations[m.id] || {};
          return {
            memberId: m.id,
            memberName: m.name,
            amount: Number(alloc.amount) || Number(categoryAmounts[cat]) || 100,
            memberEmail: String(alloc.email || m.email || "").trim(),
            memberPhone: String(alloc.phone || m.phone || "").trim(),
            description: billDescription ? `${cat} · ${billDescription}` : `${cat} · ${m.name}`,
          };
        });
      } else {
        billsPayload = selectedList.flatMap((m) => {
          const alloc = allocations[m.id] || {};
          return selectedCategoryList.map((cat) => ({
            memberId: m.id,
            memberName: m.name,
            amount: Number(categoryAmounts[cat]),
            memberEmail: String(alloc.email || m.email || "").trim(),
            memberPhone: String(alloc.phone || m.phone || "").trim(),
            description: billDescription ? `${cat} · ${billDescription}` : `${cat} · ${m.name}`,
          }));
        });
      }

      const ok = await addBatchBills({
        category: selectedCategoryList.length === 1 ? selectedCategoryList[0] : "",
        description: billDescription || selectedCategoryList.join(", "),
        due: billDue,
        bills: billsPayload,
      });

      if (ok) {
        setDialog("");
      }
    }
  };

  const makePayment = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const targetMemberId = paymentMemberId || String(form.get("memberId"));
    const targetAmount = Number(form.get("amount"));
    const targetMethod = String(form.get("method"));
    const targetEmail = String(form.get("memberEmail") || paymentEmail).trim();
    const targetPhone = String(form.get("memberPhone") || paymentPhone).trim();

    const saved = await recordMemberPayment(targetMemberId, targetAmount, targetMethod, targetEmail, targetPhone);
    if (saved) setDialog("");
  };

  const printStatementNow = () => {
    setPrintStatement({ memberId: statementMemberId });
    setDialog("");
    document.body.classList.add("printing");
    window.setTimeout(() => window.print(), 80);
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
      setPrintStatement(null);
    };
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);

  const columns = useMemo(
    () => [
      {
        key: "id",
        label: "Bill",
        sortable: true,
        render: (bill) => (
          <>
            <p className="font-semibold text-ink">{bill.id}</p>
            <p className="mt-1 text-[10px] text-slate-400">{bill.category}</p>
          </>
        ),
      },
      {
        key: "memberId",
        label: "Member",
        sortable: true,
        render: (bill) => members.find((member) => member.id === bill.memberId)?.name ?? bill.memberName ?? "Member",
      },
      { key: "description", label: "Charge", sortable: true },
      { key: "due", label: "Due date", sortable: true, render: (bill) => dateLabel(bill.due) },
      { key: "amount", label: "Amount", sortable: true, render: (bill) => currency(bill.amount) },
      { key: "paid", label: "Paid", sortable: true, render: (bill) => currency(bill.paid) },
      {
        key: "balance",
        label: "Balance",
        sortable: true,
        sortValue: (bill) => billBalance(bill),
        render: (bill) => <span className="font-semibold">{currency(billBalance(bill))}</span>,
      },
      { key: "status", label: "Status", sortable: true, render: (bill) => <Badge>{bill.status}</Badge> },
      {
        key: "actions",
        label: "",
        render: (bill) =>
          bill.paid === 0 && isChairman ? (
            <button
              aria-label={`Delete bill ${bill.id}`}
              title="Delete unpaid bill"
              onClick={() => setDeletingBill(bill)}
              className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 size={14} />
            </button>
          ) : (
            <span className="text-[10px] text-slate-400">History retained</span>
          ),
      },
    ],
    [members, removeBill, isChairman]
  );

  const paymentColumns = [
    {
      key: "receiptNo",
      label: "Receipt number",
      sortable: true,
      render: (payment) => (
        <>
          <p className="font-semibold text-ink">{payment.receiptNo}</p>
          <p className="mt-1 text-[10px] text-slate-400">{payment.id}</p>
        </>
      ),
    },
    { key: "date", label: "Date", sortable: true, render: (payment) => dateLabel(payment.date) },
    {
      key: "memberId",
      label: "Member",
      render: (payment) => members.find((member) => member.id === payment.memberId)?.name ?? "Member",
    },
    { key: "amount", label: "Amount", sortable: true, render: (payment) => currency(payment.amount) },
    { key: "method", label: "Method", sortable: true },
    { key: "verification", label: "Verification", render: () => <Badge tone="amber">Unverified</Badge> },
    {
      key: "print",
      label: "",
      render: (payment) => (
        <Button variant="secondary" className="min-h-8 px-2.5 text-xs" onClick={() => printReceipt(payment)}>
          <ReceiptText size={13} />
          Print
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeading
        title="Finance"
        description="Manage membership dues, levies, rent, other charges and payment records."
        action={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setStatementMemberId("all");
                setDialog("statement");
              }}
            >
              <Printer size={15} />
              Print statement
            </Button>
            <Button
              variant="secondary"
              onClick={openBillDialog}
            >
              <FilePlus2 size={15} />
              Create bill
            </Button>
            <Button
              disabled={!visibleBills.some(billIsOpen)}
              title={
                !visibleBills.some(billIsOpen)
                  ? "Create a bill before recording a payment"
                  : undefined
              }
              onClick={openPaymentDialog}
            >
              <Wallet size={15} />
              Record payment
            </Button>
          </>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MetricCard
          icon={CircleDollarSign}
          label="Outstanding balance"
          value={currency(outstanding)}
          detail="Calculated from current bills"
          tone="amber"
          onClick={() => scrollToId("bills-register")}
        />
        <MetricCard icon={Wallet} label="Collected" value={currency(collected)} detail="Recorded payment entries" onClick={() => scrollToId("transaction-history")} />
        <MetricCard
          icon={ReceiptText}
          label="Payment records"
          value={String(visiblePayments.length)}
          detail="Official receipt records"
          tone="blue"
          onClick={() => scrollToId("transaction-history")}
        />
      </div>
      <div id="bills-register"><Panel title="Bills & charges" description="Membership dues, levies, rent and other association charges.">
        <DataTable
          rows={memberBalances}
          columns={[
            {
              key: "name",
              label: "Member",
              sortable: true,
              render: (row) => (
                <>
                  <p className="font-semibold text-ink">{row.name}</p>
                  {row.memberNo && <p className="mt-1 text-[10px] text-slate-400">{row.memberNo}</p>}
                </>
              ),
            },
            { key: "billCount", label: "Bills", sortable: true },
            { key: "billed", label: "Billed", sortable: true, render: (row) => currency(row.billed) },
            { key: "paid", label: "Paid", sortable: true, render: (row) => currency(row.paid) },
            {
              key: "owed",
              label: "Cumulative owed",
              sortable: true,
              render: (row) => <span className="font-semibold">{currency(row.owed)}</span>,
            },
            {
              key: "status",
              label: "Status",
              sortable: true,
              sortValue: (row) => (row.owed > 0 ? "Owes" : "Settled"),
              render: (row) => <Badge tone={row.owed > 0 ? "amber" : "green"}>{row.owed > 0 ? "Owes" : "Settled"}</Badge>,
            },
            {
              key: "actions",
              label: "",
              render: (row) => (
                <Button variant="quiet" className="min-h-8 px-2 text-xs" onClick={() => { setOpenMemberKey(row.key); setDialog("member-bills"); }}>
                  View bills
                </Button>
              ),
            },
          ]}
          searchFields={["name", "memberNo"]}
          emptyText="No members or charges yet."
        />
      </Panel></div>
      <div className="mt-5" id="transaction-history">
        <Panel
          title="Transaction history"
          description="Receipt references are unique local identifiers; receipts are emailed to members."
        >
          <DataTable
            rows={visiblePayments}
            columns={paymentColumns}
            searchFields={["id", "receiptNo", "method", "verification"]}
            emptyText="No payment transactions are recorded yet."
            pageSize={6}
          />
        </Panel>
      </div>

      {/* DIALOG: CREATE & ALLOCATE BILLS */}
      {dialog === "bill" && (
        <Dialog
          title="Create & Assign Bills"
          description="Select the members you want to assign and allocate an amount to each bill."
          onClose={() => setDialog("")}
          wide
        >
          <form onSubmit={makeBill} className="space-y-4">
            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setBillMode("multi")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                  billMode === "multi"
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Users size={14} className={billMode === "multi" ? "text-brand" : ""} />
                Assign to Multiple Members ({selectedMemberIds.size} selected)
              </button>
              <button
                type="button"
                onClick={() => setBillMode("single")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                  billMode === "single"
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <User size={14} className={billMode === "single" ? "text-brand" : ""} />
                Single Member Bill
              </button>
            </div>

            {billMode === "multi" ? (
              <div className="space-y-4">
                {/* 1. General Charge Details */}
                <div className="grid gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <FormField label="Charge Category">
                    <select
                      value={billCategory}
                      onChange={(e) => handleDropdownCategoryChange(e.target.value)}
                      className={inputClass}
                    >
                      {BILL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="Bill Description" hint="(Optional)">
                    <input
                      value={billDescription}
                      onChange={(e) => setBillDescription(e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Annual Dues 2026 or Q1"
                    />
                  </FormField>

                  <FormField label="Due Date">
                    <input
                      type="date"
                      value={billDue}
                      onChange={(e) => setBillDue(e.target.value)}
                      className={inputClass}
                      min={new Date().toISOString().slice(0, 10)}
                      required
                    />
                  </FormField>
                </div>

                {/* 1b. Select / Deselect Bill Categories & Assign Amount to Each */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Bill Categories ({selectedCategoryList.length} of {BILL_CATEGORIES.length} selected)
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Select or deselect categories and assign an amount to each bill.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={selectAllCategories}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={clearAllCategories}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {BILL_CATEGORIES.map((cat) => {
                      const checked = selectedCategories.has(cat);
                      return (
                        <div
                          key={cat}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition ${
                            checked
                              ? "border-emerald-200 bg-emerald-50/50"
                              : "border-slate-200 bg-slate-50/40 opacity-75"
                          }`}
                        >
                          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-xs font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCategory(cat)}
                              className="h-4 w-4 rounded text-brand focus:ring-brand"
                            />
                            <span className="truncate">{cat}</span>
                          </label>
                          <div className="relative w-28 shrink-0">
                            <span className="pointer-events-none absolute left-2 top-1.5 text-[10px] font-semibold text-slate-400">
                              GH₵
                            </span>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              disabled={!checked}
                              value={categoryAmounts[cat] ?? ""}
                              onChange={(e) => updateCategoryAmount(cat, e.target.value)}
                              className={`h-7 w-full rounded-md border pl-8 pr-2 text-xs font-semibold ${
                                checked
                                  ? "border-emerald-300 bg-white text-slate-900 focus:border-brand focus:outline-none"
                                  : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Selection Controls & Filters */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <Users size={14} className="text-brand" />
                        Select Members & Allocate Amounts
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Showing {filteredMembers.length} members · {selectedMemberIds.size} selected for this billing run
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={selectAllFiltered}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Select All ({filteredMembers.length})
                      </button>
                      <button
                        type="button"
                        onClick={deselectAllFiltered}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="relative">
                      <Search size={14} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Filter by member name, phone, or ID..."
                        className={`${inputClass} pl-8 text-xs`}
                      />
                    </div>

                    <div className="relative">
                      <Building2 size={14} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
                      <select
                        value={workshopFilter}
                        onChange={(e) => setWorkshopFilter(e.target.value)}
                        className={`${inputClass} pl-8 text-xs`}
                      >
                        <option value="all">All Companies / Workshops</option>
                        {workshops?.map((shop) => (
                          <option key={shop.id} value={shop.id}>
                            {shop.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Uniform Amount Quick-Fill Tool */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-100 bg-emerald-50/60 p-2.5">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal size={14} className="text-emerald-700" />
                      <span className="text-xs font-semibold text-emerald-900">
                        Quick-Fill Uniform Amount for Selected:
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative w-32">
                        <span className="pointer-events-none absolute left-2.5 top-2 text-xs font-medium text-slate-400">
                          GH₵
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={uniformAmount}
                          onChange={(e) => setUniformAmount(e.target.value)}
                          className="h-8 w-full rounded-lg border border-emerald-300 bg-white pl-10 pr-2 text-xs font-semibold text-slate-800 shadow-sm focus:border-brand focus:outline-none"
                          placeholder="150"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={applyUniformAmount}
                        disabled={selectedMemberIds.size === 0}
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-40"
                      >
                        Apply to Selected
                      </button>
                    </div>
                  </div>

                  {/* Member Allocation Table */}
                  <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white shadow-inner">
                    {filteredMembers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No members match your current filter.
                      </div>
                    ) : (
                      filteredMembers.map((member) => {
                        const isSelected = selectedMemberIds.has(member.id);
                        const alloc = allocations[member.id] || { amount: 150, email: member.email || "", phone: member.phone || "" };
                        const shop = workshops?.find((w) => w.id === member.workshopId);

                        return (
                          <div
                            key={member.id}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 transition ${
                              isSelected ? "bg-emerald-50/30" : "bg-white opacity-60"
                            }`}
                          >
                            {/* Checkbox & Member Profile */}
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectMember(member.id)}
                                className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand cursor-pointer"
                              />

                              {member.photo ? (
                                <img
                                  src={member.photo}
                                  alt={member.name}
                                  className="h-8 w-8 rounded-full object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand shrink-0">
                                  {getInitials(member.name)}
                                </span>
                              )}

                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-semibold text-xs text-ink">{member.name}</span>
                                  <span className="font-mono text-[10px] text-slate-400 font-medium">
                                    {member.memberNo}
                                  </span>
                                  {shop && (
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
                                      {shop.name}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                                  <span>{member.phone}</span>
                                  {member.email && <span>· {member.email}</span>}
                                </div>
                              </div>
                            </div>

                            {/* Allocated Amount & Recipient Email */}
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="w-36">
                                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                  Allocated Amount
                                </label>
                                <div className="relative">
                                  <span className="pointer-events-none absolute left-2.5 top-1.5 text-[11px] font-semibold text-slate-400">
                                    GH₵
                                  </span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    disabled={!isSelected}
                                    value={alloc.amount ?? ""}
                                    onChange={(e) => updateMemberAllocation(member.id, "amount", e.target.value)}
                                    placeholder="Amount"
                                    className={`h-8 w-full rounded-lg border pl-9 pr-2 text-xs font-bold shadow-sm transition ${
                                      isSelected
                                        ? "border-emerald-300 bg-white text-slate-900 focus:border-brand focus:outline-none"
                                        : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                                    }`}
                                  />
                                </div>
                              </div>

                              <div className="w-48 hidden md:block">
                                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                  Notice Email
                                </label>
                                <input
                                  type="email"
                                  disabled={!isSelected}
                                  value={alloc.email ?? ""}
                                  onChange={(e) => updateMemberAllocation(member.id, "email", e.target.value)}
                                  placeholder="member@email.com"
                                  className={`h-8 w-full rounded-lg border px-2 text-[11px] shadow-sm transition ${
                                    isSelected
                                      ? "border-slate-200 bg-white text-slate-700 focus:border-brand focus:outline-none"
                                      : "border-slate-100 bg-slate-100 text-slate-400 cursor-not-allowed"
                                  }`}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* 3. Realtime Summary Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <div>
                    <span className="text-xs text-emerald-800 font-semibold block">
                      Total Allocated Billing
                    </span>
                    <span className="text-lg font-bold text-emerald-950 font-mono">
                      {currency(totalAllocatedAmount)}
                    </span>
                    <span className="text-[11px] text-emerald-700 block">
                      Across {selectedMemberIds.size} assigned member{selectedMemberIds.size === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-medium">
                    <Mail size={14} className="text-emerald-600" />
                    <span>Invoices will be emailed via Resend</span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <Button type="button" variant="secondary" onClick={() => setDialog("")}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={selectedMemberIds.size === 0}>
                    Create & Allocate {selectedMemberIds.size} Bills ({currency(totalAllocatedAmount)})
                  </Button>
                </div>
              </div>
            ) : (
              /* Single Member Mode */
              <div className="space-y-4">
                <FormField label="Existing member" hint="(Optional)">
                  <select
                    value={billMemberId}
                    onChange={(e) => handleBillMemberChange(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Not a registered member</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name} · {member.memberNo}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Name on the bill" hint="(Required; filled in when you choose a member)">
                  <input
                    name="payerName"
                    value={billPayerName}
                    onChange={(e) => {
                      setBillPayerName(e.target.value);
                      setBillMemberId("");
                    }}
                    required
                    placeholder="e.g. Kwesi Mensah"
                    className={inputClass}
                  />
                </FormField>

                {/* Email & Phone input box */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Mail size={15} className="text-brand" />
                      Member Notification Details
                    </span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Resend Email
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-4">
                    The member will receive a formal invoice notice with payment instructions at this email address.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField label="Email Address" hint="(Optional, for the invoice)">
                      <input
                        type="email"
                        name="memberEmail"
                        value={billEmail}
                        onChange={(e) => setBillEmail(e.target.value)}
                        placeholder="e.g. member@gmail.com"
                        className={inputClass}
                      />
                    </FormField>
                    <FormField label="Member Phone Number">
                      <input
                        type="tel"
                        name="memberPhone"
                        value={billPhone}
                        onChange={(e) => setBillPhone(e.target.value)}
                        placeholder="+233 24 000 0000"
                        className={inputClass}
                      />
                    </FormField>
                  </div>
                </div>

                <FormField label="Charge Category">
                  <select
                    value={billCategory}
                    onChange={(e) => handleDropdownCategoryChange(e.target.value)}
                    className={inputClass}
                  >
                    {BILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </FormField>

                {/* Select / Deselect Bill Categories & Assign Amount */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Bill Categories ({selectedCategoryList.length} selected)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={selectAllCategories}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={clearAllCategories}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {BILL_CATEGORIES.map((cat) => {
                      const checked = selectedCategories.has(cat);
                      return (
                        <div
                          key={cat}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition ${
                            checked
                              ? "border-emerald-200 bg-emerald-50/50"
                              : "border-slate-200 bg-slate-50/40 opacity-75"
                          }`}
                        >
                          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-xs font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCategory(cat)}
                              className="h-4 w-4 rounded text-brand focus:ring-brand"
                            />
                            <span className="truncate">{cat}</span>
                          </label>
                          <div className="relative w-28 shrink-0">
                            <span className="pointer-events-none absolute left-2 top-1.5 text-[10px] font-semibold text-slate-400">
                              GH₵
                            </span>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              disabled={!checked}
                              value={categoryAmounts[cat] ?? ""}
                              onChange={(e) => updateCategoryAmount(cat, e.target.value)}
                              className={`h-7 w-full rounded-md border pl-8 pr-2 text-xs font-semibold ${
                                checked
                                  ? "border-emerald-300 bg-white text-slate-900 focus:border-brand focus:outline-none"
                                  : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField label="Description" hint="(Optional)">
                    <input
                      value={billDescription}
                      onChange={(e) => setBillDescription(e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Annual dues or 2026 assessment"
                    />
                  </FormField>
                  <FormField label="Due date">
                    <input
                      name="due"
                      required
                      type="date"
                      value={billDue}
                      onChange={(e) => setBillDue(e.target.value)}
                      className={inputClass}
                      min={new Date().toISOString().slice(0, 10)}
                    />
                  </FormField>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-emerald-900">
                    Total across {selectedCategoryList.length} selected bill{selectedCategoryList.length === 1 ? "" : "s"}
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-950">
                    {currency(selectedCategoriesTotal)}
                  </span>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <Button type="button" variant="secondary" onClick={() => setDialog("")}>
                    Cancel
                  </Button>
                  <Button type="submit">Save bill & send notice</Button>
                </div>
              </div>
            )}
          </form>
        </Dialog>
      )}

      {/* DIALOG: RECORD PAYMENT */}
      {dialog === "payment" && (
        <Dialog
          title="Record a payment entry"
          description="Record payment and dispatch an official receipt email to the member."
          onClose={() => setDialog("")}
        >
          <form onSubmit={makePayment} className="space-y-4">
            <FormField label="Member" hint="(Required)">
              <select
                name="memberId"
                value={paymentMemberId}
                onChange={(e) => handlePaymentMemberChange(e.target.value)}
                required
                className={inputClass}
              >
                <option value="" disabled>
                  Select a member
                </option>
                {membersWhoOwe.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} · {member.memberNo || member.id}
                  </option>
                ))}
              </select>
            </FormField>

            {paymentMemberId && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">Cumulative balance owed</p>
                <p className="mt-1 text-2xl font-bold text-ink">{currency(paymentOwed)}</p>
                <p className="mt-1 text-[11px] text-amber-900/80">
                  Payments are applied to the oldest open bill first, then the next.
                </p>
              </div>
            )}

            {/* Email & Phone input box */}
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-semibold text-emerald-950">
                  <Mail size={15} className="text-brand" />
                  Receipt Email & Member Contact
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                  Resend Delivery
                </span>
              </div>
              <p className="text-[11px] text-emerald-800/80 leading-4">
                An official payment receipt will be generated and sent to this email address.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Member Email Address" hint="(Where receipt is sent)">
                  <input
                    type="email"
                    name="memberEmail"
                    value={paymentEmail}
                    onChange={(e) => setPaymentEmail(e.target.value)}
                    placeholder="e.g. daudalaramadan@gmail.com"
                    required
                    className={inputClass}
                  />
                </FormField>
                <FormField label="Member Phone Number" hint="(MoMo / Contact)">
                  <input
                    type="tel"
                    name="memberPhone"
                    value={paymentPhone}
                    onChange={(e) => setPaymentPhone(e.target.value)}
                    placeholder="+233 24 000 0000"
                    className={inputClass}
                  />
                </FormField>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Amount received (GH₵)">
                <input
                  name="amount"
                  required
                  type="number"
                  min="0.01"
                  max={paymentOwed || undefined}
                  step="0.01"
                  className={inputClass}
                  placeholder="250"
                />
              </FormField>
              <FormField label="Recorded method">
                <select name="method" className={inputClass}>
                  <option>Mobile money</option>
                  <option>Cash</option>
                  <option>Bank transfer</option>
                </select>
              </FormField>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialog("")}>
                Cancel
              </Button>
              <Button type="submit">Record payment & send receipt</Button>
            </div>
          </form>
        </Dialog>
      )}

      {deletingBill && (
        <ConfirmDialog
          title="Delete unpaid bill?"
          description={`Remove ${deletingBill.id} from this browser? Bills with a payment history are retained.`}
          confirmText="Delete bill"
          onCancel={() => setDeletingBill(null)}
          onConfirm={() => {
            removeBill(deletingBill.id);
            setDeletingBill(null);
          }}
        />
      )}

      {dialog === "member-bills" && openMember && (
        <Dialog
          title={`Bills · ${openMember.name}`}
          description={`Cumulative owed: ${currency(openMember.owed)}. Each bill is listed below.`}
          onClose={() => setDialog("")}
        >
          <DataTable
            rows={openMemberBills}
            columns={columns}
            searchFields={["id", "category", "description"]}
            statusKey="status"
            statusOptions={["Pending", "Partially paid", "Paid", "Overdue"]}
            emptyText="No bills for this member."
            pageSize={6}
          />
        </Dialog>
      )}

      {dialog === "statement" && (
        <Dialog
          title="Print statement"
          description="Choose a member to print their bills, payments and balance, or print all bills."
          onClose={() => setDialog("")}
        >
          <div className="space-y-4">
            <FormField label="Statement for">
              <select value={statementMemberId} onChange={(e) => setStatementMemberId(e.target.value)} className={inputClass}>
                <option value="all">All members (every bill)</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} · {member.memberNo}
                  </option>
                ))}
              </select>
            </FormField>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialog("")}>
                Cancel
              </Button>
              <Button type="button" onClick={printStatementNow}>
                <Printer size={15} />
                Print
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {printStatement &&
        createPortal(
          (() => {
            const forAll = printStatement.memberId === "all";
            const member = members.find((item) => item.id === printStatement.memberId);
            const statementBills = bills.filter((bill) => forAll || bill.memberId === printStatement.memberId);
            const statementPayments = payments.filter((payment) => forAll || payment.memberId === printStatement.memberId);
            const totals = billTotals(statementBills);
            return (
              <section className="print-receipt mx-auto hidden max-w-3xl border-2 border-slate-800 p-10 text-slate-900">
                <div className="border-b-2 border-slate-800 pb-5 text-center">
                  <img src="/gnag-zone5-logo.jpg" alt="GNAG Zone 5" className="mx-auto mb-3 h-16 w-16 object-contain" />
                  <h1 className="text-xl font-bold">GNAG/GAR-ZONE 5 OFANKOR</h1>
                  <p className="text-sm">Zone 5 · Ghana</p>
                </div>
                <div className="py-5 text-center">
                  <h2 className="text-lg font-bold uppercase tracking-widest">
                    {forAll ? "Bills & charges statement" : "Member statement"}
                  </h2>
                  <p className="mt-2 text-sm">
                    {forAll ? "All members" : `${member?.name ?? "Member"} · ${member?.memberNo ?? ""}`}
                  </p>
                  <p className="text-xs text-slate-500">Printed {dateLabel(new Date().toISOString().slice(0, 10))}</p>
                </div>

                {forAll ? (
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-left">
                        <th className="py-2">Member</th>
                        <th className="py-2">Member no.</th>
                        <th className="py-2 text-right">Billed</th>
                        <th className="py-2 text-right">Paid</th>
                        <th className="py-2 text-right">Cumulative owed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {memberBalances.map((row) => (
                        <tr key={row.key} className="border-b border-slate-200">
                          <td className="py-2">{row.name}</td>
                          <td className="py-2">{row.memberNo || "—"}</td>
                          <td className="py-2 text-right">{currency(row.billed)}</td>
                          <td className="py-2 text-right">{currency(row.paid)}</td>
                          <td className="py-2 text-right font-semibold">{currency(row.owed)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}

                <div className="mt-5 space-y-1 border-t border-slate-800 pt-4 text-sm">
                  <div className="flex justify-between"><span>Total billed</span><strong>{currency(totals.billed)}</strong></div>
                  <div className="flex justify-between"><span>Total paid</span><strong>{currency(totals.collected)}</strong></div>
                  <div className="flex justify-between text-base"><span>Cumulative balance owed</span><strong>{currency(totals.outstanding)}</strong></div>
                </div>

                <div className="mt-6">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider">
                    {forAll ? "Bills for each member" : "Bills for this member"}
                  </p>
                  {(() => {
                    const billRow = (bill) => (
                      <tr key={bill.id} className="border-b border-slate-200">
                        <td className="py-1.5">{bill.description}</td>
                        <td className="py-1.5">{dateLabel(bill.due)}</td>
                        <td className="py-1.5 text-right">{currency(bill.amount)}</td>
                        <td className="py-1.5 text-right">{currency(bill.paid)}</td>
                        <td className="py-1.5 text-right font-semibold">{currency(billBalance(bill))}</td>
                      </tr>
                    );
                    const head = (
                      <thead>
                        <tr className="border-b border-slate-800 text-left">
                          <th className="py-1.5">Bill</th>
                          <th className="py-1.5">Due</th>
                          <th className="py-1.5 text-right">Amount</th>
                          <th className="py-1.5 text-right">Paid</th>
                          <th className="py-1.5 text-right">Owes</th>
                        </tr>
                      </thead>
                    );
                    if (!forAll) {
                      return statementBills.length === 0 ? (
                        <p className="text-xs text-slate-500">No bills recorded.</p>
                      ) : (
                        <table className="w-full border-collapse text-xs">
                          {head}
                          <tbody>{statementBills.map(billRow)}</tbody>
                        </table>
                      );
                    }
                    const groups = new Map();
                    for (const bill of statementBills) {
                      const key = memberKeyOf(bill);
                      if (!groups.has(key)) groups.set(key, []);
                      groups.get(key).push(bill);
                    }
                    return [...groups.entries()].map(([key, list]) => {
                      const m = members.find((item) => item.id === list[0].memberId);
                      return (
                        <div key={key} className="mb-4">
                          <p className="mb-1 text-xs font-semibold">
                            {m?.name ?? list[0].memberName ?? "Member"} {m?.memberNo ? `· ${m.memberNo}` : ""}
                          </p>
                          <table className="w-full border-collapse text-xs">
                            {head}
                            <tbody>{list.map(billRow)}</tbody>
                          </table>
                        </div>
                      );
                    });
                  })()}
                </div>

                {!forAll && statementPayments.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider">Payments received</p>
                    <table className="w-full border-collapse text-xs">
                      <tbody>
                        {statementPayments.map((payment) => (
                          <tr key={payment.id} className="border-b border-slate-200">
                            <td className="py-1.5 font-mono">{payment.receiptNo}</td>
                            <td className="py-1.5">{dateLabel(payment.date)}</td>
                            <td className="py-1.5">{payment.method}</td>
                            <td className="py-1.5 text-right">{currency(payment.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="mt-10 grid grid-cols-2 gap-x-10 gap-y-8 text-sm">
                  <div>
                    <div className="h-10 border-b border-slate-800" />
                    <p className="mt-1 text-xs">{forAll ? "Chairman's signature" : "Member's signature"}</p>
                  </div>
                  <div>
                    <div className="h-10 border-b border-slate-800" />
                    <p className="mt-1 text-xs">Date</p>
                  </div>
                  <div>
                    <div className="h-10 border-b border-slate-800" />
                    <p className="mt-1 text-xs">Secretary's signature</p>
                  </div>
                  <div>
                    <div className="h-10 border-b border-slate-800" />
                    <p className="mt-1 text-xs">Date</p>
                  </div>
                </div>
                <p className="mt-8 text-center text-xs">Secretary: {ASSOCIATION_CONTACT.secretaryPhone}</p>
              </section>
            );
          })(),
          document.body
        )}

      {printPayment &&
        createPortal(
          <section className="print-receipt mx-auto hidden max-w-xl border-2 border-slate-800 p-10 text-slate-900">
            <div className="border-b-2 border-slate-800 pb-5 text-center">
              <img src="/gnag-zone5-logo.jpg" alt="GNAG Zone 5" className="mx-auto mb-3 h-16 w-16 object-contain" />
              <h1 className="text-xl font-bold">GNAG/GAR-ZONE 5 OFANKOR</h1>
              <p className="text-sm">Zone 5 · Ghana</p>
            </div>
            <div className="py-5 text-center">
              <h2 className="text-lg font-bold uppercase tracking-widest">Payment entry receipt</h2>
              <p className="mt-2 font-mono text-sm">{printPayment.receiptNo}</p>
            </div>
            <div className="space-y-3 border-y border-slate-300 py-5 text-sm">
              <div className="flex justify-between">
                <span>Member</span>
                <strong>{members.find((member) => member.id === printPayment.memberId)?.name ?? "Member"}</strong>
              </div>
              <div className="flex justify-between">
                <span>Member number</span>
                <strong>{members.find((member) => member.id === printPayment.memberId)?.memberNo ?? "—"}</strong>
              </div>
              {printPayment.memberId ? (
                <>
                  {(() => {
                    // Use the totals saved when this payment was recorded; older payments fall back to current totals.
                    const saved = printPayment.totalBilled != null && printPayment.totalPaid != null && printPayment.balanceLeft != null;
                    const current = billTotals(bills.filter((bill) => bill.memberId === printPayment.memberId));
                    const t = saved
                      ? { billed: printPayment.totalBilled, collected: printPayment.totalPaid, outstanding: printPayment.balanceLeft }
                      : current;
                    return (
                      <>
                        <div className="space-y-1 border-y border-slate-200 py-3 text-xs">
                          <p className="font-bold uppercase tracking-wider">Bills for this member</p>
                          {bills
                            .filter((bill) => bill.memberId === printPayment.memberId)
                            .map((bill) => (
                              <div key={bill.id} className="flex justify-between gap-3">
                                <span className="min-w-0 truncate">
                                  {bill.description} <span className="text-slate-500">· due {dateLabel(bill.due)}</span>
                                </span>
                                <span className="shrink-0">
                                  {currency(bill.amount)} · paid {currency(bill.paid)} · <strong>owes {currency(billBalance(bill))}</strong>
                                </span>
                              </div>
                            ))}
                        </div>
                        <div className="flex justify-between">
                          <span>Total to pay (all bills)</span>
                          <strong>{currency(t.billed)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Total paid so far</span>
                          <strong>{currency(t.collected)}</strong>
                        </div>
                        <div className="flex justify-between text-base">
                          <span>Balance left</span>
                          <strong>{currency(t.outstanding)}</strong>
                        </div>
                      </>
                    );
                  })()}
                </>
              ) : (
                <div className="flex justify-between">
                  <span>Bill</span>
                  <strong>
                    {bills.find((bill) => bill.id === printPayment.billId)?.description ?? "Association charge"}
                  </strong>
                </div>
              )}
              <div className="flex justify-between">
                <span>Payment date</span>
                <strong>{dateLabel(printPayment.date)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Method</span>
                <strong>{printPayment.method}</strong>
              </div>
              <div className="flex justify-between text-base">
                <span>Amount recorded</span>
                <strong>{currency(printPayment.amount)}</strong>
              </div>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-x-10 gap-y-8 text-sm">
              <div>
                <div className="h-10 border-b border-slate-800" />
                <p className="mt-1 text-xs">Member's signature</p>
              </div>
              <div>
                <div className="h-10 border-b border-slate-800" />
                <p className="mt-1 text-xs">Date</p>
              </div>
              <div>
                <div className="h-10 border-b border-slate-800" />
                <p className="mt-1 text-xs">Secretary's signature</p>
              </div>
              <div>
                <div className="h-10 border-b border-slate-800" />
                <p className="mt-1 text-xs">Date</p>
              </div>
            </div>
            <p className="mt-8 text-center text-xs">Secretary: {ASSOCIATION_CONTACT.secretaryPhone}</p>
          </section>,
          document.body
        )}
    </>
  );
}
