
import { Routes, Route } from "react-router-dom";
import RegisterPage from "./pages/auth/RegisterPage";
import CompleteProfilePage from "./pages/auth/CompleteProfilePage";
import AuthCallback from "./pages/auth/AuthCallback";
import TestProfilePage from "./pages/auth/TestProfilePage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RegisterPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/complete-profile" element={<CompleteProfilePage />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/test-profile" element={<TestProfilePage />} />
    </Routes>
  );
}
