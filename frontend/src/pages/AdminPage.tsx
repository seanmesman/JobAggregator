import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import type { User, Offer } from "../types";

export function AdminPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [users, setUsers] = useState<User[]>([]);
    const [offers, setOffers] = useState<Offer[]>([]);
    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState(false);

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", { replace: true });
            return;
        }
        Promise.all([adminApi.getUsers(), adminApi.getOffers()])
            .then(([u, o]) => { setUsers(u); setOffers(o); })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [user, navigate]);

    const toggleRole = async (u: User) => {
        const newRole = u.role === "admin" ? "user" : "admin";
        try {
            const updated = await adminApi.updateUser(u.id, { role: newRole });
            setUsers((prev) => prev.map((usr) => (usr.id === u.id ? updated : usr)));
        } catch (err) {
            console.error(err);
        }
    };

    const deleteOffer = async (id: number) => {
        if (!confirm("Supprimer cette offre ?")) return;
        try {
            await adminApi.deleteOffer(id);
            setOffers((prev) => prev.filter((o) => o.id !== id));
        } catch (err) {
            console.error(err);
        }
    };

    const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setImporting(true);
        try {
            const res = await adminApi.importCSV(file);
            alert(`Import réussi : ${res.inserted} insérées, ${res.updated} mises à jour.`);
            // Recharger les offres
            const updatedOffers = await adminApi.getOffers();
            setOffers(updatedOffers);
        } catch (err) {
            console.error(err);
            alert("Erreur lors de l'import CSV");
        } finally {
            setImporting(false);
            e.target.value = "";
        }
    };

    return (
        <div className="phone-frame">
            <div className="page-scroll">
                <header className="page-header">
                    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                        <button className="back-btn" onClick={() => navigate("/")}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                                <path d="M15 18l-6-6 6-6" />
                            </svg>
                        </button>
                        <div>
                            <h1 className="page-title">Administration</h1>
                            <p className="page-subtitle">Gérez les offres et les accès utilisateurs</p>
                        </div>
                    </div>
                </header>

                {loading ? (
                    <div className="spinner" />
                ) : (
                    <>
                        <div className="admin-stats-row">
                            <div className="admin-stat-card">
                                <div>
                                    <div className="admin-stat-num">{offers.length}</div>
                                    <div className="section-label">Offres actives</div>
                                </div>
                                <span className="admin-stat-label">Total</span>
                            </div>
                            <div className="admin-stat-card">
                                <div>
                                    <div className="admin-stat-num">{users.length}</div>
                                    <div className="section-label">Utilisateurs</div>
                                </div>
                                <span className="admin-stat-label">Total</span>
                            </div>
                        </div>

                        <div className="admin-table">
                            <div className="admin-table-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>Offres d&apos;emploi</span>
                                <label className="btn-small" style={{ cursor: 'pointer', background: '#00b894', color: '#fff' }}>
                                    {importing ? "Import..." : "Importer CSV"}
                                    <input type="file" accept=".csv" onChange={handleImportCSV} style={{ display: 'none' }} disabled={importing} />
                                </label>
                            </div>
                            {offers.length === 0 ? (
                                <div className="empty-state">
                                    <p className="empty-sub">Aucune offre disponible</p>
                                </div>
                            ) : (
                                offers.map((o) => (
                                    <div key={o.id} className="admin-row">
                                        <div className="admin-row-label">
                                            <strong>{o.company}</strong> — {o.title}
                                            <div style={{ fontSize: '10px', color: '#888' }}>Source: {o.source}</div>
                                        </div>
                                        <button
                                            className="btn-small"
                                            style={{ background: "var(--red-bg)", color: "var(--red-text)" }}
                                            onClick={() => deleteOffer(o.id)}
                                        >
                                            Supprimer
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="admin-table">
                            <div className="admin-table-header">
                                <span>Contrôle des utilisateurs</span>
                            </div>
                            {users.map((u) => (
                                <div key={u.id} className="admin-row">
                                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                        <div className="admin-row-label">
                                            {u.firstName} {u.lastName}
                                        </div>
                                        <span className={`role-badge ${u.role === "admin" ? "role-admin" : "role-user"}`}>
                                            {u.role.toUpperCase()}
                                        </span>
                                    </div>
                                    <button className="btn-small" onClick={() => toggleRole(u)}>
                                        Changer rôle
                                    </button>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
