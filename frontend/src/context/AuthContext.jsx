import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, setupAPI } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [activeCompanyId, setActiveCompanyId] = useState(localStorage.getItem('activeCompanyId') || null);
    const [loading, setLoading] = useState(true);
    const [isInitialized, setIsInitialized] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');

        setupAPI.getStatus().then((res) => {
            setIsInitialized(res.data.isInitialized);
        }).catch(err => {
            console.error('Setup status error', err);
        });

        if (token && storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);

            // Non-super_admin users are always locked to their own company
            if (parsedUser.role !== 'super_admin') {
                setActiveCompanyId(parsedUser.companyId);
            }

            authAPI.getMe()
                .then(res => {
                    setUser(res.data);
                    localStorage.setItem('user', JSON.stringify(res.data));
                    if (res.data.role !== 'super_admin') {
                        // admin, technician, customer: always locked to own company
                        setActiveCompanyId(res.data.companyId);
                        localStorage.setItem('activeCompanyId', res.data.companyId);
                    } else {
                        // super_admin: default to null (Tüm Oteller) if not explicitly set
                        const stored = localStorage.getItem('activeCompanyId');
                        if (stored) {
                            setActiveCompanyId(stored);
                        } else {
                            setActiveCompanyId(null);
                            localStorage.removeItem('activeCompanyId');
                        }
                    }
                })
                .catch(() => {
                    logout();
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const setCompanyContext = (companyId) => {
        setActiveCompanyId(companyId);
        if (companyId) {
            localStorage.setItem('activeCompanyId', companyId);
        } else {
            localStorage.removeItem('activeCompanyId');
        }
    };

    const login = async (email, password) => {
        const response = await authAPI.login({ email, password });
        const { access_token, user: userData } = response.data;
        localStorage.setItem('token', access_token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        // Set context based on role
        if (userData.role === 'super_admin') {
            setCompanyContext(null); // Default to Tüm Oteller
        } else {
            setCompanyContext(userData.companyId);
        }
        return userData;
    };

    const guestLogin = async (roomNumber, lastName) => {
        const response = await authAPI.guestLogin({ roomNumber, lastName });
        const { access_token, guest: guestData } = response.data;
        localStorage.setItem('token', access_token);
        localStorage.setItem('user', JSON.stringify({ ...guestData, role: 'guest' }));
        setUser({ ...guestData, role: 'guest' });
        setCompanyContext(guestData.companyId);
        return guestData;
    };

    const register = async (data) => {
        const response = await authAPI.register(data);
        const { access_token, user: userData } = response.data;
        localStorage.setItem('token', access_token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        setCompanyContext(userData.companyId);
        return userData;
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('activeCompanyId');
        setUser(null);
        setActiveCompanyId(null);
    };

    const isSuperAdmin = user?.role === 'super_admin';
    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
    const isTechnician = user?.role === 'technician';
    const isCustomer = user?.role === 'customer';
    const isGuest = user?.role === 'guest';

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            activeCompanyId,
            setCompanyContext,
            login,
            guestLogin,
            register,
            logout,
            isSuperAdmin,
            isAdmin,
            isTechnician,
            isCustomer,
            isGuest,
            isAuthenticated: !!user,
            isInitialized,
            setIsInitialized,
            activeModules: user?.activeModules || [],
            allowedModules: user?.allowedModules || null,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
