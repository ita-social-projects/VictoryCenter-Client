import React from 'react';
import { formatOutcomeValue, OutcomeValue } from '@/utils/functions/formatters/outcome-formatters';
import styles from './DistressArcs.module.scss';

const VIEW_BOX = '0 0 260 136';

const ARCS = {
    before: {
        path: 'M20 130A110 110 0 0 1 240 130',
        label: { x: 0, y: 30, textAnchor: 'start' },
    },
    after: {
        path: 'M60 130A70 70 0 0 1 200 130',
        label: { x: 130, y: 128, textAnchor: 'middle' },
    },
} as const;

interface DistressArcsProps {
    before: OutcomeValue;
    after: OutcomeValue;
    scaleMin: number;
    scaleMax: number;
    ariaLabel: string;
    numberFormat?: string;
}

const getFillPercent = (value: OutcomeValue, scaleMin: number, scaleMax: number): number => {
    if (value === null || value === undefined || scaleMax <= scaleMin) return 0;

    const percent = ((value - scaleMin) / (scaleMax - scaleMin)) * 100;

    return Math.min(Math.max(percent, 0), 100);
};

export const DistressArcs = ({ before, after, scaleMin, scaleMax, ariaLabel, numberFormat }: DistressArcsProps) => {
    const arcs = [
        { key: 'before', value: before, ...ARCS.before },
        { key: 'after', value: after, ...ARCS.after },
    ];

    return (
        <svg viewBox={VIEW_BOX} className={styles.root} role="img" aria-label={ariaLabel}>
            {arcs.map(({ key, value, path, label }) => {
                const fillPercent = getFillPercent(value, scaleMin, scaleMax);

                return (
                    <g key={key}>
                        <path d={path} className={styles.track} />
                        {fillPercent > 0 && (
                            <path
                                d={path}
                                className={styles[key]}
                                pathLength="100"
                                strokeDasharray={`${fillPercent} 100`}
                                data-testid={`distress-arc-${key}`}
                            />
                        )}
                        <text {...label} className={styles.value}>
                            {formatOutcomeValue(value, { numberFormat })}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
};
