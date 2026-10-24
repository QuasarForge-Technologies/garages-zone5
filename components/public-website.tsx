"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, Camera, ExternalLink, ShieldCheck, Users, Wrench } from "lucide-react";
import { usePortal } from "@/hooks/use-portal";
import { PublicSiteFooter, PublicSiteHeader } from "@/components/public-site-chrome";

export function PublicWebsite() {
  const { events, zoneExecutives, galleryImages } = usePortal();
  const today = new Date().toISOString().slice(0, 10);
  const upcomingEvents = events.filter((event) => event.stage === "Scheduled" && event.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2);
  const latestReports = events.filter((event) => event.stage === "Reported").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
  const featuredEvents = upcomingEvents.length ? upcomingEvents : latestReports;
  const formatDate = (date: string) => new Intl.DateTimeFormat("en-GH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

  return <div className="min-h-screen bg-white text-ink">
    <PublicSiteHeader />

    <main>
    <section className="relative isolate overflow-hidden bg-[#142f61] text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_25%,rgba(96,150,241,.32),transparent_42%),linear-gradient(115deg,#142f61_0%,#173b74_60%,#234e86_100%)]" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-7 sm:py-20 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-10 lg:py-24">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4 }}>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-blue-100"><Wrench size={13} /> GNAG · Zone 5 · Ghana</p>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[62px]">The people who keep Ghana <span className="text-blue-200">moving.</span></h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-blue-100/85 sm:text-base sm:leading-8">A home for the auto mechanics, spare-parts dealers and related professionals who keep vehicles, businesses and communities on the move.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/about" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#142f61] transition hover:bg-blue-50">Discover the association <ArrowRight size={16} /></Link>
            <Link href="/events" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-5 text-sm font-semibold text-white transition hover:bg-white/10">Explore events <CalendarDays size={15} /></Link>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: .98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .45, delay: .08 }} className="relative mx-auto w-full max-w-[480px]">
          <div className="absolute -inset-5 rounded-[32px] bg-blue-300/10 blur-2xl" />
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
            <img src="/gnag-zone5-logo.png" alt="National Association of Garages emblem" width={132} height={132} className="mx-auto h-28 w-28 rounded-full bg-white p-2 object-contain sm:h-32 sm:w-32" />
            <div className="mx-auto mt-6 max-w-xs text-center"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-blue-200">National Association of Garages</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Zone 5</h2><p className="mt-2 text-xs leading-5 text-blue-100/75">An association for automotive service professionals and the communities they serve.</p></div>
            <div className="mt-7 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-5 text-center">
              <div className="px-2"><Users size={16} className="mx-auto text-blue-200" /><p className="mt-2 text-[10px] font-medium text-blue-100/80">Community</p></div>
              <div className="px-2"><Wrench size={16} className="mx-auto text-blue-200" /><p className="mt-2 text-[10px] font-medium text-blue-100/80">Trade</p></div>
              <div className="px-2"><ShieldCheck size={16} className="mx-auto text-blue-200" /><p className="mt-2 text-[10px] font-medium text-blue-100/80">Association</p></div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>

    <section className="border-b border-slate-100 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-7 md:grid-cols-[.85fr_1.15fr] md:items-center lg:px-10 lg:py-16">
        <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand">Who we are</p><h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">One community. Many skills.</h2></div>
        <div><p className="text-sm leading-7 text-slate-600">GNAG brings together auto mechanics, spare-parts dealers and professionals in related services. This Zone 5 website is a public starting point to learn about the association, follow updates and find information shared for the community.</p><Link href="/about" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand hover:underline">About GNAG Zone 5 <ArrowRight size={14} /></Link></div>
      </div>
    </section>

    <section className="bg-[#f7f9fd]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-7 lg:px-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand">Stay informed</p><h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Events &amp; association updates</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Confirmed upcoming dates and clearly dated public reports.</p></div><Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">All events <ArrowRight size={14} /></Link></div>
        {featuredEvents.length ? <div className="mt-7 grid gap-4 md:grid-cols-2">{featuredEvents.map((event) => <article key={event.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${event.stage === "Scheduled" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{event.stage === "Scheduled" ? "Upcoming" : "Reported coverage"}</span><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-brand">{event.category}</span></div><h3 className="mt-4 text-base font-semibold">{event.title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{event.summary}</p><p className="mt-4 text-[11px] font-medium text-slate-500">{event.dateContext}: {formatDate(event.date)} · {event.location}</p>{event.sourceUrl && <a href={event.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline">Read source <ExternalLink size={12} /></a>}</article>)}</div> : <div className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center"><CalendarDays size={24} className="mx-auto text-slate-400" /><h3 className="mt-3 text-sm font-semibold">Updates are being prepared</h3><p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">There are no confirmed upcoming dates to publish right now. Check back for association announcements.</p></div>}
      </div>
    </section>

    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-7 lg:grid-cols-2 lg:px-10 lg:py-16">
      <div>
        <div className="flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand">Media</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Life around the association</h2></div><Link href="/gallery" aria-label="View full gallery" className="rounded-lg p-2 text-brand hover:bg-blue-50"><Camera size={18} /></Link></div>
        {galleryImages.length ? <div className="mt-5 grid grid-cols-2 gap-3">{galleryImages.slice(0, 4).map((image) => <Link href="/gallery" key={image.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100"><img src={image.imageDataUrl} alt={image.altText} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 to-transparent px-3 pb-3 pt-8 text-xs font-semibold text-white">{image.title}</span></Link>)}</div> : <Link href="/gallery" className="mt-5 flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#f7f9fd] p-6 text-center transition hover:border-blue-300"><Camera size={23} className="text-slate-400" /><span className="mt-3 text-sm font-semibold">Gallery in progress</span><span className="mt-1 max-w-sm text-xs leading-5 text-slate-500">We will share association photos here once verified images are available.</span></Link>}
      </div>
      <div>
        <div className="flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-brand">Leadership</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Zone 5 executives</h2></div><Link href="/executives" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">Directory <ArrowRight size={13} /></Link></div>
        {zoneExecutives.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2">{zoneExecutives.slice(0, 2).map((executive) => <div key={executive.id} className="rounded-xl border border-slate-200 p-4"><p className="text-sm font-semibold">{executive.name}</p><p className="mt-1 text-xs text-brand">{executive.position}</p><p className="mt-2 text-[10px] text-slate-500">{executive.term}</p></div>)}</div> : <div className="mt-5 flex min-h-44 flex-col justify-center rounded-2xl border border-slate-200 bg-white p-6"><ShieldCheck size={22} className="text-brand" /><h3 className="mt-3 text-sm font-semibold">Official roster pending confirmation</h3><p className="mt-1 max-w-md text-xs leading-5 text-slate-500">We are waiting for the current Zone 5 executive names and terms to be confirmed before publishing them.</p></div>}
      </div>
    </section>

    <section className="bg-[#142f61] text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-10 sm:px-7 md:flex-row md:items-center lg:px-10 lg:py-12">
        <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-blue-200">Stay connected</p><h2 className="mt-2 text-xl font-semibold">Find information about GNAG Zone 5.</h2><p className="mt-2 max-w-2xl text-xs leading-5 text-blue-100/75">Browse public updates or reach out through the association&apos;s official channels.</p></div>
        <Link href="/contact" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-[#142f61] hover:bg-blue-50">Contact information <ArrowRight size={14} /></Link>
      </div>
    </section>
    </main>
    <PublicSiteFooter />
  </div>;
}
