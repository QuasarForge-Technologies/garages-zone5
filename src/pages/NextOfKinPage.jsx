import { useMemo, useState } from "react";
import { ShieldCheck, UserRoundPen, Users } from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { Badge, Button, DataTable, Dialog, FormField, inputClass, MetricCard, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

export default function NextOfKinPage() {
  const { members, updateMember } = useAssociation();
  const [editing, setEditing] = useState(null);
  const visible = members;
  const searchableMembers = visible.map((member) => ({ ...member, kinName: member.nextOfKin?.name ?? "", kinPhone: member.nextOfKin?.phone ?? "", kinRelationship: member.nextOfKin?.relationship ?? "" }));

  const save = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateMember(editing.id, { nextOfKin: { name: String(form.get("name")).trim(), relationship: String(form.get("relationship")).trim(), phone: String(form.get("phone")).trim() } });
    setEditing(null);
  };

  const columns = useMemo(() => [
    { key: "name", label: "Member", sortable: true, render: (member) => <><p className="font-semibold text-ink">{member.name}</p><p className="mt-1 text-[10px] text-slate-400">{member.memberNo}</p></> },
    { key: "kinName", label: "Emergency contact", sortable: true, sortValue: (member) => member.nextOfKin?.name ?? "", render: (member) => member.nextOfKin?.name || "Not provided" },
    { key: "relationship", label: "Relationship", sortable: true, render: (member) => member.nextOfKin?.relationship || "—" },
    { key: "kinPhone", label: "Phone", sortable: true, sortValue: (member) => member.nextOfKin?.phone ?? "", render: (member) => member.nextOfKin?.phone || "—" },
    { key: "status", label: "Membership", render: (member) => <Badge>{member.status}</Badge> },
    { key: "actions", label: "", render: (member) => <Button variant="secondary" className="min-h-8 px-2.5 text-xs" onClick={() => setEditing(member)}><UserRoundPen size={13} />Edit</Button> },
  ], []);

  return <>
    <PageHeading title="Next of kin" description="Maintain emergency contacts linked to member records." />
    <div className="mb-5 grid gap-3 sm:grid-cols-2"><MetricCard icon={Users} label="Member records" value={String(visible.length)} detail="In this workspace" /><MetricCard icon={ShieldCheck} label="Contacts provided" value={String(visible.filter((member) => member.nextOfKin?.name && member.nextOfKin?.phone).length)} detail="Name and phone on file" tone="blue" /></div>
    <Panel title="Member next-of-kin register" description="Contact details are stored locally in this browser."><DataTable rows={searchableMembers} columns={columns} searchFields={["name", "memberNo", "phone", "kinName", "kinPhone", "kinRelationship"]} emptyText="No member contact records are available." /></Panel>
    {editing && <Dialog title="Update next-of-kin contact" description={`Emergency contact for ${editing.name}.`} onClose={() => setEditing(null)}>
      <form onSubmit={save} className="space-y-4"><FormField label="Contact name"><input name="name" required autoFocus defaultValue={editing.nextOfKin?.name} className={inputClass} /></FormField><FormField label="Relationship"><input name="relationship" required defaultValue={editing.nextOfKin?.relationship} className={inputClass} placeholder="Spouse" /></FormField><FormField label="Phone"><input name="phone" required type="tel" pattern="\+?[0-9 ]{9,16}" defaultValue={editing.nextOfKin?.phone} className={inputClass} placeholder="+233 24 000 0000" /></FormField><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save contact</Button></div></form>
    </Dialog>}
  </>;
}
