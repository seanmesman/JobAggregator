import type { FormEvent, ChangeEvent } from 'react';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
    const { register } = useAuth();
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
