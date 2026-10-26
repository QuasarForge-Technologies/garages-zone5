import { useMemo, useState } from "react";
import { Check, ClipboardCheck, Plus, RotateCcw, X } from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { dateLabel } from "../utils/format";
import { Badge, Button, DataTable, Dialog, FormField, inputClass, MetricCard, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

export default function ApplicationsPage() {
  const { applications, workshops, addApplication, reviewApplication, notify } = useAssociation();
  const [creating, setCreating] = useState(false);
  const [reviewing, setReviewing] = useState(null);
  const searchableApplications = applications.map((application) => ({ ...application, workshopName: workshops.find((workshop) => workshop.id === application.workshopId)?.name ?? "" }));
  const pending = applications.filter((application) => application.status === "Pending review").length;

  const submitApplication = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    addApplication({
      applicant: String(form.get("applicant")).trim(),
      phone: String(form.get("phone")).trim(),
      email: String(form.get("email")).trim(),
      chapter: String(form.get("chapter")).trim(),
      workshopId: String(form.get("workshopId") ?? ""),
      specialization: String(form.get("specialization")).trim(),
      nextOfKin: {
        name: String(form.get("kinName")).trim(),
        relationship: String(form.get("kinRelationship")).trim(),
        phone: String(form.get("kinPhone")).trim(),
      },
    });
    setCreating(false);
  };

  const decide = (application, status) => {
    if (status === "Approved") reviewApplication(application.id, status);
    else setReviewing({ application, status: status === "Request correction" ? "Correction requested" : status });
  };

  const columns = useMemo(() => [
    { key: "applicant", label: "Applicant", sortable: true, render: (item) => <><p className="font-semibold text-ink">{item.applicant}</p><p className="mt-1 text-[10px] text-slate-400">{item.id}</p></> },
    { key: "workshopId", label: "Workshop", sortable: true, render: (item) => workshops.find((shop) => shop.id === item.workshopId)?.name ?? "—" },
    { key: "specialization", label: "Specialization", sortable: true },
    { key: "submitted", label: "Submitted", sortable: true, render: (item) => dateLabel(item.submitted) },
    { key: "status", label: "Status", sortable: true, render: (item) => <div><Badge>{item.status}</Badge>{item.decisionReason && <p className="mt-1.5 max-w-52 text-[10px] leading-4 text-slate-500">{item.decisionReason}</p>}</div> },
    { key: "decisionDate", label: "Decision date", sortable: true, render: (item) => dateLabel(item.decisionDate) },
    { key: "actions", label: "Review", render: (item) => item.status === "Pending review" ? <div className="flex items-center gap-1"><button onClick={() => decide(item, "Approved")} title="Approve application" className="rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100"><Check size={14} /></button><button onClick={() => decide(item, "Request correction")} title="Request correction" className="rounded-lg bg-amber-50 p-2 text-amber-800 hover:bg-amber-100"><RotateCcw size={14} /></button><button onClick={() => decide(item, "Rejected")} title="Reject application" className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"><X size={14} /></button></div> : <span className="text-[10px] text-slate-400">Reviewed</span> },
  ], [workshops]);

  return <>
    <PageHeading title="Membership applications" description="Submit applications, review submissions and record decisions." action={<Button onClick={() => setCreating(true)}><Plus size={16} />New application</Button>} />
    <div className="mb-5 grid gap-3 sm:grid-cols-3"><MetricCard icon={ClipboardCheck} label="Applications" value={String(applications.length)} detail="In this workspace" /><MetricCard icon={RotateCcw} label="Pending review" value={String(pending)} detail="Awaiting a decision" tone="amber" /><MetricCard icon={Check} label="Approved" value={String(applications.filter((item) => item.status === "Approved").length)} detail="Membership accepted" tone="blue" /></div>
    <Panel title="Review queue" description="Every decision date and reason is saved with the application.">
      <DataTable rows={searchableApplications} columns={columns} searchFields={["id", "applicant", "email", "chapter", "specialization", "workshopName"]} statusKey="status" statusOptions={["Pending review", "Approved", "Correction requested", "Rejected"]} emptyText="No membership applications match this view." />
    </Panel>
    {creating && <Dialog title="New membership application" description="Complete the applicant and next-of-kin details." onClose={() => setCreating(false)} wide>
      <form onSubmit={submitApplication} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2"><FormField label="Applicant name"><input name="applicant" required autoFocus className={inputClass} placeholder="e.g. Nana Owusu" /></FormField><FormField label="Phone"><input name="phone" required type="tel" pattern="\+?[0-9 ]{9,16}" className={inputClass} placeholder="+233 24 000 0000" /></FormField></div>
        <FormField label="Email address"><input name="email" required type="email" className={inputClass} placeholder="applicant@example.com" /></FormField>
        <div className="grid gap-3 sm:grid-cols-2"><FormField label="Workshop" hint="(optional)"><select name="workshopId" defaultValue="" className={inputClass}><option value="">No workshop assigned</option>{workshops.map((workshop) => <option key={workshop.id} value={workshop.id}>{workshop.name}</option>)}</select></FormField><FormField label="Chapter / location"><input name="chapter" required className={inputClass} placeholder="Kumasi" /></FormField></div>
        <FormField label="Specialization"><input name="specialization" required className={inputClass} placeholder="e.g. Auto electrical" /></FormField>
        <div className="rounded-xl border border-slate-100 p-4"><p className="mb-3 text-xs font-semibold">Next of kin</p><div className="grid gap-3 sm:grid-cols-3"><FormField label="Contact name"><input name="kinName" required className={inputClass} /></FormField><FormField label="Relationship"><input name="kinRelationship" required className={inputClass} placeholder="Spouse" /></FormField><FormField label="Contact phone"><input name="kinPhone" required type="tel" className={inputClass} /></FormField></div></div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setCreating(false)}>Cancel</Button><Button type="submit">Submit application</Button></div>
      </form>
    </Dialog>}
    {reviewing && <Dialog title={reviewing.status === "Rejected" ? "Reject application" : "Request a correction"} description={`Record a clear reason for ${reviewing.application.applicant}.`} onClose={() => setReviewing(null)}>
      <form onSubmit={(event) => { event.preventDefault(); const reason = String(new FormData(event.currentTarget).get("reason")).trim(); if (!reason) { notify("Decision not saved", "Enter a short reason to explain this outcome."); return; } reviewApplication(reviewing.application.id, reviewing.status, reason); setReviewing(null); }} className="space-y-4">
        <FormField label="Reason"><textarea name="reason" required autoFocus maxLength={400} rows="4" className={`${inputClass} h-auto py-2.5`} placeholder={reviewing.status === "Rejected" ? "Explain why this application was rejected…" : "Explain what information needs correction…"} /></FormField>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setReviewing(null)}>Cancel</Button><Button type="submit">{reviewing.status === "Rejected" ? "Save rejection" : "Request correction"}</Button></div>
      </form>
    </Dialog>}
  </>;
}
