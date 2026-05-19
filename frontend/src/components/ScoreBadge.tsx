interface ScoreBadgeProps {
    score: number | null | undefined;
    size?: 'sm' | 'md' | 'lg';
}

export function ScoreBadge({ score, size = 'md' }: ScoreBadgeProps) {
    if (score === null || score === undefined) return null;

    const displayScore = score <= 1 ? Math.round(score * 100) : Math.round(score);

    const color = displayScore >= 70 ? { bg: 'var(--green-bg)', text: 'var(--green-text)' } : displayScore >= 40 ? { bg: 'var(--orange-bg)', text: 'var(--orange-text)' } : { bg: 'var(--red-bg)', text: 'var(--red-text)' };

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
