import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import LandingPage from "./pages/LandingPage";
import StudentHomePage from "./pages/StudentHomePage";
import ReportPage from "./pages/ReportPage";
import DashboardPage from "./pages/DashboardPage";
import SupportPage from "./pages/SupportPage";
import AdminSelectPage from "./pages/AdminSelectPage";
import AdminPage from "./pages/AdminPage";
import AdminComplaintDetailPage from "./pages/AdminComplaintDetailPage";
import AdminComplaintListPage from "./pages/AdminComplaintListPage";
import AuditLogsPage from "./pages/AuditLogsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ChatbotPage from "./pages/ChatbotPage";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Layout>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              
              {/* Public route */}
              <Route path="/" element={<LandingPage />} />
              
              {/* Student routes */}
              <Route path="/home" element={<ProtectedRoute allowedRoles={["student"]}><StudentHomePage /></ProtectedRoute>} />
              <Route path="/report" element={<ProtectedRoute allowedRoles={["student"]}><ReportPage /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute allowedRoles={["student"]}><DashboardPage /></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute allowedRoles={["student"]}><SupportPage /></ProtectedRoute>} />
              
              {/* Faculty routes */}
              <Route path="/admin" element={<ProtectedRoute allowedRoles={["faculty"]}><AdminSelectPage /></ProtectedRoute>} />
              <Route path="/admin/:deptId" element={<ProtectedRoute allowedRoles={["faculty"]}><AdminPage /></ProtectedRoute>} />
              <Route path="/admin/:deptId/complaints" element={<ProtectedRoute allowedRoles={["faculty"]}><AdminComplaintListPage /></ProtectedRoute>} />
              <Route path="/admin/:deptId/analytics" element={<ProtectedRoute allowedRoles={["faculty"]}><AnalyticsPage /></ProtectedRoute>} />
              <Route path="/admin/:deptId/chatbot" element={<ProtectedRoute allowedRoles={["faculty"]}><ChatbotPage /></ProtectedRoute>} />
              <Route path="/admin/:deptId/audit-logs" element={<ProtectedRoute allowedRoles={["faculty"]}><AuditLogsPage /></ProtectedRoute>} />
              <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRoles={["faculty"]}><AuditLogsPage /></ProtectedRoute>} />
              <Route path="/view-report/:complaintId" element={<ProtectedRoute allowedRoles={["student", "faculty"]}><AdminComplaintDetailPage /></ProtectedRoute>} />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Layout>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
