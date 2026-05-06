import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import type { User, Job } from "../types";

export function AdminPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [users, setUsers] = useState<User[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.role !== "admin") {
            navigate("/", { replace: true });
            return;
        }
        Promise.all([adminApi.getUsers(), adminApi.getJobs()])
            .then(([u, j]) => { setUsers(u); setJobs(j); })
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

    const deleteJob = async (id: string) => {
        if (!confirm("Supprimer cette offre ?")) return;
        try {
            await adminApi.deleteJob(id);
            setJobs((prev) => prev.filter((j) => j.id !== id));
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="phone-frame">
            <div className="page-scroll">
                {/* Fixed Header using your .page-header class */}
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
                        {/* Stats Row using .admin-stats-row */}
                        <div className="admin-stats-row">
                            <div className="admin-stat-card">
                                <div>
                                    <div className="admin-stat-num">{jobs.length}</div>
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

                        {/* Jobs Table Container */}
                        <div className="admin-table">
                            <div className="admin-table-header">
                                <span>Offres d'emploi</span>
                            </div>
                            {jobs.length === 0 ? (
                                <div className="empty-state">
                                    <p className="empty-sub">Aucune offre disponible</p>
                                </div>
                            ) : (
                                jobs.map((j) => (
                                    <div key={j.id} className="admin-row">
                                        <div className="admin-row-label">
                                            <strong>{j.company.name}</strong> — {j.title}
                                        </div>
                                        <button
                                            className="btn-small"
                                            style={{ background: "var(--red-bg)", color: "var(--red-text)" }}
                                            onClick={() => deleteJob(j.id)}
                                        >
                                            Supprimer
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Users Table Container */}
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