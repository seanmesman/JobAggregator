import { useState, useEffect, useCallback } from "react";
import { Layout } from "../components/Layout";
import { OfferCard } from "../components/OfferCard";
import { offersApi } from "../services/api";
import { scoreJobs } from "../services/scoring";
import { useAuth } from "../context/AuthContext";
import type { Offer } from "../types";

const SCORE_FILTERS = [
    { label: "Tous", val: 0 },
    { label: ">50%", val: 50 },
    { label: ">70%", val: 70 },
    { label: ">85%", val: 85 },
];

const WORK_MODES = ["Présentiel", "Hybride", "Full Remote"];
const CONTRACT_TYPES = ["CDI", "CDD", "Freelance", "Alternance", "Stage"];

export function DashboardPage() {
    const { profile } = useAuth();
    const [offers, setOffers] = useState<Offer[]>([]);
    const [loading, setLoading] = useState(true);
    const [scoring, setScoring] = useState(false);
    const [progress, setProgress] = useState(0);
    const [scoreFilter, setScoreFilter] = useState(0);
    const [search, setSearch] = useState("");
    const [sourceFilter, setSourceFilter] = useState<string>("all");
    const [contractFilter, setContractFilter] = useState<string>("all");
    const [workModeFilter, setWorkModeFilter] = useState<string>("all");
    const [showToast, setShowToast] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const loadOffers = useCallback(async () => {
        setLoading(true);
        try {
            const data = await offersApi.getAll(1, 20);
            setHasMore(data.offers.length < data.total);
            if (profile && profile.skills.length > 0) {
                setScoring(true);
                const scored = await scoreJobs(profile, data.offers as any, (done, total) =>
                    setProgress(Math.round((done / total) * 100))
                );
                setOffers(scored);
                setScoring(false);
                if (scored.some((o) => (o.score ?? 0) >= 90)) {
                    setShowToast(true);
                    setTimeout(() => setShowToast(false), 4000);
                }
            } else {
                setOffers(data.offers);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [profile]);

    useEffect(() => { loadOffers(); }, [loadOffers]);

    const loadMore = async () => {
        const next = page + 1;
        const data = await offersApi.getAll(next, 20);
        setPage(next);
        setHasMore((next * 20) < data.total);
        if (profile && profile.skills.length > 0) {
            const scored = await scoreJobs(profile, data.offers as any);
            setOffers((prev) => [...prev, ...scored].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)));
        } else {
            setOffers((prev) => [...prev, ...data.offers]);
        }
    };

    const toggleSave = async (id: number) => {
        const offer = offers.find((o) => o.id === id);
        if (!offer) return;
        try {
            if (offer.saved) await offersApi.unsaveOffer(id);
            else await offersApi.saveOffer(id);
            setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, saved: !o.saved } : o)));
        } catch (err) { console.error(err); }
    };

    const filtered = offers.filter((o) => {
        const matchScore = (o.score ?? 0) >= scoreFilter;
        const matchSource = sourceFilter === "all" || o.source === sourceFilter;
        const matchContract = contractFilter === "all" || (o.contract_type && o.contract_type.toLowerCase().includes(contractFilter.toLowerCase()));
        
        // Work mode filtering (simple keyword match in description for now since it's not a field)
        const matchWorkMode = workModeFilter === "all" || 
            (workModeFilter === "Full Remote" && o.description.toLowerCase().includes("remote")) ||
            (workModeFilter === "Hybride" && o.description.toLowerCase().includes("hybride")) ||
            (workModeFilter === "Présentiel" && !o.description.toLowerCase().includes("remote"));

        const matchSearch = search === "" ||
            o.title.toLowerCase().includes(search.toLowerCase()) ||
            o.company.toLowerCase().includes(search.toLowerCase()) ||
            (o.skills && o.skills.some((s) => s.toLowerCase().includes(search.toLowerCase())));
        return matchScore && matchSource && matchContract && matchWorkMode && matchSearch;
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
            </div>

            <div className="search-bar">
                <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="2" strokeLinecap="round">
                    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input className="search-input" placeholder="Rechercher un poste, technologie..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <div className="filter-row" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                    {SCORE_FILTERS.map((f) => (
                        <button key={f.val} className={`filter-chip ${scoreFilter === f.val ? "active" : ""}`} onClick={() => setScoreFilter(f.val)}>
                            {f.label}
                        </button>
                    ))}
                </div>
                <div style={{ borderLeft: '1px solid #eee', height: 24, margin: '0 8px' }} />
                
                <select className="filter-chip" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                    <option value="all">Sources</option>
                    <option value="welovedevs">WeLoveDevs</option>
                    <option value="csv-offres">CSV Offres</option>
                </select>

                <select className="filter-chip" value={contractFilter} onChange={(e) => setContractFilter(e.target.value)}>
                    <option value="all">Contrat</option>
                    {CONTRACT_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <select className="filter-chip" value={workModeFilter} onChange={(e) => setWorkModeFilter(e.target.value)}>
                    <option value="all">Mode de travail</option>
                    {WORK_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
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
                        {filtered.map((offer) => (
                            <OfferCard key={offer.id} offer={offer} onToggleSave={toggleSave} />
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
