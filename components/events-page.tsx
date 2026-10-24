"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CalendarDays, ExternalLink, MapPin, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { usePortal } from "@/hooks/use-portal";
import type { AssociationEvent, AssociationEventCategory } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PublicSiteFooter, PublicSiteHeader } from "@/components/public-site-chrome";

const categories: AssociationEventCategory[] = ["Training", "Graduation", "Meeting", "Industry engagement", "Other"];
const dateLabel = (date: string) => new Intl.DateTimeFormat("en-GH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

export function EventsPage({ management = false }: { management?: boolean }) {
  const { events, addEvent, updateEvent, removeEvent, notify } = usePortal();
  const [filter, setFilter] = useState<"All" | "Scheduled" | "Reported">("All");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AssociationEvent | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AssociationEvent | null>(null);
  const MainContent = management ? "div" : "main";
  const visibleEvents = useMemo(() => events
    .filter((event) => filter === "All" || event.stage === filter)
    .filter((event) => `${event.title} ${event.summary} ${event.category} ${event.location}`.toLowerCase().includes(search.toLowerCase()))
    .sort((left, right) => right.date.localeCompare(left.date)), [events, filter, search]);

  const submitEvent = (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    const data = new FormData(formEvent.currentTarget);
    const stage = String(data.get("stage")) as AssociationEvent["stage"];
    const date = String(data.get("date") ?? "");
    if (stage === "Scheduled" && date < new Date().toISOString().slice(0, 10)) {
      notify("Choose a future event date", "Past activities should be listed as reported coverage, not scheduled events.");
      return;
    }
    const sourceUrl = String(data.get("sourceUrl") ?? "").trim();
    if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
      notify("Source link must use HTTP or HTTPS", "Enter a public web address beginning with https:// or http://.");
      return;
    }
    const event: Omit<AssociationEvent, "id"> = {
      title: String(data.get("title") ?? "").trim(),
      summary: String(data.get("summary") ?? "").trim(),
      date,
      dateContext: stage === "Scheduled" ? "Event date" : "Coverage published",
      location: String(data.get("location") ?? "").trim(),
      category: String(data.get("category")) as AssociationEventCategory,
      stage,
      ...(sourceUrl ? { sourceUrl, sourceLabel: String(data.get("sourceLabel") ?? "").trim() || "Source" } : {}),
    };
    if (editing) updateEvent(editing.id, event);
    else addEvent(event);
    setDialogOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (event: AssociationEvent) => {
    setEditing(event);
    setDialogOpen(true);
  };

  return <div className={`min-h-screen bg-[#f7f9fd] text-ink ${management ? "rounded-2xl" : ""}`}>
    {!management && <PublicSiteHeader />}
    <MainContent>
      <section className="border-b border-slate-200 bg-white">
        <div className={`${management ? "px-4 py-6 sm:px-6" : "mx-auto max-w-7xl px-4 py-12 sm:px-7 sm:py-16 lg:px-10"}`}>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-brand">Zone 5 · Ghana</p>
          <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-3xl"><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{management ? "Manage public events" : "Events & association updates"}</h1><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">{management ? "Maintain confirmed association announcements and sourced public coverage. Changes are stored in this browser only." : "Follow training, graduations, meetings and industry engagement connected to Ghana&apos;s garage community. Historical reports are dated as coverage, not mistaken for unverified ceremony dates."}</p></div>
            {management && <Button onClick={openCreate} className="shrink-0"><Plus size={15} /> Publish an event</Button>}
          </div>
          {management && <p className="mt-4 max-w-3xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Workspace preview only: no authentication or publishing service is connected. Changes are not sent to GNAG or members.</p>}
        </div>
      </section>

      <div className={management ? "px-4 py-5 sm:px-6" : "mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10 lg:px-10"}>
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-sm font-semibold">Association calendar &amp; coverage</h2><p className="mt-1 text-xs text-slate-500">{visibleEvents.length} {visibleEvents.length === 1 ? "item" : "items"} · {management ? "Local workspace records" : "Public information only"}</p></div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-400"><Search size={15} /><input aria-label="Search events" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events" className="w-full bg-transparent text-xs text-ink outline-none sm:w-40" /></label>
            <label className="sr-only" htmlFor="event-filter">Filter events</label>
            <select id="event-filter" value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600"><option>All</option><option>Scheduled</option><option>Reported</option></select>
          </div>
        </div>

        {visibleEvents.length ? <div className="mt-5 grid min-w-0 gap-4 lg:grid-cols-2">{visibleEvents.map((event) => <EventCard key={event.id} event={event} management={management} onEdit={() => openEdit(event)} onDelete={() => setDeleteTarget(event)} />)}</div> : <section className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><CalendarDays size={26} className="mx-auto text-slate-400" /><h2 className="mt-4 text-base font-semibold">{search ? "No matching events" : "No events in this view yet"}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{search ? "Try another event title, activity or location." : "There are no confirmed upcoming dates to publish. Check back for association announcements."}</p>{!search && management && <Button onClick={openCreate} className="mt-5"><Plus size={15} /> Add event</Button>}</section>}

        <section className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6"><div className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand"><Users size={17} /></span><div><h2 className="text-sm font-semibold">What public coverage says about the trade</h2><p className="mt-2 max-w-4xl text-xs leading-6 text-slate-600">Public reporting has highlighted apprenticeship and skills development, technical training, innovation, and modernising the auto-repair sector. These are reported discussion priorities—not a claim that a particular training programme or future event is currently scheduled.</p><a href="https://gna.org.gh/2026/07/ashanti-regional-minister-engages-leadership-of-gnag-on-auto-industry-development/" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">Read the Ghana News Agency report <ExternalLink size={13} /></a></div></div></section>

        <p className="mt-6 text-[11px] leading-5 text-slate-400">Historical coverage is linked to its original publisher. Information is summarized for reference; contact the association to confirm programme details and future dates.</p>
      </div>
    </MainContent>
    {!management && <PublicSiteFooter />}
    {management && dialogOpen && <Dialog title={editing ? "Edit event" : "Publish an event"} description="Add confirmed association information. The record remains local to this browser." onClose={() => { setDialogOpen(false); setEditing(null); }}>
      <form onSubmit={submitEvent} className="mt-5 space-y-3">
        <Field label="Event title"><input required maxLength={120} autoFocus name="title" defaultValue={editing?.title} placeholder="e.g. Zone 5 annual graduation" className={inputClass} /></Field>
        <Field label="Summary"><textarea required maxLength={700} name="summary" defaultValue={editing?.summary} rows={3} placeholder="What should members know?" className={`${inputClass} h-auto py-3`} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Date"><input required name="date" type="date" defaultValue={editing?.date} className={inputClass} /></Field><Field label="Category"><select required name="category" defaultValue={editing?.category ?? "Other"} className={inputClass}>{categories.map((category) => <option key={category}>{category}</option>)}</select></Field></div>
        <Field label="Location"><input required maxLength={120} name="location" defaultValue={editing?.location} placeholder="Town, region" className={inputClass} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Listing type"><select name="stage" defaultValue={editing?.stage ?? "Scheduled"} className={inputClass}><option>Scheduled</option><option>Reported</option></select></Field><Field label="Source label (optional)"><input name="sourceLabel" defaultValue={editing?.sourceLabel} placeholder="Association announcement" className={inputClass} /></Field></div>
        <Field label="Source link (optional)"><input name="sourceUrl" type="url" defaultValue={editing?.sourceUrl} placeholder="https://" className={inputClass} /></Field>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }}>Cancel</Button><Button type="submit">{editing ? "Save event" : "Publish event"}</Button></div>
      </form>
    </Dialog>}
    {management && deleteTarget && <Dialog title="Remove this event?" description={`“${deleteTarget.title}” will be removed from this browser's event list.`} onClose={() => setDeleteTarget(null)}><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button onClick={() => { removeEvent(deleteTarget.id); setDeleteTarget(null); }}>Remove event</Button></div></Dialog>}
  </div>;
}

function EventCard({ event, management, onEdit, onDelete }: { event: AssociationEvent; management: boolean; onEdit: () => void; onDelete: () => void }) {
  return <article className="flex h-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${event.stage === "Scheduled" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{event.stage === "Scheduled" ? "Upcoming" : "Past coverage"}</span><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-brand">{event.category}</span></div>
    <h2 className="mt-4 text-lg font-semibold leading-snug tracking-tight">{event.title}</h2>
    <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{event.summary}</p>
    <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500"><p className="flex items-center gap-2"><CalendarDays size={14} className="text-brand" />{event.dateContext === "Coverage published" ? "Coverage published" : "Event date"}: {dateLabel(event.date)}</p><p className="flex items-center gap-2"><MapPin size={14} className="text-brand" />{event.location}</p></div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
      {event.sourceUrl ? <a href={event.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">{event.sourceLabel ?? "Source"} <ExternalLink size={13} /></a> : <span className="text-[10px] text-slate-400">Local browser listing</span>}
    </div>
    {management && <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3"><Button variant="quiet" onClick={onEdit} aria-label={`Edit ${event.title}`}><Pencil size={14} />Edit</Button><Button variant="quiet" onClick={onDelete} aria-label={`Remove ${event.title}`}><Trash2 size={14} />Remove</Button><span className="ml-auto truncate text-[10px] text-slate-400">{event.id}</span></div>}
  </article>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-xs font-semibold text-slate-700">{label}{children}</label>;
}

const inputClass = "mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-blue-100";
