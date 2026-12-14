import { useMemo, useState } from "react";
import { AlertCircle, Download, Phone, Plus, ShieldAlert, ShieldCheck, Trash2, UserPlus, UserRoundPen, Users } from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { Badge, Button, ConfirmDialog, DataTable, Dialog, FormField, inputClass, MetricCard, Panel, PhotoUploader } from "../components/ui";
import { PageHeading } from "./DashboardPage";
import { getInitials } from "../utils/format";
import { downloadCsv } from "./MembersPage";
import { scrollToId } from "../utils/navigation";

const commonRelationships = [
  "Spouse",
  "Brother",
  "Sister",
  "Father",
  "Mother",
  "Son",
  "Daughter",
  "Guardian",
  "Uncle",
  "Aunt",
  "Cousin",
  "Other",
];

export default function NextOfKinPage() {
  const { members, updateMember, notify } = useAssociation();
  const [isAdding, setIsAdding] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [addingKinPhoto, setAddingKinPhoto] = useState("");
  const [editingKinPhoto, setEditingKinPhoto] = useState("");
  const [contactFilter, setContactFilter] = useState("All");
  const showContacts = (status) => {
    setContactFilter(status);
    scrollToId("kin-register");
  };

  // Split members by presence of complete emergency contact
  const membersWithoutKin = useMemo(
    () => members.filter((m) => !m.nextOfKin?.name || !m.nextOfKin?.phone),
    [members]
  );
  const membersWithKin = useMemo(
    () => members.filter((m) => m.nextOfKin?.name && m.nextOfKin?.phone),
    [members]
  );

  const searchableMembers = useMemo(() => {
    return members.map((member) => {
      const hasKin = Boolean(member.nextOfKin?.name && member.nextOfKin?.phone);
      return {
        ...member,
        hasKin,
        kinName: member.nextOfKin?.name ?? "",
        kinPhone: member.nextOfKin?.phone ?? "",
        kinRelationship: member.nextOfKin?.relationship ?? "",
        contactStatus: hasKin ? "On file" : "Missing",
      };
    });
  }, [members]);

  const openAddModal = (targetMember = null) => {
    if (targetMember?.id) {
      setSelectedMemberId(targetMember.id);
    } else if (membersWithoutKin.length > 0) {
      setSelectedMemberId(membersWithoutKin[0].id);
    } else if (members.length > 0) {
      setSelectedMemberId(members[0].id);
    } else {
      setSelectedMemberId("");
    }
    setAddingKinPhoto("");
    setIsAdding(true);
  };

  const handleSaveNewKin = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const memberId = selectedMemberId || String(form.get("memberId"));
    if (!memberId) {
      notify("Select a member", "Please choose a member to assign this emergency contact to.");
      return;
    }

    const nextOfKin = {
      name: String(form.get("name")).trim(),
      relationship: String(form.get("relationship")).trim(),
      phone: String(form.get("phone")).trim(),
      photo: addingKinPhoto || "",
    };

    const targetMember = members.find((m) => m.id === memberId);
    await updateMember(memberId, { nextOfKin });
    notify("Next of kin saved", `Emergency contact for ${targetMember?.name || "member"} was successfully registered.`);
    setAddingKinPhoto("");
    setIsAdding(false);
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    const nextOfKin = {
      name: String(form.get("name")).trim(),
      relationship: String(form.get("relationship")).trim(),
      phone: String(form.get("phone")).trim(),
      photo: editingKinPhoto || editing.nextOfKin?.photo || "",
    };

    await updateMember(editing.id, { nextOfKin });
    notify("Emergency contact updated", `Changes for ${editing.name} were saved.`);
    setEditingKinPhoto("");
    setEditing(null);
  };

  const handleRemoveKin = async () => {
    if (!removing) return;
    await updateMember(removing.id, {
      nextOfKin: { name: "", relationship: "", phone: "" },
    });
    notify("Contact removed", `Emergency contact for ${removing.name} was cleared.`);
    setRemoving(null);
  };

  const exportCsv = () => {
    const values = members.map((member) => [
      member.memberNo,
      member.name,
      member.phone,
      member.nextOfKin?.name || "Not provided",
      member.nextOfKin?.relationship || "—",
      member.nextOfKin?.phone || "—",
      member.nextOfKin?.name && member.nextOfKin?.phone ? "On file" : "Missing",
    ]);
    downloadCsv(
      "gnag-zone5-next-of-kin.csv",
      ["Member No", "Member Name", "Member Phone", "Emergency Contact", "Relationship", "Contact Phone", "Status"],
      values
    );
    notify("Report exported", "Next of kin register CSV has been downloaded.");
  };

  const columns = useMemo(
    () => [
      {
        key: "name",
        label: "Member",
        sortable: true,
        render: (member) => (
          <div className="flex items-center gap-3">
            {member.photo ? (
              <img
                src={member.photo}
                alt={member.name}
                className="h-9 w-9 shrink-0 rounded-full object-cover border border-slate-200 shadow-sm"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">
                {getInitials(member.name)}
              </span>
            )}
            <div>
              <p className="font-semibold text-ink">{member.name}</p>
              <p className="mt-0.5 text-[10px] text-slate-400">{member.memberNo} · {member.phone}</p>
            </div>
          </div>
        ),
      },
      {
        key: "kinName",
        label: "Emergency contact",
        sortable: true,
        sortValue: (member) => member.nextOfKin?.name ?? "",
        render: (member) =>
          member.hasKin ? (
            <div className="flex items-center gap-2.5">
              {member.nextOfKin?.photo ? (
                <img
                  src={member.nextOfKin.photo}
                  alt={member.nextOfKin.name}
                  className="h-8 w-8 shrink-0 rounded-full object-cover border border-slate-200 shadow-sm"
                />
              ) : null}
              <div>
                <p className="font-semibold text-slate-800">{member.nextOfKin.name}</p>
              </div>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
              <AlertCircle size={12} />
              Needs contact
            </span>
          ),
      },
      {
        key: "relationship",
        label: "Relationship",
        sortable: true,
        sortValue: (member) => member.nextOfKin?.relationship ?? "",
        render: (member) =>
          member.hasKin && member.nextOfKin?.relationship ? (
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
              {member.nextOfKin.relationship}
            </span>
          ) : (
            <span className="text-slate-400">—</span>
          ),
      },
      {
        key: "kinPhone",
        label: "Phone",
        sortable: true,
        sortValue: (member) => member.nextOfKin?.phone ?? "",
        render: (member) =>
          member.hasKin && member.nextOfKin?.phone ? (
            <a
              href={`tel:${member.nextOfKin.phone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-brand"
            >
              <Phone size={13} className="text-slate-400" />
              {member.nextOfKin.phone}
            </a>
          ) : (
            <span className="text-slate-400">—</span>
          ),
      },
      {
        key: "contactStatus",
        label: "Record status",
        sortable: true,
        render: (member) => (
          <Badge tone={member.hasKin ? "green" : "amber"}>
            {member.contactStatus}
          </Badge>
        ),
      },
      {
        key: "actions",
        label: "",
        className: "text-right",
        render: (member) =>
          member.hasKin ? (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="secondary"
                className="min-h-8 px-2.5 text-xs"
                onClick={() => { setEditingKinPhoto(member.nextOfKin?.photo || ""); setEditing(member); }}
                title="Edit emergency contact"
              >
                <UserRoundPen size={13} />
                Edit
              </Button>
              <button
                type="button"
                onClick={() => setRemoving(member)}
                title="Remove emergency contact"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button
                variant="secondary"
                className="min-h-8 border-emerald-300 bg-emerald-50/50 px-2.5 text-xs font-semibold text-brand hover:border-brand hover:bg-emerald-100/60"
                onClick={() => openAddModal(member)}
              >
                <Plus size={13} />
                Add contact
              </Button>
            </div>
          ),
      },
    ],
    []
  );

  return (
    <>
      <PageHeading
        title="Next of kin"
        description="Maintain emergency contacts and beneficiary records linked to association members."
        action={
          <>
            <Button variant="secondary" onClick={exportCsv}>
              <Download size={15} />
              Export CSV
            </Button>
            <Button onClick={() => openAddModal()}>
              <UserPlus size={16} />
              Add next of kin
            </Button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MetricCard
          icon={Users}
          label="Total member records"
          value={String(members.length)}
          detail="Registered in workspace"
          onClick={() => showContacts("All")}
        />
        <MetricCard
          icon={ShieldCheck}
          label="Contacts on file"
          value={String(membersWithKin.length)}
          detail={`${members.length ? Math.round((membersWithKin.length / members.length) * 100) : 0}% records covered`}
          tone="green"
          onClick={() => showContacts("On file")}
        />
        <MetricCard
          icon={ShieldAlert}
          label="Missing contacts"
          value={String(membersWithoutKin.length)}
          detail="Members needing emergency contact"
          tone="amber"
          onClick={() => showContacts("Missing")}
        />
      </div>

      <div id="kin-register">
      <Panel
        title="Member next-of-kin register"
        description={`${members.length} member record${members.length === 1 ? "" : "s"} · emergency contact details`}
      >
        <DataTable
          rows={searchableMembers}
          columns={columns}
          searchFields={["name", "memberNo", "phone", "kinName", "kinPhone", "kinRelationship"]}
          statusKey="contactStatus"
          statusOptions={["On file", "Missing"]}
          emptyText="No member contact records match this filter."
          pageSize={8}
          key={contactFilter}
          initialStatus={contactFilter}
        />
      </Panel>
      </div>

      {/* Modal: Add New Next of Kin */}
      {isAdding && (
        <Dialog
          title="Add next of kin"
          description="Register a primary emergency contact for an association member."
          onClose={() => setIsAdding(false)}
        >
          <form onSubmit={handleSaveNewKin} className="space-y-4">
            <FormField label="Assign to member" hint="(Required)">
              <select
                name="memberId"
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="" disabled>
                  -- Select a member --
                </option>
                {membersWithoutKin.length > 0 && (
                  <optgroup label="Members needing emergency contact">
                    {membersWithoutKin.map((m) => (
                      <option key={m.id} value={m.id}>
                        ⚠️ {m.name} ({m.memberNo})
                      </option>
                    ))}
                  </optgroup>
                )}
                {membersWithKin.length > 0 && (
                  <optgroup label="Members with existing contact (will replace)">
                    {membersWithKin.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.memberNo}) — Current: {m.nextOfKin?.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </FormField>

            <FormField label="Next of kin full name" hint="(Required)">
              <input
                name="name"
                required
                autoFocus
                placeholder="e.g. Abena Darko"
                className={inputClass}
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Relationship" hint="(Required)">
                <input
                  name="relationship"
                  required
                  list="kin-relationship-options"
                  placeholder="e.g. Spouse"
                  className={inputClass}
                />
                <datalist id="kin-relationship-options">
                  {commonRelationships.map((rel) => (
                    <option key={rel} value={rel} />
                  ))}
                </datalist>
              </FormField>

              <FormField label="Phone number" hint="(Required)">
                <input
                  name="phone"
                  required
                  type="tel"
                  pattern="\+?[0-9 ]{9,16}"
                  placeholder="+233 24 000 0000"
                  className={inputClass}
                />
              </FormField>
            </div>

            <PhotoUploader label="Emergency contact photo" hint="(Passport photo)" photo={addingKinPhoto} onPhotoChange={setAddingKinPhoto} onPhotoRemove={() => setAddingKinPhoto("")} />

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="secondary" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <UserPlus size={15} />
                Save next of kin
              </Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* Modal: Edit Existing Next of Kin */}
      {editing && (
        <Dialog
          title="Update next-of-kin contact"
          description={`Emergency contact details for ${editing.name} (${editing.memberNo}).`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <FormField label="Contact full name" hint="(Required)">
              <input
                name="name"
                required
                autoFocus
                defaultValue={editing.nextOfKin?.name}
                className={inputClass}
                placeholder="e.g. Abena Darko"
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Relationship" hint="(Required)">
                <input
                  name="relationship"
                  required
                  list="kin-relationship-options-edit"
                  defaultValue={editing.nextOfKin?.relationship}
                  className={inputClass}
                  placeholder="e.g. Spouse"
                />
                <datalist id="kin-relationship-options-edit">
                  {commonRelationships.map((rel) => (
                    <option key={rel} value={rel} />
                  ))}
                </datalist>
              </FormField>

              <FormField label="Phone number" hint="(Required)">
                <input
                  name="phone"
                  required
                  type="tel"
                  pattern="\+?[0-9 ]{9,16}"
                  defaultValue={editing.nextOfKin?.phone}
                  className={inputClass}
                  placeholder="+233 24 000 0000"
                />
              </FormField>
            </div>

            <PhotoUploader label="Emergency contact photo" hint="(Passport photo)" photo={editingKinPhoto} onPhotoChange={setEditingKinPhoto} onPhotoRemove={() => setEditingKinPhoto("")} />

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit">
                Save contact
              </Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* Modal: Confirm Removal */}
      {removing && (
        <ConfirmDialog
          title="Remove emergency contact?"
          description={`Are you sure you want to remove ${removing.nextOfKin?.name || "the emergency contact"} (${removing.nextOfKin?.relationship || "Next of kin"}) for ${removing.name}?`}
          confirmText="Remove contact"
          danger
          onCancel={() => setRemoving(null)}
          onConfirm={handleRemoveKin}
        />
      )}
    </>
  );
}
