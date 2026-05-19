import type { MouseEvent, CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { offersApi } from '../services/api';

interface BookmarkButtonProps {
    saved: boolean;
    onClick: (e: MouseEvent) => void;
    style?: CSSProperties;
}

export function BookmarkButton({ saved, onClick, style }: BookmarkButtonProps) {
    const [localSaved, setLocalSaved] = useState<boolean>(!!saved);

    useEffect(() => {
        setLocalSaved(!!saved);
    }, [saved]);

    const handleClick = async (e: MouseEvent) => {
        // Optimistic UI: toggle immediately
        setLocalSaved((s) => !s);

        try {
            const list = await offersApi.getSaved();
            console.log('[BookmarkButton] saved offers:', list);
        } catch (err) {
            console.error('[BookmarkButton] failed to fetch saved offers', err);
        }

        // Notify parent (still passes event)
        onClick(e);
    };

    return (
        <button
            onClick={handleClick}
            style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...style,
            }}
            aria-label={localSaved ? 'Retirer des sauvegardes' : "Sauvegarder l'offre"}
        >
            {localSaved ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#000">
                    <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" />
                </svg>
            ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round">
                    <path d="M19 21l-7-3-7 3V5a2 2 0 012-2h10a2 2 0 012 2v16z" />
                </svg>
            )}
        </button>
    );
}
