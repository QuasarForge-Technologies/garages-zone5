import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight, Search, Trash2, Upload, X, Image as ImageIcon } from "lucide-react";

export function Button({ children, variant = "primary", className = "", ...props }) {
  const colors = {
    primary: "bg-brand text-white shadow-sm hover:bg-brand-dark",
    secondary: "border border-line bg-white text-slate-700 hover:bg-slate-50",
    danger: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
    quiet: "text-slate-600 hover:bg-slate-100",
  };
  return <button className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${colors[variant]} ${className}`} {...props}>{children}</button>;
}

export function Badge({ children, tone }) {
  const status = String(children);
  const style = tone ?? (["Paid", "Approved", "Active", "Available", "Resolved"].includes(status)
    ? "green"
    : ["Overdue", "Rejected"].includes(status)
      ? "red"
      : ["Pending", "Pending review", "Awaiting approval", "Partially paid", "Allocated", "Correction requested"].includes(status)
        ? "amber"
        : "slate");
  const tones = { green: "bg-emerald-50 text-emerald-700 ring-emerald-600/10", red: "bg-rose-50 text-rose-700 ring-rose-600/10", amber: "bg-amber-50 text-amber-800 ring-amber-600/10", slate: "bg-slate-100 text-slate-600 ring-slate-500/10", blue: "bg-blue-50 text-blue-700 ring-blue-600/10" };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${tones[style]}`}>{children}</span>;
}

export function MetricCard({ icon: Icon, label, value, detail, tone = "green", onClick }) {
  const iconTones = { green: "bg-emerald-50 text-brand", amber: "bg-amber-50 text-amber-700", blue: "bg-blue-50 text-blue-700", red: "bg-rose-50 text-rose-700" };
  const interactive = typeof onClick === "function";
  const content = <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-medium text-muted">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</p><p className="mt-1 text-[11px] text-slate-500">{detail}</p></div><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconTones[tone]}`}><Icon size={19} /></span></div>;
  if (interactive) {
    return <motion.button whileTap={{ scale: 0.98 }} onClick={onClick} type="button" className="w-full rounded-2xl border border-line bg-white p-4 text-left shadow-card transition hover:border-brand/40 hover:shadow-card-hover sm:p-5">{content}</motion.button>;
  }
  return <motion.article initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">{content}</motion.article>;
}

export function Panel({ title, description, action, children, className = "" }) {
  return <section className={`overflow-hidden rounded-2xl border border-line bg-white shadow-card ${className}`}>
    {(title || description || action) && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5"><div>{title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}{description && <p className="mt-1 text-xs text-muted">{description}</p>}</div>{action}</div>}
    {children}
  </section>;
}

export function EmptyState({ title = "Nothing to show yet", description = "Try another search or add a new record." }) {
  return <div className="px-5 py-14 text-center"><p className="text-sm font-semibold text-ink">{title}</p><p className="mt-1 text-xs text-muted">{description}</p></div>;
}

export function Notice({ children }) {
  return <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-900">{children}</p>;
}

export function DataTable({ rows, columns, searchFields = [], emptyText = "No matching records.", statusKey, statusOptions = [], pageSize = 8, toolbar, onRowClick, initialStatus = "All" }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [sort, setSort] = useState({ key: "", direction: "asc" });
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => rows.filter((row) => {
    const matchesText = !query || searchFields.some((key) => String(row[key] ?? "").toLowerCase().includes(query.toLowerCase()));
    const matchesStatus = status === "All" || !statusKey || row[statusKey] === status;
    return matchesText && matchesStatus;
  }), [rows, query, searchFields, status, statusKey]);

  const sorted = useMemo(() => {
    if (!sort.key) return filtered;
    return [...filtered].sort((a, b) => {
      const left = columns.find((column) => column.key === sort.key)?.sortValue?.(a) ?? a[sort.key] ?? "";
      const right = columns.find((column) => column.key === sort.key)?.sortValue?.(b) ?? b[sort.key] ?? "";
      const comparison = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: "base" });
      return sort.direction === "asc" ? comparison : -comparison;
    });
  }, [columns, filtered, sort]);

  useEffect(() => setPage(0), [query, status, rows.length]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const visibleRows = sorted.slice(page * pageSize, (page + 1) * pageSize);

  return <div>
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3 sm:px-4">
      {searchFields.length > 0 && <label className="flex h-9 min-w-[190px] flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 text-slate-400 sm:max-w-xs"><Search size={14} /><input aria-label="Search records" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records…" className="min-w-0 flex-1 text-xs text-ink outline-none placeholder:text-slate-400" /></label>}
      {statusKey && <label className="relative inline-flex items-center"><select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs text-slate-600"><option value="All">All statuses</option>{statusOptions.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={13} className="pointer-events-none absolute right-2.5 text-slate-400" /></label>}
      {toolbar}
      <span className="ml-auto text-[11px] text-slate-400">{sorted.length} record{sorted.length === 1 ? "" : "s"}</span>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead className="bg-slate-50/80 text-[10px] uppercase tracking-wide text-slate-400"><tr>{columns.map((column) => <th key={column.key} className="px-4 py-3 font-semibold sm:px-5"><button disabled={!column.sortable} onClick={() => setSort((current) => ({ key: column.key, direction: current.key === column.key && current.direction === "asc" ? "desc" : "asc" }))} className={column.sortable ? "inline-flex items-center gap-1 hover:text-ink" : "cursor-default"}>{column.label}{column.sortable && sort.key === column.key && <span aria-hidden="true">{sort.direction === "asc" ? "↑" : "↓"}</span>}</button></th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{visibleRows.map((row) => <tr key={row.id} onClick={(e) => { if (onRowClick && !e.target.closest("button, a, input, select")) onRowClick(row); }} className={`text-xs transition hover:bg-emerald-50/30 ${onRowClick ? "cursor-pointer" : ""}`}>{columns.map((column) => <td key={column.key} className={`px-4 py-3.5 align-middle sm:px-5 ${column.className ?? ""}`}>{column.render ? column.render(row) : row[column.key] ?? "—"}</td>)}</tr>)}</tbody>
      </table>
    </div>
    {!visibleRows.length && <EmptyState description={emptyText} />}
    {sorted.length > pageSize && <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500"><span>Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, sorted.length)} of {sorted.length}</span><div className="flex items-center gap-1"><button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} aria-label="Previous page" className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40"><ChevronLeft size={16} /></button><span className="px-1">{page + 1} / {pageCount}</span><button disabled={page + 1 >= pageCount} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} aria-label="Next page" className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40"><ChevronRight size={16} /></button></div></div>}
  </div>;
}

export function Dialog({ title, description, children, onClose, wide = false }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <AnimatePresence>
    <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <motion.section role="dialog" aria-modal="true" aria-labelledby="dialog-title" initial={{ opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .98 }} className={`my-auto max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white shadow-float ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4"><div><h2 id="dialog-title" className="text-base font-semibold text-ink">{title}</h2><p className="mt-1 text-xs leading-5 text-muted">{description}</p></div><button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink"><X size={18} /></button></div>
        <div className="p-5">{children}</div>
      </motion.section>
    </motion.div>
  </AnimatePresence>;
}

export function ConfirmDialog({ title, description, confirmText = "Confirm", onCancel, onConfirm, danger = true }) {
  return <Dialog title={title} description={description} onClose={onCancel}>
    <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>{confirmText}</Button></div>
  </Dialog>;
}

export function PhotoUploader({ label, photo, onPhotoChange, onPhotoRemove, hint }) {
  const fileInputRef = useRef(null);
  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const maxDim = 800;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round((height * maxDim) / width); width = maxDim; }
          else { width = Math.round((width * maxDim) / height); height = maxDim; }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        onPhotoChange(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs font-semibold text-slate-700">{label}{hint && <span className="font-normal text-slate-400">{hint}</span>}</label>
        {photo && <button type="button" onClick={onPhotoRemove} className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700"><Trash2 size={12} /> Remove</button>}
      </div>
      <div className="flex items-center gap-4">
        {photo ? (
          <div className="relative group shrink-0">
            <img src={photo} alt={label} className="h-20 w-20 rounded-xl object-cover border-2 border-emerald-500/40 shadow-sm" />
            <button type="button" onClick={() => { if (fileInputRef.current) fileInputRef.current.click(); }} className="absolute inset-0 bg-slate-900/50 rounded-xl opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-medium">Change</button>
          </div>
        ) : (
          <div onClick={() => { if (fileInputRef.current) fileInputRef.current.click(); }} className="flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-400 transition hover:border-brand hover:text-brand">
            <ImageIcon size={22} />
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider">Upload</span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          <button type="button" onClick={() => { if (fileInputRef.current) fileInputRef.current.click(); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-brand"><Upload size={13} />{photo ? "Replace photo" : "Select image"}</button>
          <p className="mt-1.5 text-[11px] text-slate-400">Passport photo · JPG, PNG, or WebP</p>
        </div>
      </div>
    </div>
  );
}

export function ToastViewport({ toasts, onDismiss }) {
  return <div aria-live="polite" className="fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
    <AnimatePresence>{toasts.map((toast) => <motion.div key={toast.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-float"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{toast.title}</p>{toast.description && <p className="mt-1 text-xs leading-5 text-muted">{toast.description}</p>}</div><button onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification" className="text-slate-400 hover:text-ink"><X size={15} /></button></motion.div>)}</AnimatePresence>
  </div>;
}

export function FormField({ label, hint, children, className = "" }) {
  return <label className={`block text-xs font-semibold text-slate-700 ${className}`}>{label}{hint && <span className="ml-1 font-normal text-slate-400">{hint}</span>}{children}</label>;
}

export const inputClass = "mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-emerald-100";
