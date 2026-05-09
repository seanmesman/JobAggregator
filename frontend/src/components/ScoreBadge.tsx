import type * as React from 'react';

interface ScoreBadgeProps {
    score: number | null | undefined;
    size?: 'sm' | 'md' | 'lg';
}

export function ScoreBadge({ score, size = 'md' }: ScoreBadgeProps) {
    if (score === null || score === undefined) return null;

    const displayScore = score <= 1 ? Math.round(score * 100) : Math.round(score);

    const color = displayScore >= 70 ? { bg: '#e8f5e9', text: '#2e7d32' } : displayScore >= 40 ? { bg: '#fff3e0', text: '#e65100' } : { bg: '#ffebee', text: '#c62828' };

    const dimensions = { sm: 38, md: 46, lg: 58 }[size];
    const fontSize = { sm: 11, md: 12, lg: 14 }[size];

    return (
        <div
            style={{
                width: dimensions,
                height: dimensions,
                borderRadius: '50%',
                background: color.bg,
                color: color.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize,
                fontWeight: 700,
                flexShrink: 0,
            }}
        >
            {displayScore}%
        </div>
    );
}
