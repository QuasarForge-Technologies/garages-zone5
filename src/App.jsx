import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import WorkspaceLayout from "./layouts/WorkspaceLayout";
import DashboardPage from "./pages/DashboardPage";
import MembersPage from "./pages/MembersPage";
import ApplicationsPage from "./pages/ApplicationsPage";
import MembershipRegistrationPage from "./pages/MembershipRegistrationPage";
import WorkshopsPage from "./pages/WorkshopsPage";
import FinancePage from "./pages/FinancePage";
import LandPage from "./pages/LandPage";
import NextOfKinPage from "./pages/NextOfKinPage";
import ReportsPage from "./pages/ReportsPage";
import { ActivityPage, SettingsPage } from "./pages/UtilityPages";

export default function App() {
  return <BrowserRouter><Routes>
    <Route element={<WorkspaceLayout />}>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/members" element={<MembersPage />} />
      <Route path="/applications" element={<ApplicationsPage />} />
      <Route path="/apply" element={<MembershipRegistrationPage />} />
      <Route path="/register" element={<MembershipRegistrationPage />} />
      <Route path="/workshops" element={<WorkshopsPage />} />
      <Route path="/finance" element={<FinancePage />} />
      <Route path="/land" element={<LandPage />} />
      <Route path="/next-of-kin" element={<NextOfKinPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/activity" element={<ActivityPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Route>
  </Routes></BrowserRouter>;
}
