import { useState, useEffect } from "react";
import { Layout } from "../components/Layout";
import { JobCard } from "../components/JobCard";
import { jobsApi } from "../services/api";
import type { Job } from "../types";

export function SavedPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        jobsApi.getSaved().then(setJobs).catch(console.error).finally(() => setLoading(false));
    }, []);

    const toggleSave = async (id: string) => {
        try {
            await jobsApi.unsaveJob(id);
            setJobs((prev) => prev.filter((j) => j.id !== id));
        } catch (err) { console.error(err); }
    };

    return (
        <Layout>
            <div className="page-header">
                <div>
                    <div className="page-title">Sauvegardées</div>
                    <div className="page-subtitle">
                        {loading ? "Chargement..." : `${jobs.length} offre${jobs.length > 1 ? "s" : ""}`}
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="loading-state">
                    {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton-card" />)}
                </div>
            ) : jobs.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">🔖</div>
                    <div className="empty-title">Aucune offre sauvegardée</div>
                    <div className="empty-sub">Cliquez sur le signet d'une offre pour la sauvegarder</div>
                </div>
            ) : (
                <div className="jobs-grid">
                    {jobs.map((job) => (
                        <JobCard key={job.id} job={{ ...job, saved: true }} onToggleSave={toggleSave} />
                    ))}
                </div>
            )}
            <div style={{ height: 32 }} />
        </Layout>
    );
}