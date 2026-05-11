import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { authApi, profileApi } from '../services/api';
import type { User, UserProfile } from '../types';

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (firstName: string, lastName: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    updateProfile: (data: Partial<UserProfile>) => Promise<void>;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const DEFAULT_PROFILE: UserProfile = {
    bio: '',
    skills: [],
    languages: [],
    city: '',
};

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchMe = useCallback(async () => {
        try {
            const data = await profileApi.getMe();
            setUser({
                id: data.id,
                email: data.email,
                firstName: data.firstName || '',
                lastName: data.lastName || '',
                role: data.role,
            });
            setProfile({
                bio: data.bio || '',
                skills: data.skills || [],
                languages: data.languages || [],
                city: data.city || '',
            });
        } catch {
            setUser(null);
            setProfile(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMe();
    }, [fetchMe]);

    const login = async (email: string, password: string) => {
        const data = await authApi.login(email, password);
        setUser(data.user);
        try {
            const p = await profileApi.getMe();
            setProfile({
                bio: p.bio || '',
                skills: p.skills || [],
                languages: p.languages || [],
                city: p.city || '',
            });
        } catch {
            setProfile(DEFAULT_PROFILE);
        }
    };

    const register = async (firstName: string, lastName: string, email: string, password: string) => {
        const data = await authApi.register(firstName, lastName, email, password);
        setUser(data.user);
        setProfile(DEFAULT_PROFILE);
    };

    const logout = async () => {
        try {
            await authApi.logout();
        } finally {
            setUser(null);
            setProfile(null);
        }
    };

    const updateProfile = async (data: Partial<UserProfile>) => {
        const updated = await profileApi.update(data);
        setProfile(updated);
    };

    const refreshProfile = async () => {
        try {
            const p = await profileApi.getMe();
            setProfile({
                bio: p.bio || '',
                skills: p.skills || [],
                languages: p.languages || [],
                city: p.city || '',
            });
        } catch (err) {
            console.error('Failed to refresh profile', err);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                isLoading,
                login,
                register,
                logout,
                updateProfile,
                refreshProfile,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be inside AuthProvider');
    return ctx;
}