import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { BookmarkButton } from '../components/BookmarkButton';
import { ScoreBadge } from '../components/ScoreBadge';
import { offersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Offer } from '../types';

export function OfferDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { profile } = useAuth();
    const [offer, setOffer] = useState<Offer | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        (async () => {
            try {
                const [data, savedOffers] = await Promise.all([
                    offersApi.getById(parseInt(id)),
                    offersApi.getSaved().catch(() => []),
                ]);
                const isSaved = savedOffers.some((o) => o.id === data.id);
                setOffer({ ...data, saved: isSaved });
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        })();
    }, [id, profile]);

    const toggleSave = async () => {
        if (!offer) return;
        const newSaved = !offer.saved;
        setOffer((o) => (o ? { ...o, saved: newSaved } : o));
        try {
            if (offer.saved) await offersApi.unsaveOffer(offer.id);
            else await offersApi.saveOffer(offer.id);
        } catch (err) {
            setOffer((o) => (o ? { ...o, saved: !newSaved } : o));
            console.error(err);
        }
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

    if (!offer) {
        return (
            <Layout>
                <div className="empty-state">
                    <div className="empty-title">Offre introuvable</div>
                    <button className="btn-pill" onClick={() => navigate(-1)} style={{ marginTop: 16, width: 'auto', padding: '12px 32px' }}>
                        Retour
                    </button>
                </div>
            </Layout>
        );
    }

    const formatSalary = () => {
        if (offer.source === 'csv-offres' && offer.salary_max) {
            return `${offer.salary_max}€ net/mois`;
        }
        if (offer.salary_min && offer.salary_max) {
            return `${offer.salary_min}-${offer.salary_max}k€/an`;
        }
        if (offer.salary_max) {
            return `${offer.salary_max}k€/an`;
        }
        return 'Salaire non précisé';
    };

    return (
        <Layout>
            {/* Back + title row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0 20px' }}>
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--black)" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M15 18l-6-6 6-6" />
                    </svg>
                </button>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--black)' }}>Détail de l&apos;offre</div>
                <div style={{ flex: 1 }} />
            </div>

            {/* Two-column layout on desktop, stacked on mobile */}
            <div className="detail-layout">
                {/* Main content */}
                <div className="detail-main">
                    {/* Company header */}
                    <div style={{ padding: '24px 24px 20px', display: 'flex', gap: 16, alignItems: 'flex-start', borderBottom: '1px solid var(--gray-200)' }}>
                        <div className="company-logo" style={{ width: 56, height: 56, borderRadius: 16, fontSize: 18, flexShrink: 0 }}>
                            {offer.company.slice(0, 2).toUpperCase()}
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--black)', letterSpacing: -0.5 }}>{offer.title}</div>
                            <div style={{ fontSize: 15, color: 'var(--gray-700)', fontWeight: 600, marginTop: 3 }}>{offer.company}</div>
                            <div style={{ fontSize: 13, color: 'var(--gray-500)', marginTop: 3 }}>
                                {offer.location} · {offer.contract_type}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--gray-500)', marginTop: 5 }}>Source: {offer.source}</div>
                        </div>
                        {offer.score !== undefined && <ScoreBadge score={offer.score} size="lg" />}
                    </div>

                    {/* Description */}
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--gray-200)' }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--black)', marginBottom: 10 }}>Description</div>
                        <p style={{ fontSize: 14, color: 'var(--gray-700)', lineHeight: 1.8, whiteSpace: 'pre-line' }}>{offer.description}</p>
                    </div>

                    {/* Skills */}
                    {offer.skills && offer.skills.length > 0 && (
                        <div style={{ padding: '20px 24px' }}>
                            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--black)', marginBottom: 12 }}>Compétences requises</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                {offer.skills.map((s) => (
                                    <span key={s} className="skill-chip">
                                        {s}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="detail-sidebar">
                    {offer.score !== undefined && (
                        <div style={{ marginBottom: 20, textAlign: 'center' }}>
                            <ScoreBadge score={offer.score} size="lg" />
                            <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 8 }}>Compatibilité avec votre profil</div>
                        </div>
                    )}

                    <div style={{ marginBottom: 20 }}>
                        <div style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 4 }}>Salaire</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--black)' }}>{formatSalary()}</div>
                    </div>

                    <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 4 }}>Contrat</div>
                        <span className="tag tag-contract">{offer.contract_type}</span>
                    </div>

                    <div style={{ marginBottom: 24 }}>
                        <div style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 4 }}>Localisation</div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)' }}>{offer.location}</div>
                    </div>

                    <div style={{ marginTop: 12 }}>
                        <BookmarkButton
                            saved={offer.saved ?? false}
                            onClick={toggleSave}
                            style={{
                                width: '100%',
                                justifyContent: 'center',
                                gap: 8,
                                border: offer.saved ? '1.5px solid var(--black)' : '1.5px solid var(--gray-200)',
                                borderRadius: 50,
                                padding: '10px 0',
                                fontFamily: 'inherit',
                                fontSize: 14,
                                fontWeight: 600,
                                color: offer.saved ? 'var(--black)' : 'var(--gray-700)',
                                background: offer.saved ? 'var(--gray-50)' : 'none',
                                transition: 'border-color 0.15s, color 0.15s, background 0.15s',
                            }}
                        />
                    </div>
                </div>
            </div>
            <div style={{ height: 32 }} />
        </Layout>
    );
}
