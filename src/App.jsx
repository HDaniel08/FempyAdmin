// src/App.jsx

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SuperAdminProvider } from "./context/SuperAdminProvider";
import ProtectedRoute from "./routes/ProtectedRoute";
import SuperAdminRoute from "./routes/SuperAdminRoute";
import AdminLayout from "./layout/AdminLayout";

import LoginPage from "./pages/LoginPage";
import SuperAdminLoginPage from "./pages/SuperAdminLoginPage";
import SuperAdminPage from "./pages/SuperAdminPage";
import DashboardPage from "./pages/DashboardPage";
import UsersPage from "./pages/UsersPage";
import OrganizationPage from "./pages/OrganizationPage";
import SettingsPage from "./pages/SettingsPage";
import { ToastProvider } from "./components/ui/ToastProvider";

import "./styles/globals.css";

export default function App() {
  return (
    <AuthProvider>
      <SuperAdminProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/super-admin/login"
                element={<SuperAdminLoginPage />}
              />
              <Route
                path="/super-admin"
                element={<Navigate to="/super-admin/dashboard" replace />}
              />
              <Route
                path="/super-admin/dashboard"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="dashboard" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/inspector"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="inspector" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/content"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="content" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/versions"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="versions" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/tenants"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="tenants" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/campaigns"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="campaigns" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/daily-question-campaigns"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="daily-question-campaigns" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/push"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="push" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/email"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="email" />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="/super-admin/audit"
                element={
                  <SuperAdminRoute>
                    <SuperAdminPage view="audit" />
                  </SuperAdminRoute>
                }
              />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="organization" element={<OrganizationPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </SuperAdminProvider>
    </AuthProvider>
  );
}
