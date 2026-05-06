import { scoringApi } from "./api";
import type { Job, UserProfile } from "../types";

/**
 * Converts a user profile into a single text blob for embedding comparison.
 * The more descriptive, the better the sentence-transformer similarity.
 */
export function buildUserProfileText(profile: UserProfile): string {
    const parts: string[] = [];

    if (profile.skills.length > 0) {
        parts.push(`Technical skills: ${profile.skills.join(", ")}`);
    }
    if (profile.languages.length > 0) {
        const langs = profile.languages
            .map((l) => `${l.lang} (${l.level})`)
            .join(", ");
        parts.push(`Languages: ${langs}`);
    }
    if (profile.workModes.length > 0) {
        parts.push(`Preferred work mode: ${profile.workModes.join(", ")}`);
    }
    if (profile.contracts.length > 0) {
        parts.push(`Contract type: ${profile.contracts.join(", ")}`);
    }
    if (profile.city) {
        parts.push(`Location preference: ${profile.city}`);
    }
    if (profile.salaryMin && profile.salaryMax) {
        parts.push(
            `Expected salary: ${profile.salaryMin}k to ${profile.salaryMax}k EUR per year`
        );
    }

    return parts.join(". ");
}

/**
 * Converts a job offer into a text blob for comparison.
 */
export function buildJobText(job: Job): string {
    const parts: string[] = [job.title];

    if (job.description) parts.push(job.description);
    if (job.skills.length > 0) {
        parts.push(`Required skills: ${job.skills.join(", ")}`);
    }
    if (job.contractType) parts.push(`Contract: ${job.contractType}`);
    if (job.remote) parts.push(`Remote: ${job.remote}`);
    if (job.location) parts.push(`Location: ${job.location}`);

    return parts.join(". ");
}

/**
 * Computes a compatibility score (0-100) between a user profile and a job.
 * Uses the Python sentence-transformer microservice.
 */
export async function computeScore(
    profile: UserProfile,
    job: Job
): Promise<number> {
    const userText = buildUserProfileText(profile);
    const jobText = buildJobText(job);

    try {
        const result = await scoringApi.similarity(userText, jobText);
        // Convert 0-1 cosine similarity to 0-100 percentage
        // We scale it so that 0.85+ = 90%+ (the model's "similar" threshold)
        const raw = result.score;
        const scaled = Math.round(Math.min(raw * 115, 100));
        return Math.max(scaled, 5); // floor at 5% to always show something
    } catch {
        // If Python service is down, return a fallback keyword-based score
        return computeFallbackScore(profile, job);
    }
}

/**
 * Keyword-based fallback if Python service is unavailable.
 */
function computeFallbackScore(profile: UserProfile, job: Job): number {
    if (profile.skills.length === 0) return 50;

    const jobText = buildJobText(job).toLowerCase();
    const matches = profile.skills.filter((skill) =>
        jobText.includes(skill.toLowerCase())
    );

    const ratio = matches.length / profile.skills.length;
    return Math.round(Math.min(ratio * 100 + 20, 95));
}

/**
 * Batch-scores a list of jobs against a profile.
 * Processes in parallel with a concurrency limit to respect rate limits.
 */
export async function scoreJobs(
    profile: UserProfile,
    jobs: Job[],
    onProgress?: (done: number, total: number) => void
): Promise<Job[]> {
    const CONCURRENCY = 3;
    const results: Job[] = [...jobs];

    for (let i = 0; i < jobs.length; i += CONCURRENCY) {
        const batch = jobs.slice(i, i + CONCURRENCY);
        const scores = await Promise.all(
            batch.map((job) => computeScore(profile, job))
        );
        scores.forEach((score, idx) => {
            results[i + idx] = { ...jobs[i + idx], score };
        });
        onProgress?.(Math.min(i + CONCURRENCY, jobs.length), jobs.length);
    }

    return results.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}