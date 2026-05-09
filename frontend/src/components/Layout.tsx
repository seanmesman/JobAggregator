import type * as React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { ReactNode } from 'react';

export function Layout({ children }: { children: ReactNode }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const navItems = [
        {
            path: '/',
            label: 'Offres',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
            ),
        },
        {
            path: '/saved',
            label: 'Sauvegardées',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M19 21l-7-3-7 3V5a2 2 0 012-2h10a2 2 0 012 2v16z" />
                </svg>
            ),
        },
        {
            path: '/profile',
            label: 'Mon Profil',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                </svg>
            ),
        },
    ];

    return (
        <div className="phone-frame">
            {/* ── Desktop top navbar ── */}
            <nav className="top-navbar">
                <a className="logo" href="/">
                    Job<span>Aggregator</span>
                </a>
                <div className="top-nav-links">
                    {navItems.map((item) => (
                        <button key={item.path} className={`top-nav-item ${location.pathname === item.path ? 'active' : ''}`} onClick={() => navigate(item.path)}>
                            {item.icon}
                            {item.label}
                        </button>
                    ))}
                </div>
                <div className="nav-spacer" />
                <button className="user-pill" onClick={logout}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                    </svg>
                    {user?.firstName} {user?.lastName}
                </button>
            </nav>

            {/* ── Page content ── */}
            <div className="page-scroll">{children}</div>

            {/* ── Mobile bottom nav ── */}
            <nav className="bottom-nav">
                {navItems.map((item) => (
                    <button key={item.path} className={`nav-item ${location.pathname === item.path ? 'active' : ''}`} onClick={() => navigate(item.path)}>
                        <div className="nav-icon">{item.icon}</div>
                        <span>{item.label}</span>
                    </button>
                ))}
            </nav>
        </div>
    );
}
