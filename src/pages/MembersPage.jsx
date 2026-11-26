import { useMemo, useState } from "react";
import { BriefcaseBusiness, CircleDollarSign, Download, Plus, Trash2, UserRoundPen, Users } from "lucide-react";
import { useAssociation, getWorkshopName } from "../hooks/AssociationProvider";
import { currency, getInitials } from "../utils/format";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

export const SPECIALIZATIONS = [
  "Auto Mechanics",
  "Auto Electricals",
  "Welding & Fabrications",
  "Autobody Works",
  "Air Conditioning & Refrigeration",
  "Upholstery",
  "Machining",
  "Auto Spraying",
  "Sale of Spare Parts",
];

const emptyMember = { name: "", phone: "", email: "", workshopId: "", chapter: "", specialization: "Auto Mechanics", joined: new Date().toISOString().slice(0, 10), status: "Active", nextOfKin: { name: "", relationship: "", phone: "" } };

export default function MembersPage() {
  const { members, bills, workshops, addMember, updateMember, removeMember, notify } = useAssociation();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const rows = members;
  const searchableRows = rows.map((member) => {
    const workshop = workshops.find((item) => item.id === member.workshopId);
    return { ...member, chapter: member.chapter || workshop?.location.split(",")[0] || "", workshopName: workshop?.name ?? "", workshopLocation: workshop?.location ?? "" };
  });
  const outstanding = bills.reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paid), 0);
  const workshopCounts = useMemo(() => new Set(rows.map((member) => member.workshopId)).size, [rows]);

  const saveMember = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const member = {
      name: String(form.get("name")).trim(),
      phone: String(form.get("phone")).trim(),
      email: String(form.get("email")).trim(),
      workshopId: String(form.get("workshopId")),
      chapter: String(form.get("chapter")).trim(),
      specialization: String(form.get("specialization")).trim(),
      joined: String(form.get("joined")),
      status: String(form.get("status")),
      nextOfKin: {
        name: String(form.get("kinName")).trim(),
        relationship: String(form.get("kinRelationship")).trim(),
        phone: String(form.get("kinPhone")).trim(),
      },
    };
    if (editing?.id) updateMember(editing.id, member);
    else addMember(member);
    setEditing(null);
  };

  const exportCsv = () => {
    const values = rows.map((member) => [member.memberNo, member.name, member.phone, member.email, getWorkshopName(member.workshopId, workshops), member.specialization, member.status, member.joined]);
    downloadCsv("gnag-zone5-members.csv", ["Member number", "Name", "Phone", "Email", "Workshop", "Specialization", "Status", "Joined"], values);
    notify("Member report exported", "A CSV file was downloaded to this device.");
  };

  const columns = [
    { key: "name", label: "Member", sortable: true, render: (member) => <div className="flex items-center gap-3">{member.photo ? <img src={member.photo} alt={member.name} className="h-9 w-9 shrink-0 rounded-full object-cover border border-slate-200 shadow-sm" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">{getInitials(member.name)}</span>}<div><p className="font-semibold text-ink">{member.name}</p><p className="mt-1 text-[10px] text-slate-400">{member.email}</p></div></div> },
    { key: "memberNo", label: "Member number", sortable: true, className: "font-medium text-slate-600" },
    { key: "workshopId", label: "Workshop & specialization", sortable: true, sortValue: (member) => getWorkshopName(member.workshopId, workshops), render: (member) => <><p className="font-medium">{getWorkshopName(member.workshopId, workshops)}</p><p className="mt-1 text-[10px] text-slate-400">{member.specialization} · {member.chapter || workshops.find((item) => item.id === member.workshopId)?.location}</p></> },
    { key: "phone", label: "Phone", sortable: true },
    { key: "balance", label: "Balance", sortable: true, sortValue: (member) => bills.filter((bill) => bill.memberId === member.id).reduce((sum, bill) => sum + bill.amount - bill.paid, 0), render: (member) => currency(bills.filter((bill) => bill.memberId === member.id).reduce((sum, bill) => sum + bill.amount - bill.paid, 0)) },
    { key: "status", label: "Status", sortable: true, render: (member) => <Badge>{member.status}</Badge> },
    { key: "actions", label: "", render: (member) => <div className="flex items-center gap-1"><button onClick={() => setEditing(member)} aria-label={`Edit ${member.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-brand-soft hover:text-brand"><UserRoundPen size={15} /></button><button onClick={() => setDeleting(member)} aria-label={`Delete ${member.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={15} /></button></div> },
  ];

  return <>
    <PageHeading title="Members" description="Register and maintain member profiles, contact details and workshop assignments." action={<><Button variant="secondary" onClick={exportCsv}><Download size={15} />Export CSV</Button><Button onClick={() => setEditing({ ...emptyMember, workshopId: workshops[0]?.id ?? "" })}><Plus size={16} />Add member</Button></>} />
    <div className="mb-5 grid gap-3 sm:grid-cols-3"><MetricCard icon={Users} label="Member records" value={String(rows.length)} detail="Stored in this browser" /><MetricCard icon={BriefcaseBusiness} label="Workshops represented" value={String(workshopCounts)} detail="Across member records" tone="blue" /><MetricCard icon={CircleDollarSign} label="Outstanding balances" value={currency(outstanding)} detail="Calculated from open bills" tone="amber" /></div>
    <Panel title="Member directory" description={`${rows.length} record${rows.length === 1 ? "" : "s"} · stored locally in this browser`}>
      <DataTable rows={searchableRows} columns={columns} searchFields={["name", "memberNo", "phone", "email", "specialization", "workshopName", "workshopLocation", "chapter"]} statusKey="status" statusOptions={["Active", "Pending"]} emptyText="No member records match this search." pageSize={7} />
    </Panel>
    {editing && <Dialog title={editing.id ? "Edit member profile" : "Register a member"} description="Contact information and membership details are stored only in this browser." onClose={() => setEditing(null)} wide>
      <form onSubmit={saveMember} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2"><FormField label="Full name"><input name="name" required autoFocus defaultValue={editing.name} className={inputClass} placeholder="e.g. Efua Owusu" /></FormField><FormField label="Membership status"><select name="status" defaultValue={editing.status} className={inputClass}><option>Active</option><option>Pending</option></select></FormField></div>
        <div className="grid gap-3 sm:grid-cols-2"><FormField label="Phone"><input name="phone" required type="tel" pattern="\+?[0-9 ]{9,16}" defaultValue={editing.phone} className={inputClass} placeholder="+233 24 000 0000" /></FormField><FormField label="Email"><input name="email" required type="email" defaultValue={editing.email} className={inputClass} placeholder="member@example.com" /></FormField></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Workshop" hint="(optional)">
            <select name="workshopId" defaultValue={editing.workshopId} className={inputClass}>
              <option value="">No workshop assigned</option>
              {workshops.map((workshop) => (
                <option key={workshop.id} value={workshop.id}>
                  {workshop.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Specialization">
            <select
              name="specialization"
              required
              defaultValue={editing.specialization || "Auto Mechanics"}
              className={inputClass}
            >
              {editing.specialization && !SPECIALIZATIONS.includes(editing.specialization) && (
                <option value={editing.specialization}>{editing.specialization}</option>
              )}
              {SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField label="Chapter / location"><input name="chapter" defaultValue={editing.chapter || workshops.find((item) => item.id === editing.workshopId)?.location.split(",")[0]} className={inputClass} placeholder="Kumasi" /></FormField>
        <FormField label="Join date"><input name="joined" required type="date" defaultValue={editing.joined} className={inputClass} /></FormField>
        <div className="rounded-xl border border-slate-100 p-4"><p className="mb-3 text-xs font-semibold text-ink">Next of kin</p><div className="grid gap-3 sm:grid-cols-3"><FormField label="Name"><input name="kinName" defaultValue={editing.nextOfKin?.name} className={inputClass} /></FormField><FormField label="Relationship"><input name="kinRelationship" defaultValue={editing.nextOfKin?.relationship} className={inputClass} placeholder="Spouse" /></FormField><FormField label="Phone"><input name="kinPhone" type="tel" defaultValue={editing.nextOfKin?.phone} className={inputClass} /></FormField></div></div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save member</Button></div>
      </form>
    </Dialog>}
    {deleting && <ConfirmDialog title="Remove member record?" description={`Remove ${deleting.name} (${deleting.memberNo}) from this browser? This does not erase related bills or transactions.`} confirmText="Remove member" onCancel={() => setDeleting(null)} onConfirm={() => { removeMember(deleting.id); setDeleting(null); }} />}
  </>;
}

export function downloadCsv(filename, headers, rows) {
  const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const csv = [headers.map(quote).join(","), ...rows.map((row) => row.map(quote).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
