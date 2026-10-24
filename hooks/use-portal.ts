"use client";

import { createContext, useContext } from "react";
import type { ActivityEvent, Announcement, AssociationEvent, Bill, DemoRole, GalleryImage, Member, MembershipApplication, MemberDocument, MemberRequest, Payment, PaymentPlan, Plot, ToastMessage, Workshop, ZoneExecutive } from "@/types";

export interface PortalState {
  role: DemoRole;
  setRole: (role: DemoRole) => void;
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
  toasts: ToastMessage[];
  addMember: (name: string, workshop: string, phone: string, email: string) => void;
  updateMember: (memberId: string, updates: Partial<Member>) => void;
  addApplication: (application: Omit<MembershipApplication, "id" | "submitted" | "status">) => void;
  addWorkshop: (workshop: Omit<Workshop, "id" | "members">) => void;
  addDocument: (document: Omit<MemberDocument, "id" | "uploadedAt">) => boolean;
  addPlot: (plot: Omit<Plot, "status" | "memberId" | "allocatedOn">) => void;
  addPaymentPlan: (billId: string, installmentAmount: number, frequency: PaymentPlan["frequency"], nextDue: string) => boolean;
  updatePaymentPlan: (id: string, status: PaymentPlan["status"]) => void;
  addAnnouncement: (announcement: Omit<Announcement, "id" | "publishedAt">) => void;
  addEvent: (event: Omit<AssociationEvent, "id">) => void;
  updateEvent: (id: string, updates: Omit<AssociationEvent, "id">) => void;
  removeEvent: (id: string) => void;
  toggleEventInterest: (id: string) => void;
  addZoneExecutive: (executive: Omit<ZoneExecutive, "id">) => void;
  updateZoneExecutive: (id: string, updates: Omit<ZoneExecutive, "id">) => void;
  removeZoneExecutive: (id: string) => void;
  addGalleryImage: (image: Omit<GalleryImage, "id">) => boolean;
  updateGalleryImage: (id: string, updates: Omit<GalleryImage, "id" | "imageDataUrl">) => void;
  removeGalleryImage: (id: string) => void;
  addBill: (memberId: string, description: string, amount: number, due: string) => void;
  reviewApplication: (id: string, status: MembershipApplication["status"]) => void;
  updateRequest: (id: string) => void;
  allocatePlot: (plotId: string, memberId: string) => boolean;
  recordPayment: (billId: string, amount: number, method: Payment["method"]) => boolean;
  addRequest: (subject: string, category: string, memberId?: string) => void;
  resetDemo: () => void;
  dismissToast: (id: number) => void;
  notify: (title: string, description?: string) => void;
}

export const PortalContext = createContext<PortalState | null>(null);

export function usePortal(): PortalState {
  const value = useContext(PortalContext);
  if (!value) throw new Error("usePortal must be used inside PortalProvider");
  return value;
}
