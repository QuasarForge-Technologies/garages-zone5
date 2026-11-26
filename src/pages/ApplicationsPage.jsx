import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileCheck2,
  FileText,
  IdCard,
  Image as ImageIcon,
  Landmark,
  MapPin,
  PenTool,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { dateLabel, getInitials } from "../utils/format";
import { Badge, Button, DataTable, Dialog, FormField, inputClass, MetricCard, Panel } from "../components/ui";
import { PageHeading } from "./DashboardPage";

// Helper to compress and convert image files to lightweight base64 data URLs
function processImageFile(file, maxDimension = 800, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      return resolve("");
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(event.target.result);
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function PhotoUploader({ label, hint, photo, onPhotoChange, onPhotoRemove }) {
  const fileInputRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const dataUrl = await processImageFile(file);
      onPhotoChange(dataUrl);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs font-semibold text-slate-700">
          {label} {hint && <span className="font-normal text-slate-400">{hint}</span>}
        </label>
        {photo && (
          <button
            type="button"
            onClick={onPhotoRemove}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700"
          >
            <Trash2 size={12} /> Remove
          </button>
        )}
      </div>

      <div className="flex items-center gap-4">
        {photo ? (
          <div className="relative group shrink-0">
            <img
              src={photo}
              alt={label}
              className="h-20 w-20 rounded-xl object-cover border-2 border-emerald-500/40 shadow-sm"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-0 bg-slate-900/50 rounded-xl opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-medium"
            >
              Change
            </button>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-400 transition hover:border-brand hover:text-brand"
          >
            <Camera size={22} />
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider">Upload</span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-brand"
          >
            <Upload size={13} />
            {photo ? "Replace photo" : "Select image file"}
          </button>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Passport portrait photo · JPG, PNG, or WebP
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ApplicationsPage() {
  const { applications, workshops, addApplication, reviewApplication, notify } = useAssociation();
  const [creating, setCreating] = useState(false);
  const [reviewing, setReviewing] = useState(null);
  const [viewingApp, setViewingApp] = useState(null);

  // Form photo upload state
  const [applicantPhoto, setApplicantPhoto] = useState("");
  const [kinPhoto, setKinPhoto] = useState("");

  const searchableApplications = applications.map((application) => ({
    ...application,
    workshopName: workshops.find((workshop) => workshop.id === application.workshopId)?.name ?? "",
  }));
  const pending = applications.filter((application) => application.status === "Pending review").length;

  const openCreateDialog = () => {
    setApplicantPhoto("");
    setKinPhoto("");
    setCreating(true);
  };

  const submitApplication = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextOfKinData = {
      name: String(form.get("kinName")).trim(),
      relationship: String(form.get("kinRelationship")).trim(),
      phone: String(form.get("kinPhone")).trim(),
      photo: kinPhoto,
    };

    addApplication({
      applicant: String(form.get("applicant")).trim(),
      phone: String(form.get("phone")).trim(),
      email: String(form.get("email")).trim(),
      chapter: String(form.get("chapter")).trim(),
      workshopId: String(form.get("workshopId") ?? ""),
      specialization: String(form.get("specialization")).trim(),
      photo: applicantPhoto,
      nextOfKinPhoto: kinPhoto,
      nextOfKin: nextOfKinData,
    });

    setCreating(false);
  };

  const decide = (application, status) => {
    if (status === "Approved") {
      reviewApplication(application.id, status);
      if (viewingApp?.id === application.id) setViewingApp(null);
    } else {
      setReviewing({ application, status: status === "Request correction" ? "Correction requested" : status });
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "applicant",
        label: "Applicant",
        sortable: true,
        render: (item) => (
          <div className="flex items-center gap-3">
            {item.photo ? (
              <img
                src={item.photo}
                alt={item.applicant}
                className="h-10 w-10 shrink-0 rounded-full object-cover border border-slate-200 shadow-sm"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">
                {getInitials(item.applicant)}
              </span>
            )}
            <div>
              <p className="font-semibold text-ink">{item.applicant}</p>
              <p className="mt-0.5 text-[10px] text-slate-400">{item.id} · {item.phone}</p>
            </div>
          </div>
        ),
      },
      {
        key: "workshopId",
        label: "Workshop",
        sortable: true,
        render: (item) => workshops.find((shop) => shop.id === item.workshopId)?.name ?? "—",
      },
      { key: "specialization", label: "Specialization", sortable: true },
      { key: "submitted", label: "Submitted", sortable: true, render: (item) => dateLabel(item.submitted) },
      {
        key: "status",
        label: "Status",
        sortable: true,
        render: (item) => (
          <div>
            <Badge>{item.status}</Badge>
            {item.decisionReason && (
              <p className="mt-1.5 max-w-52 text-[10px] leading-4 text-slate-500">{item.decisionReason}</p>
            )}
          </div>
        ),
      },
      { key: "decisionDate", label: "Decision date", sortable: true, render: (item) => dateLabel(item.decisionDate) },
      {
        key: "actions",
        label: "Review & Details",
        render: (item) => (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setViewingApp(item)}
              title="View full application & pictures"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 hover:text-brand"
            >
              <Eye size={14} />
            </button>
            {item.status === "Pending review" ? (
              <>
                <button
                  onClick={() => decide(item, "Approved")}
                  title="Approve application"
                  className="rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100"
                >
                  <Check size={14} />
                </button>
                <button
                  onClick={() => decide(item, "Request correction")}
                  title="Request correction"
                  className="rounded-lg bg-amber-50 p-2 text-amber-800 hover:bg-amber-100"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  onClick={() => decide(item, "Rejected")}
                  title="Reject application"
                  className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"
                >
                  <X size={14} />
                </button>
              </>
            ) : (
              <span className="text-[10px] text-slate-400 font-medium ml-1">Reviewed</span>
            )}
          </div>
        ),
      },
    ],
    [workshops]
  );

  return (
    <>
      <PageHeading
        title="Membership applications"
        description="Official GNAG registration queue, passport pictures verification and approval decisions."
        action={
          <div className="flex items-center gap-2">
            <Link to="/apply">
              <Button variant="primary">
                <FileText size={16} />
                Official Registration Form
              </Button>
            </Link>
            <Button variant="secondary" onClick={openCreateDialog}>
              <Plus size={16} />
              Quick Application
            </Button>
          </div>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MetricCard
          icon={ClipboardCheck}
          label="Applications"
          value={String(applications.length)}
          detail="In this workspace"
        />
        <MetricCard
          icon={RotateCcw}
          label="Pending review"
          value={String(pending)}
          detail="Awaiting a decision"
          tone="amber"
        />
        <MetricCard
          icon={Check}
          label="Approved"
          value={String(applications.filter((item) => item.status === "Approved").length)}
          detail="Membership accepted"
          tone="blue"
        />
      </div>

      <Panel title="Review queue" description="Applications include applicant photo, next-of-kin photo, and workshop details.">
        <DataTable
          rows={searchableApplications}
          columns={columns}
          searchFields={["id", "applicant", "email", "chapter", "specialization", "workshopName"]}
          statusKey="status"
          statusOptions={["Pending review", "Approved", "Correction requested", "Rejected"]}
          emptyText="No membership applications match this view."
        />
      </Panel>

      {/* DIALOG: NEW MEMBERSHIP APPLICATION */}
      {creating && (
        <Dialog
          title="New membership application"
          description="Complete applicant details and upload passport portraits for member & next-of-kin."
          onClose={() => setCreating(false)}
          wide
        >
          <form onSubmit={submitApplication} className="space-y-4">
            {/* 1. Applicant Portrait Upload */}
            <PhotoUploader
              label="Applicant Picture"
              hint="(Passport / Portrait Photo)"
              photo={applicantPhoto}
              onPhotoChange={setApplicantPhoto}
              onPhotoRemove={() => setApplicantPhoto("")}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Applicant full name" hint="(Required)">
                <input
                  name="applicant"
                  required
                  autoFocus
                  className={inputClass}
                  placeholder="e.g. Nana Owusu"
                />
              </FormField>
              <FormField label="Phone number" hint="(Required)">
                <input
                  name="phone"
                  required
                  type="tel"
                  pattern="\+?[0-9 ]{9,16}"
                  className={inputClass}
                  placeholder="+233 24 000 0000"
                />
              </FormField>
            </div>

            <FormField label="Email address" hint="(Required)">
              <input
                name="email"
                required
                type="email"
                className={inputClass}
                placeholder="applicant@example.com"
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Assigned workshop" hint="(Optional)">
                <select name="workshopId" defaultValue="" className={inputClass}>
                  <option value="">No workshop assigned</option>
                  {workshops.map((workshop) => (
                    <option key={workshop.id} value={workshop.id}>
                      {workshop.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Chapter / location" hint="(Required)">
                <input name="chapter" required className={inputClass} placeholder="Kumasi" />
              </FormField>
            </div>

            <FormField label="Specialization" hint="(Required)">
              <select name="specialization" required className={inputClass}>
                <option value="Auto Mechanics">Auto Mechanics</option>
                <option value="Auto Electricals">Auto Electricals</option>
                <option value="Welding & Fabrications">Welding & Fabrications</option>
                <option value="Autobody Works">Autobody Works</option>
                <option value="Air Conditioning & Refrigeration">Air Conditioning & Refrigeration</option>
                <option value="Upholstery">Upholstery</option>
                <option value="Machining">Machining</option>
                <option value="Auto Spraying">Auto Spraying</option>
                <option value="Sale of Spare Parts">Sale of Spare Parts</option>
              </select>
            </FormField>

            {/* 2. Next of Kin Section & Picture Upload */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-4 bg-slate-50/30">
              <p className="text-xs font-semibold text-slate-800">
                Next of Kin Emergency Contact & Picture
              </p>

              <PhotoUploader
                label="Next of Kin Picture"
                hint="(Passport / Portrait Photo)"
                photo={kinPhoto}
                onPhotoChange={setKinPhoto}
                onPhotoRemove={() => setKinPhoto("")}
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField label="Contact name" hint="(Required)">
                  <input name="kinName" required className={inputClass} placeholder="e.g. Abena Owusu" />
                </FormField>
                <FormField label="Relationship" hint="(Required)">
                  <input name="kinRelationship" required className={inputClass} placeholder="Spouse" />
                </FormField>
                <FormField label="Contact phone" hint="(Required)">
                  <input
                    name="kinPhone"
                    required
                    type="tel"
                    className={inputClass}
                    placeholder="+233 20 000 0000"
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="secondary" onClick={() => setCreating(false)}>
                Cancel
              </Button>
              <Button type="submit">Submit application</Button>
            </div>
          </form>
        </Dialog>
      )}

      {/* DIALOG: VIEW APPLICATION DETAILS (PICTURES & FULL PROFILE) */}
      {viewingApp && (
        <Dialog
          title={`GNAG Registration Form · ${viewingApp.applicant}`}
          description={`Reference ID: ${viewingApp.id} · Submitted ${dateLabel(viewingApp.submitted)}`}
          onClose={() => setViewingApp(null)}
          wide
        >
          <div className="space-y-6">
            {/* Printable GNAG Header Banner */}
            <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
              <div className="border-b-2 border-[#e6b94f] bg-[#10251d] p-4 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/gnag-zone5-logo.png"
                      alt="GNAG"
                      className="h-12 w-12 rounded-full border border-white/20 bg-white object-contain"
                    />
                    <div>
                      <h4 className="text-sm font-bold tracking-wide text-white">
                        GHANA NATIONAL ASSOCIATION OF GARAGES <span className="text-[#e6b94f]">(GNAG)</span>
                      </h4>
                      <p className="text-[11px] text-emerald-200">
                        Official Membership Application Dossier · Zone 5
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                    >
                      <Printer size={13} /> Print Form
                    </button>
                    <Badge>{viewingApp.status}</Badge>
                  </div>
                </div>
              </div>

              {/* Administrative References */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 px-4 py-2 border-b border-slate-100 text-[11px]">
                <div>
                  <span className="text-slate-400">Application ID:</span>{" "}
                  <strong className="text-slate-700">{viewingApp.id}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Submission Date:</span>{" "}
                  <span className="text-slate-700">{dateLabel(viewingApp.submitted)}</span>
                </div>
                <div>
                  <span className="text-slate-400">Our Ref:</span>{" "}
                  <span className="text-slate-700">{viewingApp.ourRef || "GNAG/ZN5/APP"}</span>
                </div>
                <div>
                  <span className="text-slate-400">Your Ref:</span>{" "}
                  <span className="text-slate-700">{viewingApp.yourRef || "—"}</span>
                </div>
              </div>
            </div>

            {/* Pictures Comparison Card */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Applicant Picture & Bio */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <User size={13} className="text-brand" />
                  Applicant Passport Portrait
                </p>
                <div className="flex items-center gap-4">
                  {viewingApp.photo ? (
                    <img
                      src={viewingApp.photo}
                      alt={viewingApp.applicant}
                      className="h-28 w-28 rounded-2xl object-cover border-2 border-brand/20 shadow-sm shrink-0"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 shrink-0">
                      <ImageIcon size={32} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-ink text-base">{viewingApp.applicant}</h3>
                    <p className="text-xs text-brand font-semibold mt-0.5">
                      {viewingApp.membershipCategory || "Master Member"} · {viewingApp.specialization || viewingApp.tradeType || "General Mechanics"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <Phone size={11} className="text-slate-400" /> {viewingApp.phone}
                    </p>
                    {viewingApp.email && (
                      <p className="text-xs text-slate-500">{viewingApp.email}</p>
                    )}
                    <p className="text-[11px] text-slate-600 font-medium mt-1">
                      Shop: {viewingApp.shopName || "Private Workshop"} ({viewingApp.shopLocation || "Zone 5"})
                    </p>
                    <p className="text-[11px] text-emerald-800 font-medium">
                      Assigned: {workshops.find((s) => s.id === viewingApp.workshopId)?.name || "No workshop assigned"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Next of Kin Picture & Info */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <Users size={13} className="text-emerald-700" />
                  Next of Kin Portrait & Details
                </p>
                <div className="flex items-center gap-4">
                  {viewingApp.nextOfKin?.photo || viewingApp.nextOfKinPhoto ? (
                    <img
                      src={viewingApp.nextOfKin?.photo || viewingApp.nextOfKinPhoto}
                      alt={viewingApp.nextOfKin?.name || "Next of kin"}
                      className="h-28 w-28 rounded-2xl object-cover border-2 border-emerald-500/30 shadow-sm shrink-0"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 shrink-0">
                      <ImageIcon size={32} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-ink text-base">
                      {viewingApp.nextOfKin?.name || viewingApp.nextOfKinName || "Not provided"}
                    </h3>
                    <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200 mt-0.5">
                      {viewingApp.nextOfKin?.relationship || viewingApp.nextOfKinRelationship || "Relationship not specified"}
                    </span>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <Phone size={11} className="text-slate-400" />
                      {viewingApp.nextOfKin?.phone || viewingApp.nextOfKinPhone || "No phone on file"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1 & 2: Personal Information & Identification */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Section 1: Personal Information */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <User size={13} />
                  1. Personal & Residential Information
                </h4>
                <dl className="grid grid-cols-2 gap-x-2 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-400 text-[11px]">Nationality</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.nationality || "Ghanaian"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Marital Status</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.maritalStatus || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Region</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.region || "Ashanti Region"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Zone</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.zone || "Zone 5"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Home Town</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.homeTown || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">District</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.district || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Dependents Count</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.dependentsCount ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Digital Address (GPS)</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.digitalAddress || "—"}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-400 text-[11px]">Residential Address</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.residentialAddress || "—"}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-400 text-[11px]">Nearest Landmark</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.nearestLandmark || "—"}</dd>
                  </div>
                </dl>
              </div>

              {/* Section 2: Identification Documents */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <IdCard size={13} />
                  2. Identification Documents
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <span className="font-medium text-slate-700">Ghana Card ID</span>
                    <span className="font-mono font-semibold text-brand">
                      {viewingApp.ghanaCardNo || <span className="text-slate-400 font-normal">Not provided</span>}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <span className="font-medium text-slate-700">Voter's ID</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {viewingApp.voterIdNo || <span className="text-slate-400 font-normal">Not provided</span>}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <span className="font-medium text-slate-700">Passport Number</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {viewingApp.passportNo || <span className="text-slate-400 font-normal">Not provided</span>}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <span className="font-medium text-slate-700">Driver's License</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {viewingApp.driverLicenseNo || <span className="text-slate-400 font-normal">Not provided</span>}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <span className="font-medium text-slate-700">NHIA Card ID</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {viewingApp.nhiaNo || <span className="text-slate-400 font-normal">Not provided</span>}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3 & 4: Dependants & Membership */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Section 3: Dependants' Information */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <Users size={13} />
                  3. Dependants' Information
                </h4>
                <dl className="grid grid-cols-2 gap-x-2 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-400 text-[11px]">Spouse Name</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.spouseName || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Spouse Phone</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.spousePhone || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Mother's Name</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.motherName || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Mother's Phone / Age</dt>
                    <dd className="font-medium text-slate-800">
                      {viewingApp.motherPhone || viewingApp.motherDob ? `${viewingApp.motherPhone || ""} (${viewingApp.motherDob || ""})` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Father's Name</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.fatherName || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Father's Phone / Age</dt>
                    <dd className="font-medium text-slate-800">
                      {viewingApp.fatherPhone || viewingApp.fatherDob ? `${viewingApp.fatherPhone || ""} (${viewingApp.fatherDob || ""})` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Number of Children</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.childrenCount ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Next of Kin</dt>
                    <dd className="font-medium text-slate-800">
                      {viewingApp.nextOfKin?.name || viewingApp.nextOfKinName || "—"} ({viewingApp.nextOfKin?.relationship || viewingApp.nextOfKinRelationship || "Kin"})
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Section 4: Membership Information */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <Briefcase size={13} />
                  4. Membership & Shop Details
                </h4>
                <dl className="grid grid-cols-2 gap-x-2 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-400 text-[11px]">Membership Category</dt>
                    <dd className="font-semibold text-brand">{viewingApp.membershipCategory || "Master"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Type of Trade</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.tradeType || viewingApp.specialization || "General"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Shop / Company Name</dt>
                    <dd className="font-semibold text-slate-800">{viewingApp.shopName || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Shop Location</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.shopLocation || "Zone 5"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Workers / Apprentices</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.workersCount ?? 0} persons</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 text-[11px]">Duration as GNAG Member</dt>
                    <dd className="font-medium text-slate-800">{viewingApp.membershipDuration || "New Applicant"}</dd>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-100">
                    <dt className="text-slate-400 text-[11px]">Executive Member Status</dt>
                    <dd className="mt-0.5">
                      {viewingApp.isExecutive ? (
                        <div className="rounded-lg bg-amber-50 p-2 border border-amber-200 text-amber-900">
                          <p className="font-bold">✓ Executive Member</p>
                          <p className="text-[11px] mt-0.5">
                            National: {viewingApp.executiveNationalPosition || "None"} · Regional: {viewingApp.executiveRegionalPosition || "None"} · Zonal: {viewingApp.executiveZonalPosition || "None"}
                          </p>
                        </div>
                      ) : (
                        <span className="font-medium text-slate-600">No (General Member)</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* SECTION 5: Declaration & Digital Signature */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <PenTool size={13} />
                5. Declaration & Digital Signature
              </h4>
              <div className="grid gap-4 sm:grid-cols-2 items-center">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700">
                  <p className="italic text-slate-600 font-serif">
                    “I certify that the information provided are true and can be relied on by the association at any point in time.”
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-[11px] text-emerald-800 font-semibold">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    Declaration Certified by Applicant on {viewingApp.declarationDate || viewingApp.submitted || dateLabel(viewingApp.submitted)}
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/50 p-3">
                  <span className="text-[11px] font-semibold text-slate-500 mb-1 uppercase tracking-wider">
                    Applicant Signature
                  </span>
                  {viewingApp.signature ? (
                    <img
                      src={viewingApp.signature}
                      alt="Applicant signature"
                      className="max-h-20 w-auto object-contain bg-white rounded border border-slate-200 p-1"
                    />
                  ) : (
                    <span className="text-xs text-slate-400 italic py-4">Digital signature on physical file</span>
                  )}
                </div>
              </div>
            </div>

            {/* Status & Review Actions */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-700">Application Decision</p>
                <div className="mt-1 flex items-center gap-2">
                  <Badge>{viewingApp.status}</Badge>
                  {viewingApp.decisionReason && (
                    <span className="text-xs text-slate-500 italic">“{viewingApp.decisionReason}”</span>
                  )}
                </div>
              </div>

              {viewingApp.status === "Pending review" && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="danger"
                    className="min-h-9 px-3 text-xs"
                    onClick={() => decide(viewingApp, "Rejected")}
                  >
                    <X size={14} /> Reject
                  </Button>
                  <Button
                    variant="secondary"
                    className="min-h-9 px-3 text-xs text-amber-800"
                    onClick={() => decide(viewingApp, "Request correction")}
                  >
                    <RotateCcw size={14} /> Request Correction
                  </Button>
                  <Button
                    variant="primary"
                    className="min-h-9 px-3 text-xs"
                    onClick={() => decide(viewingApp, "Approved")}
                  >
                    <Check size={14} /> Approve & Register Member
                  </Button>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setViewingApp(null)}>
                Close
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* DIALOG: REJECTION OR CORRECTION REASON */}
      {reviewing && (
        <Dialog
          title={reviewing.status === "Rejected" ? "Reject application" : "Request a correction"}
          description={`Record a clear reason for ${reviewing.application.applicant}.`}
          onClose={() => setReviewing(null)}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const reason = String(new FormData(event.currentTarget).get("reason")).trim();
              if (!reason) {
                notify("Decision not saved", "Enter a short reason to explain this outcome.");
                return;
              }
              reviewApplication(reviewing.application.id, reviewing.status, reason);
              setReviewing(null);
              if (viewingApp?.id === reviewing.application.id) setViewingApp(null);
            }}
            className="space-y-4"
          >
            <FormField label="Reason">
              <textarea
                name="reason"
                required
                autoFocus
                maxLength={400}
                rows="4"
                className={`${inputClass} h-auto py-2.5`}
                placeholder={
                  reviewing.status === "Rejected"
                    ? "Explain why this application was rejected…"
                    : "Explain what information needs correction…"
                }
              />
            </FormField>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="secondary" onClick={() => setReviewing(null)}>
                Cancel
              </Button>
              <Button type="submit">
                {reviewing.status === "Rejected" ? "Save rejection" : "Request correction"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
