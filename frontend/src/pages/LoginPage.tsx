import type { FormEvent } from 'react';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function LoginPage() {
    const { login } = useAuth();
    const { isDark, toggleTheme, isDyslexic, toggleDyslexic } = useTheme();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
            navigate('/');
        } catch {
            setError('Email ou mot de passe incorrect');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <button className="auth-theme-toggle" onClick={toggleTheme} title={isDark ? 'Mode clair' : 'Mode sombre'}>
                {isDark ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="5" />
                        <line x1="12" y1="1" x2="12" y2="3" />
                        <line x1="12" y1="21" x2="12" y2="23" />
                        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                        <line x1="1" y1="12" x2="3" y2="12" />
                        <line x1="21" y1="12" x2="23" y2="12" />
                        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                    </svg>
                ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                )}
            </button>
            <button className="auth-dyslexic-toggle" onClick={toggleDyslexic} title="Mode dyslexie">
                Mode dyslexie {isDyslexic ? 'ON' : 'OFF'}
            </button>
            <div className="auth-card">
                <div className="auth-logo">
                    Job<span>Aggregator</span>
                </div>
                <p className="auth-tagline">Trouvez votre prochain poste tech</p>

                <h1 className="auth-title">Connexion</h1>
                <p className="auth-sub">Bienvenue ! Entrez vos identifiants.</p>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label className="input-label">Email</label>
                        <input className="input-field" type="email" placeholder="vous@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                    </div>

                    <div className="form-group">
                        <label className="input-label">Mot de passe</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                className="input-field"
                                type={showPw ? 'text' : 'password'}
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="current-password"
                                style={{ paddingRight: 80 }}
                            />
                            <button type="button" className="pw-toggle" onClick={() => setShowPw((v) => !v)}>
                                {showPw ? 'Masquer' : 'Afficher'}
                            </button>
                        </div>
                    </div>

                    {error && <div className="error-msg">{error}</div>}

                    <button className="btn-pill" type="submit" disabled={loading}>
                        {loading ? 'Connexion...' : 'Se connecter'}
                    </button>
                </form>

                <p className="auth-switch">
                    Pas encore de compte ? <Link to="/register">S&apos;inscrire</Link>
                </p>
                <p style={{ textAlign: 'center', marginTop: 8 }}>
                    <Link to="/admin" style={{ color: 'var(--gray-200)', fontSize: 11, textDecoration: 'none' }}>
                        ·
                    </Link>
                </p>
            </div>
        </div>
    );
}
