import { useState, useEffect, useCallback } from 'react';
import { Layout } from '../components/Layout';
import { OfferCard } from '../components/OfferCard';
import { offersApi } from '../services/api';
import type { Offer } from '../types';

const SCORE_FILTERS = [
    { label: 'Tous', val: 0 },
    { label: '>50%', val: 50 },
    { label: '>70%', val: 70 },
    { label: '>85%', val: 85 },
];

const WORK_MODES = ['Présentiel', 'Hybride', 'Full Remote'];
const CONTRACT_TYPES = ['CDI', 'CDD', 'Freelance', 'Alternance', 'Stage'];

export function DashboardPage() {
    const [offers, setOffers] = useState<Offer[]>([]);
    const [loading, setLoading] = useState(true);
    const [scoreFilter, setScoreFilter] = useState(0);
    const [search, setSearch] = useState('');
    const [sourceFilter, setSourceFilter] = useState<string>('all');
    const [contractFilter, setContractFilter] = useState<string>('all');
    const [workModeFilter, setWorkModeFilter] = useState<string>('all');
    const [salaryFilter, setSalaryFilter] = useState<number>(0);
    const [salaryMaxFilter, setSalaryMaxFilter] = useState<number>(0);
    const [showToast, setShowToast] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const loadOffers = useCallback(async () => {
        setLoading(true);
        try {
            const params = {
                page: 1,
                limit: 20,
                search: search || undefined,
                source: sourceFilter === 'all' ? undefined : sourceFilter,
                contractType: contractFilter === 'all' ? undefined : contractFilter,
                minScore: scoreFilter || undefined,
                workMode: workModeFilter === 'all' ? undefined : workModeFilter,
                salaryMin: salaryFilter || undefined,
                salaryMax: salaryMaxFilter || undefined,
            };

            // Fetch both offers and saved offers in parallel
            const [data, savedOffers] = await Promise.all([
                offersApi.getAll(params),
                offersApi.getSaved().catch(() => []), // Continue even if getSaved fails
            ]);

            // Enrich offers with saved status
            const savedIds = new Set(savedOffers.map((o) => o.id));
            const enrichedOffers = data.offers.map((o) => ({
                ...o,
                saved: savedIds.has(o.id),
            }));

            setHasMore(enrichedOffers.length < data.total);
            setPage(1);
            setOffers(enrichedOffers);

            if (enrichedOffers.some((o) => (o.score ?? 0) >= 0.9)) {
                // Backend returns 0-1 score
                setShowToast(true);
                setTimeout(() => setShowToast(false), 4000);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [search, sourceFilter, contractFilter, scoreFilter, workModeFilter, salaryFilter, salaryMaxFilter]);

    useEffect(() => {
        loadOffers();
    }, [loadOffers]);

    const loadMore = async () => {
        try {
            const next = page + 1;
            const params = {
                page: next,
                limit: 20,
                search: search || undefined,
                source: sourceFilter === 'all' ? undefined : sourceFilter,
                contractType: contractFilter === 'all' ? undefined : contractFilter,
                minScore: scoreFilter || undefined,
                workMode: workModeFilter === 'all' ? undefined : workModeFilter,
                salaryMin: salaryFilter || undefined,
                salaryMax: salaryMaxFilter || undefined,
            };

            const [data, savedOffers] = await Promise.all([
                offersApi.getAll(params),
                offersApi.getSaved().catch(() => []),
            ]);

            const savedIds = new Set(savedOffers.map((o) => o.id));
            const enrichedOffers = data.offers.map((o) => ({
                ...o,
                saved: savedIds.has(o.id),
            }));

            setPage(next);
            setHasMore(next * 20 < data.total);
            setOffers((prev) => [...prev, ...enrichedOffers]);
        } catch (err) {
            console.error("[DashboardPage] Erreur lors du chargement de plus d'offres:", err);
        }
    };

    const toggleSave = async (id: number) => {
        const offer = offers.find((o) => o.id === id);
        if (!offer) return;
        try {
            if (offer.saved) {
                await offersApi.unsaveOffer(id);
            } else {
                await offersApi.saveOffer(id);
            }
            setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, saved: !o.saved } : o)));
        } catch (err) {
            console.error(err);
        }
    };

    const filtered = offers; // Filtering is now done on backend

    return (
        <Layout>
            {showToast && (
                <div className="toast">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--white)" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                    Nouvelle offre à 90%+ de compatibilité !
                </div>
            )}

            <div className="page-header">
                <div>
                    <div className="page-title">Offres Tech</div>
                    <div className="page-subtitle">{`${filtered.length} offre${filtered.length > 1 ? 's' : ''} trouvée${filtered.length > 1 ? 's' : ''}`}</div>
                </div>
            </div>

            <div className="search-bar">
                <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth="2" strokeLinecap="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input className="search-input" placeholder="Rechercher un poste, technologie..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <div className="filter-row" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                    {SCORE_FILTERS.map((f) => (
                        <button key={f.val} className={`filter-chip ${scoreFilter === f.val ? 'active' : ''}`} onClick={() => setScoreFilter(f.val)}>
                            {f.label}
                        </button>
                    ))}
                </div>
                <div style={{ borderLeft: '1px solid var(--gray-200)', height: 24, margin: '0 8px' }} />

                <select className="filter-chip" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                    <option value="all">Sources</option>
                    <option value="welovedevs">WeLoveDevs</option>
                    <option value="csv-offres">CSV Offres</option>
                </select>

                <select className="filter-chip" value={contractFilter} onChange={(e) => setContractFilter(e.target.value)}>
                    <option value="all">Contrat</option>
                    {CONTRACT_TYPES.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>

                <select className="filter-chip" value={workModeFilter} onChange={(e) => setWorkModeFilter(e.target.value)}>
                    <option value="all">Mode de travail</option>
                    {WORK_MODES.map((m) => (
                        <option key={m} value={m}>
                            {m}
                        </option>
                    ))}
                </select>

                <select className="filter-chip" value={salaryFilter} onChange={(e) => setSalaryFilter(Number(e.target.value))}>
                    <option value={0}>Salaire min</option>
                    <option value={30}>30k€+</option>
                    <option value={40}>40k€+</option>
                    <option value={50}>50k€+</option>
                    <option value={60}>60k€+</option>
                    <option value={70}>70k€+</option>
                </select>

                <select className="filter-chip" value={salaryMaxFilter} onChange={(e) => setSalaryMaxFilter(Number(e.target.value))}>
                    <option value={0}>Salaire max</option>
                    <option value={40}>40k€ max</option>
                    <option value={50}>50k€ max</option>
                    <option value={60}>60k€ max</option>
                    <option value={80}>80k€ max</option>
                    <option value={100}>100k€ max</option>
                </select>
            </div>

            {loading ? (
                <div className="loading-state">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="skeleton-card" />
                    ))}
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
                        <div style={{ marginTop: 24, textAlign: 'center' }}>
                            <button className="btn-pill-outline" onClick={loadMore} style={{ width: 'auto', padding: '10px 40px' }}>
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
