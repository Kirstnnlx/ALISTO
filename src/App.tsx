import { Routes, Route, Navigate } from "react-router-dom";

// Farmer authentication pages
import RegisterPage from "./pages/auth/RegisterPage";
import LoginPage from "./pages/auth/LoginPage";
import AuthCallback from "./pages/auth/AuthCallback";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";

// Staff authentication pages
import StaffLoginPage from "./pages/auth/StaffLoginPage";
import StaffAcceptInvitePage from "./pages/auth/StaffAcceptInvitePage";

// Developer-only staff invitation page
// It Operators in real life
import StaffInvitePage from "./pages/dev/StaffInvitePage";

// Onboarding page
import OnboardingPage from "./pages/farmer/OnboardingPage";

// Dashboard pages
import FarmerDashboardPage from "./pages/farmer/FarmerDashboardPage";
import OfficeDashboardPage from "./pages/office/OfficeDashboardPage";
import ExpertDashboardPage from "./pages/expert/ExpertDashboardPage";

// Farmer reporting pages
import FarmerReportPage from "./pages/farmer/FarmerReportPage";
import FarmerReportListPage from "./pages/farmer/FarmerReportListPage";

// Route protection
import ProtectedRoute from "./components/auth/ProtectedRoute";

import FarmerProfilePage from "./pages/farmer/FarmerProfilePage";

import PrivacyNoticePage from "./pages/PrivacyNoticePage";

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/privacy" element={<PrivacyNoticePage />} />

      {/* Public Staff Auth Routes */}
      <Route path="/staff/login" element={<StaffLoginPage />} />
      <Route path="/staff/invite" element={<StaffAcceptInvitePage />} />

      {/* Developer-Only Staff Creation Route */}
      {import.meta.env.DEV && (
        <Route path="/dev/staff-invite" element={<StaffInvitePage />} />
      )}

      {/* Farmer-only routes */}
      <Route element={<ProtectedRoute allowedRoles={["farmer"]} />}>
        <Route path="/onboarding" element={<OnboardingPage />} />

        <Route
          path="/complete-profile"
          element={<Navigate to="/onboarding" replace />}
        />

        <Route path="/farmer/profile" element={<FarmerProfilePage />} />

        <Route path="/farmer/dashboard" element={<FarmerDashboardPage />} />

        {/* Farmer report submission */}
        <Route path="/farmer/report" element={<FarmerReportPage />} />

        {/* Farmer report history and progress */}
        <Route path="/farmer/reports" element={<FarmerReportListPage />} />
      </Route>

      {/* Office-only routes */}
      <Route element={<ProtectedRoute allowedRoles={["office"]} />}>
        <Route path="/office/dashboard" element={<OfficeDashboardPage />} />
      </Route>

      {/* Expert-only routes */}
      <Route element={<ProtectedRoute allowedRoles={["expert"]} />}>
        <Route path="/expert/dashboard" element={<ExpertDashboardPage />} />
      </Route>
    </Routes>
  );
}
