import axios from "axios";
import type { AuthResponse, User, UserProfile, Offer } from "../types";

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    headers: { "Content-Type": "application/json" },
    withCredentials: true,
});

const PYTHON_API = axios.create({
    baseURL: import.meta.env.VITE_PYTHON_URL || "http://localhost:8000",
    headers: { "Content-Type": "application/json" },
});

// Redirect to login on 401 (except for the initial "me" check)
API.interceptors.response.use(
    (res) => res,
    (err) => {
        const isAuthCheck = err.config?.url?.endsWith("/api/auth/me");
        if (err.response?.status === 401 && !isAuthCheck) {
            window.location.href = "/login";
        }
        return Promise.reject(err);
    }
);

// ─── Auth ────────────────────────────────────────────────
export const authApi = {
    login: (email: string, password: string) =>
        API.post<AuthResponse>("/api/auth/login", { email, password }).then(
            (r) => r.data
        ),

    register: (
        firstName: string,
        lastName: string,
        email: string,
        password: string
    ) =>
        API.post<AuthResponse>("/api/auth/register", {
            firstName,
            lastName,
            email,
            password,
        }).then((r) => r.data),

    me: () => API.get<{ user: User }>("/api/auth/me").then((r) => r.data),

    logout: () => API.post("/api/auth/logout").then((r) => r.data),
};

// ─── Profile ─────────────────────────────────────────────
export const profileApi = {
    get: () => API.get<UserProfile>("/api/users/profile").then((r) => r.data),

    update: (profile: Partial<UserProfile>) =>
        API.put<UserProfile>("/api/users/profile", profile).then((r) => r.data),
};

// ─── Offers ───────────────────────────────────────────────
export const offersApi = {
    getAll: (page = 1, limit = 20) =>
        API.get<{ offers: Offer[]; total: number }>("/api/offers", {
            params: { page, limit },
        }).then((r) => r.data),

    getById: (id: number) =>
        API.get<Offer>(`/api/offers/${id}`).then((r) => r.data),

    getSaved: () =>
        API.get<Offer[]>("/api/offers/saved").then((r) => r.data),

    saveOffer: (offerId: number) =>
        API.post(`/api/offers/${offerId}/save`).then((r) => r.data),

    unsaveOffer: (offerId: number) =>
        API.delete(`/api/offers/${offerId}/save`).then((r) => r.data),
};

// ─── Admin ────────────────────────────────────────────────
export const adminApi = {
    getUsers: () =>
        API.get<User[]>("/api/admin/users").then((r) => r.data),

    updateUser: (id: number, data: Partial<User>) =>
        API.put<User>(`/api/admin/users/${id}`, data).then((r) => r.data),

    deleteUser: (id: number) =>
        API.delete(`/api/admin/users/${id}`).then((r) => r.data),

    getOffers: () =>
        API.get<Offer[]>("/api/admin/offers").then((r) => r.data),

    deleteOffer: (id: number) =>
        API.delete(`/api/admin/offers/${id}`).then((r) => r.data),

    importCSV: (file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        return API.post("/api/admin/offers/import-csv", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        }).then((r) => r.data);
    },
};

// ─── Scoring (Python microservice) ───────────────────────
export const scoringApi = {
    similarity: (textA: string, textB: string) =>
        PYTHON_API.post<{ score: number; are_similar: boolean }>("/similarity", {
            text_a: textA,
            text_b: textB,
        }).then((r) => r.data),

    health: () =>
        PYTHON_API.get<{ status: string }>("/health").then((r) => r.data),
};
