import React from 'react';
import cn from 'classnames';
import { useTranslation } from 'react-i18next';
import {
    EMPTY_OUTCOME_PLACEHOLDER,
    formatOutcomePercent,
    formatOutcomeValue,
    OutcomeValue,
} from '@/utils/functions/formatters/outcome-formatters';
import { DistressArcs } from './distress-arcs';
import styles from './DistressLevelChart.module.scss';

interface DistressLevelChartProps {
    before: OutcomeValue;
    after: OutcomeValue;
    changePercent: OutcomeValue;
    scaleMin?: number;
    scaleMax?: number;
    numberFormat?: string;
}

export const DistressLevelChart = ({
    before,
    after,
    changePercent,
    scaleMin = 0,
    scaleMax = 0,
    numberFormat,
}: DistressLevelChartProps) => {
    const { t } = useTranslation('reportsPage');

    const getSpokenValue = (value: OutcomeValue) => {
        const formattedValue = formatOutcomeValue(value, { numberFormat });

        return formattedValue === EMPTY_OUTCOME_PLACEHOLDER ? t('summary.distress.noData') : formattedValue;
    };

    return (
        <div className={styles.root}>
            <h3 className={styles.title}>{t('summary.distress.title')}</h3>
            <div className={styles.content}>
                <DistressArcs
                    before={before}
                    after={after}
                    scaleMin={scaleMin}
                    scaleMax={scaleMax}
                    numberFormat={numberFormat}
                    ariaLabel={t('summary.distress.chartDescription', {
                        before: getSpokenValue(before),
                        after: getSpokenValue(after),
                    })}
                />
                <div className={styles.change}>
                    <span className={styles.changeValue}>
                        {formatOutcomePercent(changePercent, { numberFormat, signed: true })}
                    </span>
                    <span className={styles.changeCaption}>{t('summary.distress.change')}</span>
                </div>
            </div>
            <ul className={styles.legend}>
                <li className={styles.legendItem}>
                    <span className={cn(styles.marker, styles.before)} />
                    {t('summary.distress.before')}
                </li>
                <li className={styles.legendItem}>
                    <span className={cn(styles.marker, styles.after)} />
                    {t('summary.distress.after')}
                </li>
            </ul>
            <p className={styles.note}>{t('summary.distress.note')}</p>
        </div>
    );
};
