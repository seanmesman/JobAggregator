import axios from "axios";
import type { AuthResponse, User, UserProfile, Job } from "../types";

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
    headers: { "Content-Type": "application/json" },
});

const PYTHON_API = axios.create({
    baseURL: import.meta.env.VITE_PYTHON_URL || "http://localhost:8000",
    headers: { "Content-Type": "application/json" },
});

// Attach JWT on every request
API.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Redirect to login on 401
API.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem("token");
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

    me: () => API.get<User>("/api/auth/me").then((r) => r.data),
};

// ─── Profile ─────────────────────────────────────────────
export const profileApi = {
    get: () => API.get<UserProfile>("/api/users/profile").then((r) => r.data),

    update: (profile: Partial<UserProfile>) =>
        API.put<UserProfile>("/api/users/profile", profile).then((r) => r.data),
};

// ─── Jobs ─────────────────────────────────────────────────
export const jobsApi = {
    getAll: (page = 1, limit = 20) =>
        API.get<{ jobs: Job[]; total: number }>("/api/jobs", {
            params: { page, limit },
        }).then((r) => r.data),

    getById: (id: string) =>
        API.get<Job>(`/api/jobs/${id}`).then((r) => r.data),

    getSaved: () =>
        API.get<Job[]>("/api/jobs/saved").then((r) => r.data),

    saveJob: (jobId: string) =>
        API.post(`/api/jobs/${jobId}/save`).then((r) => r.data),

    unsaveJob: (jobId: string) =>
        API.delete(`/api/jobs/${jobId}/save`).then((r) => r.data),
};

// ─── Admin ────────────────────────────────────────────────
export const adminApi = {
    getUsers: () =>
        API.get<User[]>("/api/admin/users").then((r) => r.data),

    updateUser: (id: number, data: Partial<User>) =>
        API.put<User>(`/api/admin/users/${id}`, data).then((r) => r.data),

    deleteUser: (id: number) =>
        API.delete(`/api/admin/users/${id}`).then((r) => r.data),

    getJobs: () =>
        API.get<Job[]>("/api/admin/jobs").then((r) => r.data),

    deleteJob: (id: string) =>
        API.delete(`/api/admin/jobs/${id}`).then((r) => r.data),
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