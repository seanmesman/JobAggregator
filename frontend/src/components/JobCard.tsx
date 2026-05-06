import { useNavigate } from "react-router-dom";
import { ScoreBadge } from "./ScoreBadge";
import { BookmarkButton } from "./BookmarkButton";
import type { Job } from "../types";

interface JobCardProps {
    job: Job;
    onToggleSave: (id: string) => void;
}

export function JobCard({ job, onToggleSave }: JobCardProps) {
    const navigate = useNavigate();

    const logoText = job.company.name.slice(0, 2).toUpperCase();

    return (
        <div
            className="job-card"
            onClick={() => navigate(`/jobs/${job.id}`)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate(`/jobs/${job.id}`)}
        >
            {/* Score badge top-right */}
            {job.score !== undefined && (
                <div style={{ position: "absolute", top: 14, right: 14 }}>
                    <ScoreBadge score={job.score} />
                </div>
            )}

            {/* Company row */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <div className="company-logo">
                    {job.company.logo ? (
                        <img
                            src={job.company.logo}
                            alt={job.company.name}
                            style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: 10 }}
                        />
                    ) : (
                        logoText
                    )}
                </div>
                <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#555" }}>
                        {job.company.name}
                    </div>
                    <div style={{ fontSize: 12, color: "#888", marginTop: 1 }}>
                        {job.location}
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
                {job.title}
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
                {job.description}
            </div>

            {/* Tags */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingRight: 40 }}>
                <span className="tag tag-contract">{job.contractType}</span>
                {job.skills.slice(0, 4).map((s) => (
                    <span key={s} className="tag">
                        {s}
                    </span>
                ))}
                {job.skills.length > 4 && (
                    <span className="tag">+{job.skills.length - 4}</span>
                )}
            </div>

            {/* Bookmark bottom-right */}
            <div style={{ position: "absolute", bottom: 10, right: 10 }}>
                <BookmarkButton
                    saved={job.saved ?? false}
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(job.id);
                    }}
                />
            </div>
        </div>
    );
}