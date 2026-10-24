"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, AlertCircle, ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, BookOpen, BriefcaseBusiness, Building2,
  CalendarDays, Camera, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, ClipboardCheck,
  ClipboardList, Clock3, Download, FileCheck2, FileText, Filter, Gauge, HandCoins, Home, Landmark, LayoutDashboard,
  LifeBuoy, ListFilter, LogOut, Menu, MoreHorizontal, Plus, ReceiptText, Search, Settings, Shield, SlidersHorizontal,
  Megaphone, Sparkles, Users, Wallet, Wrench, X,
} from "lucide-react";
import { usePortal } from "@/hooks/use-portal";
import type { Bill, DemoRole, Member, MembershipApplication, Payment, Plot } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { GnagBrand } from "@/components/public-site-chrome";
import { EventsPage } from "@/components/events-page";
import { ExecutivesPage } from "@/components/executives-page";
import { GalleryPage } from "@/components/gallery-page";

type IconType = typeof Home;
type NavLink = { title: string; section: string; icon: IconType; href?: string };
type NavGroup = { label: string; links: NavLink[] };

const adminGroups: NavGroup[] = [
  { label: "Workspace", links: [
    { title: "Overview", section: "dashboard", icon: LayoutDashboard },
    { title: "Members", section: "members", icon: Users },
    { title: "Workshops", section: "workshops", icon: Wrench },
    { title: "Applications", section: "applications", icon: ClipboardCheck },
  ] },
  { label: "Association", links: [
    { title: "Land & plots", section: "land", icon: Landmark },
    { title: "Finance", section: "finance", icon: Wallet },
    { title: "Payment plans", section: "payment-plans", icon: CalendarDays },
    { title: "Documents", section: "documents", icon: FileText },
    { title: "Next of kin", section: "next-of-kin", icon: Shield },
    { title: "Requests", section: "requests", icon: LifeBuoy },
  ] },
  { label: "Communication", links: [
    { title: "Announcements", section: "announcements", icon: Megaphone },
    { title: "Notifications", section: "notifications", icon: Bell },
  ] },
  { label: "Public website", links: [
    { title: "Manage events", section: "public-events", icon: CalendarDays },
    { title: "Executive directory", section: "public-executives", icon: Users },
    { title: "Photo gallery", section: "public-gallery", icon: Camera },
  ] },
  { label: "Insights", links: [
    { title: "Reports", section: "reports", icon: Activity },
    { title: "Activity log", section: "activity", icon: Clock3 },
    { title: "Settings", section: "settings", icon: Settings },
  ] },
];

const memberLinks: NavLink[] = [
  { title: "My overview", section: "dashboard", icon: LayoutDashboard },
  { title: "My profile", section: "profile", icon: Users },
  { title: "My workshop", section: "workshop", icon: Wrench },
  { title: "My applications", section: "applications", icon: ClipboardList },
  { title: "My land & plots", section: "land", icon: Landmark },
  { title: "Bills & payments", section: "finance", icon: Wallet },
  { title: "Payment plans", section: "payment-plans", icon: CalendarDays },
  { title: "Receipts", section: "receipts", icon: ReceiptText },
  { title: "Documents", section: "documents", icon: FileText },
  { title: "Next of kin", section: "next-of-kin", icon: Shield },
  { title: "Requests", section: "requests", icon: LifeBuoy },
  { title: "Notifications", section: "notifications", icon: Bell },
  { title: "Announcements", section: "announcements", icon: Megaphone },
  { title: "Settings", section: "settings", icon: Settings },
  { title: "Events", section: "public-events", icon: CalendarDays, href: "/events" },
  { title: "Zone 5 executives", section: "public-executives", icon: Users, href: "/executives" },
  { title: "Gallery", section: "public-gallery", icon: Camera, href: "/gallery" },
];

const pageCopy: Record<string, { title: string; description: string }> = {
  dashboard: { title: "Good morning, Ama", description: "Here’s what’s happening across your association today." },
  members: { title: "Members", description: "Manage member records, chapters, workshops and balances." },
  workshops: { title: "Workshops", description: "A directory of registered garages across your chapters." },
  applications: { title: "Applications", description: "Review incoming membership applications and decisions." },
  land: { title: "Land & plots", description: "Keep land inventory, plot allocations and ownership history clear." },
  finance: { title: "Finance", description: "Track bills, dues and payment records across the association." },
  "payment-plans": { title: "Payment plans", description: "Manage installment schedules against outstanding bills." },
  receipts: { title: "Payment receipts", description: "Your payment history and printable demonstration receipts." },
  documents: { title: "Documents", description: "Association records and member documents in one place." },
  requests: { title: "Requests", description: "Follow up on questions and support requests from members." },
  reports: { title: "Reports & insights", description: "A live summary of membership, finances and land records." },
  activity: { title: "Activity log", description: "A transparent view of recent changes in this demo workspace." },
  settings: { title: "Settings", description: "Manage your demonstration view and local data preferences." },
  profile: { title: "My profile", description: "Your membership details and contact information." },
  workshop: { title: "My workshop", description: "Your registered workshop and chapter information." },
  "next-of-kin": { title: "Next of kin", description: "Manage the emergency contact associated with your membership." },
  notifications: { title: "Notifications", description: "Stay up to date with reminders and association notices." },
  announcements: { title: "Announcements", description: "Publish association updates and keep members informed." },
  "public-events": { title: "Manage events", description: "Publish confirmed public dates and maintain sourced event coverage." },
  "public-executives": { title: "Executive directory", description: "Maintain Zone 5 leadership details after association confirmation." },
  "public-gallery": { title: "Photo gallery", description: "Manage permission-cleared association photographs and captions." },
};

const currency = (amount: number) => `GH₵ ${amount.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function StatusPill({ status }: { status: string }) {
  const tone = status === "Paid" || status === "Approved" || status === "Owned" || status === "Active" || status === "Resolved"
    ? "bg-emerald-50 text-emerald-700 ring-emerald-600/10"
    : status === "Overdue" || status === "Rejected"
      ? "bg-rose-50 text-rose-700 ring-rose-600/10"
      : status === "Pending review" || status === "Open" || status === "Available"
        ? "bg-amber-50 text-amber-700 ring-amber-600/10"
        : "bg-blue-50 text-blue-700 ring-blue-600/10";
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${tone}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}

function MetricCard({ icon: Icon, label, value, detail, trend, tone = "blue" }: { icon: IconType; label: string; value: string; detail: string; trend?: string; tone?: "blue" | "green" | "amber" | "purple" }) {
  const colors = { blue: "bg-blue-50 text-brand", green: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-700", purple: "bg-violet-50 text-violet-700" };
  return <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
    <div className="flex items-start justify-between"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${colors[tone]}`}><Icon size={17} /></span>{trend && <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">{trend}</span>}</div>
    <p className="mt-4 text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-[23px] font-semibold tracking-tight text-ink">{value}</p><p className="mt-1 text-[11px] text-slate-400">{detail}</p>
  </motion.div>;
}

type ModalKind = "member" | "application" | "workshop" | "plot" | "bill" | "allocate" | "payment" | "payment-plan" | "request" | "profile" | "kin" | "document" | "announcement" | null;

export function PortalWorkspace({ role: roleParam, section }: { role: string; section: string }) {
  const { role, setRole, members, applications, plots, bills, payments, requests, workshops, documents, activity, announcements, paymentPlans, events, interestedEventIds, zoneExecutives, galleryImages, toasts, addMember, updateMember, addApplication, addWorkshop, addDocument, addPlot, addPaymentPlan, updatePaymentPlan, addAnnouncement, addBill, reviewApplication, updateRequest, allocatePlot, recordPayment, addRequest, resetDemo, dismissToast, notify } = usePortal();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modal, setModal] = useState<ModalKind>(null);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");

  const currentRole: DemoRole = roleParam === "member" ? "member" : "admin";
  useEffect(() => { setRole(currentRole); }, [currentRole, setRole]);
  useEffect(() => { setStatusFilter("All statuses"); setSearch(""); }, [section]);
  const isMember = currentRole === "member";
  const currentMember = members.find((member) => member.id === "m-1") ?? members[0];
  const editingMember = members.find((member) => member.id === editingMemberId) ?? currentMember;
  const page = section === "dashboard" && isMember
    ? { title: `Welcome back, ${currentMember.name.split(" ")[0]}`, description: "Your membership and association activity, all in one place." }
    : pageCopy[section] ?? pageCopy.dashboard;
  const navGroups = isMember ? [{ label: "Member space", links: memberLinks }] : adminGroups;
  const activeNav = navGroups.flatMap((group) => group.links).find((item) => item.section === section);

  const openAction = (kind: ModalKind) => {
    setModal(kind);
  };

  const actionLabel = isMember
    ? section === "finance" ? "Record payment" : section === "payment-plans" ? "Set up a plan" : section === "requests" ? "New request" : section === "land" ? "Request a plot" : ""
    : section === "members" ? "Add member" : section === "applications" ? "New application" : section === "workshops" ? "Add workshop" : section === "land" ? "Add plot" : section === "finance" ? "Create bill" : section === "payment-plans" ? "Create payment plan" : section === "documents" ? "Upload document" : section === "announcements" ? "Publish announcement" : section === "requests" ? "New request" : "";
  const actionModal: ModalKind = isMember
    ? section === "finance" ? "payment" : section === "payment-plans" ? "payment-plan" : section === "requests" || section === "land" ? "request" : null
    : section === "members" ? "member" : section === "applications" ? "application" : section === "workshops" ? "workshop" : section === "land" ? "plot" : section === "finance" ? "bill" : section === "payment-plans" ? "payment-plan" : section === "documents" ? "document" : section === "announcements" ? "announcement" : section === "requests" ? "request" : null;

  const handleForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (modal === "member") addMember(String(data.get("name") ?? "").trim(), String(data.get("workshop") ?? ""), String(data.get("phone") ?? ""), String(data.get("email") ?? ""));
    if (modal === "application") addApplication({
      applicant: String(data.get("name") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      chapter: String(data.get("chapter") ?? "").trim(),
      nextOfKin: {
        name: String(data.get("kinName") ?? "").trim(),
        relationship: String(data.get("kinRelationship") ?? "").trim(),
        phone: String(data.get("kinPhone") ?? "").trim(),
      },
      workshop: String(data.get("workshop") ?? ""),
      specialization: String(data.get("specialization") ?? "").trim(),
      ...(isMember ? { memberId: currentMember.id } : {}),
    });
    if (modal === "workshop") addWorkshop({
      name: String(data.get("name") ?? "").trim(),
      location: String(data.get("location") ?? "").trim(),
      specialization: String(data.get("specialization") ?? "").trim(),
    });
    if (modal === "plot") addPlot({
      id: String(data.get("plotId") ?? "").trim().toUpperCase(),
      land: String(data.get("land") ?? "").trim(),
      location: String(data.get("location") ?? "").trim(),
      size: String(data.get("size") ?? "").trim(),
      price: Number(data.get("price")),
    });
    if (modal === "payment-plan") {
      const created = addPaymentPlan(String(data.get("bill") ?? ""), Number(data.get("installment")), String(data.get("frequency") ?? "Monthly") as "Weekly" | "Monthly", String(data.get("nextDue") ?? ""));
      if (!created) return;
    }
    if (modal === "announcement") addAnnouncement({
      title: String(data.get("title") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
      audience: String(data.get("audience") ?? "All members") as "All members" | "Administrators",
    });
    if (modal === "bill") addBill(String(data.get("member") ?? ""), String(data.get("description") ?? ""), Number(data.get("amount")), String(data.get("due") ?? ""));
    if (modal === "allocate") {
      const allocated = allocatePlot(String(data.get("plot") ?? ""), String(data.get("member") ?? ""));
      if (!allocated) return;
    }
    if (modal === "payment") {
      const recorded = recordPayment(String(data.get("bill") ?? ""), Number(data.get("amount")), String(data.get("method") ?? "Mobile money") as Payment["method"]);
      if (!recorded) return;
    }
    if (modal === "request") addRequest(String(data.get("subject") ?? "").trim(), String(data.get("category") ?? ""), currentMember.id);
    if (modal === "profile") {
      const workshopName = String(data.get("workshop") ?? currentMember.workshop);
      const workshop = workshops.find((item) => item.name === workshopName);
      updateMember(editingMember.id, {
        name: String(data.get("name") ?? "").trim(),
        initials: String(data.get("name") ?? "").trim().split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
        phone: String(data.get("phone") ?? "").trim(),
        email: String(data.get("email") ?? "").trim(),
        ...(workshop ? { workshop: workshop.name, workshopId: workshop.id, chapter: workshop.location.split(",")[0] ?? editingMember.chapter } : {}),
      });
    }
    if (modal === "kin") updateMember(editingMember.id, { nextOfKin: { name: String(data.get("kinName") ?? "").trim(), relationship: String(data.get("relationship") ?? "").trim(), phone: String(data.get("kinPhone") ?? "").trim() } });
    if (modal === "document") {
      const file = data.get("file");
      if (!(file instanceof File) || file.size > 1_500_000) {
        notify("Choose a file under 1.5 MB", "Files stay in this browser. Server uploads are not enabled.");
        return;
      }
      try {
        const dataUrl = await fileToDataUrl(file);
        const added = addDocument({ name: file.name, category: String(data.get("category") ?? "General"), size: file.size, dataUrl, ...(isMember ? { memberId: currentMember.id } : {}) });
        if (!added) return;
      } catch (error) {
        console.error("Could not read the selected document.", error);
        notify("Document could not be added", "Try selecting the file again.");
        return;
      }
    }
    setModal(null);
  };

  const onExport = (records: Record<string, string | number>[], filename: string) => {
    if (!records.length) { notify("Nothing to export", "There are no records in this view."); return; }
    const headers = Object.keys(records[0]);
    const csv = [headers.join(","), ...records.map((row) => headers.map((header) => `"${String(row[header] ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("CSV exported", "The file contains fictional demonstration records.");
  };

  const filteredMembers = useMemo(() => members.filter((member) => `${member.name} ${member.memberNo} ${member.workshop}`.toLowerCase().includes(search.toLowerCase())), [members, search]);
  const filteredBills = useMemo(() => bills.filter((bill) => {
    const member = members.find((item) => item.id === bill.memberId);
    const matchesSearch = `${bill.id} ${bill.description} ${member?.name ?? ""}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All statuses" || bill.status === statusFilter;
    const matchesMember = !isMember || bill.memberId === currentMember.id;
    return matchesSearch && matchesStatus && matchesMember;
  }), [bills, currentMember.id, isMember, members, search, statusFilter]);
  const filteredApplications = applications.filter((application) => `${application.applicant} ${application.id} ${application.workshop}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === "All statuses" || application.status === statusFilter));
  const memberPayments = payments.filter((payment) => !isMember || payment.memberId === currentMember.id);
  const activeBills = bills.filter((bill) => bill.status !== "Paid");
  const outstanding = bills.reduce((sum, bill) => sum + bill.amount - bill.paid, 0);

  return <div className="min-h-screen bg-canvas">
    <div className="flex min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-white transition-all duration-200 lg:flex ${collapsed ? "w-[76px]" : "w-[254px]"}`}>
        <div className={`flex h-[72px] items-center border-b border-slate-100 px-5 ${collapsed ? "justify-center px-3" : "justify-between"}`}>
          {collapsed ? <Link href="/" aria-label="Association website home" className="flex items-center justify-center"><img src="/gnag-zone5-logo.png" alt="GNAG logo" width={44} height={44} className="h-10 w-10 rounded-full object-contain" /></Link> : <GnagBrand compact />}
          {!collapsed && <button aria-label="Collapse sidebar" onClick={() => setCollapsed(true)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><ChevronLeft size={17} /></button>}
        </div>
        <div className="scrollbar-hidden flex-1 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => <div key={group.label} className="mb-6">
            {!collapsed && <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.13em] text-slate-400">{group.label}</p>}
            <nav aria-label={group.label} className="space-y-1">{group.links.map(({ title, section: target, icon: Icon, href }) => {
              const active = target === section;
              return <Link key={target} href={href ?? `/portal/${currentRole}/${target}`} title={collapsed ? title : undefined} onClick={() => setDrawerOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${active ? "bg-brand-soft text-brand" : "text-slate-600 hover:bg-slate-50 hover:text-ink"} ${collapsed ? "justify-center" : ""}`}><Icon size={17} strokeWidth={active ? 2.2 : 1.8} />{!collapsed && <span>{title}</span>}{active && !collapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" />}</Link>;
            })}</nav>
          </div>)}
        </div>
        <div className="border-t border-slate-100 p-3">
          {collapsed ? <button onClick={() => setCollapsed(false)} aria-label="Expand sidebar" className="flex w-full justify-center rounded-xl p-2.5 text-slate-400 hover:bg-slate-50"><ChevronRight size={17} /></button> : <div className="rounded-2xl bg-slate-50 p-3">
            <div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-brand">{isMember ? currentMember.initials : "AA"}</span><div className="min-w-0"><p className="truncate text-xs font-semibold">{isMember ? currentMember.name : "Ama Agyeman"}</p><p className="mt-0.5 text-[10px] text-slate-500">{isMember ? "Member · Kumasi" : "Association admin"}</p></div><MoreHorizontal size={16} className="ml-auto text-slate-400" /></div>
            <div className="mt-3 flex items-center gap-1 rounded-lg bg-white p-1 text-[10px]"><Link className={`flex-1 rounded-md py-1.5 text-center ${!isMember ? "bg-brand text-white" : "text-slate-500"}`} href="/portal/admin/dashboard">Admin</Link><Link className={`flex-1 rounded-md py-1.5 text-center ${isMember ? "bg-brand text-white" : "text-slate-500"}`} href="/portal/member/dashboard">Member</Link></div>
          </div>}
        </div>
      </aside>

      <AnimatePresence>{drawerOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden" onClick={() => setDrawerOpen(false)}>
        <motion.aside initial={{ x: -290 }} animate={{ x: 0 }} exit={{ x: -290 }} transition={{ type: "tween", duration: .22 }} onClick={(event) => event.stopPropagation()} className="flex h-full w-[285px] flex-col bg-white shadow-float">
          <div className="flex h-[68px] items-center justify-between border-b border-line px-5"><GnagBrand compact /><button onClick={() => setDrawerOpen(false)} aria-label="Close navigation"><X size={18} /></button></div>
          <div className="scrollbar-hidden flex-1 overflow-y-auto px-3 py-5">{navGroups.map((group) => <div key={group.label} className="mb-5"><p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">{group.label}</p>{group.links.map(({ title, section: target, icon: Icon, href }) => <Link key={target} onClick={() => setDrawerOpen(false)} href={href ?? `/portal/${currentRole}/${target}`} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${section === target ? "bg-brand-soft font-semibold text-brand" : "text-slate-600"}`}><Icon size={17} />{title}</Link>)}</div>)}</div>
          <div className="grid grid-cols-2 gap-2 border-t p-4"><Link href="/portal/admin/dashboard" className="rounded-xl border p-2.5 text-center text-xs font-semibold">Admin view</Link><Link href="/portal/member/dashboard" className="rounded-xl bg-brand p-2.5 text-center text-xs font-semibold text-white">Member view</Link></div>
        </motion.aside>
      </motion.div>}</AnimatePresence>

      <div className={`flex min-w-0 flex-1 flex-col transition-[margin] duration-200 ${collapsed ? "lg:ml-[76px]" : "lg:ml-[254px]"}`}>
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button aria-label="Open navigation" onClick={() => setDrawerOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={19} /></button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span>Workspace</span><ChevronRight size={13} /><span className="truncate font-medium text-slate-700">{activeNav?.title ?? page.title}</span></div>
            <div className="sm:hidden"><p className="truncate text-sm font-semibold">{activeNav?.title ?? page.title}</p><p className="text-[10px] text-slate-400">{isMember ? "Member portal" : "Association workspace"}</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <label className="hidden h-9 w-52 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-400 md:flex"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this view..." className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-slate-400" /><kbd className="rounded border border-slate-200 bg-white px-1 text-[9px]">⌘ K</kbd></label>
            <div className="hidden items-center gap-1 rounded-xl border border-line bg-slate-50 p-1 sm:flex"><Link href="/portal/admin/dashboard" className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold ${!isMember ? "bg-white text-brand shadow-sm" : "text-slate-500"}`}>Admin</Link><Link href="/portal/member/dashboard" className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold ${isMember ? "bg-white text-brand shadow-sm" : "text-slate-500"}`}>Member</Link></div>
            <button aria-label="Notifications" onClick={() => notify("You’re all caught up", "Notifications are based on your current workspace records.")} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" /></button>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e7ebfa] text-[10px] font-bold text-brand">{isMember ? currentMember.initials : "AA"}</span>
          </div>
        </header>
        {isMember && <nav aria-label="Member shortcuts" className="border-b border-slate-200 bg-white px-4 sm:px-7 lg:hidden">
          <div className="mx-auto flex max-w-[1480px] gap-2 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { title: "Overview", target: "dashboard", icon: LayoutDashboard },
              { title: "Land", target: "land", icon: Landmark },
              { title: "Bills", target: "finance", icon: Wallet },
              { title: "Requests", target: "requests", icon: LifeBuoy },
              { title: "Updates", target: "notifications", icon: Bell },
            ].map(({ title, target, icon: Icon }) => <Link key={target} href={`/portal/member/${target}`} aria-current={section === target ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition ${section === target ? "border-blue-100 bg-brand-soft text-brand" : "border-slate-200 text-slate-600 hover:border-blue-200 hover:text-brand"}`}><Icon size={14} />{title}</Link>)}
            {[{ title: "Events", href: "/events", icon: CalendarDays }, { title: "Executives", href: "/executives", icon: Users }, { title: "Gallery", href: "/gallery", icon: Camera }].map(({ title, href, icon: Icon }) => <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-200 hover:text-brand"><Icon size={14} />{title}</Link>)}
          </div>
        </nav>}
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pb-10 pt-6 sm:px-7 sm:pt-8 lg:px-9">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-2.5 py-1 text-[10px] font-semibold text-brand"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> ASSOCIATION WORKSPACE</p><h1 className="text-[25px] font-semibold tracking-tight sm:text-[30px]">{page.title}</h1><p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">{page.description}</p></div>
            <div className="flex flex-wrap items-center gap-2">
              {(section === "members" || section === "land" || section === "finance" || section === "reports") && <Button variant="secondary" onClick={() => onExport(exportRows(section, members, applications, plots, bills), `${section}-records.csv`)}><Download size={15} /> <span className="hidden sm:inline">Export CSV</span></Button>}
              {actionLabel && actionModal && <Button onClick={() => openAction(actionModal)}><Plus size={16} />{actionLabel}</Button>}
            </div>
          </div>
          <AnimatePresence mode="wait"><motion.div key={`${currentRole}-${section}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: .18 }}>
            {section === "dashboard" && <Dashboard isMember={isMember} member={currentMember} members={members} applications={applications} plots={plots} bills={bills} payments={memberPayments} />}
            {section === "members" && <MembersView members={filteredMembers} onAdd={() => openAction("member")} onEdit={(memberId) => { setEditingMemberId(memberId); openAction("profile"); }} />}
            {section === "workshops" && <WorkshopsView isMember={isMember} member={currentMember} workshops={workshops} members={members} notify={notify} onAdd={() => openAction("workshop")} />}
            {section === "applications" && <ApplicationsView applications={isMember ? applications.filter((application) => application.memberId === currentMember.id) : filteredApplications} isMember={isMember} statusFilter={statusFilter} onFilter={setStatusFilter} onReview={reviewApplication} />}
            {section === "land" && <LandView isMember={isMember} member={currentMember} plots={plots} members={members} onAllocate={() => openAction("allocate")} onRequest={() => openAction("request")} />}
            {section === "finance" && <FinanceView bills={filteredBills} members={members} isMember={isMember} statusFilter={statusFilter} onFilter={setStatusFilter} onPayment={() => openAction("payment")} onPrint={() => window.print()} />}
            {section === "payment-plans" && <PaymentPlansView plans={paymentPlans.filter((plan) => !isMember || plan.memberId === currentMember.id)} bills={bills} members={members} onUpdate={updatePaymentPlan} />}
            {section === "receipts" && <ReceiptsView payments={memberPayments} bills={bills} members={members} onPrint={() => window.print()} />}
            {section === "documents" && <DocumentsView isMember={isMember} member={currentMember} documents={documents} onUpload={() => openAction("document")} onNotice={notify} />}
            {section === "requests" && <RequestsView requests={requests.filter((request) => !isMember || request.memberId === currentMember.id)} members={members} isMember={isMember} onNew={() => openAction("request")} onUpdate={updateRequest} />}
            {section === "reports" && <ReportsView members={members} applications={applications} plots={plots} bills={bills} onExport={(rows) => onExport(rows, "association-report-demo.csv")} />}
            {section === "activity" && <ActivityView activity={activity} />}
            {section === "settings" && <SettingsView isMember={isMember} onReset={resetDemo} backup={JSON.stringify({ members, applications, plots, bills, payments, requests, workshops, documents, activity, announcements, paymentPlans, events, interestedEventIds, zoneExecutives, galleryImages }, null, 2)} />}
            {section === "profile" && <ProfileView member={currentMember} onEdit={() => { setEditingMemberId(currentMember.id); openAction("profile"); }} />}
            {section === "workshop" && <WorkshopsView isMember member={currentMember} workshops={workshops} members={members} notify={notify} onAdd={() => openAction("workshop")} />}
            {section === "next-of-kin" && <NextOfKinView isMember={isMember} member={currentMember} members={members} onEdit={(memberId) => { setEditingMemberId(memberId); openAction("kin"); }} />}
            {section === "notifications" && <NotificationsView role={currentRole} bills={bills.filter((bill) => !isMember || bill.memberId === currentMember.id)} announcements={announcements.filter((announcement) => !isMember || announcement.audience === "All members")} notify={notify} />}
            {section === "announcements" && <AnnouncementsView announcements={announcements} isMember={isMember} />}
            {section === "public-events" && !isMember && <EventsPage management />}
            {section === "public-executives" && !isMember && <ExecutivesPage management />}
            {section === "public-gallery" && !isMember && <GalleryPage management />}
            {["public-events", "public-executives", "public-gallery"].includes(section) && isMember && <section className="rounded-2xl border border-line bg-white p-6 shadow-card"><h2 className="text-sm font-semibold">Public association information</h2><p className="mt-2 text-xs leading-5 text-slate-500">Browse event updates, the executive directory and association photos on the public website.</p><div className="mt-4 flex flex-wrap gap-2"><Link href="/events" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-brand">Events</Link><Link href="/executives" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-brand">Executives</Link><Link href="/gallery" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-brand">Gallery</Link></div></section>}
          </motion.div></AnimatePresence>
        </main>
        <footer className="hidden items-center justify-between border-t border-line px-9 py-4 text-[10px] text-slate-400 lg:flex"><span>GNAG Zone 5 · Ghana</span><Link href="/">Public association website</Link><span>Browser-local workspace · © 2026</span></footer>
      </div>
    </div>

    {modal && <Dialog title={modalTitle(modal)} description={modalDescription(modal)} onClose={() => setModal(null)}>
      <form onSubmit={handleForm} className="mt-5 space-y-4">
        {modal === "member" && <><Field label="Member name"><input required name="name" autoFocus placeholder="e.g. Efua Owusu" className={inputClass} /></Field><Field label="Workshop"><select required name="workshop" className={inputClass}>{workshops.map((workshop) => <option key={workshop.id}>{workshop.name}</option>)}</select></Field><div className="grid gap-3 sm:grid-cols-2"><Field label="Phone"><input required name="phone" type="tel" pattern="\\+?[0-9 ]{9,16}" placeholder="+233 24 000 0000" className={inputClass} /></Field><Field label="Email"><input required name="email" type="email" placeholder="member@example.com" className={inputClass} /></Field></div></>}
        {modal === "application" && <><div className="grid gap-3 sm:grid-cols-2"><Field label="Applicant name"><input required name="name" autoFocus placeholder="e.g. Efua Owusu" className={inputClass} /></Field><Field label="Phone"><input required name="phone" type="tel" pattern="\\+?[0-9 ]{9,16}" placeholder="+233 24 000 0000" className={inputClass} /></Field></div><Field label="Email"><input required name="email" type="email" placeholder="applicant@example.com" className={inputClass} /></Field><div className="grid gap-3 sm:grid-cols-2"><Field label="Workshop"><select required name="workshop" className={inputClass}>{workshops.map((workshop) => <option key={workshop.id}>{workshop.name}</option>)}</select></Field><Field label="Chapter"><input required name="chapter" placeholder="Kumasi" className={inputClass} /></Field></div><Field label="Specialization"><input required name="specialization" placeholder="e.g. Auto electrical" className={inputClass} /></Field><div className="border-t border-slate-100 pt-3"><p className="mb-3 text-xs font-semibold">Next of kin</p><div className="grid gap-3 sm:grid-cols-3"><Field label="Name"><input required name="kinName" placeholder="Contact name" className={inputClass} /></Field><Field label="Relationship"><input required name="kinRelationship" placeholder="Spouse" className={inputClass} /></Field><Field label="Phone"><input required name="kinPhone" type="tel" placeholder="+233 24 000 0000" className={inputClass} /></Field></div></div><p className="text-[11px] text-slate-500">New submissions enter the membership review queue. On approval, member contact details are created from this application.</p></>}
        {modal === "workshop" && <><Field label="Workshop name"><input required name="name" autoFocus placeholder="e.g. Adom Auto Care" className={inputClass} /></Field><Field label="Location"><input required name="location" placeholder="Ejisu, Ashanti Region" className={inputClass} /></Field><Field label="Specialization"><input required name="specialization" placeholder="General repairs" className={inputClass} /></Field></>}
        {modal === "plot" && <><Field label="Plot reference"><input required name="plotId" autoFocus placeholder="e.g. KUM-024" className={inputClass} /></Field><Field label="Land record"><input required name="land" placeholder="Ejisu Workshop Lands" className={inputClass} /></Field><Field label="Location"><input required name="location" placeholder="Ejisu, Ashanti Region" className={inputClass} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Plot size"><input required name="size" placeholder="70 × 100 ft" className={inputClass} /></Field><Field label="Listed value (GH₵)"><input required name="price" type="number" min="1" step="0.01" placeholder="45000" className={inputClass} /></Field></div></>}
        {modal === "bill" && <><Field label="Member"><select name="member" className={inputClass}>{members.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.memberNo}</option>)}</select></Field><Field label="Bill description"><input required name="description" placeholder="e.g. Quarterly membership dues" className={inputClass} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Amount (GH₵)"><input required name="amount" type="number" min="1" step="0.01" placeholder="500" className={inputClass} /></Field><Field label="Due date"><input required name="due" type="date" className={inputClass} /></Field></div><DemoNotice text="This creates a bill record. Payments must be recorded separately." /></>}
        {modal === "allocate" && <><Field label="Available plot"><select required name="plot" className={inputClass}>{plots.filter((plot) => plot.status === "Available").map((plot) => <option key={plot.id} value={plot.id}>{plot.id} · {plot.location} · {currency(plot.price)}</option>)}</select></Field><Field label="Member"><select required name="member" className={inputClass}>{members.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.memberNo}</option>)}</select></Field><p className="text-[11px] text-slate-500">An allocation does not by itself confirm legal ownership.</p></>}
        {modal === "payment" && <><Field label="Bill to record payment against"><select required name="bill" className={inputClass}>{bills.filter((bill) => bill.memberId === (isMember ? currentMember.id : bill.memberId) && bill.amount > bill.paid).map((bill) => <option key={bill.id} value={bill.id}>{bill.description} · Outstanding {currency(bill.amount - bill.paid)}</option>)}</select></Field><Field label="Amount received (GH₵)"><input required name="amount" type="number" min="0.01" step="0.01" max="1000000" placeholder="250" className={inputClass} /></Field><Field label="Recorded method"><select name="method" className={inputClass}><option>Mobile money</option><option>Cash</option><option>Bank transfer</option></select></Field><DemoNotice text="This records a manual entry only. It does not process or verify money received." /></>}
        {modal === "payment-plan" && <><Field label="Outstanding bill"><select required name="bill" className={inputClass}>{bills.filter((bill) => bill.amount > bill.paid && (!isMember || bill.memberId === currentMember.id)).map((bill) => <option key={bill.id} value={bill.id}>{members.find((member) => member.id === bill.memberId)?.name} · {bill.description} · {currency(bill.amount - bill.paid)}</option>)}</select></Field><Field label="Installment amount (GH₵)"><input required name="installment" type="number" min="1" step="0.01" placeholder="125" className={inputClass} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Frequency"><select name="frequency" className={inputClass}><option>Monthly</option><option>Weekly</option></select></Field><Field label="Next due date"><input required name="nextDue" type="date" className={inputClass} /></Field></div><p className="text-[11px] text-slate-500">This creates a schedule only. It does not create an automatic debit or payment.</p></>}
        {modal === "announcement" && <><Field label="Announcement title"><input required name="title" autoFocus maxLength={100} placeholder="Chapter meeting update" className={inputClass} /></Field><Field label="Message"><textarea required name="message" maxLength={1000} rows={4} placeholder="Write an update for members…" className={`${inputClass} h-auto py-3`} /></Field><Field label="Audience"><select name="audience" className={inputClass}><option>All members</option><option>Administrators</option></select></Field></>}
        {modal === "request" && <><Field label="Request title"><input required name="subject" autoFocus placeholder="What do you need help with?" className={inputClass} defaultValue={section === "land" ? "Request information about an available plot" : undefined} /></Field><Field label="Category"><select name="category" defaultValue={section === "land" ? "Land" : "General enquiry"} className={inputClass}><option>General enquiry</option><option>Membership</option><option>Land</option><option>Finance</option><option>Documents</option><option>Workshop</option></select></Field></>}
        {modal === "profile" && <><p className="text-xs text-slate-500">Editing {editingMember.name} · {editingMember.memberNo}</p><Field label="Full name"><input required name="name" autoFocus defaultValue={editingMember.name} className={inputClass} /></Field><div className="grid gap-3 sm:grid-cols-2"><Field label="Phone"><input required name="phone" type="tel" defaultValue={editingMember.phone} className={inputClass} /></Field><Field label="Email"><input required name="email" type="email" defaultValue={editingMember.email} className={inputClass} /></Field></div><Field label="Workshop"><select name="workshop" defaultValue={editingMember.workshop} className={inputClass}>{workshops.map((workshop) => <option key={workshop.id}>{workshop.name}</option>)}</select></Field></>}
        {modal === "kin" && <><p className="text-xs text-slate-500">Member: {editingMember.name} · {editingMember.memberNo}</p><Field label="Contact name"><input required name="kinName" autoFocus defaultValue={editingMember.nextOfKin.name} className={inputClass} /></Field><div className="grid gap-3 sm:grid-cols-2"><Field label="Relationship"><input required name="relationship" defaultValue={editingMember.nextOfKin.relationship} className={inputClass} /></Field><Field label="Phone"><input required name="kinPhone" type="tel" defaultValue={editingMember.nextOfKin.phone} className={inputClass} /></Field></div></>}
        {modal === "document" && <><Field label="Select a file (max 1.5 MB)"><input required name="file" type="file" className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand`} /></Field><Field label="Document category"><select name="category" className={inputClass}><option>Membership</option><option>Land</option><option>Finance</option><option>Governance</option><option>General</option></select></Field><DemoNotice text="The selected file is stored in browser data only. No server upload is performed." /></>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit"><Check size={15} />{modal === "payment" ? "Record payment" : modal === "allocate" ? "Allocate plot" : modal === "request" ? "Submit request" : modal === "application" ? "Submit application" : modal === "document" ? "Save document" : "Save changes"}</Button></div>
      </form>
    </Dialog>}

    <div aria-live="polite" className="fixed bottom-20 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 lg:bottom-5">{toasts.map((toast) => <motion.div key={toast.id} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 18 }} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-float"><span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 size={16} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{toast.title}</p>{toast.description && <p className="mt-1 text-xs leading-5 text-slate-500">{toast.description}</p>}</div><button aria-label="Dismiss notification" onClick={() => dismissToast(toast.id)} className="p-1 text-slate-400 hover:text-slate-700"><X size={15} /></button></motion.div>)}</div>

  </div>;
}

const inputClass = "mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-blue-100";
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block text-xs font-semibold text-slate-700">{label}{children}</label>; }
function DemoNotice({ text }: { text: string }) { return <div className="flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] leading-5 text-amber-800"><AlertCircle size={15} className="mt-0.5 shrink-0" />{text}</div>; }
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Selected file could not be read."));
    reader.onerror = () => reject(reader.error ?? new Error("Selected file could not be read."));
    reader.readAsDataURL(file);
  });
}
function modalTitle(modal: Exclude<ModalKind, null>) { return ({ member: "Add a member", application: "New membership application", workshop: "Add a workshop", plot: "Add a plot", bill: "Create a bill", allocate: "Allocate a plot", payment: "Record a payment", "payment-plan": "Create a payment plan", request: "New request", profile: "Edit member profile", kin: "Update next of kin", document: "Add a document", announcement: "Publish announcement" })[modal]; }
function modalDescription(modal: Exclude<ModalKind, null>) { return ({ member: "Add the member’s association and contact details.", application: "Capture an applicant and send the record to review.", workshop: "Add a garage to the association directory.", plot: "Record a plot in the association inventory.", bill: "Add an itemized association charge.", allocate: "Assign an available plot to a member.", payment: "Record a manually received payment.", "payment-plan": "Set installment terms for an outstanding bill.", request: "Send a request to the association team.", profile: "Update the contact and workshop details for this member.", kin: "Keep this member’s emergency contact up to date.", document: "Add a file to the association document library.", announcement: "Share an update with the selected audience." })[modal]; }
function exportRows(section: string, members: Member[], applications: MembershipApplication[], plots: Plot[], bills: Bill[]): Record<string, string | number>[] {
  if (section === "members") return members.map(({ memberNo, name, chapter, workshop, phone, status, balance }) => ({ memberNo, name, chapter, workshop, phone, status, balance: `GH₵ ${balance}` }));
  if (section === "applications") return applications.map(({ id, applicant, workshop, submitted, status }) => ({ id, applicant, workshop, submitted, status }));
  if (section === "land") return plots.map(({ id, land, location, size, price, status }) => ({ id, land, location, size, price: `GH₵ ${price}`, status }));
  if (section === "finance") return bills.map(({ id, memberId, description, due, amount, paid, status }) => ({ id, memberId, description, due, amount, paid, status }));
  return [{ members: members.length, applications: applications.length, plots: plots.length, bills: bills.length }];
}

function Dashboard({ isMember, member, members, applications, plots, bills, payments }: { isMember: boolean; member: Member; members: Member[]; applications: MembershipApplication[]; plots: Plot[]; bills: Bill[]; payments: Payment[] }) {
  const availablePlots = plots.filter((plot) => plot.status === "Available").length;
  const duesCollected = bills.reduce((sum, bill) => sum + bill.paid, 0);
  const myBills = bills.filter((bill) => bill.memberId === member.id);
  const myPlots = plots.filter((plot) => plot.memberId === member.id);
  if (isMember) return <div className="space-y-5">
    <div className="overflow-hidden rounded-2xl bg-[#142c58] p-5 text-white sm:p-7"><div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center"><div><span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-blue-100"><BadgeCheckSmall /> ACTIVE MEMBERSHIP</span><h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {member.name.split(" ")[0]}.</h2><p className="mt-2 text-sm text-blue-100/75">Your membership and association activity, all in one place.</p><p className="mt-4 text-xs text-blue-100/70">Member ID <span className="ml-2 font-semibold text-white">{member.memberNo}</span><span className="mx-3">·</span>{member.chapter} chapter</p></div><div className="flex items-center gap-3 self-start rounded-2xl border border-white/15 bg-white/10 p-4 sm:self-auto"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand"><Wrench size={20} /></div><div><p className="text-[10px] text-blue-100/70">Registered workshop</p><p className="mt-1 text-sm font-semibold">{member.workshop}</p></div></div></div></div>
    <div className="grid gap-3 sm:grid-cols-3"><MetricCard icon={CircleDollarSign} label="Outstanding dues" value={currency(myBills.reduce((sum, bill) => sum + bill.amount - bill.paid, 0))} detail="Across your open bills" tone="amber" /><MetricCard icon={Landmark} label="My land & plots" value={String(myPlots.length)} detail={myPlots[0] ? `${myPlots[0].id} · ${myPlots[0].status}` : "No current allocations"} tone="blue" /><MetricCard icon={FileCheck2} label="Member since" value={member.joined.split(" ").slice(-1)[0] ?? "2023"} detail="Membership active" tone="green" /></div>
    <div className="grid gap-4 lg:grid-cols-[1.35fr_.85fr]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><SectionHeading title="My bills" action="View all" href="/portal/member/finance" />{myBills.length ? <div className="mt-4 divide-y divide-slate-100">{myBills.slice(0, 3).map((bill) => <BillRow key={bill.id} bill={bill} member={member} />)}</div> : <EmptyState text="You’re all caught up. No bills to show." />}</section><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><SectionHeading title="Quick links" /><div className="mt-4 grid grid-cols-2 gap-2">{[[FileText, "My documents", "/portal/member/documents"], [ReceiptText, "Payment receipts", "/portal/member/receipts"], [LifeBuoy, "Get support", "/portal/member/requests"], [Users, "My profile", "/portal/member/profile"]].map(([Icon, label, href]) => { const LinkIcon = Icon as IconType; return <Link key={String(label)} href={String(href)} className="rounded-xl border border-slate-100 p-3 transition hover:border-blue-200 hover:bg-blue-50/50"><LinkIcon size={17} className="text-brand" /><p className="mt-2 text-xs font-semibold">{String(label)}</p><ArrowUpRight size={13} className="mt-1 text-slate-400" /></Link>; })}</div><p className="mt-4 text-[10px] leading-5 text-slate-500">Member and administrator workspaces are interface views; they do not restrict access to locally stored records.</p></section></div>
  </div>;

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-white to-blue-50/70 px-5 py-4"><div><p className="text-[11px] font-semibold uppercase tracking-[.13em] text-brand">Association overview</p><p className="mt-1 text-sm text-slate-600">A current summary from member, land and finance records.</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Stored in this browser</span></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={Users} label="Total members" value={members.length.toLocaleString()} detail="Across all chapters" /><MetricCard icon={ClipboardList} label="Applications" value={String(applications.length)} detail={`${applications.filter((application) => application.status === "Pending review").length} need review`} tone="amber" /><MetricCard icon={Landmark} label="Available plots" value={String(availablePlots)} detail={`${plots.length} plots in inventory`} tone="purple" /><MetricCard icon={CircleDollarSign} label="Dues recorded" value={currency(duesCollected)} detail={`${bills.filter((bill) => bill.status !== "Paid").length} outstanding bills`} tone="green" /></div>
    <div className="grid gap-4 xl:grid-cols-[1.5fr_.85fr]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-start justify-between"><SectionHeading title="Members by workshop" subtitle="Counted from current member records" /></div><WorkshopMembershipChart members={members} /></section><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><SectionHeading title="Application pipeline" action="Review" href="/portal/admin/applications" /><div className="mt-5 space-y-4">{[["Pending review", applications.filter((item) => item.status === "Pending review").length, "bg-brand"], ["Approved", applications.filter((item) => item.status === "Approved").length, "bg-emerald-500"], ["Corrections", applications.filter((item) => item.status === "Correction requested").length, "bg-amber-500"]].map(([label, count, color]) => <div key={String(label)}><div className="mb-1.5 flex justify-between text-xs"><span className="text-slate-600">{String(label)}</span><span className="font-semibold">{String(count)}</span></div><div className="h-1.5 rounded-full bg-slate-100"><div className={`h-full rounded-full ${String(color)}`} style={{ width: `${Math.max(8, Number(count) / Math.max(1, applications.length) * 100)}%` }} /></div></div>)}</div><div className="mt-5 rounded-xl bg-blue-50/70 p-3 text-[11px] leading-5 text-slate-600"><Sparkles size={14} className="mb-1 text-brand" /> Decisions update the review queue and member register.</div></section></div>
    <div className="grid gap-4 xl:grid-cols-[1.35fr_.8fr]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><SectionHeading title="Recent member activity" action="All members" href="/portal/admin/members" /><div className="mt-3 divide-y divide-slate-100">{members.slice(0, 4).map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><Avatar member={item} /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{item.name}</p><p className="mt-0.5 truncate text-[10px] text-slate-500">{item.workshop} · {item.chapter}</p></div><span className="hidden text-[10px] text-slate-400 sm:block">{item.memberNo}</span><StatusPill status={item.status} /></div>)}</div></section><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><SectionHeading title="Finance at a glance" action="Open finance" href="/portal/admin/finance" /><div className="mt-5 flex items-center justify-between"><div><p className="text-[11px] text-slate-500">Outstanding balance</p><p className="mt-1 text-xl font-semibold">{currency(bills.reduce((sum, bill) => sum + bill.amount - bill.paid, 0))}</p></div><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><HandCoins size={18} /></span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, duesCollected / Math.max(1, duesCollected + bills.reduce((sum, bill) => sum + bill.amount - bill.paid, 0)) * 100)}%` }} /></div><div className="mt-2 flex justify-between text-[10px] text-slate-400"><span>Collected {currency(duesCollected)}</span><span>Balance {currency(bills.reduce((sum, bill) => sum + bill.amount - bill.paid, 0))}</span></div><p className="mt-4 border-t border-slate-100 pt-3 text-[10px] leading-5 text-slate-400">All amounts are fictional. Payment records are not verified.</p></section></div>
  </div>;
}

function BadgeCheckSmall() { return <CheckCircle2 size={12} />; }
function WorkshopMembershipChart({ members }: { members: Member[] }) {
  const counts = members.reduce<Record<string, number>>((result, member) => {
    result[member.workshop] = (result[member.workshop] ?? 0) + 1;
    return result;
  }, {});
  const entries = Object.entries(counts).sort((first, second) => second[1] - first[1]);
  const max = Math.max(1, ...entries.map(([, count]) => count));
  return <div className="mt-6 space-y-4">{entries.map(([workshop, count]) => <div key={workshop}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="truncate text-slate-600">{workshop}</span><span className="shrink-0 font-semibold">{count} {count === 1 ? "member" : "members"}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><motion.div initial={{ width: 0 }} animate={{ width: `${count / max * 100}%` }} className="h-full rounded-full bg-brand" /></div></div>)}{!entries.length && <EmptyState text="Add member records to see workshop distribution." />}</div>;
}
function SectionHeading({ title, subtitle, action, href }: { title: string; subtitle?: string; action?: string; href?: string }) { return <div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">{title}</h2>{subtitle && <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>}</div>{action && href && <Link href={href} className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:text-brand-dark">{action}<ArrowRight size={13} /></Link>}</div>; }
function EmptyState({ text }: { text: string }) { return <div className="flex flex-col items-center justify-center py-12 text-center"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><FileText size={18} /></span><p className="mt-3 text-xs text-slate-500">{text}</p></div>; }
function Avatar({ member }: { member: Member }) { return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[10px] font-bold text-brand">{member.initials}</span>; }
function BillRow({ bill, member }: { bill: Bill; member?: Member }) { return <div className="flex items-center gap-3 py-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand"><ReceiptText size={16} /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{bill.description}</p><p className="mt-1 text-[10px] text-slate-500">{bill.id}{member ? ` · Due ${bill.due}` : ""}</p></div><div className="text-right"><p className="text-xs font-semibold">{currency(bill.amount - bill.paid)}</p><div className="mt-1"><StatusPill status={bill.status} /></div></div></div>; }

function MembersView({ members, onAdd, onEdit }: { members: Member[]; onAdd: () => void; onEdit: (memberId: string) => void }) {
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><MetricCard icon={Users} label="Total members" value={String(members.length)} detail="In current view" /><MetricCard icon={BriefcaseBusiness} label="Active workshops" value={String(new Set(members.map((member) => member.workshopId)).size)} detail="Across association" tone="green" /><MetricCard icon={HandCoins} label="Member balances" value={currency(members.reduce((sum, member) => sum + member.balance, 0))} detail="Outstanding membership dues" tone="amber" /></div>
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4"><div><h2 className="text-sm font-semibold">Member directory</h2><p className="mt-1 text-[11px] text-slate-500">{members.length} member records</p></div><Button variant="secondary" onClick={onAdd}><Plus size={14} /> Add member</Button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><tr>{["Member", "Member ID", "Workshop & chapter", "Contact", "Balance", "Status", ""].map((heading, index) => <th key={`${heading}-${index}`} className="px-5 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{members.map((member) => <tr key={member.id} className="text-xs transition hover:bg-slate-50/70"><td className="px-5 py-3.5"><div className="flex items-center gap-3"><Avatar member={member} /><div><p className="font-semibold">{member.name}</p><p className="mt-1 text-[10px] text-slate-400">{member.email}</p></div></div></td><td className="px-5 py-3.5 font-medium text-slate-600">{member.memberNo}</td><td className="px-5 py-3.5"><p className="font-medium">{member.workshop}</p><p className="mt-1 text-[10px] text-slate-400">{member.chapter} chapter</p></td><td className="px-5 py-3.5 text-slate-600">{member.phone}</td><td className={`px-5 py-3.5 font-semibold ${member.balance > 0 ? "text-amber-700" : "text-emerald-700"}`}>{currency(member.balance)}</td><td className="px-5 py-3.5"><StatusPill status={member.status} /></td><td className="px-5 py-3.5"><button onClick={() => onEdit(member.id)} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold text-brand hover:bg-blue-50">Edit</button></td></tr>)}</tbody></table></div>
      {!members.length && <EmptyState text="No members match your search." />}
      <div className="border-t border-line px-5 py-3 text-[10px] text-slate-400">Showing {members.length} matching records</div>
    </section></div>;
}

function WorkshopsView({ isMember, member, workshops, members, notify, onAdd }: { isMember: boolean; member: Member; workshops: ReturnType<typeof usePortal>["workshops"]; members: Member[]; notify: (title: string, description?: string) => void; onAdd: () => void }) {
  const list = isMember ? workshops.filter((workshop) => workshop.id === member.workshopId) : workshops;
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><MetricCard icon={BriefcaseBusiness} label="Registered workshops" value={String(list.length)} detail={isMember ? "Your workshop" : "Across the association"} /><MetricCard icon={Users} label="Members in view" value={String(isMember ? members.filter((item) => item.workshopId === member.workshopId).length : members.length)} detail="Linked member records" tone="green" /><MetricCard icon={Building2} label="Chapters represented" value={String(new Set(list.map((item) => item.location.split(",").at(-1)?.trim())).size)} detail="Based on workshop locations" tone="purple" /></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((workshop) => { const count = members.filter((item) => item.workshopId === workshop.id).length; return <article key={workshop.id} className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-start justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand"><Wrench size={18} /></span><button onClick={() => notify(workshop.name, `${count} registered members · ${workshop.location}`)} aria-label={`More about ${workshop.name}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50"><MoreHorizontal size={18} /></button></div><h2 className="mt-4 text-sm font-semibold">{workshop.name}</h2><p className="mt-1 text-xs text-slate-500">{workshop.specialization}</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="text-slate-500"><Building2 size={13} className="mr-1 inline" />{workshop.location}</span><span className="font-semibold">{count} members</span></div></article>; })}{!isMember && <button onClick={onAdd} className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-slate-500 transition hover:border-brand hover:bg-blue-50/40"><Plus size={20} className="text-brand" /><span className="mt-2 text-xs font-semibold">Register a workshop</span></button>}</div></div>;
}

function ApplicationsView({ applications, isMember, statusFilter, onFilter, onReview }: { applications: MembershipApplication[]; isMember: boolean; statusFilter: string; onFilter: (status: string) => void; onReview: (id: string, status: MembershipApplication["status"]) => void }) {
  const list = applications;
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-4"><MetricCard icon={ClipboardList} label="Total applications" value={String(list.length)} detail="All submissions" /><MetricCard icon={Clock3} label="Pending review" value={String(list.filter((item) => item.status === "Pending review").length)} detail="Awaiting association" tone="amber" /><MetricCard icon={CheckCircle2} label="Approved" value={String(list.filter((item) => item.status === "Approved").length)} detail="Ready for onboarding" tone="green" /><MetricCard icon={AlertCircle} label="Needs attention" value={String(list.filter((item) => item.status === "Correction requested").length)} detail="Correction requested" tone="purple" /></div>
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4"><h2 className="text-sm font-semibold">Membership applications</h2><div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">{[["All", "All statuses"], ["Pending", "Pending review"], ["Approved", "Approved"], ["Rejected", "Rejected"]].map(([tab, status]) => <button key={tab} onClick={() => onFilter(status)} aria-pressed={statusFilter === status} className={`rounded-md px-2.5 py-1.5 text-[10px] font-semibold ${statusFilter === status ? "bg-white text-brand shadow-sm" : "text-slate-500"}`}>{tab}</button>)}</div></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr>{["Applicant", "Workshop", "Specialization", "Submitted", "Status", "Review"].map((label) => <th key={label} className="px-5 py-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{list.map((application) => <tr key={application.id} className="text-xs hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-semibold">{application.applicant}</p><p className="mt-1 text-[10px] text-slate-400">{application.id}</p></td><td className="px-5 py-4">{application.workshop}</td><td className="px-5 py-4">{application.specialization}</td><td className="px-5 py-4 text-slate-500">{application.submitted}</td><td className="px-5 py-4"><StatusPill status={application.status} /></td><td className="px-5 py-4">{!isMember && application.status === "Pending review" ? <div className="flex gap-1.5"><button title="Approve application" onClick={() => onReview(application.id, "Approved")} className="rounded-lg bg-emerald-50 px-2 py-1.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100">Approve</button><button title="Request a correction" onClick={() => onReview(application.id, "Correction requested")} className="rounded-lg bg-amber-50 px-2 py-1.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100">Correction</button><button title="Reject application" onClick={() => onReview(application.id, "Rejected")} className="rounded-lg bg-rose-50 px-2 py-1.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100">Reject</button></div> : <button onClick={() => window.print()} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={`View ${application.id}`}><ArrowUpRight size={15} /></button>}</td></tr>)}</tbody></table></div>
    {!list.length && <EmptyState text={isMember ? "You have no membership applications linked to this account." : "No applications match this filter."} />}
    </div>{!isMember && <p className="text-[11px] text-slate-500">Review decisions are stored in this browser workspace.</p>}</div>;
}

function LandView({ isMember, member, plots, members, onAllocate, onRequest }: { isMember: boolean; member: Member; plots: Plot[]; members: Member[]; onAllocate: () => void; onRequest: () => void }) {
  const visiblePlots = isMember ? plots.filter((plot) => plot.memberId === member.id) : plots;
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-4"><MetricCard icon={Landmark} label="Total plots" value={String(plots.length)} detail="Association inventory" /><MetricCard icon={CheckCircle2} label="Available" value={String(plots.filter((plot) => plot.status === "Available").length)} detail="Ready for allocation" tone="green" /><MetricCard icon={Users} label="Allocated" value={String(plots.filter((plot) => plot.status === "Allocated").length)} detail="Allocation record only" tone="blue" /><MetricCard icon={Shield} label="Owned" value={String(plots.filter((plot) => plot.status === "Owned").length)} detail="Ownership status on record" tone="purple" /></div>
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4"><div><h2 className="text-sm font-semibold">{isMember ? "My plot records" : "Plot inventory"}</h2><p className="mt-1 text-[11px] text-slate-500">Allocation status is separate from verified title ownership.</p></div>{isMember ? <Button onClick={onRequest}><Plus size={15} /> Request a plot</Button> : <Button onClick={onAllocate}><Plus size={15} /> Allocate plot</Button>}</div>
    <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr>{["Plot", "Land & location", "Size", "Assigned member", "Valuation", "Status", "History"].map((heading) => <th key={heading} className="px-5 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{visiblePlots.map((plot) => { const assigned = members.find((item) => item.id === plot.memberId); return <tr key={plot.id} className="text-xs hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold">{plot.id}</td><td className="px-5 py-4"><p className="font-medium">{plot.land}</p><p className="mt-1 text-[10px] text-slate-400">{plot.location}</p></td><td className="px-5 py-4 text-slate-500">{plot.size}</td><td className="px-5 py-4">{assigned ? <div className="flex items-center gap-2"><Avatar member={assigned} /><span>{assigned.name}</span></div> : <span className="text-slate-400">Unassigned</span>}</td><td className="px-5 py-4 font-medium">{currency(plot.price)}</td><td className="px-5 py-4"><StatusPill status={plot.status} /></td><td className="px-5 py-4 text-[10px] text-slate-500">{plot.allocatedOn ?? "—"}</td></tr>; })}</tbody></table></div>
    {!visiblePlots.length && <EmptyState text="No plot records are linked to your member profile." />}
    </section><p className="text-[11px] text-slate-500">Allocation is an association record and does not by itself establish legal ownership.</p></div>;
}

function FinanceView({ bills, members, isMember, statusFilter, onFilter, onPayment, onPrint }: { bills: Bill[]; members: Member[]; isMember: boolean; statusFilter: string; onFilter: (status: string) => void; onPayment: () => void; onPrint: () => void }) {
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><MetricCard icon={CircleDollarSign} label="Outstanding" value={currency(bills.reduce((sum, bill) => sum + bill.amount - bill.paid, 0))} detail="Current balance" tone="amber" /><MetricCard icon={CheckCircle2} label="Paid bills" value={String(bills.filter((bill) => bill.status === "Paid").length)} detail="Fully settled" tone="green" /><MetricCard icon={Clock3} label="Open bills" value={String(bills.filter((bill) => bill.status !== "Paid").length)} detail="Pending, partial or overdue" /></div>
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4"><div><h2 className="text-sm font-semibold">{isMember ? "My bills" : "Bills & payment records"}</h2><p className="mt-1 text-[11px] text-slate-500">GH₵ balances · demo payment records are unverified</p></div>{isMember && <Button onClick={onPayment}><Plus size={15} /> Record payment</Button>}</div>
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3"><label className="inline-flex items-center gap-2 text-[11px] text-slate-500"><Filter size={13} /><select value={statusFilter} onChange={(event) => onFilter(event.target.value)} className="bg-transparent outline-none"><option>All statuses</option><option>Pending</option><option>Partially paid</option><option>Paid</option><option>Overdue</option></select></label><div className="ml-auto flex items-center gap-2 text-[10px] text-slate-400"><SlidersHorizontal size={13} /> {bills.length} records</div></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[730px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr>{["Bill", "Member", "Description", "Due date", "Amount", "Paid", "Balance", "Status", "Receipt"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{bills.map((bill) => { const member = members.find((item) => item.id === bill.memberId); return <tr key={bill.id} className="text-xs hover:bg-slate-50/70"><td className="px-4 py-4 font-semibold">{bill.id}</td><td className="px-4 py-4">{member?.name ?? "Member"}</td><td className="px-4 py-4">{bill.description}</td><td className="px-4 py-4 text-slate-500">{bill.due}</td><td className="px-4 py-4">{currency(bill.amount)}</td><td className="px-4 py-4 text-emerald-700">{currency(bill.paid)}</td><td className="px-4 py-4 font-semibold">{currency(bill.amount - bill.paid)}</td><td className="px-4 py-4"><StatusPill status={bill.status} /></td><td className="px-4 py-4"><button onClick={onPrint} aria-label={`Print receipt for ${bill.id}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><ReceiptText size={15} /></button></td></tr>; })}</tbody></table></div>
    {!bills.length && <EmptyState text="No bills match this filter." />}</section>
    <DemoNotice text="No real money is accepted or processed. Every payment record is unverified demo data." /></div>;
}

function ReceiptsView({ payments, bills, members, onPrint }: { payments: Payment[]; bills: Bill[]; members: Member[]; onPrint: () => void }) {
  return <div className="space-y-4"><DemoNotice text="Printable demonstration receipts only. They do not confirm a real payment or financial settlement." /><div className="grid gap-4 md:grid-cols-2">{payments.map((payment) => { const bill = bills.find((item) => item.id === payment.billId); const member = members.find((item) => item.id === payment.memberId); return <article key={payment.id} className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-start justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand"><ReceiptText size={18} /></span><StatusPill status="Unverified demo" /></div><p className="mt-4 text-[10px] uppercase tracking-wide text-slate-400">Receipt reference</p><h2 className="mt-1 font-semibold">{payment.id}</h2><div className="mt-4 grid grid-cols-2 gap-4 border-y border-slate-100 py-4 text-xs"><div><p className="text-[10px] text-slate-400">Member</p><p className="mt-1 font-medium">{member?.name ?? "Member"}</p></div><div><p className="text-[10px] text-slate-400">Date</p><p className="mt-1 font-medium">{payment.date}</p></div><div><p className="text-[10px] text-slate-400">For</p><p className="mt-1 font-medium">{bill?.description ?? "Association bill"}</p></div><div><p className="text-[10px] text-slate-400">Method</p><p className="mt-1 font-medium">{payment.method}</p></div></div><div className="flex items-end justify-between pt-4"><div><p className="text-[10px] text-slate-400">Recorded amount</p><p className="mt-1 text-xl font-semibold">{currency(payment.amount)}</p></div><Button variant="secondary" onClick={onPrint}><Download size={14} /> Print</Button></div></article>; })}{!payments.length && <EmptyState text="No payment records yet." />}</div></div>;
}

function DocumentsView({ isMember, member, documents, onUpload, onNotice }: { isMember: boolean; member: Member; documents: ReturnType<typeof usePortal>["documents"]; onUpload: () => void; onNotice: (title: string, description?: string) => void }) {
  const docs = documents.filter((document) => !isMember || document.memberId === member.id || !document.memberId);
  const downloadDocument = (document: (typeof documents)[number]) => {
    const content = document.dataUrl ?? URL.createObjectURL(new Blob([`${document.name}\n${document.category}\nStored as a document record in MechanicsText.`], { type: "text/plain" }));
    const anchor = window.document.createElement("a");
    anchor.href = content;
    anchor.download = document.name;
    anchor.click();
    if (!document.dataUrl) window.setTimeout(() => URL.revokeObjectURL(content), 1000);
    onNotice("Document downloaded", document.dataUrl ? document.name : "Original upload was not included in this local record; downloaded a reference copy.");
  };
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5"><div><h2 className="text-sm font-semibold">{isMember ? "My documents" : "Association document library"}</h2><p className="mt-1 text-xs text-slate-500">{docs.length} records · Files remain in this browser.</p></div><Button onClick={onUpload}><Plus size={15} /> Add document</Button></div><div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">{docs.map((document) => <div key={document.id} className="flex items-center gap-3 border-b border-slate-100 p-4 last:border-0"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand"><FileText size={18} /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{document.name}</p><p className="mt-1 text-[10px] text-slate-400">{document.category} · {formatBytes(document.size)} · Added {document.uploadedAt}</p></div><button onClick={() => downloadDocument(document)} aria-label={`Download ${document.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Download size={15} /></button></div>)}{!docs.length && <EmptyState text="No documents have been added yet." />}</div><p className="text-[11px] text-slate-500">Uploads are limited to 1.5 MB and stored in browser storage. This workspace is not a secure document repository.</p></div>;
}

function RequestsView({ requests, members, isMember, onNew, onUpdate }: { requests: ReturnType<typeof usePortal>["requests"]; members: Member[]; isMember: boolean; onNew: () => void; onUpdate: (id: string) => void }) {
  return <div className="space-y-4"><div className="flex items-center justify-between rounded-2xl border border-line bg-white p-4"><div><h2 className="text-sm font-semibold">{isMember ? "My requests" : "Member requests"}</h2><p className="mt-1 text-[11px] text-slate-500">{requests.length} open and closed records</p></div><Button onClick={onNew}><Plus size={15} /> New request</Button></div><div className="overflow-hidden rounded-2xl border border-line bg-white">{requests.map((request) => <div key={request.id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4 last:border-0"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-brand"><LifeBuoy size={16} /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{request.subject}</p><p className="mt-1 text-[10px] text-slate-400">{request.id} · {request.category} · {members.find((member) => member.id === request.memberId)?.name}</p></div><span className="text-[10px] text-slate-500">{request.created}</span><StatusPill status={request.status} />{!isMember && request.status !== "Resolved" && <Button variant="quiet" onClick={() => onUpdate(request.id)}>Mark {request.status === "Open" ? "in review" : "resolved"}</Button>}</div>)}{!requests.length && <EmptyState text="No requests have been submitted." />}</div></div>;
}

function PaymentPlansView({ plans, bills, members, onUpdate }: { plans: ReturnType<typeof usePortal>["paymentPlans"]; bills: Bill[]; members: Member[]; onUpdate: (id: string, status: "Active" | "Paused" | "Completed") => void }) {
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><MetricCard icon={CalendarDays} label="Active plans" value={String(plans.filter((plan) => plan.status === "Active").length)} detail="Installment schedules" /><MetricCard icon={CircleDollarSign} label="Scheduled per installment" value={currency(plans.filter((plan) => plan.status === "Active").reduce((sum, plan) => sum + plan.installmentAmount, 0))} detail="Not an automatic payment" tone="purple" /><MetricCard icon={CheckCircle2} label="Completed plans" value={String(plans.filter((plan) => plan.status === "Completed").length)} detail="Fully settled schedules" tone="green" /></div><section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="border-b border-line p-4"><h2 className="text-sm font-semibold">Installment schedules</h2><p className="mt-1 text-[11px] text-slate-500">Schedules are records only. No automatic collection occurs.</p></div>{plans.map((plan) => { const bill = bills.find((item) => item.id === plan.billId); const member = members.find((item) => item.id === plan.memberId); const remaining = bill ? bill.amount - bill.paid : 0; return <div key={plan.id} className="flex flex-wrap items-center gap-4 border-b border-slate-100 p-4 last:border-0"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand"><CalendarDays size={17} /></span><div className="min-w-[150px] flex-1"><p className="text-xs font-semibold">{member?.name ?? "Member"} · {bill?.description ?? plan.billId}</p><p className="mt-1 text-[10px] text-slate-500">{plan.id} · {plan.frequency} · {currency(plan.installmentAmount)} per installment</p><p className="mt-1 text-[10px] text-slate-400">Next date: {plan.nextDue} · Bill balance: {currency(remaining)}</p></div><StatusPill status={plan.status} />{plan.status !== "Completed" && <Button variant="secondary" onClick={() => onUpdate(plan.id, plan.status === "Active" ? "Paused" : "Active")}>{plan.status === "Active" ? "Pause" : "Resume"}</Button>}{plan.status !== "Completed" && remaining === 0 && <Button onClick={() => onUpdate(plan.id, "Completed")}>Complete</Button>}</div>; })}{!plans.length && <EmptyState text="No payment plans have been created." />}</section></div>;
}

function AnnouncementsView({ announcements, isMember }: { announcements: ReturnType<typeof usePortal>["announcements"]; isMember: boolean }) {
  const visible = announcements.filter((announcement) => !isMember || announcement.audience === "All members");
  return <div className="space-y-3">{visible.map((announcement) => <article key={announcement.id} className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand"><Megaphone size={18} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{announcement.title}</h2><StatusPill status={announcement.audience} /></div><p className="mt-2 text-xs leading-6 text-slate-600">{announcement.message}</p><p className="mt-3 text-[10px] text-slate-400">Published {announcement.publishedAt} · {announcement.id}</p></div></div></article>)}{!visible.length && <EmptyState text="There are no announcements for this audience." />}</div>;
}

function ReportsView({ members, applications, plots, bills, onExport }: { members: Member[]; applications: MembershipApplication[]; plots: Plot[]; bills: Bill[]; onExport: (rows: Record<string, string | number>[]) => void }) {
  const [range, setRange] = useState("All time");
  const reportMembers = members.filter((member) => matchesReportRange(member.joined, range));
  const reportApplications = applications.filter((application) => matchesReportRange(application.submitted, range));
  const reportPlots = plots.filter((plot) => plot.status === "Available" || matchesReportRange(plot.allocatedOn, range));
  const reportBills = bills.filter((bill) => matchesReportRange(bill.issued, range));
  const collected = reportBills.reduce((sum, bill) => sum + bill.paid, 0);
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4"><div><h2 className="text-sm font-semibold">Association snapshot</h2><p className="mt-1 text-[11px] text-slate-500">Reports are derived from the local mock records.</p></div><label className="flex items-center gap-2 text-xs text-slate-500"><CalendarDays size={15} /><select value={range} onChange={(event) => setRange(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2"><option>This year</option><option>Last 30 days</option><option>All time</option></select></label></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={Users} label="Member records" value={String(reportMembers.length)} detail={`Report period: ${range}`} /><MetricCard icon={ClipboardCheck} label="Applications approved" value={String(reportApplications.filter((item) => item.status === "Approved").length)} detail={`${reportApplications.filter((item) => item.status === "Pending review").length} pending review`} tone="green" /><MetricCard icon={CircleDollarSign} label="Payments recorded" value={currency(collected)} detail="Unverified demo records" tone="purple" /><MetricCard icon={Landmark} label="Plot availability" value={`${reportPlots.filter((plot) => plot.status === "Available").length} / ${reportPlots.length}`} detail="Available / matching records" tone="amber" /></div>
    <div className="grid gap-4 lg:grid-cols-2"><ReportCard title="Membership report" description="Member and application status summary" rows={[["Active members", String(reportMembers.filter((item) => item.status === "Active").length)], ["Pending applications", String(reportApplications.filter((item) => item.status === "Pending review").length)], ["Approved applications", String(reportApplications.filter((item) => item.status === "Approved").length)]]} onExport={() => onExport(reportMembers.map((member) => ({ id: member.memberNo, name: member.name, workshop: member.workshop, chapter: member.chapter, status: member.status })))} /><ReportCard title="Land & finance report" description="Plot and outstanding balances" rows={[["Available plots", String(reportPlots.filter((plot) => plot.status === "Available").length)], ["Allocated plots", String(reportPlots.filter((plot) => plot.status === "Allocated").length)], ["Outstanding bills", currency(reportBills.reduce((sum, bill) => sum + bill.amount - bill.paid, 0))]]} onExport={() => onExport(reportBills.map((bill) => ({ bill: bill.id, description: bill.description, amount: bill.amount, paid: bill.paid, due: bill.due, status: bill.status })))} /></div>
  </div>;
}
function matchesReportRange(value: string | undefined, range: string): boolean {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  if (range === "All time") return true;
  const reportDate = new Date();
  if (range === "This year") return date.getFullYear() === reportDate.getFullYear();
  const start = new Date(reportDate);
  start.setDate(start.getDate() - 30);
  return date >= start && date <= reportDate;
}
function ReportCard({ title, description, rows, onExport }: { title: string; description: string; rows: [string, string][]; onExport: () => void }) { return <section className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-start justify-between"><div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-[11px] text-slate-500">{description}</p></div><button onClick={onExport} aria-label={`Export ${title}`} className="rounded-lg border border-line p-2 text-slate-500 hover:bg-slate-50"><Download size={15} /></button></div><div className="mt-4 divide-y divide-slate-100">{rows.map(([label, value]) => <div key={label} className="flex justify-between py-3 text-xs"><span className="text-slate-500">{label}</span><span className="font-semibold">{value}</span></div>)}</div></section>; }
function ActivityView({ activity }: { activity: ReturnType<typeof usePortal>["activity"] }) { return <section className="rounded-2xl border border-line bg-white p-5 shadow-card"><h2 className="text-sm font-semibold">Workspace activity</h2><p className="mt-1 text-[11px] text-slate-500">Changes made to association records from this browser.</p><div className="mt-5 space-y-0">{activity.map((event, index) => <div key={event.id} className="relative flex gap-3 pb-6 last:pb-0"><span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand"><Activity size={15} /></span>{index < activity.length - 1 && <span className="absolute left-[17px] top-9 h-[calc(100%-1.75rem)] w-px bg-slate-200" />}<div className="min-w-0 flex-1 border-b border-slate-100 pb-4 last:border-0"><p className="text-xs font-semibold">{event.label}</p><p className="mt-1 text-[11px] text-slate-500">{event.description}</p><p className="mt-1 text-[10px] text-slate-400">{event.date}</p></div></div>)}{!activity.length && <EmptyState text="New member, finance, land and request updates will appear here." />}</div></section>; }
function SettingsView({ isMember, onReset, backup }: { isMember: boolean; onReset: () => void; backup: string }) {
  const downloadBackup = () => {
    const url = URL.createObjectURL(new Blob([backup], { type: "application/json" }));
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = "mechanicstext-workspace.json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="grid gap-4 lg:grid-cols-[1fr_.85fr]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><h2 className="text-sm font-semibold">Workspace data</h2><p className="mt-1 text-[11px] text-slate-500">Export a portable copy of this browser workspace or restore its starting records.</p><div className="mt-5 flex flex-wrap gap-2"><Button variant="secondary" onClick={downloadBackup}><Download size={14} /> Download data backup</Button><Button variant="secondary" onClick={() => window.print()}><FileText size={14} /> Print this page</Button></div></section><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand"><Shield size={18} /></span><h2 className="mt-4 text-sm font-semibold">{isMember ? "Member workspace" : "Association workspace"}</h2><p className="mt-2 text-xs leading-5 text-slate-500">This frontend stores records in this browser. The role switch changes the interface only; it is not authentication or access control.</p><div className="mt-4 rounded-xl bg-amber-50 p-3 text-[11px] leading-5 text-amber-800">Do not enter sensitive personal, legal or financial data. Connect a secured backend before production use with live association records.</div><button onClick={() => { if (window.confirm("Restore the starting records? This will remove workspace edits from this browser.")) onReset(); }} className="mt-4 rounded-xl border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">Restore starting records</button></section></div>;
}
function ProfileView({ member, onEdit }: { member: Member; onEdit: () => void }) { return <div className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]"><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-center gap-4"><Avatar member={member} /><div><h2 className="text-base font-semibold">{member.name}</h2><p className="mt-1 text-xs text-slate-500">{member.memberNo}</p></div></div><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-xs text-slate-500">Membership status</span><StatusPill status={member.status} /></div><div className="mt-4 flex items-center justify-between"><span className="text-xs text-slate-500">Joined</span><span className="text-xs font-medium">{member.joined}</span></div></section><section className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Contact information</h2><Button variant="secondary" onClick={onEdit}>Edit profile</Button></div><div className="mt-4 grid gap-4 sm:grid-cols-2">{[["Email address", member.email], ["Phone number", member.phone], ["Chapter", member.chapter], ["Workshop", member.workshop]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] text-slate-400">{label}</p><p className="mt-1.5 text-xs font-semibold">{value}</p></div>)}</div></section></div>; }
function NextOfKinView({ isMember, member, members, onEdit }: { isMember: boolean; member: Member; members: Member[]; onEdit: (memberId: string) => void }) {
  if (!isMember) return <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="border-b border-line p-4"><h2 className="text-sm font-semibold">Member next-of-kin register</h2><p className="mt-1 text-[11px] text-slate-500">Emergency contacts linked to member records.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr>{["Member", "Next of kin", "Relationship", "Contact", ""].map((heading, index) => <th key={`${heading}-${index}`} className="px-5 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{members.map((item) => <tr key={item.id} className="text-xs"><td className="px-5 py-4 font-semibold">{item.name}<span className="mt-1 block text-[10px] font-normal text-slate-400">{item.memberNo}</span></td><td className="px-5 py-4">{item.nextOfKin.name}</td><td className="px-5 py-4 text-slate-500">{item.nextOfKin.relationship}</td><td className="px-5 py-4 text-slate-500">{item.nextOfKin.phone}</td><td className="px-5 py-4"><Button variant="quiet" onClick={() => onEdit(item.id)}>Edit</Button></td></tr>)}</tbody></table></div></section>;
  return <section className="max-w-2xl rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-start justify-between"><div><h2 className="text-sm font-semibold">Emergency contact</h2><p className="mt-1 text-[11px] text-slate-500">The next-of-kin contact associated with your membership.</p></div><Button variant="secondary" onClick={() => onEdit(member.id)}>Edit contact</Button></div><div className="mt-5 flex items-center gap-4 rounded-xl bg-slate-50 p-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-brand">{member.nextOfKin.name.split(" ").map((name) => name[0]).join("")}</span><div><p className="text-sm font-semibold">{member.nextOfKin.name}</p><p className="mt-1 text-xs text-slate-500">{member.nextOfKin.relationship}</p><p className="mt-1 text-xs text-brand">{member.nextOfKin.phone}</p></div></div></section>;
}
function NotificationsView({ role, bills, announcements, notify }: { role: DemoRole; bills: Bill[]; announcements: ReturnType<typeof usePortal>["announcements"]; notify: (title: string, description?: string) => void }) {
  const notices = [
    ...bills.filter((bill) => bill.status !== "Paid").map((bill) => ({ id: bill.id, title: bill.status === "Overdue" ? "Bill overdue" : "Bill balance due", message: `${bill.description} · ${currency(bill.amount - bill.paid)} outstanding`, date: `Due ${bill.due}`, href: `/portal/${role}/finance`, tone: "bg-amber-50 text-amber-700" })),
    ...announcements.map((announcement) => ({ id: announcement.id, title: announcement.title, message: announcement.message, date: `Published ${announcement.publishedAt}`, href: `/portal/${role}/announcements`, tone: "bg-blue-50 text-brand" })),
  ];
  return <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"><div className="border-b border-line p-4"><h2 className="text-sm font-semibold">Notifications</h2><p className="mt-1 text-[11px] text-slate-500">Current bill reminders and association announcements.</p></div>{notices.map((notice) => <Link href={notice.href} onClick={() => notify(notice.title, "Opened the related association record.")} key={notice.id} className="flex items-start gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 last:border-0"><span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${notice.tone}`}><Bell size={16} /></span><span className="flex-1"><span className="block text-xs font-semibold">{notice.title}</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">{notice.message}</span><span className="mt-1 block text-[10px] text-slate-400">{notice.date}</span></span><ArrowUpRight size={15} className="mt-1 text-slate-400" /></Link>)}{!notices.length && <EmptyState text="You’re all caught up." />}</section>;
}
