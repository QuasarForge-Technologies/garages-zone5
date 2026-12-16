import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import WorkspaceLayout from "./layouts/WorkspaceLayout";
import DashboardPage from "./pages/DashboardPage";
import MembersPage from "./pages/MembersPage";
import ApplicationsPage from "./pages/ApplicationsPage";
import MembershipRegistrationPage from "./pages/MembershipRegistrationPage";
import WorkshopsPage from "./pages/WorkshopsPage";
import FinancePage from "./pages/FinancePage";
import NextOfKinPage from "./pages/NextOfKinPage";
import ReportsPage from "./pages/ReportsPage";
import LoginPage from "./pages/LoginPage";
import ApprovalsPage from "./pages/ApprovalsPage";
import { ActivityPage, SettingsPage } from "./pages/UtilityPages";
import { useAuth } from "./hooks/AuthProvider";

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-canvas">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          <p className="text-xs font-medium text-muted">Verifying session…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

function ApproverRoute({ children }) {
  const { user } = useAuth();
  if (!["Chairman", "Secretary"].includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route element={<ProtectedRoute><WorkspaceLayout /></ProtectedRoute>}>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/members" element={<MembersPage />} />
      <Route path="/applications" element={<ApplicationsPage />} />
      <Route path="/apply" element={<MembershipRegistrationPage />} />
      <Route path="/register" element={<MembershipRegistrationPage />} />
      <Route path="/workshops" element={<WorkshopsPage />} />
      <Route path="/finance" element={<FinancePage />} />
      <Route path="/next-of-kin" element={<NextOfKinPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/approvals" element={<ApproverRoute><ApprovalsPage /></ApproverRoute>} />
      <Route path="/activity" element={<ActivityPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Route>
  </Routes></BrowserRouter>;
}
