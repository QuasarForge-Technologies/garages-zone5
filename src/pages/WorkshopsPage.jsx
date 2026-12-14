import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BriefcaseBusiness, MapPin, Plus, Trash2, Users, Wrench } from "lucide-react";
import { useAuth } from "../hooks/AuthProvider";
import { useAssociation } from "../hooks/AssociationProvider";
import { Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";
import { scrollToId } from "../utils/navigation";

const blankWorkshop = { name: "", location: "", services: "", specialization: "", landSize: "", yearAllocated: "" };

export default function WorkshopsPage() {
  const { workshops, members, addWorkshop, updateWorkshop, removeWorkshop } = useAssociation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isChairman = user?.role === "Chairman";
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const visible = workshops;

  const save = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = {
      name: String(form.get("name")).trim(),
      location: String(form.get("location")).trim(),
      services: String(form.get("services")).trim(),
      specialization: String(form.get("specialization")).trim(),
      landSize: String(form.get("landSize")).trim(),
      yearAllocated: String(form.get("yearAllocated")).trim(),
    };
    if (editing?.id) updateWorkshop(editing.id, values);
    else addWorkshop(values);
    setEditing(null);
  };

  const columns = useMemo(() => [
    { key: "name", label: "Company name", sortable: true, render: (workshop) => <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand"><Wrench size={16} /></span><div><p className="font-semibold text-ink">{workshop.name}</p><p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><MapPin size={11} />{workshop.location}</p></div></div> },
    { key: "specialization", label: "Specialization", sortable: true },
    { key: "services", label: "Services", render: (workshop) => workshop.services || "—" },
    { key: "landSize", label: "Size of land", sortable: true, render: (workshop) => workshop.landSize || "—" },
    { key: "yearAllocated", label: "Year allocated", sortable: true, render: (workshop) => workshop.yearAllocated || "—" },
    { key: "members", label: "Members", sortable: true, sortValue: (workshop) => members.filter((member) => member.workshopId === workshop.id).length, render: (workshop) => <span className="inline-flex items-center gap-1.5 text-slate-600"><Users size={13} />{members.filter((member) => member.workshopId === workshop.id).length}</span> },
    { key: "actions", label: "", render: (workshop) => <div className="flex gap-1"><Button variant="quiet" className="min-h-8 px-2 text-xs" onClick={() => setEditing(workshop)}>Edit</Button>{isChairman && <button onClick={() => setDeleting(workshop)} aria-label={`Delete ${workshop.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={14} /></button>}</div> },
  ], [members, removeWorkshop, isChairman]);

  return <>
    <PageHeading title="Workshops" description="Workshop directory with locations, services, specializations, land size and allocation year." action={<Button onClick={() => setEditing({ ...blankWorkshop })}><Plus size={16} />Add workshop</Button>} />
    <div className="mb-5 grid gap-3 sm:grid-cols-3"><MetricCard icon={BriefcaseBusiness} label="Registered workshops" value={String(visible.length)} detail="In this workspace" onClick={() => scrollToId("workshop-directory")} /><MetricCard icon={Users} label="Linked members" value={String(members.length)} detail="From member records" tone="blue" onClick={() => navigate("/members")} /><MetricCard icon={Wrench} label="Specializations" value={String(new Set(visible.map((workshop) => workshop.specialization)).size)} detail="Across local workshops" tone="amber" onClick={() => scrollToId("workshop-directory")} /></div>
    <div id="workshop-directory"><Panel title="Workshop directory" description="Workshop records and member counts are maintained locally."><DataTable rows={visible} columns={columns} searchFields={["name", "location", "services", "specialization", "landSize", "yearAllocated"]} emptyText="No workshop records match this search." /></Panel></div>
    {editing && <Dialog title={editing.id ? "Edit workshop" : "Register workshop"} description="Add workshop location, services, land size and year allocated." onClose={() => setEditing(null)}>
      <form onSubmit={save} className="space-y-4">
        <FormField label="Company name"><input required name="name" autoFocus defaultValue={editing.name} className={inputClass} placeholder="Adom Auto Care" /></FormField>
        <FormField label="Location"><input required name="location" defaultValue={editing.location} className={inputClass} placeholder="Ejisu, Ashanti Region" /></FormField>
        <FormField label="Services"><textarea required name="services" rows="2" defaultValue={editing.services} className={`${inputClass} h-auto py-2.5`} placeholder="General servicing, electrical repairs" /></FormField>
        <FormField label="Specialization"><input required name="specialization" defaultValue={editing.specialization} className={inputClass} placeholder="Auto electrical" /></FormField>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Size of land"><input name="landSize" defaultValue={editing.landSize} className={inputClass} placeholder="e.g. 100ft x 80ft" /></FormField>
          <FormField label="Year allocated"><input name="yearAllocated" type="number" min="1950" max="2100" defaultValue={editing.yearAllocated} className={inputClass} placeholder="e.g. 2021" /></FormField>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save workshop</Button></div>
      </form>
    </Dialog>}
    {deleting && <ConfirmDialog title="Remove workshop?" description={`Remove ${deleting.name}? A workshop with linked members cannot be deleted.`} confirmText="Remove workshop" onCancel={() => setDeleting(null)} onConfirm={() => { removeWorkshop(deleting.id); setDeleting(null); }} />}
  </>;
}
