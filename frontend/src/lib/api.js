import axios from 'axios';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8001';
const API_BASE = `${BACKEND_URL}/api`;

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    const activeCompanyId = localStorage.getItem('activeCompanyId');

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    if (activeCompanyId && !config.headers['x-company-id']) {
        config.headers['x-company-id'] = activeCompanyId;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const isGuestPath = window.location.pathname.startsWith('/guest');
            localStorage.removeItem('token');
            localStorage.removeItem('user');

            // Login sayfalarındayken zaten hata mesajı gösteriliyor, redirect yapma
            if (!window.location.pathname.includes('login')) {
                window.location.href = isGuestPath ? '/guest/login' : '/login';
            }
        }
        return Promise.reject(error);
    }
);

export const authAPI = {
    login: (data) => api.post('/auth/login', data),
    guestLogin: (data) => api.post('/auth/guest/login', data),
    register: (data) => api.post('/auth/register', data),
    getMe: () => api.get('/auth/me'),
};

export const setupAPI = {
    getStatus: () => api.get('/setup/status'),
    init: (data) => api.post('/setup/init', data),
};

export const companiesAPI = {
    getAll: (includeDemo = false) => api.get('/companies', { params: includeDemo ? { includeDemo: 'true' } : {} }),
    getOne: (id) => api.get(`/companies/${id}`),
    create: (data) => api.post('/companies', data),
    update: (id, data) => api.patch(`/companies/${id}`, data),
    delete: (id) => api.delete(`/companies/${id}`),
};

export const usersAPI = {
    getAll: () => api.get('/users'),
    getTechnicians: () => api.get('/users/technicians'),
    create: (data) => api.post('/users/create', data),
    delete: (id) => api.delete(`/users/${id}`),
};

export const assetsAPI = {
    getAll: (params) => api.get('/assets', { params }),
    getOne: (id) => api.get(`/assets/${id}`),
    create: (data) => api.post('/assets', data),
    update: (id, data) => api.patch(`/assets/${id}`, data),
    delete: (id) => api.delete(`/assets/${id}`),
};

export const ticketsAPI = {
    getAll: (params) => api.get('/tickets', { params }),
    getOne: (id) => api.get(`/tickets/${id}`),
    create: (data) => api.post('/tickets', data),
    update: (id, data) => api.patch(`/tickets/${id}`, data),
    delete: (id) => api.delete(`/tickets/${id}`),
};

export const serviceFormsAPI = {
    getAll: (params) => api.get('/service-forms', { params }),
    create: (data) => api.post('/service-forms', data),
    sign: (id, signature) => {
        const formData = new FormData();
        formData.append('signature', signature);
        return api.put(`/service-forms/${id}/sign`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
};

export const proposalsAPI = {
    getAll: (params) => api.get('/proposals', { params }),
    getOne: (id) => api.get(`/proposals/${id}`),
    create: (data) => api.post('/proposals', data),
    update: (id, data) => api.patch(`/proposals/${id}`, data),
    delete: (id) => api.delete(`/proposals/${id}`),
    downloadPdf: (id) => api.get(`/proposals/${id}/pdf`, { responseType: 'blob' }),
};

export const notificationsAPI = {
    getAll: () => api.get('/notifications'),
    markRead: (id) => api.patch(`/notifications/${id}/read`),
    markAllRead: () => api.patch('/notifications/read-all'),
};

export const demoAPI = {
    create: (dto) => api.post('/demo/create', dto),
    cleanup: (id) => api.delete(`/demo/${id}/cleanup`),
    expire: (id) => api.patch(`/demo/${id}/expire`),
    list: () => api.get('/demo/list'),
};

export const inventoryAPI = {
    getAll: (params) => api.get('/inventory', { params }),
    getOne: (id) => api.get(`/inventory/${id}`),
    create: (data) => api.post('/inventory', data),
    update: (id, data) => api.patch(`/inventory/${id}`, data),
    delete: (id) => api.delete(`/inventory/${id}`),
};

export const dashboardAPI = {
    getStats: () => api.get('/dashboard/stats'),
};

export const crmAPI = {
    getRequests: (params) => api.get('/crm/requests', { params }),
    getOne: (id) => api.get(`/crm/requests/${id}`),
    create: (data) => api.post('/crm/requests', data),
    update: (id, data) => api.patch(`/crm/requests/${id}`, data),
    delete: (id) => api.delete(`/crm/requests/${id}`),
    getStats: (period) => api.get('/crm/stats', { params: { period } }),
    translate: (text) => {
        const formData = new FormData();
        formData.append('text', text);
        return api.post('/crm/translate', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
};

export const barStockAPI = {
    get: (barId, params) => api.get(`/bar-stock/${barId}`, { params }),
    save: (barId, data) => api.post(`/bar-stock/${barId}`, data),
    export: (barId, params) => api.get(`/bar-stock/${barId}/export`, { params, responseType: 'blob' }),
};

export const reservationsAPI = {
    getAll: (params) => api.get('/guest/reservations', { params }),
    create: (data) => api.post('/guest/reservations', data),
    update: (id, data) => api.put(`/guest/reservations/${id}`, data),
    delete: (id) => api.delete(`/guest/reservations/${id}`),
};

export const reviewsAPI = {
    getAll: (params) => api.get('/guest/reviews', { params }),
    create: (data) => api.post('/guest/reviews', data),
    updateResponse: (id, data) => api.put(`/guest/reviews/${id}/response`, data),
    fetchGoogle: () => api.get('/guest/reviews/fetch-google'),
};

export const menuAPI = {
    getRestaurants: () => api.get('/restaurants'),
    getMenu: (restaurantId) => api.get(`/restaurants/${restaurantId}/menu`),
    addItem: (restaurantId, data) => api.post(`/restaurants/${restaurantId}/menu`, data),
    updateItem: (id, data) => api.put(`/restaurants/menu/${id}`, data),
    deleteItem: (id) => api.delete(`/restaurants/menu/${id}`),
    uploadImage: (id, formData) => api.post(`/restaurants/menu/${id}/upload-image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
};

export const uploadAPI = {
    upload: (file) => {
        const formData = new FormData();
        formData.append('file', file);
        return api.post('/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    getFile: (id) => api.get(`/files/${id}`),
};

export const whatsappAPI = {
    getLanguages: (companyId) => api.get('/integrations/whatsapp/templates/languages', { headers: companyId ? { 'x-company-id': companyId } : {} }),
    getTemplates: (companyId) => api.get('/integrations/whatsapp/templates', { headers: companyId ? { 'x-company-id': companyId } : {} }),
    createTemplate: (data, companyId) => api.post('/integrations/whatsapp/templates', data, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    updateTemplate: (id, data, companyId) => api.patch(`/integrations/whatsapp/templates/${id}`, data, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    deleteTemplate: (id, companyId) => api.delete(`/integrations/whatsapp/templates/${id}`, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    addTranslation: (templateId, data, companyId) => api.post(`/integrations/whatsapp/templates/${templateId}/translations`, data, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    syncTranslationStatus: (templateId, id, companyId) => api.get(`/integrations/whatsapp/templates/${templateId}/translations/${id}/sync`, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    translateBulk: (templateId, data, companyId) => api.post(`/integrations/whatsapp/templates/${templateId}/translate-bulk`, data, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    getRules: (companyId) => api.get('/integrations/whatsapp/templates/rules', { headers: companyId ? { 'x-company-id': companyId } : {} }),
    createRule: (data, companyId) => api.post('/integrations/whatsapp/templates/rules', data, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    updateRule: (id, data, companyId) => api.patch(`/integrations/whatsapp/templates/rules/${id}`, data, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    deleteRule: (id, companyId) => api.delete(`/integrations/whatsapp/templates/rules/${id}`, { headers: companyId ? { 'x-company-id': companyId } : {} }),
    previewRule: (data, companyId) => api.post('/integrations/whatsapp/templates/rules/preview', data, { headers: companyId ? { 'x-company-id': companyId } : {} }),
};

export const guestsAPI = {
    getAll: (search) => api.get('/crm/guests', { params: search ? { search } : {} }),
};

export const conversationsAPI = {
    getAll: () => api.get('/crm/conversations'),
    getMessages: (guestId) => api.get(`/crm/conversations/${guestId}/messages`),
    sendMessage: (guestId, content) => api.post(`/crm/conversations/${guestId}/messages`, { content }),
    sendTemplateMessage: (guestId, templateId, languageId, variables) =>
        api.post(`/crm/conversations/${guestId}/messages/template`, { templateId, languageId, variables }),
    markAsRead: (guestId) => api.patch(`/crm/conversations/${guestId}/read`),
    toggleAi: (guestId, aiEnabled) => api.patch(`/crm/conversations/${guestId}/ai-toggle`, { aiEnabled }),
};

export default api;

export const auditLogsAPI = {
    getAll: (params) => api.get('/audit-logs', { params }),
    getEntityTypes: () => api.get('/audit-logs/entity-types'),
};

export const reportsAPI = {
    getTicketsSummary: () => api.get('/reports/tickets-summary'),
    getGuestRequestsSummary: () => api.get('/reports/guest-requests-summary'),
    getMonthlyActivity: () => api.get('/reports/monthly-activity'),
    getDepartmentPerformance: () => api.get('/reports/department-performance'),
    getResolutionTimeStats: () => api.get('/reports/resolution-time'),
    getExportData: (type) => api.get('/reports/export', { params: { type } }),
};
