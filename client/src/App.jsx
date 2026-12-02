import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { RoleRoute } from './components/layout/RouteGuards';
import { PortalLayout } from './components/layout/PortalLayout';

import ExpertHomePage from './pages/ExpertHomePage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import FarmerLoginPage from './pages/auth/FarmerLoginPage';
import FarmerRegisterPage from './pages/auth/FarmerRegisterPage';
import FarmerProfilePage from './pages/auth/FarmerProfilePage';

import DashboardPage from './pages/DashboardPage';

import FeedPlanWizardPage from './pages/feedplan/FeedPlanWizardPage';
import FeedPlanResultPage from './pages/feedplan/FeedPlanResultPage';

import AdminIngredientsPage from './pages/admin/AdminIngredientsPage';
import AdminIngredientPricesPage from './pages/admin/AdminIngredientPricesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminTranslationsPage from './pages/admin/AdminTranslationsPage';
import AdminFeedPlansPage from './pages/admin/AdminFeedPlansPage';

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Farmer and Expert Shell */}
              <Route element={<AppShell />}>
                {/* Farmer Authentication Routes */}
                <Route path="/login" element={<FarmerLoginPage />} />
                <Route path="/register" element={<FarmerRegisterPage />} />
                <Route path="/profile" element={<FarmerProfilePage />} />
                <Route path="/register/verify" element={<Navigate to="/login" replace />} />

                {/* Farmer-First Public Routes (No Login Required) */}
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/feed-plan" element={<FeedPlanWizardPage />} />
                <Route path="/feed-plan/result" element={<FeedPlanResultPage />} />
                <Route path="/feed-plans" element={<Navigate to="/feed-plan" replace />} />
                <Route path="/feed-plans/:id" element={<Navigate to="/feed-plan" replace />} />
                <Route path="/analytics" element={<Navigate to="/expert-home" replace />} />

                {/* Expert Home Page (Login for Vet Experts & Admins; Control Center when authenticated) */}
                <Route path="/expert-home" element={<ExpertHomePage />} />
                <Route path="/expert" element={<Navigate to="/expert-home" replace />} />

                {/* Dedicated Administrator Portal */}
                <Route
                  path="/admin"
                  element={
                    <RoleRoute minRole="ADMIN">
                      <AdminDashboardPage />
                    </RoleRoute>
                  }
                />

                {/* Role-Protected Veterinary & Administrative Routes with Portal Sidebar */}
                <Route element={<PortalLayout />}>
                  <Route
                    path="/admin/ingredients"
                    element={
                      <RoleRoute minRole="VET_EXPERT">
                        <AdminIngredientsPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/admin/ingredients/:id/prices"
                    element={
                      <RoleRoute minRole="VET_EXPERT">
                        <AdminIngredientPricesPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/admin/prices"
                    element={
                      <RoleRoute minRole="VET_EXPERT">
                        <AdminIngredientPricesPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <RoleRoute minRole="ADMIN">
                        <AdminUsersPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/admin/feed-plans"
                    element={
                      <RoleRoute minRole="VET_EXPERT">
                        <AdminFeedPlansPage />
                      </RoleRoute>
                    }
                  />
                  <Route
                    path="/admin/translations"
                    element={
                      <RoleRoute minRole="VET_EXPERT">
                        <AdminTranslationsPage />
                      </RoleRoute>
                    }
                  />
                </Route>
              </Route>

              {/* Default redirects */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
