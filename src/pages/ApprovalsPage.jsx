import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { useAssociation, getWorkshopName } from "../hooks/AssociationProvider";
import { useAuth } from "../hooks/AuthProvider";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, EmptyState, FormField, inputClass, Notice, Panel } from "../components/ui";
import { dateLabel, daysSince } from "../utils/format";
import { PageHeading } from "./DashboardPage";

const LONG_WAIT_DAYS = 3;

export default function ApprovalsPage() {
  const { user } = useAuth();
  const isChairman = user?.role === "Chairman";
  const { pendingApprovals, returnedMembers, pendingPlotRequests, members, workshops, approveMember, rejectMember, returnMember, approvePlot, rejectPlot } = useAssociation();
  const [rejecting, setRejecting] = useState(null);
  const [returning, setReturning] = useState(null);
  const [returnNote, setReturnNote] = useState("");
  const [busyId, setBusyId] = useState("");

  const act = async (id, action, ...args) => {
    setBusyId(id);
    try {
      await action(id, ...args);
    } finally {
      setBusyId("");
    }
  };

  const submitReturn = async (event) => {
    event.preventDefault();
    const member = returning;
    const note = returnNote.trim();
    if (!member || note.length < 3) return;
    setReturning(null);
    setReturnNote("");
    await act(member.id, returnMember, note);
  };

  const pendingColumns = [
    { key: "memberNo", label: "Member no.", sortable: true },
    { key: "name", label: "Name", sortable: true, render: (member) => <p className="font-semibold text-ink">{member.name}</p> },
    { key: "phone", label: "Phone" },
    { key: "email", label: "Email", render: (member) => member.email || "—" },
    { key: "workshopId", label: "Workshop", render: (member) => getWorkshopName(member.workshopId, workshops) },
    {
      key: "createdAt",
      label: "Waiting",
      sortable: true,
      sortValue: (member) => daysSince(member.createdAt),
      render: (member) => {
        const days = daysSince(member.createdAt);
        return <Badge tone={days > LONG_WAIT_DAYS ? "red" : "amber"}>{days} day{days === 1 ? "" : "s"}</Badge>;
      },
    },
    {
      key: "actions",
      label: "",
      render: (member) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={busyId === member.id} onClick={() => act(member.id, approveMember)}>
            <Check size={14} />
            Approve
          </Button>
          <Button variant="secondary" disabled={busyId === member.id} onClick={() => setReturning(member)}>
            <RotateCcw size={14} />
            Return
          </Button>
          <Button variant="danger" disabled={busyId === member.id} onClick={() => setRejecting(member)}>
            <X size={14} />
            Reject
          </Button>
        </div>
      ),
    },
  ];

  const returnedColumns = [
    { key: "memberNo", label: "Member no.", sortable: true },
    { key: "name", label: "Name", sortable: true, render: (member) => <p className="font-semibold text-ink">{member.name}</p> },
    { key: "reviewNote", label: "Your note", render: (member) => <span className="text-slate-600">{member.reviewNote || "—"}</span> },
    { key: "status", label: "Status", render: () => <Badge>Correction requested</Badge> },
  ];

  const longWaiting = pendingApprovals.filter((member) => daysSince(member.createdAt) > LONG_WAIT_DAYS).length;

  return (
    <>
      <PageHeading
        title="Member approvals"
        description="Members added by the secretariat stay here until you approve, return or reject them."
      />
      {longWaiting > 0 && (
        <div className="mb-4">
          <Notice>
            {longWaiting} member{longWaiting === 1 ? " has" : "s have"} been waiting more than {LONG_WAIT_DAYS} days. These are highlighted in red.
          </Notice>
        </div>
      )}
      <Panel title="Awaiting your approval" description={`${pendingApprovals.length} pending`}>
        {pendingApprovals.length ? (
          <DataTable
            rows={pendingApprovals}
            columns={pendingColumns}
            searchFields={["name", "memberNo", "phone", "email"]}
            emptyText="No members match this search."
          />
        ) : (
          <EmptyState title="No members awaiting approval" description="New members added by the secretary will appear here." />
        )}
      </Panel>

      {isChairman && pendingPlotRequests.length > 0 && (
        <div className="mt-5">
          <Panel title="Land requests" description="Allocations and owned-status changes requested by the secretariat.">
            <DataTable
              rows={pendingPlotRequests}
              columns={[
                { key: "id", label: "Plot", sortable: true, render: (plot) => <p className="font-semibold text-ink">{plot.id}</p> },
                {
                  key: "pendingAction",
                  label: "Request",
                  render: (plot) => plot.pendingAction === "allocate"
                    ? `Allocate to ${members.find((m) => m.id === plot.pendingMemberId)?.name ?? "member"}`
                    : "Mark as owned",
                },
                { key: "requestedBy", label: "Requested by", render: (plot) => plot.requestedBy || "—" },
                {
                  key: "actions",
                  label: "",
                  render: (plot) => (
                    <div className="flex items-center gap-2">
                      <Button onClick={() => rejectPlot(plot.id)} variant="danger"><X size={14} />Reject</Button>
                      <Button onClick={() => approvePlot(plot.id)}><Check size={14} />Approve</Button>
                    </div>
                  ),
                },
              ]}
              emptyText="No requests."
            />
          </Panel>
        </div>
      )}

      {returnedMembers.length > 0 && (
        <div className="mt-5">
          <Panel title="Returned for correction" description="Waiting for the secretary to correct and resubmit.">
            <DataTable rows={returnedMembers} columns={returnedColumns} searchFields={["name", "memberNo", "reviewNote"]} emptyText="No records." />
          </Panel>
        </div>
      )}

      {returning && (
        <Dialog title={`Return ${returning.name}`} description="Tell the secretary what needs correcting. The record stays with them until they resubmit." onClose={() => setReturning(null)}>
          <form onSubmit={submitReturn} className="space-y-4">
            <FormField label="Note to the secretary">
              <textarea
                required
                minLength={3}
                maxLength={500}
                rows={4}
                value={returnNote}
                onChange={(e) => setReturnNote(e.target.value)}
                className={`${inputClass} h-auto py-2`}
                placeholder="e.g. Phone number is incomplete; please confirm the next of kin's relationship."
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setReturning(null)}>Cancel</Button>
              <Button type="submit">Return to secretary</Button>
            </div>
          </form>
        </Dialog>
      )}

      {rejecting && (
        <ConfirmDialog
          title={`Reject ${rejecting.name}?`}
          description="The record is kept with the status Rejected for the audit trail."
          confirmText="Reject member"
          onCancel={() => setRejecting(null)}
          onConfirm={() => {
            const member = rejecting;
            setRejecting(null);
            act(member.id, rejectMember);
          }}
        />
      )}
    </>
  );
}
