import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  FileCheck2,
  FileText,
  IdCard,
  Image as ImageIcon,
  Landmark,
  MapPin,
  PenTool,
  Phone,
  Printer,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  User,
  Users,
} from "lucide-react";
import { useAssociation } from "../hooks/AssociationProvider";
import { Badge, Button, FormField, inputClass } from "../components/ui";

const GHANA_REGIONS = [
  "Ashanti Region",
  "Greater Accra Region",
  "Central Region",
  "Eastern Region",
  "Western Region",
  "Western North Region",
  "Volta Region",
  "Oti Region",
  "Northern Region",
  "North East Region",
  "Savannah Region",
  "Upper East Region",
  "Upper West Region",
  "Bono Region",
  "Bono East Region",
  "Ahafo Region",
];

const TRADES = [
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

const EDUCATION_LEVELS = [
  "No Formal Education",
  "Primary School",
  "JHS / Middle School",
  "SHS / Secondary",
  "Vocational / Technical (NVTI)",
  "Tertiary / Polytechnic / University",
];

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

export default function MembershipRegistrationPage() {
  const { workshops, addApplication, notify } = useAssociation();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal Information
    applicant: "",
    phone: "",
    email: "",
    nationality: "Ghanaian",
    region: "Ashanti Region",
    zone: "Zone 5 (Suame Magazine / Ashanti)",
    homeTown: "",
    district: "Suame Municipal",
    maritalStatus: "Married",
    dependentsCount: 0,
    residentialAddress: "",
    digitalAddress: "",
    nearestLandmark: "",

    // Step 2: Identification Documents
    hasGhanaCard: true,
    ghanaCardNo: "",
    hasVoterID: false,
    voterIdNo: "",
    hasPassport: false,
    passportNo: "",
    hasDriverLicense: false,
    driverLicenseNo: "",
    hasNHIA: false,
    nhiaNo: "",

    // Step 3: Next of Kin & Other Contacts (2 additional people)
    kinName: "",
    kinRelationship: "Spouse",
    kinPhone: "",
    nextOfKinGhanaCardNo: "",
    ref1Name: "",
    ref1Relationship: "",
    ref1Phone: "",
    ref1GhanaCardNo: "",
    ref1Photo: "",
    ref2Name: "",
    ref2Relationship: "",
    ref2Phone: "",
    ref2GhanaCardNo: "",
    ref2Photo: "",

    // Step 4: Membership Information
    isExecutive: false,
    executiveNationalPosition: "",
    executiveRegionalPosition: "",
    executiveZonalPosition: "",
    membershipCategory: "Master",
    educationLevel: "",
    tradeType: "Auto Mechanics",
    shopName: "",
    shopLocation: "Suame Magazine Zone 5",
    workshopId: "",
    chapter: "Suame / Kumasi",
    specialization: "Auto Mechanics",
    membershipDuration: "New Applicant",
    workersCount: 2,

    // Step 5: Documents, Photos & Declaration
    photo: "",
    nextOfKinPhoto: "",
    signature: "",
    declarationAccepted: true,
    declarationDate: new Date().toISOString().slice(0, 10),
    ourRef: "",
    yourRef: "",
  });

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Signature Canvas Handling
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#10251d";
  }, [currentStep]);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      updateField("signature", canvas.toDataURL("image/png"));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateField("signature", "");
  };

  const handlePhotoUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (file) {
      const dataUrl = await processImageFile(file);
      updateField(field, dataUrl);
    }
  };

  const handleSignatureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const dataUrl = await processImageFile(file);
      updateField("signature", dataUrl);
    }
  };

  // Multi-step validation
  const validateStep = (step) => {
    if (step === 1) {
      if (!formData.applicant.trim()) {
        notify("Full name required", "Please enter the applicant's legal full name.");
        return false;
      }
      if (!formData.phone.trim()) {
        notify("Telephone required", "Please provide a valid contact phone number.");
        return false;
      }
      if (!formData.homeTown.trim()) {
        notify("Hometown required", "Please enter your hometown.");
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (
        formData.hasGhanaCard &&
        !formData.ghanaCardNo.trim() &&
        !formData.voterIdNo.trim() &&
        !formData.passportNo.trim()
      ) {
        notify("ID number required", "Please enter at least one identification document number (e.g. Ghana Card).");
        return false;
      }
      return true;
    }
    if (step === 3) {
      if (!formData.kinName.trim() || !formData.kinPhone.trim()) {
        notify("Next of kin required", "Please enter next of kin contact name and telephone.");
        return false;
      }
      if (!formData.ref1Name.trim() || !formData.ref1Phone.trim() || !formData.ref2Name.trim() || !formData.ref2Phone.trim()) {
        notify("Two additional contacts required", "Please provide names and phone numbers for both additional people.");
        return false;
      }
      return true;
    }
    if (step === 4) {
      if (!formData.shopName.trim()) {
        notify("Shop name required", "Please provide your workshop / company name.");
        return false;
      }
      return true;
    }
    if (step === 5) {
      if (!formData.declarationAccepted) {
        notify("Declaration required", "You must accept the truthfulness certification.");
        return false;
      }
      return true;
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(6, prev + 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        specialization: formData.specialization || formData.tradeType,
        nextOfKinPhoto: formData.nextOfKinPhoto,
        nextOfKin: {
          name: formData.kinName,
          relationship: formData.kinRelationship,
          phone: formData.kinPhone,
          photo: formData.nextOfKinPhoto,
        },
      };

      await addApplication(payload);
      setSubmittedApp(payload);
      notify("Application registered", "Official GNAG Membership Registration has been submitted successfully!");
    } catch (err) {
      notify("Registration error", err.message || "Failed to submit application");
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: "Personal Info", icon: User },
    { num: 2, label: "Identification", icon: IdCard },
    { num: 3, label: "Next of Kin & Contacts", icon: Users },
    { num: 4, label: "Membership", icon: Briefcase },
    { num: 5, label: "Photos & Signature", icon: PenTool },
    { num: 6, label: "Review & Submit", icon: FileCheck2 },
  ];

  if (submittedApp) {
    return (
      <div className="mx-auto max-w-3xl py-8 px-4">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-brand">
            <CheckCircle2 size={36} />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-ink">Application Submitted Successfully!</h2>
          <p className="mt-2 text-sm text-muted">
            The membership registration form for <strong>{submittedApp.applicant}</strong> has been logged in the official GNAG Zone 5 (Greater Accra Region) review queue.
          </p>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Applicant:</span>
              <strong className="text-slate-800">{submittedApp.applicant}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Company / Shop:</span>
              <strong className="text-slate-800">{submittedApp.shopName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Trade:</span>
              <span className="text-slate-800">{submittedApp.tradeType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Category:</span>
              <Badge>{submittedApp.membershipCategory}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Zone / Region:</span>
              <span className="text-slate-800">{submittedApp.zone} · {submittedApp.region}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm"
            >
              <Printer size={16} /> Print Application Form
            </button>
            <Button onClick={() => navigate("/applications")}>
              View Applications Review Queue
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setSubmittedApp(null);
                setCurrentStep(1);
              }}
            >
              Register Another Member
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl pb-16">
      {/* Back button */}
      <div className="mb-4">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand transition"
        >
          <ArrowLeft size={14} /> Back to Applications Queue
        </Link>
      </div>

      {/* Official GNAG Document Header */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card mb-6">
        <div className="border-b-4 border-[#e6b94f] bg-[#10251d] px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src="/gnag-zone5-logo.png"
                alt="GNAG Zone 5"
                className="h-16 w-16 rounded-full border-2 border-white/20 bg-white object-contain shadow-md shrink-0"
              />
              <div>
                <h1 className="text-lg font-bold tracking-wide sm:text-xl text-white">
                  GHANA NATIONAL ASSOCIATION OF GARAGES <span className="text-[#e6b94f]">(GNAG)</span>
                </h1>
                <p className="text-xs text-emerald-200/90 font-medium">
                  Official Membership Registration Portal · Zone 5 Ashanti
                </p>
                <p className="mt-1 text-[11px] text-emerald-100/70">
                  National HQ: Suame Magazine, Kumasi · Annex: East-Legon, Accra
                </p>
              </div>
            </div>
            <div className="text-right hidden md:block text-[11px] text-emerald-100/80 leading-relaxed border-l border-white/10 pl-5">
              <p>Email: garagesassociation@yahoo.com</p>
              <p>Tel: +233 (0) 55 410 4423 / 024 314 1414</p>
              <p>Bank: GCB Bank (Accra North Branch)</p>
            </div>
          </div>
        </div>

        {/* Stepper Navigation */}
        <div className="bg-slate-50 border-b border-line px-4 py-3 sm:px-6 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[580px]">
            {steps.map((s, idx) => {
              const Icon = s.icon;
              const isActive = currentStep === s.num;
              const isPassed = currentStep > s.num;
              return (
                <div key={s.num} className="flex items-center flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (s.num < currentStep) setCurrentStep(s.num);
                    }}
                    className={`flex items-center gap-2 group text-left ${
                      s.num < currentStep ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition ${
                        isPassed
                          ? "bg-brand text-white"
                          : isActive
                          ? "bg-[#10251d] text-white ring-4 ring-emerald-500/20"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {isPassed ? <Check size={14} /> : s.num}
                    </span>
                    <span className="hidden sm:block">
                      <span
                        className={`block text-[11px] font-semibold leading-tight ${
                          isActive
                            ? "text-[#10251d]"
                            : isPassed
                            ? "text-brand"
                            : "text-slate-400"
                        }`}
                      >
                        {s.label}
                      </span>
                    </span>
                  </button>
                  {idx < steps.length - 1 && (
                    <div
                      className={`mx-2 h-0.5 flex-1 transition ${
                        currentStep > s.num ? "bg-brand" : "bg-slate-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8">
          {/* STEP 1: PERSONAL INFORMATION */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <User size={18} className="text-brand" />
                  Section 1: Personal Information
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Provide your primary identification and residential contact details.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Full Name" hint="(Legal name as on Ghana Card)">
                  <input
                    type="text"
                    required
                    value={formData.applicant}
                    onChange={(e) => updateField("applicant", e.target.value)}
                    placeholder="e.g. Master Yaw Darko"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Telephone Number" hint="(WhatsApp / Primary)">
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="+233 24 000 0000"
                    className={inputClass}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Email Address">
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="member@gmail.com"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Nationality">
                  <select
                    value={formData.nationality}
                    onChange={(e) => updateField("nationality", e.target.value)}
                    className={inputClass}
                  >
                    <option>Ghanaian</option>
                    <option>Nigerian</option>
                    <option>Togolese</option>
                    <option>Ivorian</option>
                    <option>Burkinabe</option>
                    <option>Other</option>
                  </select>
                </FormField>

                <FormField label="Region (Ghana)">
                  <select
                    value={formData.region}
                    onChange={(e) => updateField("region", e.target.value)}
                    className={inputClass}
                  >
                    {GHANA_REGIONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="GNAG Zone">
                  <input
                    type="text"
                    value={formData.zone}
                    onChange={(e) => updateField("zone", e.target.value)}
                    placeholder="e.g. Zone 5 (Suame Magazine)"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Home Town" hint="(Ancestral origin)">
                  <input
                    type="text"
                    required
                    value={formData.homeTown}
                    onChange={(e) => updateField("homeTown", e.target.value)}
                    placeholder="e.g. Mampong Ashanti"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="District / Municipality">
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => updateField("district", e.target.value)}
                    placeholder="e.g. Suame Municipal"
                    className={inputClass}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Marital Status
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {["Single", "Married", "Divorced", "Widowed"].map((status) => (
                      <label
                        key={status}
                        className={`flex cursor-pointer items-center justify-center rounded-xl border p-2.5 text-xs font-semibold transition ${
                          formData.maritalStatus === status
                            ? "border-brand bg-brand-soft text-brand ring-1 ring-brand"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="maritalStatus"
                          value={status}
                          checked={formData.maritalStatus === status}
                          onChange={(e) => updateField("maritalStatus", e.target.value)}
                          className="sr-only"
                        />
                        {status}
                      </label>
                    ))}
                  </div>
                </div>

                <FormField label="Number of Dependents">
                  <input
                    type="number"
                    min="0"
                    value={formData.dependentsCount}
                    onChange={(e) => updateField("dependentsCount", Number(e.target.value))}
                    className={inputClass}
                  />
                </FormField>
              </div>

              <FormField label="Residential Address">
                <textarea
                  rows="2"
                  value={formData.residentialAddress}
                  onChange={(e) => updateField("residentialAddress", e.target.value)}
                  placeholder="e.g. Hse No. 12, Block C, Breman, Kumasi"
                  className={`${inputClass} h-auto py-2.5`}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Digital Address" hint="(GhanaPost GPS)">
                  <input
                    type="text"
                    value={formData.digitalAddress}
                    onChange={(e) => updateField("digitalAddress", e.target.value.toUpperCase())}
                    placeholder="e.g. AK-039-4452"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Nearest Landmark">
                  <input
                    type="text"
                    value={formData.nearestLandmark}
                    onChange={(e) => updateField("nearestLandmark", e.target.value)}
                    placeholder="e.g. Near Magazine Shell Petrol Station"
                    className={inputClass}
                  />
                </FormField>
              </div>
            </div>
          )}

          {/* STEP 2: IDENTIFICATION DOCUMENTS */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <IdCard size={18} className="text-brand" />
                  Section 2: Identification Documents
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Tick each document you possess and input the corresponding serial or PIN number.
                </p>
              </div>

              <div className="space-y-4">
                {/* Ghana Card */}
                <div className="rounded-xl border border-slate-200 p-4 bg-white transition">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasGhanaCard}
                      onChange={(e) => updateField("hasGhanaCard", e.target.checked)}
                      className="h-4 w-4 rounded text-brand focus:ring-brand"
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      Ghana Card (National Identification Authority)
                    </span>
                  </label>
                  {formData.hasGhanaCard && (
                    <div className="mt-3 pl-7">
                      <FormField label="Ghana Card PIN" hint="(e.g. GHA-123456789-0)">
                        <input
                          type="text"
                          value={formData.ghanaCardNo}
                          onChange={(e) => updateField("ghanaCardNo", e.target.value.toUpperCase())}
                          placeholder="GHA-000000000-0"
                          className={inputClass}
                        />
                      </FormField>
                    </div>
                  )}
                </div>

                {/* Voter's ID */}
                <div className="rounded-xl border border-slate-200 p-4 bg-white transition">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasVoterID}
                      onChange={(e) => updateField("hasVoterID", e.target.checked)}
                      className="h-4 w-4 rounded text-brand focus:ring-brand"
                    />
                    <span className="text-sm font-semibold text-slate-800">Voter's ID Card</span>
                  </label>
                  {formData.hasVoterID && (
                    <div className="mt-3 pl-7">
                      <FormField label="Voter's ID Number">
                        <input
                          type="text"
                          value={formData.voterIdNo}
                          onChange={(e) => updateField("voterIdNo", e.target.value)}
                          placeholder="e.g. 1234567890"
                          className={inputClass}
                        />
                      </FormField>
                    </div>
                  )}
                </div>

                {/* Passport */}
                <div className="rounded-xl border border-slate-200 p-4 bg-white transition">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasPassport}
                      onChange={(e) => updateField("hasPassport", e.target.checked)}
                      className="h-4 w-4 rounded text-brand focus:ring-brand"
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      National Passport (Republic of Ghana)
                    </span>
                  </label>
                  {formData.hasPassport && (
                    <div className="mt-3 pl-7">
                      <FormField label="Passport Number">
                        <input
                          type="text"
                          value={formData.passportNo}
                          onChange={(e) => updateField("passportNo", e.target.value.toUpperCase())}
                          placeholder="e.g. G0000000"
                          className={inputClass}
                        />
                      </FormField>
                    </div>
                  )}
                </div>

                {/* Driver's License */}
                <div className="rounded-xl border border-slate-200 p-4 bg-white transition">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasDriverLicense}
                      onChange={(e) => updateField("hasDriverLicense", e.target.checked)}
                      className="h-4 w-4 rounded text-brand focus:ring-brand"
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      Driver's License (DVLA)
                    </span>
                  </label>
                  {formData.hasDriverLicense && (
                    <div className="mt-3 pl-7">
                      <FormField label="Driver's License Number">
                        <input
                          type="text"
                          value={formData.driverLicenseNo}
                          onChange={(e) => updateField("driverLicenseNo", e.target.value.toUpperCase())}
                          placeholder="e.g. DL-00000000"
                          className={inputClass}
                        />
                      </FormField>
                    </div>
                  )}
                </div>

                {/* NHIA Card */}
                <div className="rounded-xl border border-slate-200 p-4 bg-white transition">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasNHIA}
                      onChange={(e) => updateField("hasNHIA", e.target.checked)}
                      className="h-4 w-4 rounded text-brand focus:ring-brand"
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      National Health Insurance (NHIS) Card
                    </span>
                  </label>
                  {formData.hasNHIA && (
                    <div className="mt-3 pl-7">
                      <FormField label="NHIA Membership ID Number">
                        <input
                          type="text"
                          value={formData.nhiaNo}
                          onChange={(e) => updateField("nhiaNo", e.target.value)}
                          placeholder="e.g. 12345678"
                          className={inputClass}
                        />
                      </FormField>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: NEXT OF KIN & TWO ADDITIONAL CONTACTS */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Users size={18} className="text-brand" />
                  Section 3: Next of Kin &amp; Two Other Contacts
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Provide your designated Next of Kin and two other people (with their photographs and Ghana Card numbers).
                </p>
              </div>

              {/* Next of Kin */}
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-4">
                <p className="text-xs font-semibold text-emerald-950 flex items-center gap-1.5">
                  <Shield size={14} className="text-brand" />
                  1. Designated Next of Kin
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField label="Next of Kin Full Name" hint="(Required)">
                    <input
                      type="text"
                      required
                      value={formData.kinName}
                      onChange={(e) => updateField("kinName", e.target.value)}
                      placeholder="e.g. Abena Darko"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Relationship" hint="(Required)">
                    <input
                      type="text"
                      required
                      value={formData.kinRelationship}
                      onChange={(e) => updateField("kinRelationship", e.target.value)}
                      placeholder="e.g. Spouse / Sister"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Next of Kin Telephone" hint="(Required)">
                    <input
                      type="tel"
                      required
                      value={formData.kinPhone}
                      onChange={(e) => updateField("kinPhone", e.target.value)}
                      placeholder="+233 24 998 8776"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Ghana Card Number" hint="(e.g. GHA-123456789-0)">
                    <input
                      type="text"
                      value={formData.nextOfKinGhanaCardNo}
                      onChange={(e) => updateField("nextOfKinGhanaCardNo", e.target.value.toUpperCase())}
                      placeholder="GHA-000000000-0"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-emerald-200/60 bg-white p-3">
                  {formData.nextOfKinPhoto ? (
                    <img
                      src={formData.nextOfKinPhoto}
                      alt="Next of Kin"
                      className="h-16 w-16 rounded-xl object-cover border border-emerald-300 shadow-sm"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400">
                      <Camera size={20} />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-700 mb-1">Next of Kin Photograph</p>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm cursor-pointer hover:bg-slate-50 hover:text-brand transition">
                        <Upload size={13} /> Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, "nextOfKinPhoto")}
                          className="hidden"
                        />
                      </label>
                      {formData.nextOfKinPhoto && (
                        <button
                          type="button"
                          onClick={() => updateField("nextOfKinPhoto", "")}
                          className="text-[11px] text-rose-600 hover:text-rose-700 font-medium"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Other Person 1 */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <p className="text-xs font-semibold text-slate-800">2. Other Person / Contact 1</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField label="Full Name" hint="(Required)">
                    <input
                      type="text"
                      required
                      value={formData.ref1Name}
                      onChange={(e) => updateField("ref1Name", e.target.value)}
                      placeholder="e.g. Kofi Boateng"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Relationship">
                    <input
                      type="text"
                      value={formData.ref1Relationship}
                      onChange={(e) => updateField("ref1Relationship", e.target.value)}
                      placeholder="e.g. Brother / Colleague"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Telephone Number" hint="(Required)">
                    <input
                      type="tel"
                      required
                      value={formData.ref1Phone}
                      onChange={(e) => updateField("ref1Phone", e.target.value)}
                      placeholder="+233 24 000 0000"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Ghana Card Number" hint="(e.g. GHA-123456789-0)">
                    <input
                      type="text"
                      value={formData.ref1GhanaCardNo}
                      onChange={(e) => updateField("ref1GhanaCardNo", e.target.value.toUpperCase())}
                      placeholder="GHA-000000000-0"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  {formData.ref1Photo ? (
                    <img
                      src={formData.ref1Photo}
                      alt="Contact 1"
                      className="h-16 w-16 rounded-xl object-cover border border-slate-300 shadow-sm"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-400">
                      <Camera size={20} />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-700 mb-1">Contact 1 Photograph</p>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm cursor-pointer hover:bg-slate-50 hover:text-brand transition">
                        <Upload size={13} /> Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, "ref1Photo")}
                          className="hidden"
                        />
                      </label>
                      {formData.ref1Photo && (
                        <button
                          type="button"
                          onClick={() => updateField("ref1Photo", "")}
                          className="text-[11px] text-rose-600 hover:text-rose-700 font-medium"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Other Person 2 */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <p className="text-xs font-semibold text-slate-800">3. Other Person / Contact 2</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField label="Full Name" hint="(Required)">
                    <input
                      type="text"
                      required
                      value={formData.ref2Name}
                      onChange={(e) => updateField("ref2Name", e.target.value)}
                      placeholder="e.g. Ama Serwaa"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Relationship">
                    <input
                      type="text"
                      value={formData.ref2Relationship}
                      onChange={(e) => updateField("ref2Relationship", e.target.value)}
                      placeholder="e.g. Sister / Guarantor"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Telephone Number" hint="(Required)">
                    <input
                      type="tel"
                      required
                      value={formData.ref2Phone}
                      onChange={(e) => updateField("ref2Phone", e.target.value)}
                      placeholder="+233 20 000 0000"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Ghana Card Number" hint="(e.g. GHA-123456789-0)">
                    <input
                      type="text"
                      value={formData.ref2GhanaCardNo}
                      onChange={(e) => updateField("ref2GhanaCardNo", e.target.value.toUpperCase())}
                      placeholder="GHA-000000000-0"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  {formData.ref2Photo ? (
                    <img
                      src={formData.ref2Photo}
                      alt="Contact 2"
                      className="h-16 w-16 rounded-xl object-cover border border-slate-300 shadow-sm"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-400">
                      <Camera size={20} />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-700 mb-1">Contact 2 Photograph</p>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm cursor-pointer hover:bg-slate-50 hover:text-brand transition">
                        <Upload size={13} /> Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, "ref2Photo")}
                          className="hidden"
                        />
                      </label>
                      {formData.ref2Photo && (
                        <button
                          type="button"
                          onClick={() => updateField("ref2Photo", "")}
                          className="text-[11px] text-rose-600 hover:text-rose-700 font-medium"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: MEMBERSHIP INFORMATION */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Briefcase size={18} className="text-brand" />
                  Section 4: Membership & Trade Information
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Specify trade specialization, company details, workshop assignment and executive roles.
                </p>
              </div>

              {/* Membership Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Membership Category
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {["Master", "Apprentice", "Associate Member"].map((cat) => (
                    <label
                      key={cat}
                      className={`flex cursor-pointer items-center justify-center rounded-xl border p-3.5 text-xs font-bold transition ${
                        formData.membershipCategory === cat
                          ? "border-brand bg-brand text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="membershipCategory"
                        value={cat}
                        checked={formData.membershipCategory === cat}
                        onChange={(e) => updateField("membershipCategory", e.target.value)}
                        className="sr-only"
                      />
                      {cat}
                    </label>
                  ))}
                </div>
              </div>

              {/* Executive Status */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Are you an Executive Member of GNAG?
                    </p>
                    <p className="text-xs text-slate-500">
                      National, Regional or Zonal association office holder
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateField("isExecutive", true)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        formData.isExecutive
                          ? "bg-brand text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => updateField("isExecutive", false)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        !formData.isExecutive
                          ? "bg-slate-800 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                {formData.isExecutive && (
                  <div className="mt-4 border-t border-slate-100 pt-3 grid gap-3 sm:grid-cols-3">
                    <FormField label="National Position">
                      <input
                        type="text"
                        value={formData.executiveNationalPosition}
                        onChange={(e) => updateField("executiveNationalPosition", e.target.value)}
                        placeholder="e.g. National Treasurer"
                        className={inputClass}
                      />
                    </FormField>
                    <FormField label="Regional Position">
                      <input
                        type="text"
                        value={formData.executiveRegionalPosition}
                        onChange={(e) => updateField("executiveRegionalPosition", e.target.value)}
                        placeholder="e.g. Regional Chairman"
                        className={inputClass}
                      />
                    </FormField>
                    <FormField label="Zonal Position">
                      <input
                        type="text"
                        value={formData.executiveZonalPosition}
                        onChange={(e) => updateField("executiveZonalPosition", e.target.value)}
                        placeholder="e.g. Zonal Secretary (Zone 5)"
                        className={inputClass}
                      />
                    </FormField>
                  </div>
                )}
              </div>

              {/* Trade and Company info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Type of Trade" hint="(Specialization)">
                  <select
                    value={formData.tradeType}
                    onChange={(e) => {
                      updateField("tradeType", e.target.value);
                      updateField("specialization", e.target.value);
                    }}
                    className={inputClass}
                  >
                    {TRADES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Name of Shop / Company Name" hint="(Required)">
                  <input
                    type="text"
                    required
                    value={formData.shopName}
                    onChange={(e) => updateField("shopName", e.target.value)}
                    placeholder="e.g. Adom Auto Care Works Ltd."
                    className={inputClass}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Shop Physical Location">
                  <input
                    type="text"
                    value={formData.shopLocation}
                    onChange={(e) => updateField("shopLocation", e.target.value)}
                    placeholder="e.g. Zone 5 Suame Magazine, Kumasi"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Assigned Workshop (Association directory)">
                  <select
                    value={formData.workshopId}
                    onChange={(e) => updateField("workshopId", e.target.value)}
                    className={inputClass}
                  >
                    <option value="">No existing workshop linked</option>
                    {workshops.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.location})
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="How long have you been a member of GNAG?">
                  <input
                    type="text"
                    value={formData.membershipDuration}
                    onChange={(e) => updateField("membershipDuration", e.target.value)}
                    placeholder="e.g. 5 Years or New Member"
                    className={inputClass}
                  />
                </FormField>

                {(formData.membershipCategory === "Apprentice" || formData.membershipCategory === "Associate Member") && (
                  <FormField label="Level of Education">
                    <select
                      value={formData.educationLevel}
                      onChange={(e) => updateField("educationLevel", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select level of education…</option>
                      {EDUCATION_LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </FormField>
                )}

                {formData.membershipCategory !== "Apprentice" && (
                  <FormField label="Number of Workers / Apprentices">
                    <input
                      type="number"
                      min="0"
                      value={formData.workersCount}
                      onChange={(e) => updateField("workersCount", Number(e.target.value))}
                      className={inputClass}
                    />
                  </FormField>
                )}
              </div>
            </div>
          )}

          {/* STEP 5: DOCUMENTS, PHOTOS & DECLARATION */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <PenTool size={18} className="text-brand" />
                  Section 5: Passport Photos, Digital Signature & Declaration
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Upload portrait photos, sign digitally on screen, and confirm the declaration.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Applicant Passport Photo */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-800 mb-2">
                    Applicant Passport Photograph
                  </p>
                  <div className="flex items-center gap-4">
                    {formData.photo ? (
                      <img
                        src={formData.photo}
                        alt="Applicant"
                        className="h-24 w-24 rounded-2xl object-cover border-2 border-brand/30 shadow-sm"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400">
                        <Camera size={26} />
                      </div>
                    )}
                    <div className="flex-1">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm cursor-pointer hover:bg-slate-50 hover:text-brand transition">
                        <Upload size={13} /> Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, "photo")}
                          className="hidden"
                        />
                      </label>
                      {formData.photo && (
                        <button
                          type="button"
                          onClick={() => updateField("photo", "")}
                          className="block mt-2 text-[11px] text-rose-600 hover:text-rose-700 font-medium"
                        >
                          Remove photo
                        </button>
                      )}
                      <p className="mt-1 text-[11px] text-slate-400 leading-tight">
                        Clear face portrait · PNG, JPG or WebP
                      </p>
                    </div>
                  </div>
                </div>

                {/* Next of Kin Photo */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-800 mb-2">
                    Next of Kin Photograph
                  </p>
                  <div className="flex items-center gap-4">
                    {formData.nextOfKinPhoto ? (
                      <img
                        src={formData.nextOfKinPhoto}
                        alt="Next of Kin"
                        className="h-24 w-24 rounded-2xl object-cover border-2 border-emerald-500/30 shadow-sm"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400">
                        <Camera size={26} />
                      </div>
                    )}
                    <div className="flex-1">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm cursor-pointer hover:bg-slate-50 hover:text-brand transition">
                        <Upload size={13} /> Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, "nextOfKinPhoto")}
                          className="hidden"
                        />
                      </label>
                      {formData.nextOfKinPhoto && (
                        <button
                          type="button"
                          onClick={() => updateField("nextOfKinPhoto", "")}
                          className="block mt-2 text-[11px] text-rose-600 hover:text-rose-700 font-medium"
                        >
                          Remove photo
                        </button>
                      )}
                      <p className="mt-1 text-[11px] text-slate-400 leading-tight">
                        Passport photograph of beneficiary / next of kin
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Digital Signature Pad */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Member's Digital Signature or Thumbprint
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Sign using your finger, mouse, stylus or upload an image of your signature.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 cursor-pointer hover:bg-slate-100">
                      <Upload size={12} /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleSignatureUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <RotateCcw size={12} /> Clear
                    </button>
                  </div>
                </div>

                <div className="relative border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50 overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    width={580}
                    height={140}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-[140px] cursor-crosshair touch-none"
                  />
                  {!formData.signature && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                      Draw signature here
                    </div>
                  )}
                </div>
              </div>

              {/* Legal Declaration */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  Official Association Declaration
                </p>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={formData.declarationAccepted}
                    onChange={(e) => updateField("declarationAccepted", e.target.checked)}
                    className="mt-1 h-4 w-4 rounded text-brand focus:ring-brand"
                  />
                  <span className="text-xs font-medium text-amber-950 leading-relaxed">
                    “I certify that the information provided are true and can be relied on by the Ghana National Association of Garages (GNAG) at any point in time.”
                  </span>
                </label>
                <div className="flex items-center justify-between text-xs text-amber-800 pt-2 border-t border-amber-200/50">
                  <span>Declaration Date: {formData.declarationDate}</span>
                  <span>Zone: {formData.zone}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW & SUBMIT */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <FileCheck2 size={18} className="text-brand" />
                  Section 6: Review & Final Submission
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Verify your registration details before transmitting to the Ghana National Association of Garages Zone 5 Secretariat.
                </p>
              </div>

              {/* Photos & Identification Card */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <User size={13} className="text-brand" /> Applicant Portrait
                  </p>
                  <div className="flex items-center gap-4">
                    {formData.photo ? (
                      <img
                        src={formData.photo}
                        alt="Applicant"
                        className="h-20 w-20 rounded-2xl object-cover border-2 border-brand/20 shadow-sm"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <ImageIcon size={26} />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-ink text-sm">{formData.applicant}</h3>
                      <p className="text-xs text-slate-500">{formData.phone}</p>
                      <p className="text-xs text-slate-500">{formData.email}</p>
                      <Badge tone="green">{formData.membershipCategory}</Badge>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <Users size={13} className="text-emerald-700" /> Next of Kin Portrait
                  </p>
                  <div className="flex items-center gap-4">
                    {formData.nextOfKinPhoto ? (
                      <img
                        src={formData.nextOfKinPhoto}
                        alt="Next of Kin"
                        className="h-20 w-20 rounded-2xl object-cover border-2 border-emerald-500/20 shadow-sm"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <ImageIcon size={26} />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-ink text-sm">{formData.kinName}</h3>
                      <p className="text-xs text-slate-500">{formData.kinRelationship}</p>
                      <p className="text-xs text-slate-500">{formData.kinPhone}</p>
                      {formData.nextOfKinGhanaCardNo && (
                        <p className="text-[11px] font-mono text-slate-600 mt-0.5">
                          Ghana Card: {formData.nextOfKinGhanaCardNo}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional 2 Contacts Summary */}
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { title: "Other Person / Contact 1", name: formData.ref1Name, rel: formData.ref1Relationship, phone: formData.ref1Phone, card: formData.ref1GhanaCardNo, photo: formData.ref1Photo },
                  { title: "Other Person / Contact 2", name: formData.ref2Name, rel: formData.ref2Relationship, phone: formData.ref2Phone, card: formData.ref2GhanaCardNo, photo: formData.ref2Photo },
                ].map((person) => (
                  <div key={person.title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                      <Users size={13} className="text-slate-600" /> {person.title}
                    </p>
                    <div className="flex items-center gap-4">
                      {person.photo ? (
                        <img
                          src={person.photo}
                          alt={person.name || person.title}
                          className="h-16 w-16 rounded-2xl object-cover border border-slate-200 shadow-sm"
                        />
                      ) : (
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                          <ImageIcon size={22} />
                        </div>
                      )}
                      <div>
                        <h3 className="font-semibold text-ink text-sm">{person.name || "—"}</h3>
                        {person.rel && <p className="text-xs text-slate-500">{person.rel}</p>}
                        <p className="text-xs text-slate-500">{person.phone || "—"}</p>
                        <p className="text-[11px] font-mono text-slate-600 mt-0.5">
                          Ghana Card: {person.card || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Comprehensive Summary Table */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden text-xs">
                <div className="bg-slate-50 px-4 py-2.5 font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                  Application Summary Sheet
                </div>
                <div className="divide-y divide-slate-100 p-4 space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div><span className="text-slate-400">Hometown:</span> <strong>{formData.homeTown}</strong></div>
                    <div><span className="text-slate-400">District:</span> <strong>{formData.district}</strong></div>
                    <div><span className="text-slate-400">Region:</span> <strong>{formData.region}</strong></div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                    <div><span className="text-slate-400">Digital Address:</span> <strong>{formData.digitalAddress || "—"}</strong></div>
                    <div><span className="text-slate-400">Marital Status:</span> <strong>{formData.maritalStatus}</strong></div>
                    <div><span className="text-slate-400">Dependents:</span> <strong>{formData.dependentsCount}</strong></div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                    <div><span className="text-slate-400">Company / Shop:</span> <strong>{formData.shopName}</strong></div>
                    <div><span className="text-slate-400">Trade:</span> <strong>{formData.tradeType}</strong></div>
                    {formData.membershipCategory === "Apprentice" ? (
                      <div><span className="text-slate-400">Level of Education:</span> <strong>{formData.educationLevel || "—"}</strong></div>
                    ) : (
                      <div><span className="text-slate-400">Workers/Apprentices:</span> <strong>{formData.workersCount}</strong></div>
                    )}
                  </div>
                  {formData.membershipCategory === "Associate Member" && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                      <div><span className="text-slate-400">Level of Education:</span> <strong>{formData.educationLevel || "—"}</strong></div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                    <div><span className="text-slate-400">Ghana Card:</span> <strong>{formData.ghanaCardNo || "—"}</strong></div>
                    <div><span className="text-slate-400">Voter ID:</span> <strong>{formData.voterIdNo || "—"}</strong></div>
                    <div><span className="text-slate-400">Passport:</span> <strong>{formData.passportNo || "—"}</strong></div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                    <div><span className="text-slate-400">Executive Member:</span> <strong>{formData.isExecutive ? "Yes" : "No"}</strong></div>
                    {formData.isExecutive && (
                      <div className="col-span-2 text-brand font-semibold">
                        {formData.executiveZonalPosition || formData.executiveRegionalPosition || formData.executiveNationalPosition}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Signature review */}
              {formData.signature && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-700 mb-2">Member Signature On File</p>
                  <img
                    src={formData.signature}
                    alt="Signature"
                    className="h-16 object-contain border border-slate-100 rounded-lg p-1 bg-slate-50/50"
                  />
                </div>
              )}
            </div>
          )}

          {/* Stepper Footer Controls */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            {currentStep > 1 ? (
              <Button type="button" variant="secondary" onClick={prevStep}>
                <ArrowLeft size={15} /> Previous Step
              </Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => navigate("/applications")}>
                Cancel
              </Button>
            )}

            {currentStep < 6 ? (
              <Button type="button" onClick={nextStep}>
                Continue to Step {currentStep + 1} <ArrowRight size={15} />
              </Button>
            ) : (
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting Application..." : "Submit Official Membership Registration"}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

