import type { Announcement, AssociationEvent, Bill, MembershipApplication, Member, MemberRequest, Payment, PaymentPlan, Plot, Workshop, ZoneExecutive } from "@/types";

export const workshops: Workshop[] = [
  { id: "w-1", name: "Aseda Auto Works", location: "Asokwa, Kumasi", specialization: "Engine diagnostics", members: 48 },
  { id: "w-2", name: "Ahenfie Motors", location: "Ejisu, Ashanti", specialization: "Auto electrical", members: 32 },
  { id: "w-3", name: "Coastal Mechanics Hub", location: "Tema, Greater Accra", specialization: "Bodywork & spray", members: 26 },
  { id: "w-4", name: "Koforidua Precision Garage", location: "New Juaben, Eastern", specialization: "General repairs", members: 19 },
];

export const initialMembers: Member[] = [
  { id: "m-1", name: "Kofi Mensah", initials: "KM", memberNo: "GMA-2023-042", workshopId: "w-1", workshop: "Aseda Auto Works", chapter: "Kumasi", phone: "+233 24 555 0182", email: "kofi.mensah@example.com", joined: "12 Feb 2023", status: "Active", nextOfKin: { name: "Ama Mensah", relationship: "Spouse", phone: "+233 20 110 4268" }, balance: 250 },
  { id: "m-2", name: "Abena Osei", initials: "AO", memberNo: "GMA-2022-018", workshopId: "w-3", workshop: "Coastal Mechanics Hub", chapter: "Tema", phone: "+233 27 440 6291", email: "abena.osei@example.com", joined: "08 Jun 2022", status: "Active", nextOfKin: { name: "Kojo Osei", relationship: "Brother", phone: "+233 55 920 1873" }, balance: 0 },
  { id: "m-3", name: "Yaw Boateng", initials: "YB", memberNo: "GMA-2024-067", workshopId: "w-2", workshop: "Ahenfie Motors", chapter: "Ejisu", phone: "+233 50 812 3074", email: "yaw.boateng@example.com", joined: "17 Jan 2024", status: "Active", nextOfKin: { name: "Akosua Boateng", relationship: "Mother", phone: "+233 24 140 5579" }, balance: 500 },
  { id: "m-4", name: "Akua Mansa", initials: "AM", memberNo: "GMA-2024-081", workshopId: "w-4", workshop: "Koforidua Precision Garage", chapter: "Koforidua", phone: "+233 24 618 7730", email: "akua.mansa@example.com", joined: "04 Mar 2024", status: "Active", nextOfKin: { name: "Nana Mansa", relationship: "Father", phone: "+233 20 782 4409" }, balance: 125 },
  { id: "m-5", name: "Kwame Asante", initials: "KA", memberNo: "GMA-2021-029", workshopId: "w-1", workshop: "Aseda Auto Works", chapter: "Kumasi", phone: "+233 55 073 9286", email: "kwame.asante@example.com", joined: "21 Sep 2021", status: "Active", nextOfKin: { name: "Esi Asante", relationship: "Spouse", phone: "+233 27 105 3369" }, balance: 0 },
];

export const initialApplications: MembershipApplication[] = [
  { id: "APP-2023-042", memberId: "m-1", applicant: "Kofi Mensah", workshop: "Aseda Auto Works", specialization: "Engine diagnostics", submitted: "04 Feb 2023", status: "Approved" },
  { id: "APP-2026-091", applicant: "Nana Owusu", phone: "+233 24 781 2045", email: "nana.owusu@example.com", chapter: "Kumasi", nextOfKin: { name: "Abena Owusu", relationship: "Sister", phone: "+233 55 817 4402" }, workshop: "Aseda Auto Works", specialization: "Engine diagnostics", submitted: "24 Oct 2026", status: "Pending review" },
  { id: "APP-2026-090", applicant: "Adjoa Frimpong", phone: "+233 20 304 7716", email: "adjoa.frimpong@example.com", chapter: "Ejisu", nextOfKin: { name: "Kofi Frimpong", relationship: "Brother", phone: "+233 24 903 1158" }, workshop: "Ahenfie Motors", specialization: "Auto electrical", submitted: "22 Oct 2026", status: "Pending review" },
  { id: "APP-2026-088", applicant: "Daniel Tetteh", phone: "+233 27 160 8492", email: "daniel.tetteh@example.com", chapter: "Tema", nextOfKin: { name: "Esi Tetteh", relationship: "Spouse", phone: "+233 55 608 7132" }, workshop: "Coastal Mechanics Hub", specialization: "Bodywork & spray", submitted: "18 Oct 2026", status: "Correction requested" },
  { id: "APP-2024-085", memberId: "m-5", applicant: "Kwame Asante", phone: "+233 55 073 9286", email: "kwame.asante@example.com", chapter: "Kumasi", nextOfKin: { name: "Esi Asante", relationship: "Spouse", phone: "+233 27 105 3369" }, workshop: "Aseda Auto Works", specialization: "Engine diagnostics", submitted: "15 Oct 2024", status: "Approved" },
];

export const initialPlots: Plot[] = [
  { id: "KAS-014", land: "Kasoa North Estate", location: "Kasoa, Central Region", size: "70 × 100 ft", price: 45000, status: "Allocated", memberId: "m-1", allocatedOn: "12 Jun 2024" },
  { id: "KAS-015", land: "Kasoa North Estate", location: "Kasoa, Central Region", size: "70 × 100 ft", price: 45000, status: "Available" },
  { id: "EJI-006", land: "Ejisu Workshop Lands", location: "Ejisu, Ashanti Region", size: "80 × 100 ft", price: 52000, status: "Owned", memberId: "m-5", allocatedOn: "08 Mar 2023" },
  { id: "TEM-021", land: "Tema Community 25", location: "Tema, Greater Accra", size: "100 × 100 ft", price: 85000, status: "Available" },
  { id: "KAS-016", land: "Kasoa North Estate", location: "Kasoa, Central Region", size: "70 × 100 ft", price: 45000, status: "Available" },
];

export const initialBills: Bill[] = [
  { id: "BL-2026-108", memberId: "m-1", description: "Quarterly membership dues", issued: "01 Oct 2026", due: "31 Oct 2026", amount: 500, paid: 250, status: "Partially paid" },
  { id: "BL-2026-107", memberId: "m-2", description: "Annual membership dues", issued: "01 Oct 2026", due: "31 Oct 2026", amount: 500, paid: 500, status: "Paid" },
  { id: "BL-2026-103", memberId: "m-3", description: "Workshop welfare levy", issued: "12 Sep 2026", due: "12 Oct 2026", amount: 500, paid: 0, status: "Overdue" },
  { id: "BL-2026-099", memberId: "m-4", description: "Quarterly membership dues", issued: "01 Sep 2026", due: "30 Sep 2026", amount: 500, paid: 375, status: "Overdue" },
  { id: "BL-2026-095", memberId: "m-5", description: "Annual membership dues", issued: "01 Sep 2026", due: "30 Sep 2026", amount: 500, paid: 500, status: "Paid" },
];

export const initialPayments: Payment[] = [
  { id: "PAY-8841", billId: "BL-2026-108", memberId: "m-1", amount: 250, date: "18 Oct 2026", method: "Mobile money", verification: "Demo record — not verified" },
  { id: "PAY-8828", billId: "BL-2026-107", memberId: "m-2", amount: 500, date: "12 Oct 2026", method: "Bank transfer", verification: "Demo record — not verified" },
  { id: "PAY-8793", billId: "BL-2026-099", memberId: "m-4", amount: 375, date: "02 Oct 2026", method: "Cash", verification: "Demo record — not verified" },
];

export const initialPaymentPlans: PaymentPlan[] = [
  { id: "PLAN-014", billId: "BL-2026-108", memberId: "m-1", installmentAmount: 125, frequency: "Monthly", nextDue: "2026-11-15", status: "Active" },
];

export const initialAnnouncements: Announcement[] = [
  { id: "ANN-003", title: "Chapter meeting — Kumasi", message: "The monthly chapter meeting will be held at Asokwa Mechanics Centre. Members are encouraged to bring their membership cards.", publishedAt: "18 Oct 2026", audience: "All members" },
  { id: "ANN-002", title: "Land records update", message: "Members with existing allocations can review their plot information in the land and plots section.", publishedAt: "10 Oct 2026", audience: "All members" },
];

export const initialEvents: AssociationEvent[] = [
  {
    id: "EVT-2026-0715",
    title: "GNAG leadership meets Ashanti Regional Minister",
    summary: "Discussions focused on apprenticeship and skills development, technical training, innovation, and modernising Ghana's auto-repair sector.",
    date: "2026-07-15",
    dateContext: "Event date",
    location: "Ashanti Regional Coordinating Council, Kumasi",
    category: "Industry engagement",
    stage: "Reported",
    sourceLabel: "Ghana News Agency",
    sourceUrl: "https://gna.org.gh/2026/07/ashanti-regional-minister-engages-leadership-of-gnag-on-auto-industry-development/",
  },
  {
    id: "EVT-2026-0904",
    title: "Greater Accra Zone 5 mechanics graduate",
    summary: "News coverage reported 14 mechanics graduating through the Greater Accra Association of Garages, Zone 5. The ceremony date and venue were not stated in the accessible source.",
    date: "2026-09-04",
    dateContext: "Coverage published",
    location: "Greater Accra Region · venue not stated",
    category: "Graduation",
    stage: "Reported",
    sourceLabel: "GhanaWeb · publication date",
    sourceUrl: "https://www.ghanaweb.com/GhanaHomePage/business/14-mechanics-graduate-from-Greater-Accra-Association-of-Garages-Zone-5-2050793",
  },
  {
    id: "EVT-2024-0216",
    title: "Greater Accra Zone 5 annual graduation",
    summary: "GhanaWeb reported that 12 people passed out at a Greater Accra GNAG Zone 5 annual graduation. The ceremony date and additional programme details require confirmation.",
    date: "2024-02-16",
    dateContext: "Coverage published",
    location: "Greater Accra Region · venue not stated",
    category: "Graduation",
    stage: "Reported",
    sourceLabel: "GhanaWeb · publication date",
    sourceUrl: "https://www.ghanaweb.com/GhanaHomePage/NewsArchive/12-pass-out-as-Zone-5-chapter-Greater-Accra-GNAG-hold-annual-graduation-1917172",
  },
];

export const initialZoneExecutives: ZoneExecutive[] = [];

export const initialRequests: MemberRequest[] = [
  { id: "REQ-024", memberId: "m-1", subject: "Update workshop details", category: "Profile update", created: "20 Oct 2026", status: "In review" },
  { id: "REQ-023", memberId: "m-3", subject: "Plot allocation enquiry", category: "Land", created: "17 Oct 2026", status: "Open" },
  { id: "REQ-021", memberId: "m-2", subject: "Membership certificate", category: "Documents", created: "12 Oct 2026", status: "Resolved" },
];
