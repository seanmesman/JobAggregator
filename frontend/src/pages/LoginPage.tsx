import type * as React from 'react';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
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
                    <Link to="/admin" style={{ color: '#ddd', fontSize: 11, textDecoration: 'none' }}>
                        ·
                    </Link>
                </p>
            </div>
        </div>
    );
}
