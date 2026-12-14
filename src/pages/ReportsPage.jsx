import { useMemo, useState } from "react";
import { CalendarDays, Download, FileBarChart2, Users, Wallet, Wrench } from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { billTotals, paymentsTotal } from "../utils/finance";
import { currency, dateLabel } from "../utils/format";
import { Badge, Button, DataTable, MetricCard, Panel } from "../components/ui";
import { downloadCsv } from "./MembersPage";
import { PageHeading } from "./DashboardPage";
import { scrollToId } from "../utils/navigation";

function inRange(date, start, end) {
  return Boolean(date && (!start || date >= start) && (!end || date <= end));
}

const APPLICANT_GROUPS = [
  { key: "Master", label: "Masters", tone: "green" },
  { key: "Apprentice", label: "Apprentices", tone: "amber" },
  { key: "Associate Member", label: "Associate Members", tone: "blue" },
];

export default function ReportsPage() {
  const { members, applications, bills, payments, workshops, notify } = useAssociation();
  const [range, setRange] = useState({ start: "", end: "" });
  const reportMembers = useMemo(() => members.filter((member) => inRange(member.joined, range.start, range.end)), [members, range]);
  const reportApplications = useMemo(() => applications.filter((application) => inRange(application.submitted, range.start, range.end)), [applications, range]);
  const reportBills = useMemo(() => bills.filter((bill) => inRange(bill.issued, range.start, range.end)), [bills, range]);
  const reportPayments = useMemo(() => payments.filter((payment) => inRange(payment.date, range.start, range.end)), [payments, range]);
  const collected = paymentsTotal(reportPayments);
  const outstanding = billTotals(reportBills).outstanding;
  const maxMembers = Math.max(1, ...workshops.map((workshop) => reportMembers.filter((member) => member.workshopId === workshop.id).length));

  const groupedApplicants = useMemo(() => {
    return APPLICANT_GROUPS.map((group) => {
      const items = reportApplications.filter(
        (app) => (app.membershipCategory || "Master").toLowerCase() === group.key.toLowerCase()
      );
      return { ...group, items };
    });
  }, [reportApplications]);

  const memberColumns = [
    { key: "memberNo", label: "Member number", sortable: true },
    { key: "name", label: "Name", sortable: true },
    { key: "workshop", label: "Workshop", render: (member) => workshops.find((shop) => shop.id === member.workshopId)?.name ?? "—" },
    { key: "joined", label: "Joined", sortable: true, render: (member) => dateLabel(member.joined) },
    { key: "status", label: "Status", render: (member) => <Badge>{member.status}</Badge> },
  ];

  const exportReport = () => {
    const values = reportMembers.map((member) => [member.memberNo, member.name, member.phone, member.email, workshops.find((shop) => shop.id === member.workshopId)?.name ?? "", member.joined, member.status]);
    downloadCsv("gnag-zone5-membership-report.csv", ["Member number", "Name", "Phone", "Email", "Workshop", "Joined", "Status"], values);
    notify("Report exported", "Filtered membership records were downloaded as CSV.");
  };

  return <>
    <PageHeading title="Reports & insights" description="Filter membership, finance, and application records by date." action={<Button variant="secondary" onClick={exportReport}><Download size={15} />Export membership CSV</Button>} />
    <Panel title="Report period" description="Date filters are applied to membership join dates, application submission dates, bill issue dates and payment dates." className="mb-5">
      <div className="flex flex-wrap items-end gap-3 p-4"><span className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"><CalendarDays size={15} />Custom date range</span><label className="text-[10px] font-semibold text-slate-500">From<input aria-label="Report start date" type="date" value={range.start} max={range.end || undefined} onChange={(event) => setRange((current) => ({ ...current, start: event.target.value }))} className="mt-1 block h-9 rounded-lg border border-slate-200 px-2.5 text-xs text-ink" /></label><label className="text-[10px] font-semibold text-slate-500">To<input aria-label="Report end date" type="date" value={range.end} min={range.start || undefined} onChange={(event) => setRange((current) => ({ ...current, end: event.target.value }))} className="mt-1 block h-9 rounded-lg border border-slate-200 px-2.5 text-xs text-ink" /></label><Button variant="quiet" className="min-h-9 text-xs" onClick={() => setRange({ start: "", end: "" })}>Clear dates</Button></div>
    </Panel>
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={Users} label="Members joined" value={String(reportMembers.length)} detail="Within selected range" onClick={() => scrollToId("membership-report")} /><MetricCard icon={FileBarChart2} label="Applications submitted" value={String(reportApplications.length)} detail={`${reportApplications.filter((item) => item.status === "Approved").length} approved in period`} tone="blue" onClick={() => scrollToId("applicants-by-category")} /><MetricCard icon={Wallet} label="Payments recorded" value={currency(collected)} detail="Recorded entries" tone="green" onClick={() => scrollToId("financial-summary")} /><MetricCard icon={Wrench} label="Outstanding billed" value={currency(outstanding)} detail={`${workshops.length} registered workshops`} tone="amber" onClick={() => scrollToId("financial-summary")} /></div>

    {/* Applicants grouped by Membership Category */}
    <div id="applicants-by-category">
    <Panel
      title="Applicants by membership category"
      description="Applicants grouped into Masters, Apprentices, and Associate Members within the selected date range."
      className="mb-5"
    >
      <div className="grid gap-4 p-4 lg:grid-cols-3">
        {groupedApplicants.map((group) => (
          <div key={group.key} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">{group.label}</h3>
              <Badge tone={group.tone}>{group.items.length}</Badge>
            </div>
            {group.items.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">No {group.label.toLowerCase()} in this period.</p>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {group.items.map((app) => (
                  <li key={app.id} className="rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink truncate">{app.applicant}</span>
                      <Badge>{app.status}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 truncate">
                      {app.tradeType || app.specialization || "General"} · {app.shopName || dateLabel(app.submitted)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </Panel>
    </div>

    <div className="mb-5 grid gap-4 lg:grid-cols-2">
      <Panel title="Members by workshop" description="Filtered by member join date."><div className="space-y-4 px-5 py-5">{workshops.map((workshop) => { const count = reportMembers.filter((member) => member.workshopId === workshop.id).length; return <div key={workshop.id}><div className="mb-1.5 flex justify-between text-xs"><span>{workshop.name}</span><strong>{count}</strong></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand" style={{ width: `${count ? count / maxMembers * 100 : 0}%` }} /></div></div>; })}</div></Panel>
      <Panel title="Application outcomes" description="Submissions in the selected date range."><div className="space-y-4 px-5 py-5">{["Pending review", "Approved", "Correction requested", "Rejected"].map((status) => <div className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0" key={status}><span className="text-xs text-slate-600">{status}</span><Badge>{reportApplications.filter((item) => item.status === status).length}</Badge></div>)}</div></Panel>
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      <div id="membership-report"><Panel title="Membership report"description={`${reportMembers.length} member records in range.`}><DataTable rows={reportMembers} columns={memberColumns} searchFields={["memberNo", "name", "phone", "email"]} emptyText="No members joined in this date range." pageSize={6} /></Panel></div>
      <div id="financial-summary"><Panel title="Financial summary"description={`${reportPayments.length} recorded transactions · ${reportBills.length} bills issued.`}><div className="grid grid-cols-2 gap-3 p-4"><div className="rounded-xl bg-emerald-50 p-3"><p className="text-[10px] text-emerald-700">Payments recorded</p><p className="mt-1 text-lg font-semibold text-emerald-900">{currency(collected)}</p></div><div className="rounded-xl bg-amber-50 p-3"><p className="text-[10px] text-amber-800">Outstanding</p><p className="mt-1 text-lg font-semibold text-amber-950">{currency(outstanding)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] text-slate-500">Registered workshops</p><p className="mt-1 text-lg font-semibold">{workshops.length}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] text-slate-500">Total applications</p><p className="mt-1 text-lg font-semibold">{reportApplications.length}</p></div></div></Panel></div>
    </div>
  </>;
}
