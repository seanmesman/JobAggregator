export interface User {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    role: 'user' | 'admin';
}

export interface UserProfile {
    firstName?: string;
    lastName?: string;
    bio: string;
    skills: string[];
    languages: string[];
    city: string;
}

export interface Offer {
    id: number;
    external_id: string;
    title: string;
    company: string;
    location: string;
    contract_type: string;
    description: string;
    skills?: string[]; // Optionnel car absent de certaines sources
    salary_min?: number;
    salary_max?: number;
    source: string;
    published_at?: string;
    score?: number;
    saved?: boolean;
}

export interface AuthResponse {
    user: User;
}

export interface ApiError {
    message: string;
    status: number;
}
