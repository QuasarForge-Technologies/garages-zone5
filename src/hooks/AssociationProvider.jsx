import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createInitialData, initialData } from "../data/initial-data";
import { createReceiptNumber, makeId } from "../utils/format";

const STORAGE_KEY = "gnag-zone5-workspace-v1";
const LEGACY_STORAGE_KEY = "gnag-zone5-vite-demo-v1";
const AssociationContext = createContext(null);
const today = () => new Date().toISOString().slice(0, 10);

function loadSavedData() {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { data: createInitialData(), storageWarning: "" };
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Saved workspace data has an invalid structure.");
    const data = Object.fromEntries(Object.entries(initialData).map(([key, initialValue]) => [
      key,
      Array.isArray(initialValue) ? (Array.isArray(parsed[key]) ? parsed[key] : []) : (Number.isInteger(parsed[key]) && parsed[key] > 0 ? parsed[key] : initialValue),
    ]));
    return { data, storageWarning: "" };
  } catch (error) {
    console.error("Could not restore the GNAG Zone 5 workspace records.", error);
    return { data: createInitialData(), storageWarning: "Saved records could not be read. The workspace opened empty; existing browser data was left unchanged." };
  }
}

export function AssociationProvider({ children }) {
  const [{ data, storageWarning }, setState] = useState(loadSavedData);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((title, description = "") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, title, description }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Could not save the GNAG Zone 5 workspace records.", error);
      notify("Browser storage unavailable", "Changes may not remain after refreshing. Reduce stored data or check browser storage settings.");
    }
  }, [data, notify]);

  useEffect(() => {
    if (storageWarning) notify("Saved records could not be restored", storageWarning);
  }, [notify, storageWarning]);

  const addMember = useCallback((member) => {
    setState((current) => {
      let serial = current.data.members.length + 1;
      const year = new Date().getFullYear();
      while (current.data.members.some((item) => item.memberNo === `GNAG-Z5-${year}-${String(serial).padStart(4, "0")}`)) serial += 1;
      const entry = { ...member, id: makeId("MEM"), memberNo: `GNAG-Z5-${year}-${String(serial).padStart(4, "0")}` };
      return { ...current, data: { ...current.data, members: [entry, ...current.data.members], activity: [{ id: makeId("ACT"), label: "Member registered", description: `${entry.name} · ${entry.memberNo}`, date: today() }, ...current.data.activity].slice(0, 40) } };
    });
    notify("Member registered", "The member record is saved in this browser.");
  }, [notify]);

  const updateMember = useCallback((id, updates) => {
    setState((current) => {
      const member = current.data.members.find((item) => item.id === id);
      return { ...current, data: { ...current.data, members: current.data.members.map((item) => item.id === id ? { ...item, ...updates } : item), activity: [{ id: makeId("ACT"), label: "Member record updated", description: member?.name ?? id, date: today() }, ...current.data.activity].slice(0, 40) } };
    });
    notify("Member record updated", "Changes are saved in this browser.");
  }, [notify]);

  const removeMember = useCallback((id) => {
    setState((current) => {
      const member = current.data.members.find((item) => item.id === id);
      return { ...current, data: { ...current.data, members: current.data.members.filter((item) => item.id !== id), activity: [{ id: makeId("ACT"), label: "Member record removed", description: member?.name ?? id, date: today() }, ...current.data.activity].slice(0, 40) } };
    });
    notify("Member removed", "The member record has been deleted from this browser.");
  }, [notify]);

  const addApplication = useCallback((application) => {
    const entry = { ...application, id: makeId("APP"), submitted: today(), status: "Pending review" };
    setState((current) => ({ ...current, data: { ...current.data, applications: [entry, ...current.data.applications], activity: [{ id: makeId("ACT"), label: "Application submitted", description: entry.applicant, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Application submitted", "It has been added to the browser-local review queue.");
  }, [notify]);

  const reviewApplication = useCallback((id, status, reason = "") => {
    setState((current) => {
      const application = current.data.applications.find((item) => item.id === id);
      let members = current.data.members;
      const existingMember = application && members.find((member) => member.email === application.email);
      let assignedMemberId = application?.memberId ?? existingMember?.id;
      if (status === "Approved" && application && !existingMember) {
        let serial = members.length + 1;
        const year = new Date().getFullYear();
        while (members.some((member) => member.memberNo === `GNAG-Z5-${year}-${String(serial).padStart(4, "0")}`)) serial += 1;
        assignedMemberId = makeId("MEM");
        members = [{
          id: assignedMemberId,
          memberNo: `GNAG-Z5-${year}-${String(serial).padStart(4, "0")}`,
          name: application.applicant,
          phone: application.phone,
          email: application.email,
          workshopId: application.workshopId,
          chapter: application.chapter,
          specialization: application.specialization,
          joined: today(),
          status: "Active",
          nextOfKin: application.nextOfKin ?? { name: "", relationship: "", phone: "" },
        }, ...members];
      }
      return {
        ...current,
        data: {
          ...current.data,
          members,
          applications: current.data.applications.map((item) => item.id === id ? { ...item, status, decisionReason: reason, decisionDate: today(), ...(assignedMemberId ? { memberId: assignedMemberId } : {}) } : item),
          activity: [{ id: makeId("ACT"), label: `Application ${status.toLowerCase()}`, description: `${application?.applicant ?? id}${reason ? ` · ${reason}` : ""}`, date: today() }, ...current.data.activity].slice(0, 40),
        },
      };
    });
    notify(`Application ${status.toLowerCase()}`, "The decision is saved in this browser.");
  }, [notify]);

  const addWorkshop = useCallback((workshop) => {
    const entry = { ...workshop, id: makeId("SHOP") };
    setState((current) => ({ ...current, data: { ...current.data, workshops: [entry, ...current.data.workshops], activity: [{ id: makeId("ACT"), label: "Workshop registered", description: entry.name, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Workshop added", "The workshop is now in the local directory.");
  }, [notify]);

  const updateWorkshop = useCallback((id, updates) => {
    setState((current) => ({ ...current, data: { ...current.data, workshops: current.data.workshops.map((item) => item.id === id ? { ...item, ...updates } : item), activity: [{ id: makeId("ACT"), label: "Workshop updated", description: updates.name, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Workshop updated", "Changes are saved in this browser.");
  }, [notify]);

  const removeWorkshop = useCallback((id) => {
    const linked = data.members.some((member) => member.workshopId === id);
    if (linked) {
      notify("Workshop still has members", "Move its member records before removing this workshop.");
      return;
    }
    setState((current) => ({ ...current, data: { ...current.data, workshops: current.data.workshops.filter((item) => item.id !== id), activity: [{ id: makeId("ACT"), label: "Workshop removed", description: id, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Workshop removed", "The local workshop record has been deleted.");
  }, [data.members, notify]);

  const addBill = useCallback((bill) => {
    const entry = { ...bill, id: makeId("BL"), issued: today(), paid: 0, status: bill.due < today() ? "Overdue" : "Pending" };
    setState((current) => ({ ...current, data: { ...current.data, bills: [entry, ...current.data.bills], activity: [{ id: makeId("ACT"), label: "Bill created", description: `${entry.description} · ${entry.memberName}`, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Bill created", "The charge was added locally; no payment was processed.");
  }, [notify]);

  const removeBill = useCallback((id) => {
    if (data.payments.some((payment) => payment.billId === id)) {
      notify("Bill has payment history", "Bills with recorded transactions cannot be deleted.");
      return;
    }
    setState((current) => ({ ...current, data: { ...current.data, bills: current.data.bills.filter((bill) => bill.id !== id), activity: [{ id: makeId("ACT"), label: "Bill deleted", description: id, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Bill deleted", "The unpaid bill was removed from this browser.");
  }, [data.payments, notify]);

  const recordPayment = useCallback((billId, amount, method) => {
    const bill = data.bills.find((item) => item.id === billId);
    if (!bill || amount <= 0 || amount > bill.amount - bill.paid) {
      notify("Payment not recorded", "Choose an open bill and enter an amount within its outstanding balance.");
      return false;
    }
    setState((current) => {
      const currentBill = current.data.bills.find((item) => item.id === billId);
      if (!currentBill || amount > currentBill.amount - currentBill.paid) return current;
      const receiptNo = createReceiptNumber(current.data.nextReceiptNumber);
      const payment = { id: makeId("PAY"), receiptNo, billId, memberId: bill.memberId, amount, date: today(), method, verification: "Unverified local record" };
      const paid = currentBill.paid + amount;
      return {
        ...current,
        data: {
          ...current.data,
          nextReceiptNumber: current.data.nextReceiptNumber + 1,
          payments: [payment, ...current.data.payments],
          bills: current.data.bills.map((item) => item.id === billId ? { ...item, paid, status: paid >= item.amount ? "Paid" : item.status === "Overdue" ? "Overdue" : "Partially paid" } : item),
          activity: [{ id: makeId("ACT"), label: "Payment entry recorded", description: `${receiptNo} · ${amount.toFixed(2)} GHS`, date: today() }, ...current.data.activity].slice(0, 40),
        },
      };
    });
    notify("Payment entry recorded", "This is an unverified local record. No payment was processed.");
    return true;
  }, [data.bills, notify]);

  const addPlot = useCallback((plot) => {
    if (data.plots.some((item) => item.id.toLowerCase() === plot.id.toLowerCase())) {
      notify("Plot reference already exists", "Enter a unique plot reference.");
      return false;
    }
    setState((current) => ({ ...current, data: { ...current.data, plots: [{ ...plot, status: "Available", memberId: "", allocatedOn: "", id: plot.id.toUpperCase() }, ...current.data.plots], activity: [{ id: makeId("ACT"), label: "Plot added to inventory", description: `${plot.id} · ${plot.location}`, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Plot added", "The plot is now available in the local inventory.");
    return true;
  }, [data.plots, notify]);

  const updatePlot = useCallback((id, updates) => {
    setState((current) => ({ ...current, data: { ...current.data, plots: current.data.plots.map((plot) => plot.id === id ? { ...plot, ...updates } : plot), activity: [{ id: makeId("ACT"), label: "Plot record updated", description: id, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Plot record updated", "Changes are saved in this browser only.");
  }, [notify]);

  const removePlot = useCallback((id) => {
    const plot = data.plots.find((item) => item.id === id);
    if (!plot || plot.status !== "Available") {
      notify("Plot record retained", "Allocated or owned-status plots cannot be deleted.");
      return;
    }
    setState((current) => ({ ...current, data: { ...current.data, plots: current.data.plots.filter((item) => item.id !== id), activity: [{ id: makeId("ACT"), label: "Plot removed from inventory", description: id, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Plot removed", "The available plot was removed from the local inventory.");
  }, [data.plots, notify]);

  const markPlotOwned = useCallback((id) => {
    const plot = data.plots.find((item) => item.id === id);
    if (!plot || plot.status !== "Allocated") {
      notify("Status not changed", "Only an allocated plot can be marked as Owned.");
      return;
    }
    setState((current) => ({ ...current, data: { ...current.data, plots: current.data.plots.map((item) => item.id === id ? { ...item, status: "Owned" } : item), activity: [{ id: makeId("ACT"), label: "Plot ownership status recorded", description: `${id} · not legally verified`, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Plot status updated", "This status does not verify legal ownership or title.");
  }, [data.plots, notify]);

  const allocatePlot = useCallback((plotId, memberId) => {
    const plot = data.plots.find((item) => item.id === plotId);
    if (!plot || plot.status !== "Available") {
      notify("Allocation unavailable", "Choose an available plot.");
      return false;
    }
    const member = data.members.find((item) => item.id === memberId);
    if (!member) return false;
    setState((current) => ({ ...current, data: { ...current.data, plots: current.data.plots.map((item) => item.id === plotId ? { ...item, status: "Allocated", memberId, allocatedOn: today() } : item), activity: [{ id: makeId("ACT"), label: "Plot allocation recorded", description: `${plotId} assigned to ${member.name}`, date: today() }, ...current.data.activity].slice(0, 40) } }));
    notify("Plot allocation recorded", "This browser record is not proof of legal ownership.");
    return true;
  }, [data.members, data.plots, notify]);

  const clearWorkspace = useCallback(() => {
    setState({ data: createInitialData(), storageWarning: "" });
    localStorage.removeItem(STORAGE_KEY);
    notify("Workspace cleared", "All records have been removed from this browser.");
  }, [notify]);

  const dismissToast = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);
  const value = useMemo(() => ({
    ...data, toasts, notify, dismissToast, addMember, updateMember, removeMember, addApplication,
    reviewApplication, addWorkshop, updateWorkshop, removeWorkshop, addBill, removeBill, recordPayment,
    addPlot, updatePlot, removePlot, markPlotOwned, allocatePlot, clearWorkspace,
  }), [data, toasts, notify, dismissToast, addMember, updateMember, removeMember, addApplication, reviewApplication, addWorkshop, updateWorkshop, removeWorkshop, addBill, removeBill, recordPayment, addPlot, updatePlot, removePlot, markPlotOwned, allocatePlot, clearWorkspace]);

  return <AssociationContext.Provider value={value}>{children}</AssociationContext.Provider>;
}

export function useAssociation() {
  const value = useContext(AssociationContext);
  if (!value) throw new Error("useAssociation must be used inside AssociationProvider");
  return value;
}

export function getMemberName(memberId, members) {
  return members.find((member) => member.id === memberId)?.name ?? "Unknown member";
}

export function getWorkshopName(workshopId, workshops) {
  return workshops.find((workshop) => workshop.id === workshopId)?.name ?? "Workshop not assigned";
}

export function paymentDescription(payment, bills) {
  return bills.find((bill) => bill.id === payment.billId)?.description ?? "Association charge";
}
