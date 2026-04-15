import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import {
  ProtectedRoute,
  AdminOnlyRoute,
  SupervisorOnlyRoute,
  TechnicianOnlyRoute,
} from "@/components/guards/RouteGuards";
import { AppLayout } from "@/components/layout/AppLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";

import ChooseRole from "./pages/ChooseRole";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import SetupPassword from "./pages/staff/SetupPassword";
import StudentNewReport from "./pages/student/NewReport";
import StudentMyIncidents from "./pages/student/MyIncidents";
import DuplicateReview from "./pages/student/DuplicateReview";
import IncidentDetail from "./pages/incidents/IncidentDetail";
import MaintenanceDetail from "./components/maintenance/MaintenanceDetail";
import ProfilePage from "./pages/Profile";
import SettingsPage from "./pages/Settings";
import NotFound from "./pages/NotFound";

// Admin pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminIncidents from "./pages/admin/Incidents";
import AdminMaintenance from "./pages/admin/Maintenance";
import AdminHotspots from "./pages/admin/Hotspots";
import HotspotDetail from "./pages/admin/HotspotDetail";
import AdminStudents from "./pages/admin/Students";
import AdminReports from "./pages/admin/Reports";
import AdminStaff from "./pages/admin/Staff";
import AdminDepartments from "./pages/admin/Departments";
import AdminBuildings from "./pages/admin/Buildings";

// Supervisor pages
import SupervisorDashboard from "./pages/supervisor/Dashboard";
import SupervisorIncidents from "./pages/supervisor/Incidents";
import SupervisorMaintenance from "./pages/supervisor/Maintenance";
import SupervisorHotspots from "./pages/supervisor/Hotspots";
import SupervisorHotspotDetail from "./pages/supervisor/HotspotDetail";
import SupervisorBuildings from "./pages/supervisor/Buildings";

// Technician pages
import TechnicianDashboard from "./pages/technician/Dashboard";
import TechnicianIncidents from "./pages/technician/Incidents";
import TechnicianMaintenance from "./pages/technician/Maintenance";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/portal" element={<ChooseRole />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/staff/setup-password" element={<SetupPassword />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/student/new" element={<StudentNewReport />} />
            <Route
              path="/student/review-duplicates"
              element={<DuplicateReview />}
            />
            <Route
              path="/student/my-incidents"
              element={<StudentMyIncidents />}
            />
            <Route path="/incidents/:id" element={<IncidentDetail />} />
          </Route>

          <Route
            element={
              <AdminOnlyRoute>
                <AdminLayout />
              </AdminOnlyRoute>
            }
          >
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/incidents" element={<AdminIncidents />} />
            <Route path="/admin/incidents/:id" element={<IncidentDetail />} />
            <Route path="/admin/maintenance" element={<AdminMaintenance />} />
            <Route
              path="/admin/maintenance/:id"
              element={<MaintenanceDetail />}
            />
            <Route path="/admin/hotspots" element={<AdminHotspots />} />
            <Route
              path="/admin/hotspots/:buildingId"
              element={<HotspotDetail />}
            />
            <Route path="/admin/students" element={<AdminStudents />} />
            <Route path="/admin/staff" element={<AdminStaff />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/departments" element={<AdminDepartments />} />
            <Route path="/admin/buildings" element={<AdminBuildings />} />
            <Route path="/admin/profile" element={<ProfilePage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
          </Route>

          <Route
            element={
              <SupervisorOnlyRoute>
                <AdminLayout />
              </SupervisorOnlyRoute>
            }
          >
            <Route
              path="/supervisor/dashboard"
              element={<SupervisorDashboard />}
            />
            <Route
              path="/supervisor/incidents"
              element={<SupervisorIncidents />}
            />
            <Route
              path="/supervisor/incidents/:id"
              element={<IncidentDetail />}
            />
            <Route
              path="/supervisor/maintenance"
              element={<SupervisorMaintenance />}
            />
            <Route
              path="/supervisor/maintenance/:id"
              element={<MaintenanceDetail />}
            />
            <Route
              path="/supervisor/hotspots"
              element={<SupervisorHotspots />}
            />
            <Route
              path="/supervisor/hotspots/:buildingId"
              element={<SupervisorHotspotDetail />}
            />
            <Route
              path="/supervisor/buildings"
              element={<SupervisorBuildings />}
            />
            <Route path="/supervisor/profile" element={<ProfilePage />} />
            <Route path="/supervisor/settings" element={<SettingsPage />} />
          </Route>

          <Route
            element={
              <TechnicianOnlyRoute>
                <AdminLayout />
              </TechnicianOnlyRoute>
            }
          >
            <Route
              path="/technician/dashboard"
              element={<TechnicianDashboard />}
            />
            <Route
              path="/technician/incidents"
              element={<TechnicianIncidents />}
            />
            <Route
              path="/technician/incidents/:id"
              element={<IncidentDetail />}
            />
            <Route
              path="/technician/maintenance"
              element={<TechnicianMaintenance />}
            />
            <Route
              path="/technician/maintenance/:id"
              element={<MaintenanceDetail />}
            />
            <Route path="/technician/profile" element={<ProfilePage />} />
            <Route path="/technician/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
