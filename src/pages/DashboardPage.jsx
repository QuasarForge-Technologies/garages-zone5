import { useNavigate } from "react-router-dom";
import { Activity, ArrowDownRight, BriefcaseBusiness, CircleDollarSign, ClipboardCheck, Users } from "lucide-react";
import { useAssociation, getWorkshopName } from "../hooks/AssociationProvider";
import { billTotals, paymentsTotal } from "../utils/finance";
import { currency, dateLabel } from "../utils/format";
import { Badge, MetricCard, Panel } from "../components/ui";

export function PageHeading({ eyebrow, title, description, action }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.17em] text-brand">{eyebrow ?? "Association workspace"}</p><h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[30px]">{title}</h1><p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{description}</p></div>{action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}</div>;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { members, applications, bills, payments, workshops, activity } = useAssociation();
  const duesCollected = paymentsTotal(payments);
  const { outstanding, openCount } = billTotals(bills);
  const maxWorkshopCount = Math.max(1, ...workshops.map((workshop) => members.filter((item) => item.workshopId === workshop.id).length));

  return <>
    <PageHeading title="Association overview" description="A current summary of records maintained in this browser workspace." />
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <MetricCard icon={Users} label="Total members" value={String(members.length)} detail="Member records" onClick={() => navigate("/members")} />
      <MetricCard icon={ClipboardCheck} label="Pending applications" value={String(applications.filter((item) => item.status === "Pending review").length)} detail={`${applications.length} total submissions`} tone="amber" onClick={() => navigate("/applications")} />
      <MetricCard icon={CircleDollarSign} label="Revenue recorded" value={currency(duesCollected)} detail="Payments recorded" tone="green" onClick={() => navigate("/finance")} />
      <MetricCard icon={ArrowDownRight} label="Outstanding bills" value={currency(outstanding)} detail={`${openCount} bills with a balance`} tone="red" onClick={() => navigate("/finance")} />
      <MetricCard icon={BriefcaseBusiness} label="Registered workshops" value={String(workshops.length)} detail="Active companies" tone="blue" onClick={() => navigate("/workshops")} />
    </div>
    <div className="mb-5 grid gap-4 xl:grid-cols-[1.2fr_.8fr]">
      <Panel title="Members by workshop" description="Counts calculated from current member records.">
        {workshops.length ? <div className="space-y-4 px-5 py-5">{workshops.map((workshop) => {
          const count = members.filter((item) => item.workshopId === workshop.id).length;
          const width = `${count ? Math.max(4, count / maxWorkshopCount * 100) : 0}%`;
          return <div key={workshop.id}><div className="mb-1.5 flex justify-between gap-3 text-xs"><span className="font-medium">{workshop.name}</span><span className="text-slate-500">{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand transition-all" style={{ width }} /></div></div>;
        })}</div> : <p className="px-5 py-10 text-center text-xs text-slate-400">Add workshops and members to see this breakdown.</p>}
        <div className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">{workshops.length} workshops · {members.length} members</div>
      </Panel>
      <Panel title="Application pipeline" description="Current review queue">
        <div className="space-y-4 px-5 py-5">{[["Pending review", "bg-amber-500"], ["Approved", "bg-emerald-500"], ["Correction requested", "bg-blue-500"], ["Rejected", "bg-rose-500"]].map(([status, color]) => {
          const count = applications.filter((item) => item.status === status).length;
          return <div key={status}><div className="mb-1.5 flex justify-between text-xs"><span>{status}</span><strong>{count}</strong></div><div className="h-1.5 rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${applications.length ? count / applications.length * 100 : 0}%` }} /></div></div>;
        })}</div>
      </Panel>
    </div>
    <div className="grid gap-4 xl:grid-cols-[1.1fr_.9fr]">
      <Panel title="Recent member records" description="Recently joined members and their registered workshops." action={<Users size={16} className="text-slate-400" />}>
        <div className="divide-y divide-slate-100 px-5">{members.slice(0, 5).map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">{item.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{item.name}</p><p className="mt-1 truncate text-[10px] text-slate-500">{getWorkshopName(item.workshopId, workshops)}</p></div><span className="hidden text-[10px] text-slate-400 sm:block">{dateLabel(item.joined)}</span><Badge>{item.status}</Badge></div>)}{!members.length && <p className="py-10 text-center text-xs text-slate-400">Member records will appear here when added.</p>}</div>
      </Panel>
      <Panel title="Recent activity" description="Latest changes in this browser workspace.">
        <div className="divide-y divide-slate-100 px-5">{activity.slice(0, 5).map((event) => <div key={event.id} className="flex gap-3 py-3"><span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-brand"><Activity size={14} /></span><div className="min-w-0"><p className="text-xs font-semibold">{event.label}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">{event.description}</p><p className="mt-1 text-[10px] text-slate-400">{dateLabel(event.date)}</p></div></div>)}{!activity.length && <p className="py-10 text-center text-xs text-slate-400">New changes appear here.</p>}</div>
      </Panel>
    </div>
    <p className="mt-5 flex items-center gap-2 text-xs text-slate-500"><BriefcaseBusiness size={14} /> Changes are stored locally in this browser and are not shared across devices.</p>
  </>;
}
