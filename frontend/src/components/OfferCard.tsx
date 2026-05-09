import { useNavigate } from "react-router-dom";
import { ScoreBadge } from "./ScoreBadge";
import { BookmarkButton } from "./BookmarkButton";
import type { Offer } from "../types";

interface OfferCardProps {
    offer: Offer;
    onToggleSave: (id: number) => void;
}

export function OfferCard({ offer, onToggleSave }: OfferCardProps) {
    const navigate = useNavigate();

    const logoText = (offer.company || "??").slice(0, 2).toUpperCase();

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
        return "Salaire non précisé";
    };

    return (
        <div
            className="job-card"
            onClick={() => navigate(`/offers/${offer.id}`)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate(`/offers/${offer.id}`)}
        >
            {/* Score badge top-right */}
            {offer.score !== undefined && (
                <div style={{ position: "absolute", top: 14, right: 14 }}>
                    <ScoreBadge score={offer.score} />
                </div>
            )}

            {/* Source tag top-left */}
            <div style={{ position: "absolute", top: 10, left: 10 }}>
                 <span style={{ fontSize: '10px', background: '#eee', padding: '2px 6px', borderRadius: '4px', color: '#666', fontWeight: 600 }}>
                    {offer.source === 'welovedevs' ? 'WeLoveDevs' : 'CSV'}
                 </span>
            </div>

            {/* Company row */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, marginTop: 15 }}>
                <div className="company-logo">
                    {logoText}
                </div>
                <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#555" }}>
                        {offer.company}
                    </div>
                    <div style={{ fontSize: 12, color: "#888", marginTop: 1 }}>
                        {offer.location}
                    </div>
                </div>
            </div>

            {/* Title */}
            <div
                style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: "#000",
                    marginBottom: 4,
                    paddingRight: 50,
                }}
            >
                {offer.title}
            </div>

            {/* Salary */}
            <div style={{ fontSize: 12, color: "#00b894", fontWeight: 600, marginBottom: 8 }}>
                {formatSalary()}
            </div>

            {/* Description preview */}
            <div
                style={{
                    fontSize: 13,
                    color: "#777",
                    marginBottom: 10,
                    overflow: "hidden",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                }}
            >
                {offer.description}
            </div>

            {/* Tags */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingRight: 40 }}>
                <span className="tag tag-contract">{offer.contract_type}</span>
                {offer.skills && offer.skills.slice(0, 4).map((s) => (
                    <span key={s} className="tag">
                        {s}
                    </span>
                ))}
                {offer.skills && offer.skills.length > 4 && (
                    <span className="tag">+{offer.skills.length - 4}</span>
                )}
            </div>

            {/* Bookmark bottom-right */}
            <div style={{ position: "absolute", bottom: 10, right: 10 }}>
                <BookmarkButton
                    saved={offer.saved ?? false}
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(offer.id);
                    }}
                />
            </div>
        </div>
    );
}
