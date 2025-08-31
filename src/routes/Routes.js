import AdminDashboard from "../pages/admin/AdminDashboard";
import VisaTypes from "../pages/admin/VisaTypes";
import FeeStructures from "../pages/admin/FeeStructures";
import Clients from "../pages/admin/Clients";
import Financials from "../pages/admin/Financials";
import StatusTracker from "../pages/admin/StatusTracker";
import Reports from "../pages/admin/Reports";
import FrontDeskDashboard from "../pages/frontdesk/FrontDeskDashboard";
import DashboardHome from "../pages/frontdesk/DashboardHome";
import AddClient from "../pages/frontdesk/AddClient";
import FrontDeskClients from "../pages/frontdesk/Clients";
import LoginPage from "../pages/LoginPage";
import { useAuth } from "../context/AuthContext";
import { Routes, Route, Navigate } from "react-router-dom";
import RequireManager from "./RequireManager";
import ManagerDashboard from "../pages/manager/ManagerDashboard";
import PaymentsDetail from '../pages/frontdesk/components/PaymentsDetail';

function RequireAdmin({ children }) {
  const { currentUser, role, loading } = useAuth();
  if (loading) return null;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

function RequireFrontDesk({ children }) {
  const { currentUser, role, loading } = useAuth();
  if (loading) return null;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (role !== "frontdesk") return <Navigate to="/login" replace />;
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>}>
        <Route index element={<Navigate to="home" />} />
        <Route path="home" element={<VisaTypes />} />
        <Route path="visa-types" element={<VisaTypes />} />
        <Route path="fee-structures" element={<FeeStructures />} />
        <Route path="clients" element={<Clients />} />
        <Route path="financials" element={<Financials />} />
        <Route path="status" element={<StatusTracker />} />
        <Route path="reports" element={<Reports />} />
      </Route>
      <Route path="/dashboard" element={<RequireFrontDesk><FrontDeskDashboard /></RequireFrontDesk>}>
        <Route index element={<DashboardHome />} />
        <Route path="add-client" element={<AddClient />} />
        <Route path="clients" element={<FrontDeskClients />} />
        <Route path="/dashboard/payments" element={<PaymentsDetail />} />
      </Route>
      <Route path="/manager" element={<RequireManager><ManagerDashboard /></RequireManager>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
