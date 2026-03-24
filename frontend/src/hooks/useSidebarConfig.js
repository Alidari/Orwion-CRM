import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

/**
 * Fetches company-specific departments and bars for dynamic sidebar rendering.
 * Re-fetches when activeCompanyId changes (SuperAdmin switching hotels).
 * Returns empty arrays when SuperAdmin has "Tüm Oteller" selected.
 */
export function useSidebarConfig() {
    const { activeCompanyId, isSuperAdmin, user } = useAuth();
    const [departments, setDepartments] = useState([]);
    const [bars, setBars] = useState([]);
    const [loading, setLoading] = useState(true);
    const [trigger, setTrigger] = useState(0);

    useEffect(() => {
        if (!user) return;

        // SuperAdmin "Tüm Oteller" → farklı otellerin farklı yapıları var, gösterme
        if (isSuperAdmin && !activeCompanyId) {
            setDepartments([]);
            setBars([]);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);

        const fetchData = async () => {
            try {
                const [deptRes, barRes] = await Promise.all([
                    api.get('/departments'),
                    api.get('/bar-stock/bars'),
                ]);
                if (!cancelled) {
                    setDepartments(deptRes.data || []);
                    setBars(barRes.data || []);
                }
            } catch (error) {
                console.error('Sidebar config fetch error:', error);
                // Don't clear existing data on error
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchData();
        return () => { cancelled = true; };
    }, [user, activeCompanyId, isSuperAdmin, trigger]);

    const refetch = useCallback(() => {
        setTrigger(t => t + 1);
    }, []);

    return { departments, bars, loading, refetch };
}
