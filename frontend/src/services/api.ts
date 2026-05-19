



import axios from 'axios';
import type { AuthResponse, User, UserProfile, Offer } from '../types';

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
});

// Redirect to login on 401 (except for auth-related calls)
API.interceptors.response.use(
    (res) => res,
    (err) => {
        const url = err.config?.url || '';
        const isAuthCall = url.endsWith('/api/users/me') || url.endsWith('/api/auth/login') || url.endsWith('/api/auth/register');

        if (err.response?.status === 401 && !isAuthCall) {
            window.location.href = '/login';
        }
        return Promise.reject(err);
    },
);

// ─── Auth ────────────────────────────────────────────────
export const authApi = {
    login: (email: string, password: string) => API.post<AuthResponse>('/api/auth/login', { email, password }).then((r) => r.data),

    register: (firstName: string, lastName: string, email: string, password: string) =>
        API.post<AuthResponse>('/api/auth/register', {
            firstName,
            lastName,
            email,
            password,
        }).then((r) => r.data),

    logout: () => API.post('/api/auth/logout').then((r) => r.data),
};

// ─── Profile ─────────────────────────────────────────────
export const profileApi = {
    getMe: () => API.get<UserProfile & User>('/api/users/me').then((r) => r.data),

    update: (profile: Partial<UserProfile>) => API.put<UserProfile>('/api/users', profile).then((r) => r.data),
};

// ─── Offers ───────────────────────────────────────────────
export const offersApi = {
    getAll: (
        params: {
            page?: number;
            limit?: number;
            search?: string;
            contractType?: string;
            location?: string;
            source?: string;
            salaryMin?: number;
            salaryMax?: number;
        } = {},
    ) =>
        API.get<{ offers: Offer[]; total: number }>('/api/offers', {
            params,
        }).then((r) => r.data),

    getById: (id: number) => API.get<Offer>(`/api/offers/${id}`).then((r) => r.data),

    getSaved: () => API.get<Offer[]>('/api/offers/saved').then((r) => r.data),

    saveOffer: (offerId: number) => API.post(`/api/offers/${offerId}/save`).then((r) => r.data),

    unsaveOffer: (offerId: number) => API.delete(`/api/offers/${offerId}/save`).then((r) => r.data),
};

// ─── Admin ────────────────────────────────────────────────
export const adminApi = {
    // Users
    getUsers: (params: { page?: number; limit?: number; search?: string; role?: string } = {}) =>
        API.get<{ 
            users: User[]; 
            pagination: { page: number; limit: number; total: number; totalPages: number } 
        }>('/api/admin/users', { params }).then((r) => r.data),

    getUser: (id: number) => API.get<{ user: User }>(`/api/admin/users/${id}`).then((r) => r.data),

    updateUserRole: (id: number, role: 'user' | 'admin') => API.put<{ message: string; user: User }>(`/api/admin/users/${id}/role`, { role }).then((r) => r.data),

    deleteUser: (id: number) => API.delete(`/api/admin/users/${id}`).then((r) => r.data),

    // Offers
    getOffers: (params: { page?: number; limit?: number; search?: string; isActive?: boolean } = {}) =>
        API.get<{ 
            offers: Offer[]; 
            pagination: { page: number; limit: number; total: number; totalPages: number } 
        }>('/api/admin/offers', { params }).then((r) => r.data),

    toggleOfferActive: (id: number, isActive: boolean) =>
        API.patch<{ message: string; offer: Offer }>(`/api/admin/offers/${id}/active`, { is_active: isActive }).then((r) => r.data),

    deleteOffer: (id: number) => API.delete(`/api/admin/offers/${id}`).then((r) => r.data),

    importCSV: (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        return API.post<{ message: string; inserted: number; updated: number; errors: number }>('/api/admin/offers/import-csv', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }).then((r) => r.data);
    },

    // Ingestion
    triggerIngestion: () =>
        API.post<{ message: string; stats?: { inserted: number; updated: number; total: number; errors: number } }>('/api/admin/ingest').then((r) => r.data),

    // Stats
    getStats: () =>
        API.get<{
            totalOffers: number;
            totalUsers: number;
            activeOffersCount: number;
            offersPerSource: Record<string, number>;
            offersPerContractType: Record<string, number>;
            recentUsers: User[];
        }>('/api/admin/stats').then((r) => r.data),
    };