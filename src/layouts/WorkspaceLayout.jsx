import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Activity, BadgeCheck, Bell, ChevronRight, CircleDollarSign, ClipboardCheck, FileBarChart2, FileText, Grid2X2, LogOut, Menu, ShieldCheck, Users, Wrench, X } from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { useAuth } from "../hooks/AuthProvider";
import { ToastViewport } from "../components/ui";
import { ContactDetails } from "../components/ContactDetails";

const navigation = [
  { title: "Workspace", items: [
    { to: "/dashboard", label: "Overview", icon: Grid2X2 },
    { to: "/members", label: "Members", icon: Users },
    { to: "/applications", label: "Applications", icon: ClipboardCheck },
    { to: "/apply", label: "Registration Form", icon: FileText },
    { to: "/workshops", label: "Workshops", icon: Wrench },
    { to: "/approvals", label: "Approvals", icon: BadgeCheck, approverOnly: true },
  ] },
  { title: "Association", items: [
    { to: "/finance", label: "Finance", icon: CircleDollarSign },
    { to: "/next-of-kin", label: "Next of kin", icon: ShieldCheck },
  ] },
  { title: "Insights", items: [
    { to: "/reports", label: "Reports", icon: FileBarChart2 },
    { to: "/activity", label: "Activity log", icon: Activity },
    { to: "/settings", label: "Settings", icon: Bell },
  ] },
];

const pageLabels = Object.fromEntries(navigation.flatMap((group) => group.items.map(({ to, label }) => [to, label])));
pageLabels["/apply"] = "GNAG Registration Form";
pageLabels["/register"] = "GNAG Registration Form";
pageLabels["/activity"] = "Activity log";
pageLabels["/settings"] = "Settings";

function Brand() {
  return <NavLink to="/dashboard" className="flex items-center gap-3" aria-label="GNAG Zone 5 workspace home">
    <img src="/gnag-zone5-logo.jpg" alt="" className="h-10 w-10 rounded-full border border-white/20 bg-white object-contain" />
    <span className="min-w-0"><span className="block text-sm font-bold tracking-wide text-white">GNAG <span className="text-[#e6b94f]">ZONE 5</span></span><span className="mt-0.5 block text-[10px] text-emerald-100/70">Association workspace</span></span>
  </NavLink>;
}

function Sidebar({ onNavigate, onClose, user, onLogout, pendingCount = 0 }) {
  return <aside className="flex h-full w-[264px] shrink-0 flex-col bg-[#10251d] text-white">
    <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5"><Brand /><button onClick={onClose} className="rounded-lg p-2 text-white/60 hover:bg-white/10 lg:hidden" aria-label="Close navigation"><X size={18} /></button></div>
    <nav aria-label="Workspace navigation" className="scrollbar-hidden flex-1 overflow-y-auto px-3 pb-5">
      {navigation.map((group) => <div key={group.title} className="mb-6"><p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[.16em] text-emerald-100/45">{group.title}</p><div className="space-y-1">{group.items.filter((item) => (!item.chairmanOnly || user?.role === "Chairman") && (!item.approverOnly || ["Chairman", "Secretary"].includes(user?.role))).map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => { onNavigate?.(); onClose?.(); }} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${isActive ? "bg-white text-[#143326] shadow-sm" : "text-white/70 hover:bg-white/10 hover:text-white"}`}><Icon size={17} strokeWidth={1.8} /><span className="flex-1">{label}</span>{to === "/approvals" && pendingCount > 0 && <span aria-label={`${pendingCount} awaiting approval`} className="rounded-full bg-[#e6b94f] px-2 py-0.5 text-[10px] font-bold text-[#143326]">{pendingCount}</span>}</NavLink>)}</div></div>)}
    </nav>
    <div className="border-t border-white/10 px-4 py-4">
      <div className="kente-rule mb-3 h-1 rounded-full opacity-75" />
      {user && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{user.name}</p>
            <p className="truncate text-[10px] text-emerald-100/70">{user.role} · {user.email}</p>
          </div>
          <button
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="shrink-0 rounded-lg p-1.5 text-emerald-100/70 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={15} />
          </button>
        </div>
      )}
    </div>
  </aside>;
}

export default function WorkspaceLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { toasts, dismissToast, isConnected, isLoading, refreshData, resetToSampleData, pendingApprovals } = useAssociation();
  const pendingCount = pendingApprovals.length;
  const title = pageLabels[location.pathname] ?? "Association Workspace";

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return <div className="app-shell min-h-screen bg-canvas lg:flex">
    <div className="hidden lg:fixed lg:inset-y-0 lg:flex"><Sidebar user={user} onLogout={handleLogout} pendingCount={pendingCount} /></div>
    <AnimatePresence>{mobileOpen && <motion.div className="fixed inset-0 z-50 flex lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="absolute inset-0 bg-slate-950/45" onClick={() => setMobileOpen(false)} />
      <motion.div className="relative h-full" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: .2 }}><Sidebar onClose={() => setMobileOpen(false)} user={user} onLogout={handleLogout} pendingCount={pendingCount} /></motion.div>
    </motion.div>}</AnimatePresence>
    <div className="min-w-0 flex-1 lg:ml-[264px]">
      <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur sm:px-7">
        <div className="flex min-w-0 items-center gap-3"><button onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={19} /></button><div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span>Workspace</span><ChevronRight size={13} /><span className="truncate font-medium text-slate-700">{title}</span></div><div className="sm:hidden"><p className="text-sm font-semibold">{title}</p><p className="text-[10px] text-slate-400">GNAG Zone 5</p></div></div>
        <div className="flex items-center gap-2">
          {isConnected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-800 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE DATABASE CONNECTED
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              OFFLINE CACHE
            </span>
          )}
          <button
            onClick={() => refreshData()}
            title="Sync with Go Database"
            className="rounded-lg border border-line bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-brand"
          >
            ↻ Sync
          </button>
          {user && (
            <button
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:inline-flex"
            >
              <LogOut size={13} />
              Sign out
            </button>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1480px] px-4 pb-12 pt-6 sm:px-7 sm:pt-8 lg:px-9"><Outlet /></main>
      <footer className="flex items-center justify-between gap-3 border-t border-line px-4 py-4 text-[10px] text-slate-400 sm:px-7 lg:px-9"><span>GNAG/GAR-ZONE 5 OFANKOR · Zone 5 Ghana</span><ContactDetails className="hidden md:flex" /><span className="hidden sm:inline">Data synchronized with backend database server (:8080)</span><div className="kente-rule h-1 w-20 rounded-full" /></footer>
    </div>
    <ToastViewport toasts={toasts} onDismiss={dismissToast} />
  </div>;
}
