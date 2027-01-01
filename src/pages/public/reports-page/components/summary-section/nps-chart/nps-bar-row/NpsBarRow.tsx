import React from 'react';
import cn from 'classnames';
import { formatOutcomePercent, OutcomeValue } from '@/utils/functions/formatters/outcome-formatters';
import styles from './NpsBarRow.module.scss';

const MIN_BAR_WIDTH_FOR_INNER_LABEL = 50;

type NpsBarVariant = 'promoters' | 'passives' | 'detractors';

interface NpsBarRowProps {
    label: string;
    percent: OutcomeValue;
    variant: NpsBarVariant;
    numberFormat?: string;
}

export const NpsBarRow = ({ label, percent, variant, numberFormat }: NpsBarRowProps) => {
    const barWidth = Math.min(Math.max(percent ?? 0, 0), 100);
    const isLabelInside = barWidth >= MIN_BAR_WIDTH_FOR_INNER_LABEL;

    const info = (
        <div className={styles.info}>
            <span className={styles.label}>{label}</span>
            <span className={styles.percent}>{formatOutcomePercent(percent, { numberFormat })}</span>
        </div>
    );

    return (
        <div className={styles.row}>
            {barWidth > 0 && (
                <div
                    className={cn(styles.bar, styles[variant])}
                    style={{ width: `${barWidth}%` }}
                    data-testid={`nps-bar-${variant}`}
                >
                    {isLabelInside && info}
                </div>
            )}
            {!isLabelInside && info}
        </div>
    );
};
