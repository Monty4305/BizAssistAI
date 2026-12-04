import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { BusinessProvider } from "./context/BusinessContext";
import { PublicLayout } from "./layouts/PublicLayout";
import { AdminLayout } from "./layouts/AdminLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { HomePage } from "./pages/HomePage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminOverviewPage } from "./pages/AdminOverviewPage";
import { AdminLeadsPage } from "./pages/AdminLeadsPage";
import { AdminConversationsPage } from "./pages/AdminConversationsPage";
import { AdminTasksPage } from "./pages/AdminTasksPage";
import { AdminAutomationLogsPage } from "./pages/AdminAutomationLogsPage";
import { AdminKnowledgePage } from "./pages/AdminKnowledgePage";
import { AdminSettingsPage } from "./pages/AdminSettingsPage";

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BusinessProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="leads" element={<AdminLeadsPage />} />
              <Route path="conversations" element={<AdminConversationsPage />} />
              <Route path="tasks" element={<AdminTasksPage />} />
              <Route path="automation-logs" element={<AdminAutomationLogsPage />} />
              <Route path="knowledge" element={<AdminKnowledgePage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </BusinessProvider>
    </AuthProvider>
  );
};

export default App;
