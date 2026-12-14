import { useMemo, useState } from "react";
import { Landmark, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { useAuth } from "../hooks/AuthProvider";
import { useAssociation } from "../hooks/AssociationProvider";
import { currency, dateLabel } from "../utils/format";
import { scrollToId } from "../utils/navigation";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Notice, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

export default function LandPage() {
  const { plots, members, addPlot, updatePlot, removePlot, markPlotOwned, allocatePlot } = useAssociation();
  const { user } = useAuth();
  const isChairman = user?.role === "Chairman";
  const [dialog, setDialog] = useState("");
  const [plotFilter, setPlotFilter] = useState("All");
  const showPlots = (status) => {
    setPlotFilter(status);
    scrollToId("plot-inventory");
  };
  const [deletingPlot, setDeletingPlot] = useState(null);
  const [ownedPlot, setOwnedPlot] = useState(null);
  const [editingPlot, setEditingPlot] = useState(null);
  const visiblePlots = plots;
  const available = plots.filter((plot) => plot.status === "Available").length;

  const savePlot = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const plot = {
      land: String(form.get("land")).trim(),
      location: String(form.get("location")).trim(),
      size: String(form.get("size")).trim(),
      price: Number(form.get("price")),
      documentReference: String(form.get("documentReference")).trim(),
    };
    if (editingPlot) updatePlot(editingPlot.id, plot);
    else {
      const saved = addPlot({ ...plot, id: String(form.get("plotId")).trim().toUpperCase() });
      if (!saved) return;
    }
    setDialog("");
    setEditingPlot(null);
  };

  const saveAllocation = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (allocatePlot(String(form.get("plotId")), String(form.get("memberId")))) setDialog("");
  };

  const columns = useMemo(() => [
    { key: "id", label: "Plot number", sortable: true, render: (plot) => <span className="font-semibold text-ink">{plot.id}</span> },
    { key: "land", label: "Land & location", sortable: true, render: (plot) => <><p className="font-medium">{plot.land}</p><p className="mt-1 text-[10px] text-slate-400">{plot.location}</p></> },
    { key: "size", label: "Size", sortable: true },
    { key: "memberId", label: "Assigned member", render: (plot) => members.find((member) => member.id === plot.memberId)?.name ?? "Unassigned" },
    { key: "price", label: "Listed value", sortable: true, render: (plot) => currency(plot.price) },
    { key: "status", label: "Status", sortable: true, render: (plot) => <div className="flex flex-wrap items-center gap-1"><Badge>{plot.status}</Badge>{plot.pendingAction && <Badge>Awaiting approval</Badge>}</div> },
    { key: "allocatedOn", label: "History", sortable: true, render: (plot) => plot.allocatedOn ? <span className="text-[10px] text-slate-500">Allocated {dateLabel(plot.allocatedOn)}</span> : <span className="text-[10px] text-slate-400">No allocation</span> },
    { key: "documentReference", label: "Document reference", sortable: true },
    { key: "actions", label: "", render: (plot) => <div className="flex items-center gap-1"><Button variant="quiet" className="min-h-8 px-2 text-xs" onClick={() => { setEditingPlot(plot); setDialog("plot"); }}>Edit</Button>{isChairman && plot.status === "Available" ? <button aria-label={`Delete plot ${plot.id}`} onClick={() => setDeletingPlot(plot)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={14} /></button> : plot.status === "Allocated" ? <Button variant="secondary" className="min-h-8 px-2 text-[10px]" onClick={() => setOwnedPlot(plot)}>Mark owned</Button> : <span className="px-1 text-[10px] text-slate-400">Status recorded</span>}</div> },
  ], [members, isChairman]);

  return <>
    <PageHeading title="Land & plots" description="Maintain land inventory, plot sizes, allocation records and document references." action={<><Button variant="secondary" disabled={!available || !members.length} title={!members.length ? "Register a member before allocation" : !available ? "Add an available plot before allocation" : undefined} onClick={() => setDialog("allocate")}><Users size={15} />Allocate plot</Button><Button onClick={() => setDialog("plot")}><Plus size={16} />Add plot</Button></>} />
    <div className="mb-4"><Notice>Plot allocation and ownership statuses are local records only. They do not verify title, ownership, survey details, or legal transfer.</Notice></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={Landmark} label="Total plots" value={String(plots.length)} detail="In this workspace" onClick={() => showPlots("All")} /><MetricCard icon={ShieldCheck} label="Available" value={String(available)} detail="Listed as available" tone="green" onClick={() => showPlots("Available")} /><MetricCard icon={Users} label="Allocated" value={String(plots.filter((plot) => plot.status === "Allocated").length)} detail="Allocation records only" tone="amber" onClick={() => showPlots("Allocated")} /><MetricCard icon={Landmark} label="Owned status on record" value={String(plots.filter((plot) => plot.status === "Owned").length)} detail="Not independently verified" tone="blue" onClick={() => showPlots("Owned")} /></div>
    <div id="plot-inventory">
    <Panel title="Plot inventory" description="Allocation dates and document references are retained as local history.">
      <DataTable key={plotFilter} initialStatus={plotFilter} rows={visiblePlots} columns={columns} searchFields={["id", "land", "location", "size", "documentReference"]} statusKey="status" statusOptions={["Available", "Allocated", "Owned"]} emptyText="No plot records match this view." pageSize={7} />
    </Panel>
    </div>
    {dialog === "plot" && <Dialog title={editingPlot ? "Edit plot record" : "Add plot to inventory"} description="Maintain location, size, listed value and document reference for local tracking." onClose={() => { setDialog(""); setEditingPlot(null); }}>
      <form onSubmit={savePlot} className="space-y-4">{!editingPlot && <FormField label="Plot number"><input name="plotId" required autoFocus className={inputClass} placeholder="KUM-024" /></FormField>}<FormField label="Land name"><input name="land" required autoFocus={Boolean(editingPlot)} defaultValue={editingPlot?.land} className={inputClass} placeholder="Ejisu Workshop Lands" /></FormField><FormField label="Location"><input name="location" required defaultValue={editingPlot?.location} className={inputClass} placeholder="Ejisu, Ashanti Region" /></FormField><div className="grid gap-3 sm:grid-cols-2"><FormField label="Plot size"><input name="size" required defaultValue={editingPlot?.size} className={inputClass} placeholder="70 × 100 ft" /></FormField><FormField label="Listed value (GH₵)"><input name="price" required type="number" min="1" step="0.01" defaultValue={editingPlot?.price} className={inputClass} placeholder="45000" /></FormField></div><FormField label="Document reference"><input name="documentReference" defaultValue={editingPlot?.documentReference} className={inputClass} placeholder="SITE-PLAN-024" /></FormField><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => { setDialog(""); setEditingPlot(null); }}>Cancel</Button><Button type="submit">{editingPlot ? "Save changes" : "Add plot"}</Button></div></form>
    </Dialog>}
    {dialog === "allocate" && <Dialog title="Record plot allocation" description="Assign an available plot in this browser. This is not a legal ownership record." onClose={() => setDialog("")}>
      <form onSubmit={saveAllocation} className="space-y-4"><FormField label="Available plot"><select name="plotId" required className={inputClass} defaultValue=""><option value="" disabled>Select an available plot</option>{plots.filter((plot) => plot.status === "Available").map((plot) => <option value={plot.id} key={plot.id}>{plot.id} · {plot.land} · {currency(plot.price)}</option>)}</select></FormField><FormField label="Member"><select name="memberId" required className={inputClass} defaultValue=""><option value="" disabled>Select a member</option>{members.map((member) => <option value={member.id} key={member.id}>{member.name} · {member.memberNo}</option>)}</select></FormField><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setDialog("")}>Cancel</Button><Button type="submit">Save allocation</Button></div></form>
    </Dialog>}
    {deletingPlot && <ConfirmDialog title="Remove available plot?" description={`Remove ${deletingPlot.id} from the local inventory? Allocated and owned-status records cannot be deleted.`} confirmText="Remove plot" onCancel={() => setDeletingPlot(null)} onConfirm={() => { removePlot(deletingPlot.id); setDeletingPlot(null); }} />}
    {ownedPlot && <ConfirmDialog title="Update plot status?" description={`Record ${ownedPlot.id} as Owned in this browser? This does not verify title or legal ownership.`} confirmText="Record status" danger={false} onCancel={() => setOwnedPlot(null)} onConfirm={() => { markPlotOwned(ownedPlot.id); setOwnedPlot(null); }} />}
  </>;
}
