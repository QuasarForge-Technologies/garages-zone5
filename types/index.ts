export type DemoRole = "admin" | "member";
export type ApplicationStatus = "Pending review" | "Approved" | "Correction requested" | "Rejected";
export type PlotStatus = "Available" | "Allocated" | "Owned";
export type BillStatus = "Paid" | "Partially paid" | "Pending" | "Overdue";

export interface NextOfKin {
  name: string;
  relationship: string;
  phone: string;
}

export interface Member {
  id: string;
  name: string;
  initials: string;
  memberNo: string;
  workshopId: string;
  workshop: string;
  chapter: string;
  phone: string;
  email: string;
  joined: string;
  status: "Active" | "Pending";
  nextOfKin: NextOfKin;
  balance: number;
}

export interface Workshop {
  id: string;
  name: string;
  location: string;
  specialization: string;
  members: number;
}

export interface MembershipApplication {
  id: string;
  memberId?: string;
  applicant: string;
  phone?: string;
  email?: string;
  chapter?: string;
  nextOfKin?: NextOfKin;
  workshop: string;
  specialization: string;
  submitted: string;
  status: ApplicationStatus;
}

export interface Plot {
  id: string;
  land: string;
  location: string;
  size: string;
  price: number;
  status: PlotStatus;
  memberId?: string;
  allocatedOn?: string;
}

export interface Bill {
  id: string;
  memberId: string;
  description: string;
  issued: string;
  due: string;
  amount: number;
  paid: number;
  status: BillStatus;
}

export interface Payment {
  id: string;
  billId: string;
  memberId: string;
  amount: number;
  date: string;
  method: "Cash" | "Mobile money" | "Bank transfer";
  verification: "Demo record — not verified";
}

export interface PaymentPlan {
  id: string;
  billId: string;
  memberId: string;
  installmentAmount: number;
  frequency: "Weekly" | "Monthly";
  nextDue: string;
  status: "Active" | "Completed" | "Paused";
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  publishedAt: string;
  audience: "All members" | "Administrators";
}

export type AssociationEventCategory = "Training" | "Graduation" | "Meeting" | "Industry engagement" | "Other";
export type AssociationEventStage = "Scheduled" | "Reported";

export interface AssociationEvent {
  id: string;
  title: string;
  summary: string;
  date: string;
  dateContext: "Event date" | "Coverage published";
  location: string;
  category: AssociationEventCategory;
  stage: AssociationEventStage;
  sourceLabel?: string;
  sourceUrl?: string;
}

export interface ZoneExecutive {
  id: string;
  name: string;
  position: string;
  chapter: string;
  term: string;
  biography: string;
}

export type GalleryCategory = "Training" | "Graduation" | "Industry engagement" | "Meetings" | "Community" | "Other";

export interface GalleryImage {
  id: string;
  title: string;
  caption: string;
  altText: string;
  category: GalleryCategory;
  date: string;
  imageDataUrl: string;
}

export interface MemberRequest {
  id: string;
  memberId: string;
  subject: string;
  category: string;
  created: string;
  status: "Open" | "In review" | "Resolved";
}

export interface MemberDocument {
  id: string;
  memberId?: string;
  name: string;
  category: string;
  uploadedAt: string;
  size: number;
  dataUrl?: string;
}

export interface ActivityEvent {
  id: string;
  label: string;
  description: string;
  date: string;
}

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
}
