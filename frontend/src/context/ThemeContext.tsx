import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface ThemeContextType {
    isDark: boolean;
    toggleTheme: () => void;
    isDyslexic: boolean;
    toggleDyslexic: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [isDark, setIsDark] = useState(() => {
        const saved = localStorage.getItem('theme');
        return saved ? saved === 'dark' : false;
    });

    const [isDyslexic, setIsDyslexic] = useState(() => {
        const saved = localStorage.getItem('dyslexic');
        return saved ? saved === 'true' : false;
    });

    useEffect(() => {
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        if (isDark) {
            document.documentElement.classList.add('dark-mode');
        } else {
            document.documentElement.classList.remove('dark-mode');
        }
    }, [isDark]);

    useEffect(() => {
        localStorage.setItem('dyslexic', isDyslexic.toString());
        if (isDyslexic) {
            document.body.classList.add('dyslexic-mode');
        } else {
            document.body.classList.remove('dyslexic-mode');
        }
    }, [isDyslexic]);

    const toggleTheme = () => setIsDark(!isDark);
    const toggleDyslexic = () => setIsDyslexic(!isDyslexic);

    return <ThemeContext.Provider value={{ isDark, toggleTheme, isDyslexic, toggleDyslexic }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within ThemeProvider');
    }
    return context;
}
