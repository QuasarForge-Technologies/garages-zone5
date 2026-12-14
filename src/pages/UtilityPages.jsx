import { useState } from "react";
import { Activity, Download, RotateCcw } from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { dateLabel } from "../utils/format";
import { Button, ConfirmDialog, EmptyState, Notice, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

export function ActivityPage() {
  const { activity } = useAssociation();
  return <>
    <PageHeading title="Activity log" description="A browser-local history of changes to association records." />
    <Panel title="Recent activity" description={`${activity.length} recent workspace events.`}>
      <div className="divide-y divide-slate-100 px-5">{activity.map((event) => <div key={event.id} className="flex gap-3 py-4"><span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Activity size={16} /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{event.label}</p><p className="mt-1 text-xs leading-5 text-slate-500">{event.description}</p></div><time className="shrink-0 text-[10px] text-slate-400">{dateLabel(event.date)}</time></div>)}{!activity.length && <EmptyState title="No activity yet" description="Changes to workspace records will appear here." />}</div>
    </Panel>
  </>;
}

export function SettingsPage() {
  const { members, applications, workshops, plots, bills, payments, activity, nextReceiptNumber, clearWorkspace, resetToSampleData, notify } = useAssociation();
  const [confirming, setConfirming] = useState(false);

  const downloadBackup = () => {
    const backup = { exportedAt: new Date().toISOString(), members, applications, workshops, plots, bills, payments, activity, nextReceiptNumber };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "gnag-zone5-workspace-backup.json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Workspace backup downloaded", "The JSON file contains records stored in this browser.");
  };

  const clear = () => {
    clearWorkspace();
    setConfirming(false);
  };

  return <>
    <PageHeading title="Settings" description="Manage database records and local backups." />
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Workspace data" description="Download a copy of the current records.">
        <div className="p-5"><div className="flex items-start gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand"><Download size={18} /></span><div><p className="text-sm font-semibold">Local data backup</p><p className="mt-1 text-xs leading-5 text-muted">Export member, application, workshop, plot, bill and payment records as a JSON file.</p></div></div><Button variant="secondary" className="mt-5" onClick={downloadBackup}><Download size={14} />Download JSON backup</Button></div>
      </Panel>
      <Panel title="Backend Database & Storage" description="Manage database records and seed data.">
        <div className="p-5">
          <p className="text-sm font-semibold">Backend Database Connection</p>
          <p className="mt-2 text-xs leading-6 text-slate-600">
            Records are managed by the Go and SQLite/PostgreSQL backend API (port 8080). If you want to repopulate the database with the complete demonstration data set (10 members, 6 workshops, 8 plots, 8 bills, 6 payments, and 4 applications), click below.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {!import.meta.env.PROD && (
              <Button variant="secondary" onClick={resetToSampleData}>
                <RotateCcw size={14} /> Re-seed Sample Database Records
              </Button>
            )}
            <Button variant="danger" onClick={() => setConfirming(true)}>
              Clear Local Cache
            </Button>
          </div>
        </div>
      </Panel>
    </div>
    {confirming && <ConfirmDialog title="Clear local cache?" description="This clears the browser cache. The backend database records will remain intact and will re-sync upon refreshing." confirmText="Clear cache" onCancel={() => setConfirming(false)} onConfirm={clear} />}
  </>;
}
