// Use VITE_API_BASE when set; otherwise call the API on the same host the page was opened from,
// so a phone on the same network reaches the laptop's backend instead of its own localhost.
const API_BASE = import.meta.env.VITE_API_BASE || `http://${window.location.hostname}:8080/api/v1`;

function getAuthToken() {
  try {
    return localStorage.getItem("gnag-auth-token") || "";
  } catch {
    return "";
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(url, { ...options, headers });
    const json = await response.json().catch(() => null);

    if (!response.ok) {
      // If token expired or invalid, clear it
      if (response.status === 401 && token) {
        localStorage.removeItem("gnag-auth-token");
        localStorage.removeItem("gnag-auth-user");
        window.dispatchEvent(new Event("gnag-auth-expired"));
      }
      const errorMsg = json?.error?.message || json?.message || `HTTP error ${response.status}`;
      throw new Error(errorMsg);
    }

    return json;
  } catch (err) {
    console.warn(`[API] Failed request to ${endpoint}:`, err.message);
    throw err;
  }
}

export const api = {
  // Authentication
  login: (email, password) => request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  changePassword: (currentPassword, newPassword) => request("/auth/password", { method: "PUT", body: JSON.stringify({ currentPassword, newPassword }) }),
  getMe: () => request("/auth/me"),
  logout: () => request("/auth/logout", { method: "POST" }),

  // Users
  getUsers: () => request("/users"),
  createUser: (data) => request("/users", { method: "POST", body: JSON.stringify(data) }),
  updateUser: (id, data) => request(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteUser: (id) => request(`/users/${id}`, { method: "DELETE" }),

  // Snapshot hydration
  getWorkspace: () => request("/workspace"),
  resetDatabase: () => request("/workspace/reset", { method: "POST" }),

  // Members
  getMembers: () => request("/members"),
  getMember: (id) => request(`/members/${id}`),
  createMember: (data) => request("/members", { method: "POST", body: JSON.stringify(data) }),
  approveMember: (id) => request(`/members/${id}/approve`, { method: "POST" }),
  rejectMember: (id) => request(`/members/${id}/reject`, { method: "POST" }),
  returnMember: (id, note) => request(`/members/${id}/return`, { method: "POST", body: JSON.stringify({ note }) }),
  approvePlot: (id) => request(`/plots/${id}/approve`, { method: "POST" }),
  rejectPlot: (id) => request(`/plots/${id}/reject`, { method: "POST" }),
  resubmitMember: (id) => request(`/members/${id}/resubmit`, { method: "POST" }),
  updateMember: (id, data) => request(`/members/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteMember: (id) => request(`/members/${id}`, { method: "DELETE" }),

  // Workshops
  getWorkshops: () => request("/workshops"),
  createWorkshop: (data) => request("/workshops", { method: "POST", body: JSON.stringify(data) }),
  updateWorkshop: (id, data) => request(`/workshops/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteWorkshop: (id) => request(`/workshops/${id}`, { method: "DELETE" }),

  // Applications
  getApplications: () => request("/applications"),
  createApplication: (data) => request("/applications", { method: "POST", body: JSON.stringify(data) }),
  reviewApplication: (id, status, reason) =>
    request(`/applications/${id}/review`, { method: "PUT", body: JSON.stringify({ status, reason }) }),
  deleteApplication: (id) => request(`/applications/${id}`, { method: "DELETE" }),

  // Land & Plots
  getPlots: () => request("/plots"),
  createPlot: (data) => request("/plots", { method: "POST", body: JSON.stringify(data) }),
  updatePlot: (id, data) => request(`/plots/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  allocatePlot: (id, memberId) =>
    request(`/plots/${id}/allocate`, { method: "POST", body: JSON.stringify({ memberId }) }),
  markPlotOwned: (id) => request(`/plots/${id}/mark-owned`, { method: "POST" }),
  deletePlot: (id) => request(`/plots/${id}`, { method: "DELETE" }),

  // Finance
  getBills: () => request("/finance/bills"),
  createBill: (data) => request("/finance/bills", { method: "POST", body: JSON.stringify(data) }),
  createBatchBills: (data) => request("/finance/bills/batch", { method: "POST", body: JSON.stringify(data) }),
  deleteBill: (id) => request(`/finance/bills/${id}`, { method: "DELETE" }),
  getPayments: () => request("/finance/payments"),
  recordMemberPayment: (memberId, amount, method, memberEmail = "", memberPhone = "") =>
    request("/finance/payments/member", {
      method: "POST",
      body: JSON.stringify({ memberId, amount, method, memberEmail, memberPhone }),
    }),
  recordPayment: (billId, amount, method, memberEmail = "", memberPhone = "") =>
    request("/finance/payments", {
      method: "POST",
      body: JSON.stringify({ billId, amount, method, memberEmail, memberPhone }),
    }),
  getFinanceSummary: () => request("/finance/summary"),

  // Activity
  getActivity: (limit = 40) => request(`/activity?limit=${limit}`),
  logActivity: (data) => request("/activity", { method: "POST", body: JSON.stringify(data) }),
};
