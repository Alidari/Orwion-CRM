import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from './components/ui/sonner';
import Layout from './components/Layout';
import { ThemeProvider } from './components/ThemeProvider';
import Login from './pages/Login';
import SetupWizard from './pages/SetupWizard';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import TicketForm from './pages/TicketForm';
import Assets from './pages/Assets';
import AssetForm from './pages/AssetForm';
import Proposals from './pages/Proposals';
import ProposalForm from './pages/ProposalForm';
import Companies from './pages/Companies';
import CompanyForm from './pages/CompanyForm';
import CompanyWizard from './pages/CompanyWizard';
import Users from './pages/Users';
import ServiceForms from './pages/ServiceForms';
import Notifications from './pages/Notifications';
import CRM from './pages/CRM';
import CRMGuests from './pages/CRMGuests';
import CRMDepartment from './pages/CRMDepartment';
import CRMConversationsPage from './pages/CRMConversationsPage';
import BarStock from './pages/BarStock';
import GuestReservations from './pages/GuestReservations';
import CRMSurveys from './pages/CRMSurveys';
import GuestReviews from './pages/GuestReviews';
import GuestPortalSurvey from './pages/GuestPortalSurvey';
import Settings from './pages/Settings';
import AuditLogs from './pages/AuditLogs';
import Reports from './pages/Reports';
import DemoExpired from './pages/DemoExpired';
import RequestTracker from './pages/RequestTracker';
import './App.css';
import PwaInstallPrompt from './components/PwaInstallPrompt';

import GuestLogin from './pages/GuestLogin';
import GuestDashboard from './pages/GuestDashboard';
import GuestRequests from './pages/GuestRequests';
import GuestNewRequest from './pages/GuestNewRequest';
import GuestMenuView from './pages/GuestMenuView';
import GuestMyReservations from './pages/GuestMyReservations';
import GuestLeaveReview from './pages/GuestLeaveReview';

function ProtectedRoute({ children }) {
    const { isAuthenticated, loading, isGuest } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orwion-green"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (isGuest) {
        return <Navigate to="/guest/dashboard" replace />;
    }

    return <Layout>{children}</Layout>;
}

function SuperAdminRoute({ children }) {
    const { isAuthenticated, loading, isSuperAdmin, isGuest } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orwion-green"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (isGuest) {
        return <Navigate to="/guest/dashboard" replace />;
    }

    if (!isSuperAdmin) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Layout>{children}</Layout>;
}

function GuestRoute({ children }) {
    const { isAuthenticated, loading, isGuest } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orwion-green"></div>
            </div>
        );
    }

    if (!isAuthenticated || !isGuest) {
        return <Navigate to="/guest/login" replace />;
    }

    return children;
}

function PublicRoute({ children }) {
    const { isAuthenticated, loading, isGuest } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orwion-green"></div>
            </div>
        );
    }

    if (isAuthenticated) {
        return isGuest ? <Navigate to="/guest/dashboard" replace /> : <Navigate to="/dashboard" replace />;
    }

    return children;
}

function AppRoutes() {
    const { isInitialized } = useAuth();

    if (isInitialized === false) {
        return (
            <Routes>
                <Route path="/setup" element={<SetupWizard />} />
                <Route path="*" element={<Navigate to="/setup" replace />} />
            </Routes>
        );
    }

    return (
        <Routes>
            <Route path="/setup" element={<Navigate to="/login" replace />} />

            {/* Public Routes */}
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/demo-expired" element={<DemoExpired />} />
            <Route path="/track/:token" element={<RequestTracker />} />
            <Route path="/guest/login" element={<PublicRoute><GuestLogin /></PublicRoute>} />

            {/* Guest Portal Routes */}
            <Route path="/guest/dashboard" element={<GuestRoute><GuestDashboard /></GuestRoute>} />
            <Route path="/guest/requests" element={<GuestRoute><GuestRequests /></GuestRoute>} />
            <Route path="/guest/new-request" element={<GuestRoute><GuestNewRequest /></GuestRoute>} />
            <Route path="/guest/survey/:id" element={<GuestRoute><GuestPortalSurvey /></GuestRoute>} />
            <Route path="/guest/menu" element={<GuestRoute><GuestMenuView /></GuestRoute>} />
            <Route path="/guest/my-reservations" element={<GuestRoute><GuestMyReservations /></GuestRoute>} />
            <Route path="/guest/leave-review" element={<GuestRoute><GuestLeaveReview /></GuestRoute>} />

            {/* Protected Routes (Staff) */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

            {/* IT Danışmanlık */}
            <Route path="/tickets" element={<ProtectedRoute><Tickets /></ProtectedRoute>} />
            <Route path="/tickets/new" element={<ProtectedRoute><TicketForm /></ProtectedRoute>} />
            <Route path="/tickets/:id" element={<ProtectedRoute><TicketForm /></ProtectedRoute>} />

            <Route path="/assets" element={<ProtectedRoute><Assets /></ProtectedRoute>} />
            <Route path="/assets/new" element={<ProtectedRoute><AssetForm /></ProtectedRoute>} />
            <Route path="/assets/:id" element={<ProtectedRoute><AssetForm /></ProtectedRoute>} />

            <Route path="/proposals" element={<ProtectedRoute><Proposals /></ProtectedRoute>} />
            <Route path="/proposals/new" element={<ProtectedRoute><ProposalForm /></ProtectedRoute>} />
            <Route path="/proposals/:id" element={<ProtectedRoute><ProposalForm /></ProtectedRoute>} />

            <Route path="/companies" element={<SuperAdminRoute><Companies /></SuperAdminRoute>} />
            <Route path="/companies/new" element={<SuperAdminRoute><CompanyWizard /></SuperAdminRoute>} />
            <Route path="/companies/:id" element={<SuperAdminRoute><CompanyForm /></SuperAdminRoute>} />

            <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />

            <Route path="/service-forms" element={<ProtectedRoute><ServiceForms /></ProtectedRoute>} />

            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

            {/* CRM Routes */}
            <Route path="/crm" element={<ProtectedRoute><CRM /></ProtectedRoute>} />
            <Route path="/crm/guests" element={<ProtectedRoute><CRMGuests /></ProtectedRoute>} />
            <Route path="/crm/requests" element={<ProtectedRoute><CRM /></ProtectedRoute>} />
            <Route path="/crm/conversations" element={<ProtectedRoute><CRMConversationsPage /></ProtectedRoute>} />
            <Route path="/crm/dept/:deptId" element={<ProtectedRoute><CRMDepartment /></ProtectedRoute>} />

            {/* Bar Stok Routes */}
            <Route path="/bar/:barId" element={<ProtectedRoute><BarStock /></ProtectedRoute>} />

            {/* Guestrelation Routes */}
            <Route path="/guest/reservations" element={<ProtectedRoute><GuestReservations /></ProtectedRoute>} />
            <Route path="/crm/surveys" element={<ProtectedRoute><CRMSurveys /></ProtectedRoute>} />
            <Route path="/guest/reviews" element={<ProtectedRoute><GuestReviews /></ProtectedRoute>} />

            {/* Ayarlar */}
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

            {/* İşlem Geçmişi */}
            <Route path="/audit-logs" element={<ProtectedRoute><AuditLogs /></ProtectedRoute>} />

            {/* Raporlar */}
            <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />

            {/* Redirects */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    );
}


function App() {
    return (
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
            <BrowserRouter>
                <AuthProvider>
                    <AppRoutes />
                    <PwaInstallPrompt />
                    <Toaster position="top-right" richColors closeButton />
                </AuthProvider>
            </BrowserRouter>
        </ThemeProvider>
    );
}

export default App;
