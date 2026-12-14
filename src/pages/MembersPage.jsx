import { useMemo, useState } from "react";
import { BriefcaseBusiness, CircleDollarSign, Eye, IdCard, Mail, MapPin, Phone, ShieldCheck, Trash2, User, UserRoundPen, Users, Wrench } from "lucide-react";
import { useAssociation, getWorkshopName } from "../hooks/AssociationProvider";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/AuthProvider";
import { scrollToId } from "../utils/navigation";
import { billTotals, memberBalance } from "../utils/finance";
import { currency, dateLabel, getInitials } from "../utils/format";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Notice, Panel, PhotoUploader } from "../components/ui";
import { PageHeading } from "./DashboardPage";

// Members are grouped by membership category. Records without one count as Masters.
const MEMBERSHIP_GROUPS = [
  { key: "Apprentice", label: "Apprentices" },
  { key: "Associate Member", label: "Associate Members" },
  { key: "Master", label: "Masters" },
];
const DEFAULT_CATEGORY = "Master";

export const SPECIALIZATIONS = [
  "Auto Mechanics",
  "Auto Electricals",
  "Welding & Fabrications",
  "Autobody Works",
  "Air Conditioning & Refrigeration",
  "Upholstery",
  "Machining",
  "Auto Spraying",
  "Sale of Spare Parts",
];

const emptyMember = { name: "", phone: "", email: "", workshopId: "", chapter: "", specialization: "Auto Mechanics", joined: new Date().toISOString().slice(0, 10), status: "Active", nextOfKin: { name: "", relationship: "", phone: "" } };

export default function MembersPage() {
  const { members, applications, bills, payments, workshops, addMember, updateMember, removeMember, resubmitMember, notify } = useAssociation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isChairman = user?.role === "Chairman";
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [kinPhoto, setKinPhoto] = useState("");
  const rows = members;
  const searchableRows = rows.map((member) => {
    const workshop = workshops.find((item) => item.id === member.workshopId);
    return { ...member, chapter: member.chapter || workshop?.location.split(",")[0] || "", workshopName: workshop?.name ?? "", workshopLocation: workshop?.location ?? "" };
  });
  const outstanding = billTotals(bills).outstanding;
  const workshopCounts = useMemo(() => new Set(rows.map((member) => member.workshopId)).size, [rows]);

  const saveMember = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const member = {
      name: String(form.get("name")).trim(),
      phone: String(form.get("phone")).trim(),
      email: String(form.get("email")).trim(),
      workshopId: String(form.get("workshopId")),
      chapter: String(form.get("chapter")).trim(),
      specialization: String(form.get("specialization")).trim(),
      membershipCategory: String(form.get("membershipCategory")),
      joined: String(form.get("joined")),
      status: String(form.get("status")),
      nextOfKin: {
        name: String(form.get("kinName")).trim(),
        relationship: String(form.get("kinRelationship")).trim(),
        phone: String(form.get("kinPhone")).trim(),
        photo: kinPhoto,
      },
    };
    if (editing?.id) updateMember(editing.id, member);
    else addMember(member);
    setKinPhoto("");
    setEditing(null);
  };


  const columns = [
    { key: "name", label: "Member", sortable: true, render: (member) => <div className="flex items-center gap-3">{member.photo ? <img src={member.photo} alt={member.name} className="h-9 w-9 shrink-0 rounded-full object-cover border border-slate-200 shadow-sm" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">{getInitials(member.name)}</span>}<div><p className="font-semibold text-ink">{member.name}</p><p className="mt-1 text-[10px] text-slate-400">{member.email}</p></div></div> },
    { key: "memberNo", label: "Member number", sortable: true, className: "font-medium text-slate-600" },
    { key: "workshopId", label: "Workshop & specialization", sortable: true, sortValue: (member) => getWorkshopName(member.workshopId, workshops), render: (member) => <><p className="font-medium">{getWorkshopName(member.workshopId, workshops)}</p><p className="mt-1 text-[10px] text-slate-400">{member.specialization} · {member.chapter || workshops.find((item) => item.id === member.workshopId)?.location}</p></> },
    { key: "phone", label: "Phone", sortable: true },
    { key: "balance", label: "Balance", sortable: true, sortValue: (member) => memberBalance(member.id, bills), render: (member) => currency(memberBalance(member.id, bills)) },
    { key: "status", label: "Status", sortable: true, render: (member) => <Badge>{member.status}</Badge> },
    { key: "actions", label: "", render: (member) => <div className="flex items-center gap-1"><button onClick={() => setViewing(member)} aria-label={`View ${member.name}`} title="View full member profile" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand"><Eye size={15} /></button><button onClick={() => { setKinPhoto(member.nextOfKin?.photo || ""); setEditing(member); }} aria-label={`Edit ${member.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-brand-soft hover:text-brand"><UserRoundPen size={15} /></button>{isChairman && <button onClick={() => setDeleting(member)} aria-label={`Delete ${member.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={15} /></button>}</div> },
  ];

  const viewingWorkshop = viewing ? workshops.find((item) => item.id === viewing.workshopId) : null;
  const viewingApp = viewing ? applications.find((app) => app.memberId === viewing.id) : null;
  const viewingBills = viewing ? bills.filter((bill) => bill.memberId === viewing.id) : [];
  const viewingPayments = viewing ? payments.filter((p) => p.memberId === viewing.id) : [];
  const { billed: viewingBilled, collected: viewingPaid, outstanding: viewingBalance } = billTotals(viewingBills);

  return <>
    <PageHeading title="Members" description="Register and maintain member profiles, contact details and workshop assignments." />
    <div className="mb-5 grid gap-3 sm:grid-cols-3"><MetricCard icon={Users} label="Member records" value={String(rows.length)} detail="Stored in this browser" onClick={() => scrollToId("member-directory")} /><MetricCard icon={BriefcaseBusiness} label="Workshops represented" value={String(workshopCounts)} detail="Across member records" tone="blue" onClick={() => navigate("/workshops")} /><MetricCard icon={CircleDollarSign} label="Outstanding balances" value={currency(outstanding)} detail="Calculated from open bills" tone="amber" onClick={() => navigate("/finance")} /></div>
    <div id="member-directory"><Panel title="Member directory" description={`${rows.length} record${rows.length === 1 ? "" : "s"} · Click any member row to view full details`}>
      {!isChairman && <div className="mb-4 space-y-2">
        {members.some((m) => m.status === "Correction requested") && <Notice>{members.filter((m) => m.status === "Correction requested").length} record(s) were returned to you for correction. Open them to see the Chairman’s note.</Notice>}
      </div>}
      {MEMBERSHIP_GROUPS.map((group) => {
        const groupRows = searchableRows.filter((member) => (member.membershipCategory || DEFAULT_CATEGORY) === group.key);
        return (
          <div key={group.key} className="mb-5 last:mb-0">
            <div className="mb-2 flex items-center gap-2 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">{group.label}</h3>
              <Badge>{groupRows.length}</Badge>
            </div>
            <DataTable rows={groupRows} columns={columns} searchFields={["name", "memberNo", "phone", "email", "specialization", "workshopName", "workshopLocation", "chapter"]} statusKey="status" statusOptions={["Active", "Awaiting approval", "Rejected"]} emptyText={`No ${group.label.toLowerCase()} match this search.`} pageSize={7} onRowClick={(member) => setViewing(member)} />
          </div>
        );
      })}
    </Panel></div>

    {viewing && (
      <Dialog
        title={viewing.name}
        description={`Member No. ${viewing.memberNo || viewing.id} · Joined ${dateLabel(viewing.joined)}`}
        onClose={() => setViewing(null)}
        wide
      >
        <div className="space-y-5">
          {/* Header summary */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-4">
              {viewing.photo ? (
                <img src={viewing.photo} alt={viewing.name} className="h-20 w-20 rounded-2xl object-cover border-2 border-brand/20 shadow-sm" />
              ) : (
                <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-soft text-lg font-bold text-brand">
                  {getInitials(viewing.name)}
                </span>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-ink">{viewing.name}</h3>
                  <Badge>{viewing.status}</Badge>
                  {viewingApp?.membershipCategory && <Badge tone="blue">{viewingApp.membershipCategory}</Badge>}
                </div>
                <p className="mt-1 text-xs font-mono text-slate-500">{viewing.memberNo || viewing.id}</p>
                {viewing.status === "Correction requested" && (
                  <div className="mt-3 space-y-2">
                    <Notice>Returned by the Chairman: {viewing.reviewNote || "no note given"}</Notice>
                    {!isChairman && <Button onClick={async () => { await resubmitMember(viewing.id); setViewing(null); }}>Resubmit for approval</Button>}
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1"><Phone size={12} className="text-brand" /> {viewing.phone || "—"}</span>
                  <span className="inline-flex items-center gap-1"><Mail size={12} className="text-brand" /> {viewing.email || "—"}</span>
                </div>
              </div>
            </div>
            <Button
              variant="secondary"
              className="min-h-9 text-xs"
              onClick={() => {
                const target = viewing;
                setViewing(null);
                setEditing(target);
              }}
            >
              <UserRoundPen size={14} /> Edit Profile
            </Button>
          </div>

          {/* Membership & Workshop Details */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-brand">
                <Wrench size={13} /> Trade &amp; Workshop
              </h4>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                <div>
                  <dt className="text-[11px] text-slate-400">Company / Workshop</dt>
                  <dd className="font-semibold text-ink">{viewingWorkshop?.name || viewingApp?.shopName || "Not assigned"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Specialization</dt>
                  <dd className="font-medium text-slate-800">{viewing.specialization || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Chapter / Location</dt>
                  <dd className="font-medium text-slate-800">{viewing.chapter || viewingWorkshop?.location || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Joined Date</dt>
                  <dd className="font-medium text-slate-800">{dateLabel(viewing.joined)}</dd>
                </div>
                {viewingApp?.educationLevel && (
                  <div className="col-span-2">
                    <dt className="text-[11px] text-slate-400">Level of Education</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.educationLevel}</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Next of Kin */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-brand">
                <ShieldCheck size={13} /> Next of Kin
              </h4>
              <div className="flex items-start gap-3">
                {viewing.nextOfKin?.photo && (
                  <img src={viewing.nextOfKin.photo} alt={viewing.nextOfKin.name || "Next of Kin"} className="h-14 w-14 shrink-0 rounded-xl object-cover border border-slate-200" />
                )}
                <dl className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div>
                    <dt className="text-[11px] text-slate-400">Full Name</dt>
                    <dd className="font-semibold text-ink">{viewing.nextOfKin?.name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Relationship</dt>
                    <dd className="font-medium text-slate-800">{viewing.nextOfKin?.relationship || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Phone</dt>
                    <dd className="font-medium text-slate-800">{viewing.nextOfKin?.phone || "—"}</dd>
                  </div>
                  {viewingApp?.nextOfKinGhanaCardNo && (
                    <div>
                      <dt className="text-[11px] text-slate-400">Ghana Card</dt>
                      <dd className="font-mono font-medium text-slate-800">{viewingApp.nextOfKinGhanaCardNo}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          </div>

          {/* Linked GNAG Application Details (if available) */}
          {viewingApp && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-brand">
                <IdCard size={13} /> Personal &amp; Identification Dossier
              </h4>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs sm:grid-cols-4">
                <div><dt className="text-[11px] text-slate-400">Nationality</dt><dd className="font-medium">{viewingApp.nationality || "—"}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Region</dt><dd className="font-medium">{viewingApp.region || "—"}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Hometown</dt><dd className="font-medium">{viewingApp.homeTown || "—"}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Marital Status</dt><dd className="font-medium">{viewingApp.maritalStatus || "—"}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Ghana Card</dt><dd className="font-mono font-medium">{viewingApp.ghanaCardNo || "—"}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Voter ID</dt><dd className="font-mono font-medium">{viewingApp.voterIdNo || "—"}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Digital Address</dt><dd className="font-mono font-medium">{viewingApp.digitalAddress || "—"}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Residential Address</dt><dd className="font-medium">{viewingApp.residentialAddress || "—"}</dd></div>
              </dl>
            </div>
          )}

          {/* Finance Summary */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h4 className="mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-brand">
              <CircleDollarSign size={13} /> Financial Standing
            </h4>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Total Billed</p>
                <p className="mt-1 text-sm font-bold text-ink">{currency(viewingBilled)}</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-3">
                <p className="text-[11px] text-emerald-700">Total Paid ({viewingPayments.length} receipts)</p>
                <p className="mt-1 text-sm font-bold text-emerald-900">{currency(viewingPaid)}</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-[11px] text-amber-800">Outstanding Balance</p>
                <p className="mt-1 text-sm font-bold text-amber-950">{currency(viewingBalance)}</p>
              </div>
            </div>
            {viewingBills.length > 0 && (
              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100 text-xs">
                {viewingBills.slice(0, 5).map((bill) => (
                  <div key={bill.id} className="flex items-center justify-between px-3 py-2">
                    <div>
                      <p className="font-medium text-ink">{bill.description}</p>
                      <p className="text-[10px] text-slate-400">Due {dateLabel(bill.due)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-700">{currency(bill.amount)}</span>
                      <Badge>{bill.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-3">
            <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
          </div>
        </div>
      </Dialog>
    )}
    {editing && <Dialog title={editing.id ? "Edit member profile" : "Register a member"} description="Contact information and membership details are stored only in this browser." onClose={() => setEditing(null)} wide>
      <form onSubmit={saveMember} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2"><FormField label="Full name"><input name="name" required autoFocus defaultValue={editing.name} className={inputClass} placeholder="e.g. Efua Owusu" /></FormField>{isChairman ? <FormField label="Membership status"><select name="status" defaultValue={editing.status} className={inputClass}><option>Active</option><option>Awaiting approval</option><option>Rejected</option></select></FormField> : <FormField label="Membership status"><p className="mt-1.5 text-xs font-normal text-slate-500">{editing.id ? editing.status : "Awaiting approval"} · set by the Chairman</p></FormField>}</div>
        <div className="grid gap-3 sm:grid-cols-2"><FormField label="Phone"><input name="phone" required type="tel" pattern="\+?[0-9 ]{9,16}" defaultValue={editing.phone} className={inputClass} placeholder="+233 24 000 0000" /></FormField><FormField label="Email"><input name="email" required type="email" defaultValue={editing.email} className={inputClass} placeholder="member@example.com" /></FormField></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Workshop" hint="(optional)">
            <select name="workshopId" defaultValue={editing.workshopId} className={inputClass}>
              <option value="">No workshop assigned</option>
              {workshops.map((workshop) => (
                <option key={workshop.id} value={workshop.id}>
                  {workshop.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Membership category">
            <select name="membershipCategory" required defaultValue={editing.membershipCategory || DEFAULT_CATEGORY} className={inputClass}>
              {MEMBERSHIP_GROUPS.map((group) => <option key={group.key} value={group.key}>{group.key}</option>)}
            </select>
          </FormField>
          <FormField label="Specialization">
            <select
              name="specialization"
              required
              defaultValue={editing.specialization || "Auto Mechanics"}
              className={inputClass}
            >
              {editing.specialization && !SPECIALIZATIONS.includes(editing.specialization) && (
                <option value={editing.specialization}>{editing.specialization}</option>
              )}
              {SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField label="Chapter / location"><input name="chapter" defaultValue={editing.chapter || workshops.find((item) => item.id === editing.workshopId)?.location.split(",")[0]} className={inputClass} placeholder="Kumasi" /></FormField>
        <FormField label="Join date"><input name="joined" required type="date" defaultValue={editing.joined} className={inputClass} /></FormField>
        <div className="rounded-xl border border-slate-100 p-4"><p className="mb-3 text-xs font-semibold text-ink">Next of kin</p><div className="grid gap-3 sm:grid-cols-3"><FormField label="Name"><input name="kinName" defaultValue={editing.nextOfKin?.name} className={inputClass} /></FormField><FormField label="Relationship"><input name="kinRelationship" defaultValue={editing.nextOfKin?.relationship} className={inputClass} placeholder="Spouse" /></FormField><FormField label="Phone"><input name="kinPhone" type="tel" defaultValue={editing.nextOfKin?.phone} className={inputClass} /></FormField></div></div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save member</Button></div>
      </form>
    </Dialog>}
    {deleting && <ConfirmDialog title="Remove member record?" description={`Remove ${deleting.name} (${deleting.memberNo}) from this browser? This does not erase related bills or transactions.`} confirmText="Remove member" onCancel={() => setDeleting(null)} onConfirm={() => { removeMember(deleting.id); setDeleting(null); }} />}
  </>;
}

export function downloadCsv(filename, headers, rows) {
  const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const csv = [headers.map(quote).join(","), ...rows.map((row) => row.map(quote).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
