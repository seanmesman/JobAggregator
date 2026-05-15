import type { FormEvent, ChangeEvent } from 'react';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function RegisterPage() {
    const { register } = useAuth();
    const { isDark, toggleTheme, isDyslexic, toggleDyslexic } = useTheme();
    const navigate = useNavigate();
    const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const update = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        if (form.password !== form.confirm) {
            setError('Les mots de passe ne correspondent pas');
            return;
        }
        if (form.password.length < 8) {
            setError('Le mot de passe doit faire au moins 8 caractères');
            return;
        }
        setLoading(true);
        try {
            await register(form.firstName, form.lastName, form.email, form.password);
            navigate('/profile');
        } catch {
            setError("Erreur lors de l'inscription");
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

                <h1 className="auth-title">Créer un compte</h1>
                <p className="auth-sub">Rejoignez des milliers de dev tech.</p>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div style={{ display: 'flex', gap: 12 }}>
                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="input-label">Prénom</label>
                            <input className="input-field" placeholder="Alex" value={form.firstName} onChange={update('firstName')} required />
                        </div>
                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="input-label">Nom</label>
                            <input className="input-field" placeholder="Dupont" value={form.lastName} onChange={update('lastName')} required />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="input-label">Email</label>
                        <input className="input-field" type="email" placeholder="vous@email.com" value={form.email} onChange={update('email')} required autoComplete="email" />
                    </div>

                    <div className="form-group">
                        <label className="input-label">Mot de passe</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                className="input-field"
                                type={showPw ? 'text' : 'password'}
                                placeholder="••••••••"
                                value={form.password}
                                onChange={update('password')}
                                required
                                style={{ paddingRight: 80 }}
                            />
                            <button type="button" className="pw-toggle" onClick={() => setShowPw((v) => !v)}>
                                {showPw ? 'Masquer' : 'Afficher'}
                            </button>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="input-label">Confirmer le mot de passe</label>
                        <input className="input-field" type={showPw ? 'text' : 'password'} placeholder="••••••••" value={form.confirm} onChange={update('confirm')} required />
                    </div>

                    {error && <div className="error-msg">{error}</div>}

                    <button className="btn-pill" type="submit" disabled={loading}>
                        {loading ? 'Création...' : "S'inscrire"}
                    </button>
                </form>

                <p className="auth-switch">
                    Déjà un compte ? <Link to="/login">Se connecter</Link>
                </p>
            </div>
        </div>
    );
}
