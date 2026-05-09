import type * as React from 'react';
import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { OfferCard } from '../components/OfferCard';
import { offersApi } from '../services/api';
import type { Offer } from '../types';

export function SavedPage() {
    const [offers, setOffers] = useState<Offer[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        offersApi
            .getSaved()
            .then(setOffers)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const toggleSave = async (id: number) => {
        try {
            await offersApi.unsaveOffer(id);
            setOffers((prev) => prev.filter((o) => o.id !== id));
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <Layout>
            <div className="page-header">
                <div>
                    <div className="page-title">Sauvegardées</div>
                    <div className="page-subtitle">{loading ? 'Chargement...' : `${offers.length} offre${offers.length > 1 ? 's' : ''}`}</div>
                </div>
            </div>

            {loading ? (
                <div className="loading-state">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="skeleton-card" />
                    ))}
                </div>
            ) : offers.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">🔖</div>
                    <div className="empty-title">Aucune offre sauvegardée</div>
                    <div className="empty-sub">Cliquez sur le signet d&apos;une offre pour la sauvegarder</div>
                </div>
            ) : (
                <div className="jobs-grid">
                    {offers.map((offer) => (
                        <OfferCard key={offer.id} offer={{ ...offer, saved: true }} onToggleSave={toggleSave} />
                    ))}
                </div>
            )}
            <div style={{ height: 32 }} />
        </Layout>
    );
}
