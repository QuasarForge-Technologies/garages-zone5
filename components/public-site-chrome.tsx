"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

const publicLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Gallery", href: "/gallery" },
  { label: "Executives", href: "/executives" },
  { label: "Contact", href: "/contact" },
];

export function GnagBrand({ compact = false }: { compact?: boolean }) {
  return <Link href="/" aria-label="National Association of Garages, Zone 5 home" className="flex min-w-0 items-center gap-2.5">
    <img src="/gnag-zone5-logo.png" alt="GNAG emblem" width={compact ? 40 : 48} height={compact ? 40 : 48} className={`${compact ? "h-10 w-10" : "h-11 w-11 sm:h-12 sm:w-12"} shrink-0 rounded-full object-contain`} />
    <span className="min-w-0">
      <span className="block truncate text-sm font-bold leading-tight tracking-tight text-ink sm:text-[15px]">National Association of Garages</span>
      <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[.12em] text-brand">Zone 5 · Ghana</span>
    </span>
  </Link>;
}

export function PublicSiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  return <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
    <div className="bg-[#142f61] text-white">
      <div className="mx-auto flex min-h-9 max-w-7xl items-center justify-between gap-3 px-4 text-[10px] sm:px-7 sm:text-xs lg:px-10">
        <p className="truncate text-blue-100">Representing auto mechanics, spare-parts dealers and related services</p>
        <Link href="/portal/admin/dashboard" className="inline-flex shrink-0 items-center gap-1 font-semibold text-white hover:text-blue-100">Workspace preview <ArrowUpRight size={12} /></Link>
      </div>
    </div>
    <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-7 lg:min-h-[82px] lg:px-10">
      <GnagBrand />
      <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
        {publicLinks.map((link) => <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-brand">{link.label}</Link>)}
      </nav>
      <Link href="/contact" className="hidden shrink-0 items-center gap-2 rounded-xl bg-brand px-4 py-3 text-xs font-semibold text-white transition hover:bg-brand-dark lg:inline-flex">Get in touch <ArrowUpRight size={14} /></Link>
      <button type="button" aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden">
        {mobileOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
    </div>
    {mobileOpen && <nav aria-label="Mobile navigation" className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
      <div className="mx-auto grid max-w-7xl gap-1 sm:grid-cols-2">
        {publicLinks.map((link) => <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand">{link.label}</Link>)}
        <Link href="/portal/admin/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg bg-blue-50 px-3 py-3 text-sm font-semibold text-brand sm:col-span-2">Association workspace preview</Link>
      </div>
    </nav>}
  </header>;
}

export function PublicSiteFooter() {
  return <footer className="border-t border-slate-200 bg-white">
    <div className="mx-auto grid max-w-7xl gap-9 px-4 py-10 sm:px-7 md:grid-cols-[1.3fr_.7fr_.7fr] lg:px-10 lg:py-14">
      <div><GnagBrand compact /><p className="mt-4 max-w-sm text-xs leading-6 text-slate-500">Public information for the National Association of Garages, Zone 5, Ghana. The association represents professionals across the garage and automotive services trade.</p></div>
      <div><h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">Explore</h2><nav aria-label="Footer navigation" className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs text-slate-500">{publicLinks.map((link) => <Link key={link.href} href={link.href} className="hover:text-brand">{link.label}</Link>)}</nav></div>
      <div><h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">Association workspace</h2><p className="mt-4 text-xs leading-5 text-slate-500">A browser-only preview of membership and association management tools.</p><Link href="/portal/admin/dashboard" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline">Open workspace preview <ArrowUpRight size={13} /></Link></div>
    </div>
    <div className="border-t border-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-[10px] leading-5 text-slate-400 sm:px-7 md:flex-row md:items-center md:justify-between lg:px-10">
        <span>© {new Date().getFullYear()} GNAG Zone 5 · Ghana</span>
        <span>Frontend preview only · Browser data is not an official or shared association record.</span>
      </div>
    </div>
  </footer>;
}
