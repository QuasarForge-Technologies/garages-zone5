"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { initialAnnouncements, initialApplications, initialBills, initialEvents, initialMembers, initialPaymentPlans, initialPayments, initialPlots, initialRequests, initialZoneExecutives, workshops } from "@/lib/mock-data";
import { PortalContext, type PortalState } from "@/hooks/use-portal";
import type { ActivityEvent, Announcement, AssociationEvent, Bill, DemoRole, GalleryImage, Member, MembershipApplication, MemberDocument, MemberRequest, Payment, PaymentPlan, Plot, ToastMessage, Workshop, ZoneExecutive } from "@/types";

interface PersistedData {
  members: Member[];
  applications: MembershipApplication[];
  plots: Plot[];
  bills: Bill[];
  payments: Payment[];
  requests: MemberRequest[];
  workshops: Workshop[];
  documents: MemberDocument[];
  activity: ActivityEvent[];
  announcements: Announcement[];
  paymentPlans: PaymentPlan[];
  events: AssociationEvent[];
  interestedEventIds: string[];
  zoneExecutives: ZoneExecutive[];
  galleryImages: GalleryImage[];
}

const STORAGE_KEY = "mechanicstext-demo-v1";

const initialDocuments: MemberDocument[] = [
  { id: "DOC-001", memberId: "m-1", name: "Membership certificate.pdf", category: "Membership", uploadedAt: "12 Feb 2023", size: 251000 },
  { id: "DOC-002", memberId: "m-1", name: "Land allocation agreement.pdf", category: "Land", uploadedAt: "12 Jun 2024", size: 1250000 },
  { id: "DOC-003", name: "Association bylaws.pdf", category: "Governance", uploadedAt: "01 Jan 2024", size: 860000 },
  { id: "DOC-004", name: "Treasurer report — Q3.pdf", category: "Finance", uploadedAt: "05 Oct 2024", size: 420000 },
];
const initialActivity: ActivityEvent[] = [
  { id: "ACT-001", label: "Plot allocated", description: "KAS-014 assigned to Kofi Mensah", date: "12 Jun 2024" },
  { id: "ACT-002", label: "Payment recorded", description: "GH₵ 250.00 membership dues", date: "18 Oct 2024" },
  { id: "ACT-003", label: "Application approved", description: "Kwesi Appiah — Koforidua chapter", date: "15 Oct 2024" },
];

export function PortalProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<DemoRole>("admin");
  const [members, setMembers] = useState(initialMembers);
  const [applications, setApplications] = useState(initialApplications);
  const [plots, setPlots] = useState(initialPlots);
  const [bills, setBills] = useState(initialBills);
  const [payments, setPayments] = useState(initialPayments);
  const [requests, setRequests] = useState(initialRequests);
  const [managedWorkshops, setManagedWorkshops] = useState(workshops);
  const [documents, setDocuments] = useState(initialDocuments);
  const [activity, setActivity] = useState(initialActivity);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [paymentPlans, setPaymentPlans] = useState(initialPaymentPlans);
  const [events, setEvents] = useState(initialEvents);
  const [interestedEventIds, setInterestedEventIds] = useState<string[]>([]);
  const [zoneExecutives, setZoneExecutives] = useState(initialZoneExecutives);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const notify = useCallback((title: string, description?: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, title, description }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4200);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved) as Partial<PersistedData>;
        if (Array.isArray(data.members)) setMembers(data.members);
        if (Array.isArray(data.applications)) setApplications(data.applications);
        if (Array.isArray(data.plots)) setPlots(data.plots);
        if (Array.isArray(data.bills)) setBills(data.bills);
        if (Array.isArray(data.payments)) setPayments(data.payments);
        if (Array.isArray(data.requests)) setRequests(data.requests);
        if (Array.isArray(data.workshops)) setManagedWorkshops(data.workshops);
        if (Array.isArray(data.documents)) setDocuments(data.documents);
        if (Array.isArray(data.activity)) setActivity(data.activity);
        if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
        if (Array.isArray(data.paymentPlans)) setPaymentPlans(data.paymentPlans);
        if (Array.isArray(data.events)) setEvents(data.events);
        if (Array.isArray(data.interestedEventIds)) setInterestedEventIds(data.interestedEventIds);
        if (Array.isArray(data.zoneExecutives)) setZoneExecutives(data.zoneExecutives);
        if (Array.isArray(data.galleryImages)) setGalleryImages(data.galleryImages);
      }
    } catch (error) {
      console.error("Could not restore the MechanicsText demo state.", error);
      notify("Saved browser data could not be restored", "The workspace has loaded its starting state. Existing browser data was not changed.");
    }
    setHydrated(true);
  }, [notify]);

  useEffect(() => {
    if (!hydrated) return;
    const data: PersistedData = { members, applications, plots, bills, payments, requests, workshops: managedWorkshops, documents, activity, announcements, paymentPlans, events, interestedEventIds, zoneExecutives, galleryImages };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Could not persist the MechanicsText demo state.", error);
      notify("Browser storage is full or unavailable", "This change may not remain after you reload. Remove local files or clear browser storage before continuing.");
    }
  }, [applications, bills, hydrated, members, payments, plots, requests, managedWorkshops, documents, activity, announcements, paymentPlans, events, interestedEventIds, zoneExecutives, galleryImages, notify]);

  const recordActivity = useCallback((label: string, description: string) => {
    setActivity((current) => [{
      id: `ACT-${Date.now()}`,
      label,
      description,
      date: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
    }, ...current].slice(0, 30));
  }, []);

  const addMember = useCallback((name: string, workshop: string, phone: string, email: string) => {
    const selectedWorkshop = managedWorkshops.find((item) => item.name === workshop) ?? managedWorkshops[0];
    const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
    setMembers((current) => [{
      id: `m-${Date.now()}`,
      name,
      initials,
      memberNo: `GMA-${new Date().getFullYear()}-${String(current.length + 1).padStart(3, "0")}`,
      workshopId: selectedWorkshop.id,
      workshop: selectedWorkshop.name,
      chapter: selectedWorkshop.location.split(",").at(-1)?.trim() ?? "Kumasi",
      phone,
      email,
      joined: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      status: "Active",
      nextOfKin: { name: "Not provided", relationship: "—", phone: "—" },
      balance: 0,
    }, ...current]);
    recordActivity("Member added", `${name} joined ${selectedWorkshop.name}`);
    notify("Member added", `${name} is now in the local demo roster.`);
  }, [managedWorkshops, notify, recordActivity]);

  const updateMember = useCallback((memberId: string, updates: Partial<Member>) => {
    const member = members.find((item) => item.id === memberId);
    setMembers((current) => current.map((item) => item.id === memberId ? { ...item, ...updates } : item));
    recordActivity("Member record updated", member?.name ?? memberId);
    notify("Member record updated", "Changes have been saved.");
  }, [members, notify, recordActivity]);

  const addApplication = useCallback((application: Omit<MembershipApplication, "id" | "submitted" | "status">) => {
    const entry: MembershipApplication = {
      ...application,
      id: `APP-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      submitted: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      status: "Pending review",
    };
    setApplications((current) => [entry, ...current]);
    recordActivity("Application submitted", `${application.applicant} · ${application.workshop}`);
    notify("Application received", "It has been added to the membership review queue.");
  }, [notify, recordActivity]);

  const addWorkshop = useCallback((workshop: Omit<Workshop, "id" | "members">) => {
    const entry = { ...workshop, id: `w-${Date.now()}`, members: 0 };
    setManagedWorkshops((current) => [entry, ...current]);
    recordActivity("Workshop registered", entry.name);
    notify("Workshop added", `${entry.name} is now in the workshop directory.`);
  }, [notify, recordActivity]);

  const addDocument = useCallback((document: Omit<MemberDocument, "id" | "uploadedAt">) => {
    const existingSize = documents.reduce((total, item) => total + (item.dataUrl?.length ?? 0), 0);
    if (existingSize + (document.dataUrl?.length ?? 0) > 3_500_000) {
      notify("Browser storage limit reached", "Remove a stored document before adding another file.");
      return false;
    }
    const entry: MemberDocument = {
      ...document,
      id: `DOC-${Date.now()}`,
      uploadedAt: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
    };
    setDocuments((current) => [entry, ...current]);
    recordActivity("Document added", entry.name);
    notify("Document added", "The file is available in this browser workspace.");
    return true;
  }, [documents, notify, recordActivity]);

  const addPlot = useCallback((plot: Omit<Plot, "status" | "memberId" | "allocatedOn">) => {
    if (plots.some((item) => item.id.toLowerCase() === plot.id.toLowerCase())) {
      notify("Plot ID already exists", "Use a unique identifier for this plot.");
      return;
    }
    setPlots((current) => [{ ...plot, status: "Available" }, ...current]);
    recordActivity("Plot added to inventory", `${plot.id} · ${plot.location}`);
    notify("Plot added", `${plot.id} is now available in land inventory.`);
  }, [notify, plots, recordActivity]);

  const addPaymentPlan = useCallback((billId: string, installmentAmount: number, frequency: PaymentPlan["frequency"], nextDue: string) => {
    const bill = bills.find((item) => item.id === billId);
    if (!bill || installmentAmount <= 0 || installmentAmount > bill.amount - bill.paid) {
      notify("Payment plan not created", "Enter an installment amount within the outstanding bill balance.");
      return false;
    }
    setPaymentPlans((current) => [{
      id: `PLAN-${Date.now().toString().slice(-5)}`,
      billId,
      memberId: bill.memberId,
      installmentAmount,
      frequency,
      nextDue,
      status: "Active",
    }, ...current]);
    recordActivity("Payment plan created", `${bill.id} · ${frequency} installments`);
    notify("Payment plan created", "The plan has been saved as a schedule; no payment was processed.");
    return true;
  }, [bills, notify, recordActivity]);

  const updatePaymentPlan = useCallback((id: string, status: PaymentPlan["status"]) => {
    setPaymentPlans((current) => current.map((plan) => plan.id === id ? { ...plan, status } : plan));
    recordActivity("Payment plan updated", `${id} · ${status}`);
    notify("Payment plan updated", `${id} is now ${status.toLowerCase()}.`);
  }, [notify, recordActivity]);

  const addAnnouncement = useCallback((announcement: Omit<Announcement, "id" | "publishedAt">) => {
    const entry: Announcement = {
      ...announcement,
      id: `ANN-${Date.now().toString().slice(-4)}`,
      publishedAt: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
    };
    setAnnouncements((current) => [entry, ...current]);
    recordActivity("Announcement published", entry.title);
    notify("Announcement published", "It is now visible in the member workspace.");
  }, [notify, recordActivity]);

  const addEvent = useCallback((event: Omit<AssociationEvent, "id">) => {
    const entry: AssociationEvent = { ...event, id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}` };
    setEvents((current) => [entry, ...current]);
    recordActivity("Association event added", entry.title);
    notify("Event added", "The event is available on the public events page.");
  }, [notify, recordActivity]);

  const updateEvent = useCallback((id: string, updates: Omit<AssociationEvent, "id">) => {
    setEvents((current) => current.map((event) => event.id === id ? { ...updates, id } : event));
    recordActivity("Association event updated", updates.title);
    notify("Event updated", "Changes are visible on the public events page.");
  }, [notify, recordActivity]);

  const removeEvent = useCallback((id: string) => {
    const event = events.find((item) => item.id === id);
    setEvents((current) => current.filter((item) => item.id !== id));
    setInterestedEventIds((current) => current.filter((eventId) => eventId !== id));
    if (event) recordActivity("Association event removed", event.title);
    notify("Event removed", "It is no longer listed on the public events page.");
  }, [events, notify, recordActivity]);

  const toggleEventInterest = useCallback((id: string) => {
    if (!events.some((event) => event.id === id && event.stage === "Scheduled")) {
      notify("Interest not recorded", "Interest is available for scheduled events only.");
      return;
    }
    const alreadyInterested = interestedEventIds.includes(id);
    setInterestedEventIds((current) => alreadyInterested ? current.filter((eventId) => eventId !== id) : [...current, id]);
    notify(alreadyInterested ? "Interest removed" : "Interest noted", "This browser-only response is not sent to the association.");
  }, [events, interestedEventIds, notify]);

  const addZoneExecutive = useCallback((executive: Omit<ZoneExecutive, "id">) => {
    const entry: ZoneExecutive = { ...executive, id: `EXEC-${Date.now()}-${Math.floor(Math.random() * 1000)}` };
    setZoneExecutives((current) => [...current, entry]);
    recordActivity("Zone executive added", `${entry.position} · ${entry.name}`);
    notify("Executive added", "The roster is updated in this browser.");
  }, [notify, recordActivity]);

  const updateZoneExecutive = useCallback((id: string, updates: Omit<ZoneExecutive, "id">) => {
    setZoneExecutives((current) => current.map((executive) => executive.id === id ? { ...updates, id } : executive));
    recordActivity("Zone executive updated", `${updates.position} · ${updates.name}`);
    notify("Executive updated", "The roster is updated in this browser.");
  }, [notify, recordActivity]);

  const removeZoneExecutive = useCallback((id: string) => {
    const executive = zoneExecutives.find((item) => item.id === id);
    setZoneExecutives((current) => current.filter((item) => item.id !== id));
    if (executive) recordActivity("Zone executive removed", `${executive.position} · ${executive.name}`);
    notify("Executive removed", "The roster is updated in this browser.");
  }, [notify, recordActivity, zoneExecutives]);

  const addGalleryImage = useCallback((image: Omit<GalleryImage, "id">) => {
    const storedLength = galleryImages.reduce((size, item) => size + item.imageDataUrl.length, 0);
    if (storedLength + image.imageDataUrl.length > 1_500_000) {
      notify("Browser gallery storage is full", "Remove an image or choose a smaller image before adding more.");
      return false;
    }
    const entry: GalleryImage = { ...image, id: `IMG-${Date.now()}-${Math.floor(Math.random() * 1000)}` };
    setGalleryImages((current) => [entry, ...current]);
    recordActivity("Gallery image added", entry.title);
    notify("Gallery image added", "This browser-local image is now visible on the website gallery.");
    return true;
  }, [galleryImages, notify, recordActivity]);

  const updateGalleryImage = useCallback((id: string, updates: Omit<GalleryImage, "id" | "imageDataUrl">) => {
    setGalleryImages((current) => current.map((image) => image.id === id ? { ...image, ...updates } : image));
    recordActivity("Gallery details updated", updates.title);
    notify("Gallery details updated", "The public gallery captions are updated in this browser.");
  }, [notify, recordActivity]);

  const removeGalleryImage = useCallback((id: string) => {
    const image = galleryImages.find((item) => item.id === id);
    setGalleryImages((current) => current.filter((item) => item.id !== id));
    if (image) recordActivity("Gallery image removed", image.title);
    notify("Gallery image removed", "It is no longer visible in this browser's gallery.");
  }, [galleryImages, notify, recordActivity]);

  const addBill = useCallback((memberId: string, description: string, amount: number, due: string) => {
    const member = members.find((item) => item.id === memberId);
    if (!member || amount <= 0 || !description.trim()) {
      notify("Bill not created", "Choose a member and provide a description and a positive amount.");
      return;
    }
    const dueDate = new Date(`${due}T23:59:59`);
    const status: Bill["status"] = dueDate < new Date() ? "Overdue" : "Pending";
    setBills((current) => [{
      id: `BL-${Date.now().toString().slice(-6)}`,
      memberId,
      description: description.trim(),
      issued: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      due,
      amount,
      paid: 0,
      status,
    }, ...current]);
    setMembers((current) => current.map((item) => item.id === memberId ? { ...item, balance: item.balance + amount } : item));
    recordActivity("Bill created", `${description.trim()} · ${member.name}`);
    notify("Bill created", `A GH₵ ${amount.toLocaleString()} bill was added for ${member.name}.`);
  }, [members, notify, recordActivity]);

  const reviewApplication = useCallback((id: string, status: MembershipApplication["status"]) => {
    const application = applications.find((item) => item.id === id);
    const existingMember = application ? members.find((member) => member.name === application.applicant) : undefined;
    const newMemberId = status === "Approved" && application && !existingMember ? `m-${Date.now()}` : existingMember?.id;
    setApplications((current) => current.map((item) => item.id === id ? { ...item, status, ...(newMemberId ? { memberId: newMemberId } : {}) } : item));
    if (status === "Approved" && application && !members.some((member) => member.name === application.applicant)) {
      const selectedWorkshop = managedWorkshops.find((item) => item.name === application.workshop) ?? managedWorkshops[0];
      const initials = application.applicant.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
      setMembers((current) => [{
        id: newMemberId ?? `m-${Date.now()}`,
        name: application.applicant,
        initials,
        memberNo: `GMA-${new Date().getFullYear()}-${String(current.length + 1).padStart(3, "0")}`,
        workshopId: selectedWorkshop.id,
        workshop: selectedWorkshop.name,
        chapter: application.chapter || selectedWorkshop.location.split(",").at(-1)?.trim() || "Kumasi",
        phone: application.phone ?? "",
        email: application.email ?? "",
        joined: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
        status: "Active",
        nextOfKin: application.nextOfKin ?? { name: "Not provided", relationship: "—", phone: "—" },
        balance: 0,
      }, ...current]);
    }
    recordActivity("Application reviewed", `${application?.applicant ?? id} · ${status}`);
    notify(`Application ${status.toLowerCase()}`, "The review decision has been saved.");
  }, [applications, managedWorkshops, members, notify, recordActivity]);

  const allocatePlot = useCallback((plotId: string, memberId: string) => {
    const target = plots.find((plot) => plot.id === plotId);
    if (!target || target.status !== "Available" || plots.some((plot) => plot.memberId === memberId && plot.status === "Allocated")) {
      notify("Allocation unavailable", "Choose an available plot and a member without an active allocation.");
      return false;
    }
    setPlots((current) => current.map((plot) => plot.id === plotId ? {
      ...plot,
      status: "Allocated",
      memberId,
      allocatedOn: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
    } : plot));
    recordActivity("Plot allocated", `${plotId} assigned to ${members.find((member) => member.id === memberId)?.name ?? memberId}`);
    notify("Plot allocated", "Allocation recorded for demonstration only; this is not legal ownership.");
    return true;
  }, [members, notify, plots, recordActivity]);

  const recordPayment = useCallback((billId: string, amount: number, method: Payment["method"]) => {
    const bill = bills.find((item) => item.id === billId);
    if (!bill || amount <= 0 || amount > bill.amount - bill.paid) {
      notify("Payment not recorded", "Enter an amount within the outstanding balance.");
      return false;
    }
    const payment: Payment = {
      id: `PAY-${Date.now().toString().slice(-6)}`,
      billId,
      memberId: bill.memberId,
      amount,
      date: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      method,
      verification: "Demo record — not verified",
    };
    setPayments((current) => [payment, ...current]);
    setBills((current) => current.map((item) => {
      if (item.id !== billId) return item;
      const paid = item.paid + amount;
      const status: Bill["status"] = paid >= item.amount ? "Paid" : item.status === "Overdue" ? "Overdue" : "Partially paid";
      return { ...item, paid, status };
    }));
    if (bill.paid + amount >= bill.amount) {
      setPaymentPlans((current) => current.map((plan) => plan.billId === billId && plan.status !== "Completed"
        ? { ...plan, status: "Completed" }
        : plan));
    }
    setMembers((current) => current.map((member) => member.id === bill.memberId ? { ...member, balance: Math.max(0, member.balance - amount) } : member));
    recordActivity("Payment recorded", `${payment.id} · GH₵ ${amount.toLocaleString()}`);
    notify("Demo payment recorded", "No money was processed. The record is not verified.");
    return true;
  }, [bills, notify, recordActivity]);

  const addRequest = useCallback((subject: string, category: string, memberId = "m-1") => {
    const request: MemberRequest = {
      id: `REQ-${String(Date.now()).slice(-3)}`,
      memberId,
      subject,
      category,
      created: new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      status: "Open",
    };
    setRequests((current) => [request, ...current]);
    recordActivity("Request submitted", subject);
    notify("Request submitted", "Your request is visible in this local demo only.");
  }, [notify, recordActivity]);

  const updateRequest = useCallback((id: string) => {
    setRequests((current) => current.map((request) => request.id === id
      ? { ...request, status: request.status === "Open" ? "In review" : request.status === "In review" ? "Resolved" : "Open" }
      : request));
    recordActivity("Request updated", id);
    notify("Request status updated", `${id} moved to its next sample workflow state.`);
  }, [notify, recordActivity]);

  const resetDemo = useCallback(() => {
    setMembers(initialMembers);
    setApplications(initialApplications);
    setPlots(initialPlots);
    setBills(initialBills);
    setPayments(initialPayments);
    setRequests(initialRequests);
    setManagedWorkshops(workshops);
    setDocuments(initialDocuments);
    setActivity(initialActivity);
    setAnnouncements(initialAnnouncements);
    setPaymentPlans(initialPaymentPlans);
    setEvents(initialEvents);
    setInterestedEventIds([]);
    setZoneExecutives(initialZoneExecutives);
    setGalleryImages([]);
    window.localStorage.removeItem(STORAGE_KEY);
    notify("Demo data restored", "The original sample records are back in this browser.");
  }, [notify]);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const value = useMemo<PortalState>(() => ({
    role, setRole, members, applications, plots, bills, payments, requests, workshops: managedWorkshops, documents, activity, announcements, paymentPlans, events, interestedEventIds, zoneExecutives, galleryImages, toasts,
    addMember, updateMember, addApplication, addWorkshop, addDocument, addPlot, addPaymentPlan, updatePaymentPlan, addAnnouncement, addEvent, updateEvent, removeEvent, toggleEventInterest, addZoneExecutive, updateZoneExecutive, removeZoneExecutive, addGalleryImage, updateGalleryImage, removeGalleryImage, addBill, reviewApplication, updateRequest, allocatePlot, recordPayment, addRequest, resetDemo, dismissToast, notify,
  }), [role, members, applications, plots, bills, payments, requests, managedWorkshops, documents, activity, announcements, paymentPlans, events, interestedEventIds, zoneExecutives, galleryImages, toasts, addMember, updateMember, addApplication, addWorkshop, addDocument, addPlot, addPaymentPlan, updatePaymentPlan, addAnnouncement, addEvent, updateEvent, removeEvent, toggleEventInterest, addZoneExecutive, updateZoneExecutive, removeZoneExecutive, addGalleryImage, updateGalleryImage, removeGalleryImage, addBill, reviewApplication, updateRequest, allocatePlot, recordPayment, addRequest, resetDemo, dismissToast, notify]);

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
