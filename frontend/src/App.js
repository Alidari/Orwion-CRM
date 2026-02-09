import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from './components/ui/sonner';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import TicketForm from './pages/TicketForm';
import Assets from './pages/Assets';
import AssetForm from './pages/AssetForm';
import Proposals from './pages/Proposals';
import ProposalForm from './pages/ProposalForm';
import Companies from './pages/Companies';
import CompanyForm from './pages/CompanyForm';
import Users from './pages/Users';
import ServiceForms from './pages/ServiceForms';
import Notifications from './pages/Notifications';
import CRM from './pages/CRM';
import CRMGuests from './pages/CRMGuests';
import CRMDepartment from './pages/CRMDepartment';
import BarStock from './pages/BarStock';
import GuestReservations from './pages/GuestReservations';
import GuestReviews from './pages/GuestReviews';
import './App.css';

function ProtectedRoute({ children }) {
    const { isAuthenticated, loading } = useAuth();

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

    return <Layout>{children}</Layout>;
}

function PublicRoute({ children }) {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orwion-green"></div>
            </div>
        );
    }

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}

function AppRoutes() {
    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

            {/* Protected Routes */}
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
            
            <Route path="/companies" element={<ProtectedRoute><Companies /></ProtectedRoute>} />
            <Route path="/companies/new" element={<ProtectedRoute><CompanyForm /></ProtectedRoute>} />
            <Route path="/companies/:id" element={<ProtectedRoute><CompanyForm /></ProtectedRoute>} />
            
            <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
            
            <Route path="/service-forms" element={<ProtectedRoute><ServiceForms /></ProtectedRoute>} />
            
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            
            {/* CRM Routes */}
            <Route path="/crm" element={<ProtectedRoute><CRM /></ProtectedRoute>} />
            <Route path="/crm/guests" element={<ProtectedRoute><CRMGuests /></ProtectedRoute>} />
            <Route path="/crm/requests" element={<ProtectedRoute><CRM /></ProtectedRoute>} />
            <Route path="/crm/dept/:deptId" element={<ProtectedRoute><CRMDepartment /></ProtectedRoute>} />
            
            {/* Bar Stok Routes */}
            <Route path="/bar/:barId" element={<ProtectedRoute><BarStock /></ProtectedRoute>} />
            
            {/* Guestrelation Routes */}
            <Route path="/guest/reservations" element={<ProtectedRoute><GuestReservations /></ProtectedRoute>} />
            <Route path="/guest/surveys" element={<ProtectedRoute><div className="p-8 text-center text-slate-500">Anketler modülü yakında...</div></ProtectedRoute>} />
            <Route path="/guest/reviews" element={<ProtectedRoute><GuestReviews /></ProtectedRoute>} />
            
            {/* Yönetim Routes */}
            <Route path="/management/settings" element={<ProtectedRoute><div className="p-8 text-center text-slate-500">Ayarlar yakında...</div></ProtectedRoute>} />
            <Route path="/management/reports" element={<ProtectedRoute><div className="p-8 text-center text-slate-500">Raporlar yakında...</div></ProtectedRoute>} />

            {/* Redirects */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
                <Toaster position="top-right" richColors />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
