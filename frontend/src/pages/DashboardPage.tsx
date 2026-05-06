import { useState, useEffect, useCallback } from "react";
import { Layout } from "../components/Layout";
import { JobCard } from "../components/JobCard";
import { jobsApi } from "../services/api";
import { scoreJobs } from "../services/scoring";
import { useAuth } from "../context/AuthContext";
import type { Job } from "../types";

const SCORE_FILTERS = [
    { label: "Tous", val: 0 },
    { label: ">50%", val: 50 },
    { label: ">70%", val: 70 },
    { label: ">85%", val: 85 },
];

export function DashboardPage() {
    const { profile } = useAuth();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [scoring, setScoring] = useState(false);
    const [progress, setProgress] = useState(0);
    const [scoreFilter, setScoreFilter] = useState(0);
    const [search, setSearch] = useState("");
    const [showToast, setShowToast] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const loadJobs = useCallback(async () => {
        setLoading(true);
        try {
            const data = await jobsApi.getAll(1, 20);
            setHasMore(data.jobs.length < data.total);
            if (profile && profile.skills.length > 0) {
                setScoring(true);
                const scored = await scoreJobs(profile, data.jobs, (done, total) =>
                    setProgress(Math.round((done / total) * 100))
                );
                setJobs(scored);
                setScoring(false);
                if (scored.some((j) => (j.score ?? 0) >= 90)) {
                    setShowToast(true);
                    setTimeout(() => setShowToast(false), 4000);
                }
            } else {
                setJobs(data.jobs);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [profile]);

    useEffect(() => { loadJobs(); }, [loadJobs]);

    const loadMore = async () => {
        const next = page + 1;
        const data = await jobsApi.getAll(next, 20);
        setPage(next);
        setHasMore((next * 20) < data.total);
        if (profile && profile.skills.length > 0) {
            const scored = await scoreJobs(profile, data.jobs);
            setJobs((prev) => [...prev, ...scored].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)));
        } else {
            setJobs((prev) => [...prev, ...data.jobs]);
        }
    };

    const toggleSave = async (id: string) => {
        const job = jobs.find((j) => j.id === id);
        if (!job) return;
        try {
            if (job.saved) await jobsApi.unsaveJob(id);
            else await jobsApi.saveJob(id);
            setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, saved: !j.saved } : j)));
        } catch (err) { console.error(err); }
    };

    const filtered = jobs.filter((j) => {
        const matchScore = (j.score ?? 0) >= scoreFilter;
        const matchSearch = search === "" ||
            j.title.toLowerCase().includes(search.toLowerCase()) ||
            j.company.name.toLowerCase().includes(search.toLowerCase()) ||
            j.skills.some((s) => s.toLowerCase().includes(search.toLowerCase()));
        return matchScore && matchSearch;
    });

    return (
        <Layout>
            {showToast && (
                <div className="toast">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                    Nouvelle offre à 90%+ de compatibilité !
                </div>
            )}

            <div className="page-header">
                <div>
                    <div className="page-title">Offres Tech</div>
                    <div className="page-subtitle">
                        {scoring ? `Analyse IA en cours... ${progress}%` : `${filtered.length} offre${filtered.length > 1 ? "s" : ""} correspondent à votre profil`}
                    </div>
                </div>
                <button className="icon-btn" onClick={() => { setShowToast(true); setTimeout(() => setShowToast(false), 4000); }} aria-label="Notifications">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                </button>
            </div>

            <div className="search-bar">
                <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="2" strokeLinecap="round">
                    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input className="search-input" placeholder="Rechercher un poste, technologie..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <div className="filter-row">
                {SCORE_FILTERS.map((f) => (
                    <button key={f.val} className={`filter-chip ${scoreFilter === f.val ? "active" : ""}`} onClick={() => setScoreFilter(f.val)}>
                        {f.label}
                    </button>
                ))}
            </div>

            {scoring && (
                <div style={{ marginBottom: 16 }}>
                    <div style={{ height: 4, background: "#f0f0f0", borderRadius: 4, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${progress}%`, background: "#000", borderRadius: 4, transition: "width 0.3s ease" }} />
                    </div>
                    <div style={{ fontSize: 11, color: "#aaa", marginTop: 4 }}>Analyse IA en cours...</div>
                </div>
            )}

            {loading ? (
                <div className="loading-state">
                    {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="skeleton-card" />)}
                </div>
            ) : filtered.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">🔍</div>
                    <div className="empty-title">Aucune offre trouvée</div>
                    <div className="empty-sub">Essayez un filtre différent</div>
                </div>
            ) : (
                <>
                    <div className="jobs-grid">
                        {filtered.map((job) => (
                            <JobCard key={job.id} job={job} onToggleSave={toggleSave} />
                        ))}
                    </div>
                    {hasMore && (
                        <div style={{ marginTop: 24, textAlign: "center" }}>
                            <button className="btn-pill-outline" onClick={loadMore} style={{ width: "auto", padding: "10px 40px" }}>
                                Charger plus
                            </button>
                        </div>
                    )}
                </>
            )}
            <div style={{ height: 32 }} />
        </Layout>
    );
}