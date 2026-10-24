"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ExternalLink, IdCard, Pencil, Plus, Search, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { usePortal } from "@/hooks/use-portal";
import type { ZoneExecutive } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PublicSiteFooter, PublicSiteHeader } from "@/components/public-site-chrome";

const historicalNationalRoles = [
  { name: "Sammy Majdoub", position: "National Vice Chairman" },
  { name: "Elijah Tawiah", position: "National Treasurer" },
  { name: "Abel Cofie Afunya", position: "National Organizer" },
];

export function ExecutivesPage({ management = false }: { management?: boolean }) {
  const { zoneExecutives, addZoneExecutive, updateZoneExecutive, removeZoneExecutive } = usePortal();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ZoneExecutive | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ZoneExecutive | null>(null);
  const MainContent = management ? "div" : "main";
  const executives = useMemo(() => zoneExecutives
    .filter((executive) => `${executive.name} ${executive.position} ${executive.chapter} ${executive.term}`.toLowerCase().includes(search.toLowerCase()))
    .sort((left, right) => left.position.localeCompare(right.position)), [search, zoneExecutives]);

  const submitExecutive = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const executive: Omit<ZoneExecutive, "id"> = {
      name: String(data.get("name") ?? "").trim(),
      position: String(data.get("position") ?? "").trim(),
      chapter: String(data.get("chapter") ?? "").trim(),
      term: String(data.get("term") ?? "").trim(),
      biography: String(data.get("biography") ?? "").trim(),
    };
    if (editing) updateZoneExecutive(editing.id, executive);
    else addZoneExecutive(executive);
    setDialogOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return <div className={`min-h-screen bg-[#f7f9fd] text-ink ${management ? "rounded-2xl" : ""}`}>
    {!management && <PublicSiteHeader />}
    <MainContent>
      <section className="border-b border-slate-200 bg-white">
        <div className={management ? "px-4 py-6 sm:px-6" : "mx-auto max-w-7xl px-4 py-12 sm:px-7 sm:py-16 lg:px-10"}>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-brand">Leadership · Zone 5</p>
          <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-3xl"><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{management ? "Manage Zone 5 executives" : "Meet the Zone 5 executives"}</h1><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">{management ? "Maintain the association's roster after names, positions and terms are officially confirmed. Changes are stored only in this browser." : "A clear directory for association members and the public. Executive names, positions and terms are confirmed by the Zone 5 association before publication."}</p></div>
            {management && <Button onClick={openCreate} className="shrink-0"><Plus size={15} /> Add executive</Button>}
          </div>
          <div className="mt-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-amber-800" /><p className="text-xs leading-5 text-amber-900"><strong>Current Zone 5 roster not verified.</strong> No current Zone 5 office-holders were confirmed in the public sources reviewed. This page does not present historical national officers as Zone 5 executives.</p></div>
          {management && <p className="mt-3 max-w-3xl rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-900">Workspace preview only. Do not treat browser-local roster entries as an official or authenticated verification.</p>}
        </div>
      </section>

      <div className={management ? "px-4 py-5 sm:px-6" : "mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10 lg:px-10"}>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold">Zone 5 executive directory</h2><p className="mt-1 text-xs text-slate-500">{executives.length} {executives.length === 1 ? "person" : "people"} listed{management ? " · Local workspace records" : ""}</p></div><label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-400"><Search size={15} /><input aria-label="Search executives" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search roster" className="w-full bg-transparent text-xs text-ink outline-none sm:w-48" /></label></div>
        </section>

        {executives.length ? <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">{executives.map((executive) => <ExecutiveCard key={executive.id} executive={executive} management={management} onEdit={() => { setEditing(executive); setDialogOpen(true); }} onDelete={() => setDeleteTarget(executive)} />)}</div> : <section className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-brand"><UserRound size={22} /></span><h2 className="mt-4 text-base font-semibold">{search ? "No executives match your search" : "The current Zone 5 roster is awaiting confirmation"}</h2><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">{search ? "Try a different name, position or chapter." : management ? "Add office-holders here only after the association confirms their names, positions and terms. This local workspace list is not an official verification." : "The association has not yet provided a verified current roster for public display."}</p>{!search && management && <Button onClick={openCreate} className="mt-5"><Plus size={15} /> Add confirmed executive</Button>}</section>}

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><IdCard size={17} /></span><div><h2 className="text-sm font-semibold">Historical national-level reference</h2><p className="mt-1 text-xs text-slate-500">These names and titles were reported in a 2023 article. They are not verified as current officers and are not a Zone 5 roster.</p></div></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">{historicalNationalRoles.map((executive) => <div key={executive.name} className="rounded-xl bg-slate-50 p-4"><p className="text-sm font-semibold">{executive.name}</p><p className="mt-1 text-xs text-slate-600">{executive.position}</p><p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">National role · 2023 report</p></div>)}</div>
          <a href="https://goil.com.gh/executives-of-the-ghana-national-association-of-garagesgnag-call-on-group-ceo-md-of-goil/" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">Source: GOIL public report, 23 March 2023 <ExternalLink size={13} /></a>
        </section>

        {management && <p className="mt-6 text-[11px] leading-5 text-slate-400">Confirm names, positions, consent, photographs and term dates with the association before making this information official or public.</p>}
      </div>
    </MainContent>
    {!management && <PublicSiteFooter />}
    {management && dialogOpen && <Dialog title={editing ? "Edit executive details" : "Add a Zone 5 executive"} description="Enter details confirmed by the association. This record will be stored in this browser only." onClose={() => { setDialogOpen(false); setEditing(null); }}>
      <form onSubmit={submitExecutive} className="mt-5 space-y-3">
        <Field label="Full name"><input required maxLength={100} autoFocus name="name" defaultValue={editing?.name} placeholder="Confirmed full name" className={inputClass} /></Field>
        <Field label="Position"><input required maxLength={100} name="position" defaultValue={editing?.position} placeholder="e.g. Zone 5 Chairperson" className={inputClass} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Chapter / area"><input name="chapter" maxLength={100} defaultValue={editing?.chapter} placeholder="Greater Accra" className={inputClass} /></Field><Field label="Term"><input required maxLength={50} name="term" defaultValue={editing?.term} placeholder="e.g. 2025–2028" className={inputClass} /></Field></div>
        <Field label="Short biography"><textarea maxLength={500} name="biography" defaultValue={editing?.biography} rows={3} placeholder="Optional role and association background" className={`${inputClass} h-auto py-3`} /></Field>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }}>Cancel</Button><Button type="submit">{editing ? "Save executive" : "Add executive"}</Button></div>
      </form>
    </Dialog>}
    {management && deleteTarget && <Dialog title="Remove this executive?" description={`Remove ${deleteTarget.name} from the browser-local Zone 5 roster?`} onClose={() => setDeleteTarget(null)}><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button onClick={() => { removeZoneExecutive(deleteTarget.id); setDeleteTarget(null); }}>Remove executive</Button></div></Dialog>}
  </div>;
}

function ExecutiveCard({ executive, management, onEdit, onDelete }: { executive: ZoneExecutive; management: boolean; onEdit: () => void; onDelete: () => void }) {
  const initials = executive.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-brand">{initials}</span><div className="min-w-0"><h2 className="break-words text-sm font-semibold">{executive.name}</h2><p className="mt-1 text-xs font-medium text-brand">{executive.position}</p></div></div>
    <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500"><p><span className="font-semibold text-slate-700">Chapter / area:</span> {executive.chapter || "Not listed"}</p><p><span className="font-semibold text-slate-700">Term:</span> {executive.term}</p>{executive.biography && <p className="pt-1 leading-5">{executive.biography}</p>}</div>
    {management && <div className="mt-4 flex gap-1 border-t border-slate-100 pt-3"><Button variant="quiet" onClick={onEdit}><Pencil size={14} />Edit</Button><Button variant="quiet" onClick={onDelete}><Trash2 size={14} />Remove</Button></div>}
  </article>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-xs font-semibold text-slate-700">{label}{children}</label>;
}

const inputClass = "mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-blue-100";
