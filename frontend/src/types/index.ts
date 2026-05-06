export interface User {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    role: "user" | "admin";
}

export interface UserProfile {
    skills: string[];
    languages: { lang: string; level: string }[];
    workModes: string[];
    contracts: string[];
    city: string;
    salaryMin: number;
    salaryMax: number;
}

export interface Job {
    id: string;
    title: string;
    company: { name: string; logo?: string };
    location: string;
    contractType: string;
    description: string;
    skills: string[];
    remote?: string;
    salary?: string;
    url: string;
    publishedAt?: string;
    score?: number;
    saved?: boolean;
}

export interface AuthResponse {
    token: string;
    user: User;
}

export interface ApiError {
    message: string;
    status: number;
}