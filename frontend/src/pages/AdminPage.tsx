import type { ChangeEvent } from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { adminApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { User, Offer } from '../types';

export function AdminPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [users, setUsers] = useState<User[]>([]);
    const [offers, setOffers] = useState<Offer[]>([]);
    const [stats, setStats] = useState<{ activeOffersCount: number; totalUsers: number } | null>(null);
    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState(false);
    const [ingesting, setIngesting] = useState(false);

    // Pagination pour les offres
    const [offerPage, setOfferPage] = useState(1);
    const [totalOfferPages, setTotalOfferPages] = useState(1);
    const OFFER_LIMIT = 10;

    const refreshData = useCallback(async () => {
        try {
            const [uRes, oRes, sRes] = await Promise.all([adminApi.getUsers(), adminApi.getOffers({ page: offerPage, limit: OFFER_LIMIT }), adminApi.getStats()]);
            setUsers(uRes.users);
            setOffers(oRes.offers);
            setTotalOfferPages(oRes.pagination.totalPages);
            setStats({ activeOffersCount: sRes.activeOffersCount, totalUsers: sRes.totalUsers });
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [offerPage]);

    useEffect(() => {
        if (user?.role !== 'admin') {
            navigate('/', { replace: true });
            return;
        }
        refreshData();
    }, [user, navigate, refreshData]); // On rafraîchit quand la page d'offre change

    const toggleRole = async (u: User) => {
        const newRole = u.role === 'admin' ? 'user' : 'admin';
        if (!confirm(`Changer le rôle de ${u.firstName} en ${newRole.toUpperCase()} ?`)) return;

        try {
            const res = await adminApi.updateUserRole(u.id, newRole);
            setUsers((prev) => prev.map((usr) => (usr.id === u.id ? { ...usr, role: res.user.role } : usr)));
        } catch (err) {
            console.error(err);
            alert('Erreur lors du changement de rôle');
        }
    };

    const deleteOffer = async (id: number) => {
        if (!confirm('Supprimer cette offre ?')) return;
        try {
            await adminApi.deleteOffer(id);
            setOffers((prev) => prev.filter((o) => o.id !== id));
            if (stats) setStats({ ...stats, activeOffersCount: stats.activeOffersCount - 1 });
        } catch (err) {
            console.error(err);
        }
    };

    const handleImportCSV = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setImporting(true);
        try {
            const res = await adminApi.importCSV(file);
            alert(`Import réussi : ${res.inserted} insérées, ${res.updated} mises à jour.`);
            refreshData();
        } catch (err) {
            console.error(err);
            alert("Erreur lors de l'import CSV");
        } finally {
            setImporting(false);
            if (e.target) e.target.value = '';
        }
    };

    const handleTriggerIngestion = async () => {
        if (ingesting) return;
        setIngesting(true);
        try {
            await adminApi.triggerIngestion();
            refreshData();
        } catch (err) {
            console.error(err);
        } finally {
            setIngesting(false);
        }
    };

    return (
        <Layout>
            <div className="page-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <button className="back-btn" onClick={() => navigate('/')}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                            <path d="M15 18l-6-6 6-6" />
                        </svg>
                    </button>
                    <div>
                        <h1 className="page-title">Administration</h1>
                        <p className="page-subtitle">Gérez les offres et les accès utilisateurs</p>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="loading-state">
                    <div className="spinner" />
                </div>
            ) : (
                <>
                    <div className="admin-stats-row">
                        <div className="admin-stat-card">
                            <div>
                                <div className="admin-stat-num">{stats?.activeOffersCount || 0}</div>
                                <div className="section-label">Offres actives</div>
                            </div>
                            <span className="admin-stat-label">Total</span>
                        </div>
                        <div className="admin-stat-card">
                            <div>
                                <div className="admin-stat-num">{stats?.totalUsers || 0}</div>
                                <div className="section-label">Utilisateurs</div>
                            </div>
                            <span className="admin-stat-label">Total</span>
                        </div>
                        <div className="admin-stat-card" style={{ cursor: 'pointer' }} onClick={handleTriggerIngestion}>
                            <div>
                                <div className="admin-stat-num">{ingesting ? '...' : 'Lancer'}</div>
                                <div className="section-label">Sync APIs</div>
                            </div>
                            <span className="admin-stat-label">Ingestion</span>
                        </div>
                    </div>

                    <div className="admin-table">
                        <div className="admin-table-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>Offres d&apos;emploi</span>
                            <label className="btn-small" style={{ cursor: 'pointer', background: 'var(--green-bg)', color: 'var(--green-text)' }}>
                                {importing ? 'Import...' : 'Importer CSV'}
                                <input type="file" accept=".csv" onChange={handleImportCSV} style={{ display: 'none' }} disabled={importing} />
                            </label>
                        </div>
                        {offers.length === 0 ? (
                            <div className="empty-state">
                                <p className="empty-sub">Aucune offre disponible</p>
                            </div>
                        ) : (
                            <>
                                {offers.map((o) => (
                                    <div key={o.id} className="admin-row">
                                        <div className="admin-row-label">
                                            <strong>{o.company}</strong> — {o.title}
                                            <div style={{ fontSize: '10px', color: 'var(--gray-500)' }}>Source: {o.source}</div>
                                        </div>
                                        <button className="btn-small" style={{ background: 'var(--red-bg)', color: 'var(--red-text)' }} onClick={() => deleteOffer(o.id)}>
                                            Supprimer
                                        </button>
                                    </div>
                                ))}
                                {totalOfferPages > 1 && (
                                    <div className="pagination-row" style={{ padding: '16px', display: 'flex', justifyContent: 'center', gap: '8px', borderTop: '1px solid var(--gray-200)' }}>
                                        <button
                                            className="btn-small"
                                            disabled={offerPage === 1}
                                            onClick={() => setOfferPage((p) => p - 1)}
                                            style={{ background: offerPage === 1 ? 'var(--gray-300)' : 'var(--black)' }}
                                        >
                                            Précédent
                                        </button>
                                        <span style={{ alignSelf: 'center', fontSize: '14px', fontWeight: 'bold' }}>
                                            Page {offerPage} / {totalOfferPages}
                                        </span>
                                        <button
                                            className="btn-small"
                                            disabled={offerPage === totalOfferPages}
                                            onClick={() => setOfferPage((p) => p + 1)}
                                            style={{ background: offerPage === totalOfferPages ? 'var(--gray-300)' : 'var(--black)' }}
                                        >
                                            Suivant
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <div className="admin-table">
                        <div className="admin-table-header">
                            <span>Contrôle des utilisateurs</span>
                        </div>
                        {users.map((u) => (
                            <div key={u.id} className="admin-row">
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <div className="admin-row-label">
                                        {u.firstName} {u.lastName}
                                        <div style={{ fontSize: '10px', color: 'var(--gray-500)' }}>{u.email}</div>
                                    </div>
                                    <span className={`role-badge ${u.role === 'admin' ? 'role-admin' : 'role-user'}`}>{u.role.toUpperCase()}</span>
                                </div>
                                <button className="btn-small" onClick={() => toggleRole(u)}>
                                    Changer rôle
                                </button>
                            </div>
                        ))}
                    </div>
                </>
            )}
            <div style={{ height: 32 }} />
        </Layout>
    );
}
