import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { ScoreBadge } from "../components/ScoreBadge";
import { BookmarkButton } from "../components/BookmarkButton";
import { jobsApi } from "../services/api";
import { computeScore } from "../services/scoring";
import { useAuth } from "../context/AuthContext";
import type { Job } from "../types";

export function JobDetailPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { profile } = useAuth();
    const [job, setJob] = useState<Job | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        (async () => {
            try {
                const data = await jobsApi.getById(id);
                if (profile && profile.skills.length > 0) {
                    const score = await computeScore(profile, data);
                    setJob({ ...data, score });
                } else {
                    setJob(data);
                }
            } catch (err) { console.error(err); }
            finally { setLoading(false); }
        })();
    }, [id, profile]);

    const toggleSave = async () => {
        if (!job) return;
        try {
            if (job.saved) await jobsApi.unsaveJob(job.id);
            else await jobsApi.saveJob(job.id);
            setJob((j) => j ? { ...j, saved: !j.saved } : j);
        } catch (err) { console.error(err); }
    };

    if (loading) {
        return (
            <Layout>
                <div className="loading-state" style={{ marginTop: 24 }}>
                    <div className="skeleton-card" style={{ height: 180 }} />
                    <div className="skeleton-card" style={{ height: 300 }} />
                </div>
            </Layout>
        );
    }

    if (!job) {
        return (
            <Layout>
                <div className="empty-state">
                    <div className="empty-title">Offre introuvable</div>
                    <button className="btn-pill" onClick={() => navigate(-1)} style={{ marginTop: 16, width: "auto", padding: "12px 32px" }}>
                        Retour
                    </button>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            {/* Back + title row */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0 20px" }}>
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M15 18l-6-6 6-6" />
                    </svg>
                </button>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#000" }}>Détail de l'offre</div>
                <div style={{ flex: 1 }} />
                <BookmarkButton saved={job.saved ?? false} onClick={toggleSave} />
            </div>

            {/* Two-column layout on desktop, stacked on mobile */}
            <div className="detail-layout">
                {/* Main content */}
                <div className="detail-main">
                    {/* Company header */}
                    <div style={{ padding: "24px 24px 20px", display: "flex", gap: 16, alignItems: "flex-start", borderBottom: "1px solid #f0f0f0" }}>
                        <div className="company-logo" style={{ width: 56, height: 56, borderRadius: 16, fontSize: 18, flexShrink: 0 }}>
                            {job.company.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 22, fontWeight: 800, color: "#000", letterSpacing: -0.5 }}>{job.title}</div>
                            <div style={{ fontSize: 15, color: "#555", fontWeight: 600, marginTop: 3 }}>{job.company.name}</div>
                            <div style={{ fontSize: 13, color: "#888", marginTop: 3 }}>{job.location} · {job.contractType}</div>
                        </div>
                        {job.score !== undefined && <ScoreBadge score={job.score} size="lg" />}
                    </div>

                    {/* Description */}
                    <div style={{ padding: "20px 24px", borderBottom: "1px solid #f0f0f0" }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#000", marginBottom: 10 }}>Description</div>
                        <p style={{ fontSize: 14, color: "#555", lineHeight: 1.8 }}>{job.description}</p>
                    </div>

                    {/* Skills */}
                    <div style={{ padding: "20px 24px" }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#000", marginBottom: 12 }}>Compétences requises</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                            {job.skills.map((s) => <span key={s} className="skill-chip">{s}</span>)}
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="detail-sidebar">
                    {job.score !== undefined && (
                        <div style={{ marginBottom: 20, textAlign: "center" }}>
                            <ScoreBadge score={job.score} size="lg" />
                            <div style={{ fontSize: 12, color: "#888", marginTop: 8 }}>Compatibilité avec votre profil</div>
                        </div>
                    )}

                    {job.salary && (
                        <div style={{ marginBottom: 20 }}>
                            <div style={{ fontSize: 13, color: "#888", marginBottom: 4 }}>Salaire</div>
                            <div style={{ fontSize: 20, fontWeight: 800, color: "#000" }}>{job.salary}</div>
                        </div>
                    )}

                    <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 13, color: "#888", marginBottom: 4 }}>Contrat</div>
                        <span className="tag tag-contract">{job.contractType}</span>
                    </div>

                    <div style={{ marginBottom: 24 }}>
                        <div style={{ fontSize: 13, color: "#888", marginBottom: 4 }}>Localisation</div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: "#000" }}>{job.location}</div>
                    </div>

                    <a href={job.url} target="_blank" rel="noopener noreferrer">
                        <button className="btn-pill">Postuler →</button>
                    </a>

                    <div style={{ marginTop: 12 }}>
                        <BookmarkButton
                            saved={job.saved ?? false}
                            onClick={toggleSave}
                            style={{ width: "100%", justifyContent: "center", gap: 8, border: "1.5px solid #e0e0e0", borderRadius: 50, padding: "10px 0", fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: "#555" }}
                        />
                    </div>
                </div>
            </div>
            <div style={{ height: 32 }} />
        </Layout>
    );
}