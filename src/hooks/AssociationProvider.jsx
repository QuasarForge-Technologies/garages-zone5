import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createInitialData, initialData } from "../data/initial-data";
import { createReceiptNumber, makeId } from "../utils/format";
import { api } from "../services/api";

// Delete old cache if present
try {
  localStorage.removeItem("gnag-zone5-workspace-v1");
} catch {}

const STORAGE_KEY = "gnag-zone5-workspace-v2";
const AssociationContext = createContext(null);
const today = () => new Date().toISOString().slice(0, 10);

function loadCachedData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return createInitialData();
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return createInitialData();
    return Object.fromEntries(Object.entries(initialData).map(([key, initialValue]) => [
      key,
      Array.isArray(initialValue) ? (Array.isArray(parsed[key]) ? parsed[key] : []) : (Number.isInteger(parsed[key]) && parsed[key] > 0 ? parsed[key] : initialValue),
    ]));
  } catch {
    return createInitialData();
  }
}

export function AssociationProvider({ children }) {
  const [data, setData] = useState(loadCachedData);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((title, description = "") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, title, description }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500);
  }, []);

  const dismissToast = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  // Fetch workspace records directly from the Go database
  const refreshData = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setIsLoading(true);
      const res = await api.getWorkspace();
      if (res && res.data) {
        const dbData = {
          members: res.data.members || [],
          workshops: res.data.workshops || [],
          applications: res.data.applications || [],
          plots: res.data.plots || [],
          bills: res.data.bills || [],
          payments: res.data.payments || [],
          activity: res.data.activity || [],
          nextReceiptNumber: res.data.nextReceiptNumber || (res.data.payments?.length || 0) + 1,
        };
        setData(dbData);
        setIsConnected(true);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dbData));
        if (isInitial) {
          notify("Connected to Database", `Loaded ${dbData.members.length} members & ${dbData.workshops.length} workshops from backend DB.`);
        }
      }
    } catch (err) {
      console.warn("Backend API unavailable, using cached local workspace:", err);
      setIsConnected(false);
      if (isInitial) {
        notify("Backend connecting...", "Working in offline cache mode. Make sure Go server is running on :8080.");
      }
    } finally {
      if (isInitial) setIsLoading(false);
    }
  }, [notify]);

  // Initial load on mount
  useEffect(() => {
    refreshData(true);
  }, [refreshData]);

  // Save to local cache on changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Local caching error:", error);
    }
  }, [data]);

  // Reset database back to comprehensive demo seed
  const resetToSampleData = useCallback(async () => {
    try {
      await api.resetDatabase();
      await refreshData();
      notify("Database re-seeded", "All records have been reset to rich GNAG Zone 5 sample data.");
    } catch (err) {
      notify("Reset failed", err.message);
    }
  }, [notify, refreshData]);

  // Member CRUD
  const addMember = useCallback(async (member) => {
    try {
      const res = await api.createMember(member);
      const created = res?.data || { ...member, id: makeId("MEM") };
      setData((current) => ({
        ...current,
        members: [created, ...current.members.filter((m) => m.id !== created.id)],
        activity: [{ id: makeId("ACT"), label: "Member registered", description: `${created.name} · ${created.memberNo || created.id}`, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Member registered in DB", `${created.name} has been saved to the database.`);
      refreshData();
    } catch (err) {
      notify("Registration error", err.message);
    }
  }, [notify, refreshData]);

  const updateMember = useCallback(async (id, updates) => {
    try {
      await api.updateMember(id, updates);
      setData((current) => ({
        ...current,
        members: current.members.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        activity: [{ id: makeId("ACT"), label: "Member record updated", description: updates.name || id, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Member updated", "The changes were saved to the database.");
      refreshData();
    } catch (err) {
      notify("Update error", err.message);
    }
  }, [notify, refreshData]);

  const removeMember = useCallback(async (id) => {
    try {
      await api.deleteMember(id);
      setData((current) => ({
        ...current,
        members: current.members.filter((item) => item.id !== id),
        activity: [{ id: makeId("ACT"), label: "Member removed", description: id, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Member deleted", "The record was removed from the database.");
      refreshData();
    } catch (err) {
      notify("Delete error", err.message);
    }
  }, [notify, refreshData]);

  // Application CRUD & Review
  const addApplication = useCallback(async (application) => {
    try {
      const res = await api.createApplication(application);
      const created = res?.data || { ...application, id: makeId("APP"), submitted: today(), status: "Pending review" };
      setData((current) => ({
        ...current,
        applications: [created, ...current.applications.filter((a) => a.id !== created.id)],
        activity: [{ id: makeId("ACT"), label: "Application submitted", description: created.applicant, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Application submitted", "Stored in review queue in the database.");
      refreshData();
    } catch (err) {
      notify("Submission error", err.message);
    }
  }, [notify, refreshData]);

  const reviewApplication = useCallback(async (id, status, reason = "") => {
    try {
      const res = await api.reviewApplication(id, status, reason);
      notify(`Application ${status.toLowerCase()}`, "Decision saved in database.");
      await refreshData();
    } catch (err) {
      notify("Review decision error", err.message);
    }
  }, [notify, refreshData]);

  // Workshop CRUD
  const addWorkshop = useCallback(async (workshop) => {
    try {
      const res = await api.createWorkshop(workshop);
      const created = res?.data || { ...workshop, id: makeId("SHOP") };
      setData((current) => ({
        ...current,
        workshops: [created, ...current.workshops.filter((w) => w.id !== created.id)],
        activity: [{ id: makeId("ACT"), label: "Workshop registered", description: created.name, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Workshop added", `${created.name} is now registered in the database.`);
      refreshData();
    } catch (err) {
      notify("Workshop creation error", err.message);
    }
  }, [notify, refreshData]);

  const updateWorkshop = useCallback(async (id, updates) => {
    try {
      await api.updateWorkshop(id, updates);
      setData((current) => ({
        ...current,
        workshops: current.workshops.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        activity: [{ id: makeId("ACT"), label: "Workshop updated", description: updates.name || id, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Workshop updated", "Changes saved to the database.");
      refreshData();
    } catch (err) {
      notify("Update error", err.message);
    }
  }, [notify, refreshData]);

  const removeWorkshop = useCallback(async (id) => {
    const linked = data.members.some((member) => member.workshopId === id);
    if (linked) {
      notify("Workshop has active members", "Reassign linked member records before removing this workshop.");
      return;
    }
    try {
      await api.deleteWorkshop(id);
      setData((current) => ({
        ...current,
        workshops: current.workshops.filter((item) => item.id !== id),
        activity: [{ id: makeId("ACT"), label: "Workshop removed", description: id, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Workshop removed", "The workshop was deleted from the database.");
      refreshData();
    } catch (err) {
      notify("Delete error", err.message);
    }
  }, [data.members, notify, refreshData]);

  // Finance CRUD
  const addBill = useCallback(async (bill) => {
    try {
      const res = await api.createBill(bill);
      const created = res?.data || { ...bill, id: makeId("BL"), issued: today(), paid: 0, status: bill.due < today() ? "Overdue" : "Pending" };
      setData((current) => ({
        ...current,
        bills: [created, ...current.bills.filter((b) => b.id !== created.id)],
        activity: [{ id: makeId("ACT"), label: "Bill created", description: `${created.description} · ${created.memberName}`, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Bill created", "The charge has been saved to the database.");
      refreshData();
      return true;
    } catch (err) {
      notify("Bill creation error", err.message);
      return false;
    }
  }, [notify, refreshData]);

  const addBatchBills = useCallback(async (batchPayload) => {
    try {
      const res = await api.createBatchBills(batchPayload);
      const createdList = res?.data || [];
      setData((current) => ({
        ...current,
        bills: [...createdList, ...current.bills.filter((b) => !createdList.some((c) => c.id === b.id))],
        activity: [
          {
            id: makeId("ACT"),
            label: "Batch bills allocated",
            description: `${createdList.length || batchPayload.bills.length} bills · ${batchPayload.description}`,
            date: today(),
          },
          ...current.activity,
        ].slice(0, 40),
      }));
      notify("Bills created", `${createdList.length || batchPayload.bills.length} bills allocated successfully.`);
      refreshData();
      return true;
    } catch (err) {
      notify("Batch billing error", err.message);
      return false;
    }
  }, [notify, refreshData]);

  const removeBill = useCallback(async (id) => {
    if (data.payments.some((payment) => payment.billId === id)) {
      notify("Bill has payment history", "Bills with recorded transactions cannot be deleted.");
      return;
    }
    try {
      await api.deleteBill(id);
      setData((current) => ({
        ...current,
        bills: current.bills.filter((bill) => bill.id !== id),
        activity: [{ id: makeId("ACT"), label: "Bill deleted", description: id, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Bill deleted", "Removed from the database.");
      refreshData();
    } catch (err) {
      notify("Delete error", err.message);
    }
  }, [data.payments, notify, refreshData]);

  const recordPayment = useCallback(async (billId, amount, method, memberEmail = "", memberPhone = "") => {
    const bill = data.bills.find((item) => item.id === billId);
    if (!bill || amount <= 0 || amount > bill.amount - bill.paid) {
      notify("Payment not recorded", "Choose an open bill and enter an amount within its outstanding balance.");
      return false;
    }
    try {
      const res = await api.recordPayment(billId, amount, method, memberEmail, memberPhone);
      const payment = res?.data;
      const targetNotice = memberEmail ? `Receipt ${payment?.receiptNo || "generated"} sent to ${memberEmail}.` : `Receipt ${payment?.receiptNo || "generated"} saved to database.`;
      notify("Payment recorded", targetNotice);
      await refreshData();
      return true;
    } catch (err) {
      notify("Payment error", err.message);
      return false;
    }
  }, [data.bills, notify, refreshData]);

  // Plots CRUD & Actions
  const addPlot = useCallback(async (plot) => {
    try {
      const res = await api.createPlot(plot);
      const created = res?.data || { ...plot, id: plot.id.toUpperCase(), status: "Available" };
      setData((current) => ({
        ...current,
        plots: [created, ...current.plots.filter((p) => p.id !== created.id)],
        activity: [{ id: makeId("ACT"), label: "Plot added", description: `${created.id} · ${created.location}`, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Plot added", `${created.id} has been added to database inventory.`);
      refreshData();
      return true;
    } catch (err) {
      notify("Plot error", err.message);
      return false;
    }
  }, [notify, refreshData]);

  const updatePlot = useCallback(async (id, updates) => {
    try {
      await api.updatePlot(id, updates);
      setData((current) => ({
        ...current,
        plots: current.plots.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        activity: [{ id: makeId("ACT"), label: "Plot updated", description: id, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Plot updated", "Saved in database.");
      refreshData();
    } catch (err) {
      notify("Update error", err.message);
    }
  }, [notify, refreshData]);

  const removePlot = useCallback(async (id) => {
    const plot = data.plots.find((item) => item.id === id);
    if (!plot || plot.status !== "Available") {
      notify("Plot retained", "Allocated or owned-status plots cannot be deleted.");
      return;
    }
    try {
      await api.deletePlot(id);
      setData((current) => ({
        ...current,
        plots: current.plots.filter((p) => p.id !== id),
        activity: [{ id: makeId("ACT"), label: "Plot removed", description: id, date: today() }, ...current.activity].slice(0, 40),
      }));
      notify("Plot removed", "Removed from database inventory.");
      refreshData();
    } catch (err) {
      notify("Delete error", err.message);
    }
  }, [data.plots, notify, refreshData]);

  const markPlotOwned = useCallback(async (id) => {
    try {
      await api.markPlotOwned(id);
      notify("Plot status updated", `${id} marked as Owned in database.`);
      refreshData();
    } catch (err) {
      notify("Status update error", err.message);
    }
  }, [notify, refreshData]);

  const allocatePlot = useCallback(async (plotId, memberId) => {
    try {
      await api.allocatePlot(plotId, memberId);
      notify("Plot allocated", "Saved in database.");
      await refreshData();
      return true;
    } catch (err) {
      notify("Allocation error", err.message);
      return false;
    }
  }, [notify, refreshData]);

  const clearWorkspace = useCallback(() => {
    setData(createInitialData());
    localStorage.removeItem(STORAGE_KEY);
    notify("Cache cleared", "Local browser cache has been cleared.");
  }, [notify]);

  const value = useMemo(
    () => ({
      ...data,
      isConnected,
      isLoading,
      refreshData,
      resetToSampleData,
      toasts,
      notify,
      dismissToast,
      addMember,
      updateMember,
      removeMember,
      addApplication,
      reviewApplication,
      addWorkshop,
      updateWorkshop,
      removeWorkshop,
      addBill,
      addBatchBills,
      removeBill,
      recordPayment,
      addPlot,
      updatePlot,
      removePlot,
      markPlotOwned,
      allocatePlot,
      clearWorkspace,
    }),
    [
      data,
      isConnected,
      isLoading,
      refreshData,
      resetToSampleData,
      toasts,
      notify,
      dismissToast,
      addMember,
      updateMember,
      removeMember,
      addApplication,
      reviewApplication,
      addWorkshop,
      updateWorkshop,
      removeWorkshop,
      addBill,
      addBatchBills,
      removeBill,
      recordPayment,
      addPlot,
      updatePlot,
      removePlot,
      markPlotOwned,
      allocatePlot,
      clearWorkspace,
    ]
  );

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
