import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    type ReactNode,
} from "react";
import { authApi, profileApi } from "../services/api";
import type { User, UserProfile } from "../types";

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    token: string | null;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (
        firstName: string,
        lastName: string,
        email: string,
        password: string
    ) => Promise<void>;
    logout: () => void;
    updateProfile: (data: Partial<UserProfile>) => Promise<void>;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const DEFAULT_PROFILE: UserProfile = {
    skills: [],
    languages: [],
    workModes: [],
    contracts: [],
    city: "",
    salaryMin: 35,
    salaryMax: 60,
};

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [token, setToken] = useState<string | null>(
        () => localStorage.getItem("token")
    );
    const [isLoading, setIsLoading] = useState(true);

    const fetchMe = useCallback(async () => {
        try {
            const me = await authApi.me();
            setUser(me);
            const p = await profileApi.get().catch(() => DEFAULT_PROFILE);
            setProfile(p);
        } catch {
            setUser(null);
            setProfile(null);
            localStorage.removeItem("token");
            setToken(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (token) {
            fetchMe();
        } else {
            setIsLoading(false);
        }
    }, [token, fetchMe]);

    const login = async (email: string, password: string) => {
        const data = await authApi.login(email, password);
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setUser(data.user);
        const p = await profileApi.get().catch(() => DEFAULT_PROFILE);
        setProfile(p);
    };

    const register = async (
        firstName: string,
        lastName: string,
        email: string,
        password: string
    ) => {
        const data = await authApi.register(firstName, lastName, email, password);
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setUser(data.user);
        setProfile(DEFAULT_PROFILE);
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        setProfile(null);
    };

    const updateProfile = async (data: Partial<UserProfile>) => {
        const updated = await profileApi.update(data);
        setProfile(updated);
    };

    const refreshProfile = async () => {
        const p = await profileApi.get();
        setProfile(p);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                token,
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
    if (!ctx) throw new Error("useAuth must be inside AuthProvider");
    return ctx;
}