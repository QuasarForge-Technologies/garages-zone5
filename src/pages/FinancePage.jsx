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
} from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { currency, dateLabel, getInitials } from "../utils/format";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Notice, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

export default function FinancePage() {
  const { members, workshops, bills, payments, addBill, addBatchBills, removeBill, recordPayment, notify } = useAssociation();
  const [dialog, setDialog] = useState("");
  const [deletingBill, setDeletingBill] = useState(null);
  const [printPayment, setPrintPayment] = useState(null);

  // Bill creation form mode and state
  const [billMode, setBillMode] = useState("multi"); // "multi" | "single"
  const [billMemberId, setBillMemberId] = useState("");
  const [billEmail, setBillEmail] = useState("");
  const [billPhone, setBillPhone] = useState("");
  const [billCategory, setBillCategory] = useState("Membership dues");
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
  const [paymentBillId, setPaymentBillId] = useState("");
  const [paymentEmail, setPaymentEmail] = useState("");
  const [paymentPhone, setPaymentPhone] = useState("");

  const visibleBills = bills;
  const searchableBills = visibleBills.map((bill) => ({
    ...bill,
    memberName: members.find((member) => member.id === bill.memberId)?.name ?? bill.memberName ?? "",
  }));
  const visiblePayments = payments;
  const outstanding = visibleBills.reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paid), 0);
  const collected = visibleBills.reduce((sum, bill) => sum + bill.paid, 0);

  // Sync bill dialog member selection (single mode)
  const handleBillMemberChange = (memberId) => {
    setBillMemberId(memberId);
    const m = members.find((item) => item.id === memberId);
    if (m) {
      setBillEmail(m.email || "");
      setBillPhone(m.phone || "");
    }
  };

  // Sync payment dialog bill selection
  const handlePaymentBillChange = (billId) => {
    setPaymentBillId(billId);
    const b = visibleBills.find((item) => item.id === billId);
    const m = members.find((item) => item.id === b?.memberId);
    if (m) {
      setPaymentEmail(m.email || "");
      setPaymentPhone(m.phone || "");
    }
  };

  const openBillDialog = () => {
    const firstMember = members[0];
    setBillMemberId(firstMember?.id || "");
    setBillEmail(firstMember?.email || "");
    setBillPhone(firstMember?.phone || "");
    setBillCategory("Membership dues");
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

  const totalAllocatedAmount = useMemo(() => {
    return Array.from(selectedMemberIds).reduce((sum, id) => {
      const amt = Number(allocations[id]?.amount) || 0;
      return sum + amt;
    }, 0);
  }, [selectedMemberIds, allocations]);

  const openPaymentDialog = () => {
    const firstOpenBill = visibleBills.find((bill) => bill.amount > bill.paid);
    const firstMember = members.find((item) => item.id === firstOpenBill?.memberId);
    setPaymentBillId(firstOpenBill?.id || "");
    setPaymentEmail(firstMember?.email || "");
    setPaymentPhone(firstMember?.phone || "");
    setDialog("payment");
  };

  const makeBill = async (event) => {
    event.preventDefault();

    if (billMode === "single") {
      const form = new FormData(event.currentTarget);
      const member = members.find((item) => item.id === (billMemberId || form.get("memberId")));
      const category = String(form.get("category"));
      const customDescription = String(form.get("description")).trim();
      if (category === "Other" && !customDescription) {
        notify("Bill not created", "Add a description for an Other charge.");
        return;
      }

      await addBill({
        memberId: member.id,
        memberName: member.name,
        category,
        description: category === "Other" ? customDescription : `${category} · ${customDescription || member.name}`,
        amount: Number(form.get("amount")),
        due: String(form.get("due")),
        memberEmail: String(form.get("memberEmail") || billEmail).trim(),
        memberPhone: String(form.get("memberPhone") || billPhone).trim(),
      });
      setDialog("");
    } else {
      if (selectedMemberIds.size === 0) {
        notify("No members selected", "Please select at least one member to assign a bill.");
        return;
      }

      if (billCategory === "Other" && !billDescription.trim()) {
        notify("Missing description", "Add a description for an Other charge.");
        return;
      }

      const selectedList = members.filter((m) => selectedMemberIds.has(m.id));
      for (const m of selectedList) {
        const amt = Number(allocations[m.id]?.amount);
        if (!amt || amt <= 0) {
          notify("Invalid allocation", `Please specify a valid amount greater than 0 for ${m.name}.`);
          return;
        }
      }

      const billsPayload = selectedList.map((m) => {
        const alloc = allocations[m.id] || {};
        return {
          memberId: m.id,
          memberName: m.name,
          amount: Number(alloc.amount) || Number(uniformAmount) || 100,
          memberEmail: String(alloc.email || m.email || "").trim(),
          memberPhone: String(alloc.phone || m.phone || "").trim(),
          description: billCategory === "Other" ? billDescription : `${billCategory} · ${billDescription || m.name}`,
        };
      });

      const ok = await addBatchBills({
        category: billCategory,
        description: billDescription || billCategory,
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
    const targetBillId = paymentBillId || String(form.get("billId"));
    const targetAmount = Number(form.get("amount"));
    const targetMethod = String(form.get("method"));
    const targetEmail = String(form.get("memberEmail") || paymentEmail).trim();
    const targetPhone = String(form.get("memberPhone") || paymentPhone).trim();

    const saved = await recordPayment(targetBillId, targetAmount, targetMethod, targetEmail, targetPhone);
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
        sortValue: (bill) => bill.amount - bill.paid,
        render: (bill) => <span className="font-semibold">{currency(Math.max(0, bill.amount - bill.paid))}</span>,
      },
      { key: "status", label: "Status", sortable: true, render: (bill) => <Badge>{bill.status}</Badge> },
      {
        key: "actions",
        label: "",
        render: (bill) =>
          bill.paid === 0 ? (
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
    [members, removeBill]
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
              disabled={!members.length}
              title={!members.length ? "Register a member before creating a bill" : undefined}
              onClick={openBillDialog}
            >
              <FilePlus2 size={15} />
              Create bill
            </Button>
            <Button
              disabled={!visibleBills.some((bill) => bill.amount > bill.paid)}
              title={
                !visibleBills.some((bill) => bill.amount > bill.paid)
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
      <div className="mb-4">
        <Notice>
          Payment entries recorded here automatically dispatch official email receipts to members via Resend.
        </Notice>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MetricCard
          icon={CircleDollarSign}
          label="Outstanding balance"
          value={currency(outstanding)}
          detail="Calculated from current bills"
          tone="amber"
        />
        <MetricCard icon={Wallet} label="Collected" value={currency(collected)} detail="Recorded payment entries" />
        <MetricCard
          icon={ReceiptText}
          label="Payment records"
          value={String(visiblePayments.length)}
          detail="Official receipt records"
          tone="blue"
        />
      </div>
      <Panel title="Bills & charges" description="Membership dues, levies, rent and other association charges.">
        <DataTable
          rows={searchableBills}
          columns={columns}
          searchFields={["id", "category", "description", "memberName"]}
          statusKey="status"
          statusOptions={["Pending", "Partially paid", "Paid", "Overdue"]}
          emptyText="No bills match this view."
        />
      </Panel>
      <div className="mt-5">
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
                      onChange={(e) => setBillCategory(e.target.value)}
                      className={inputClass}
                    >
                      <option>Membership dues</option>
                      <option>Workshop levy</option>
                      <option>Rent</option>
                      <option>Electricity & Utility</option>
                      <option>Welfare Fund</option>
                      <option>Other</option>
                    </select>
                  </FormField>

                  <FormField label="Bill Description">
                    <input
                      value={billDescription}
                      onChange={(e) => setBillDescription(e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Annual Dues 2026 or Zonal Levy"
                      required={billCategory === "Other"}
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
                <FormField label="Member" hint="(Required)">
                  <select
                    name="memberId"
                    value={billMemberId}
                    onChange={(e) => handleBillMemberChange(e.target.value)}
                    required
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Select a member
                    </option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name} · {member.memberNo}
                      </option>
                    ))}
                  </select>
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
                    <FormField label="Member Email Address" hint="(Recipient)">
                      <input
                        type="email"
                        name="memberEmail"
                        value={billEmail}
                        onChange={(e) => setBillEmail(e.target.value)}
                        placeholder="e.g. member@gmail.com"
                        required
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

                <FormField label="Charge type">
                  <select name="category" className={inputClass}>
                    <option>Membership dues</option>
                    <option>Workshop levy</option>
                    <option>Rent</option>
                    <option>Electricity & Utility</option>
                    <option>Welfare Fund</option>
                    <option>Other</option>
                  </select>
                </FormField>

                <FormField label="Description">
                  <input
                    name="description"
                    className={inputClass}
                    placeholder="e.g. Annual dues or October workshop rent"
                  />
                </FormField>

                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField label="Amount (GH₵)">
                    <input
                      name="amount"
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      className={inputClass}
                      placeholder="500"
                    />
                  </FormField>
                  <FormField label="Due date">
                    <input
                      name="due"
                      required
                      type="date"
                      className={inputClass}
                      min={new Date().toISOString().slice(0, 10)}
                    />
                  </FormField>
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
            <FormField label="Open bill" hint="(Required)">
              <select
                name="billId"
                value={paymentBillId}
                onChange={(e) => handlePaymentBillChange(e.target.value)}
                required
                className={inputClass}
              >
                <option value="" disabled>
                  Select an open bill
                </option>
                {visibleBills
                  .filter((bill) => bill.amount > bill.paid)
                  .map((bill) => (
                    <option key={bill.id} value={bill.id}>
                      {bill.id} · {members.find((member) => member.id === bill.memberId)?.name} ·{" "}
                      {currency(bill.amount - bill.paid)} due
                    </option>
                  ))}
              </select>
            </FormField>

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

      {printPayment &&
        createPortal(
          <section className="print-receipt mx-auto hidden max-w-xl border-2 border-slate-800 p-10 text-slate-900">
            <div className="border-b-2 border-slate-800 pb-5 text-center">
              <img src="/gnag-zone5-logo.png" alt="GNAG Zone 5" className="mx-auto mb-3 h-16 w-16 object-contain" />
              <h1 className="text-xl font-bold">National Association of Garages</h1>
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
              <div className="flex justify-between">
                <span>Bill</span>
                <strong>
                  {bills.find((bill) => bill.id === printPayment.billId)?.description ?? "Association charge"}
                </strong>
              </div>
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
            <p className="mt-5 text-center text-xs font-bold uppercase text-rose-700">
              Unverified local record · not proof of payment
            </p>
          </section>,
          document.body
        )}
    </>
  );
}
