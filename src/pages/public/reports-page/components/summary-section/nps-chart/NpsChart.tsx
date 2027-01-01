import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatOutcomeValue, OutcomeValue } from '@/utils/functions/formatters/outcome-formatters';
import { NpsBarRow } from './nps-bar-row';
import styles from './NpsChart.module.scss';

interface NpsChartProps {
    promotersPercent: OutcomeValue;
    passivesPercent: OutcomeValue;
    detractorsPercent: OutcomeValue;
    score: OutcomeValue;
    numberFormat?: string;
}

export const NpsChart = ({
    promotersPercent,
    passivesPercent,
    detractorsPercent,
    score,
    numberFormat,
}: NpsChartProps) => {
    const { t } = useTranslation('reportsPage');

    return (
        <div className={styles.root}>
            <h3 className={styles.title}>{t('summary.nps.title')}</h3>
            <div className={styles.content}>
                <div className={styles.bars}>
                    <NpsBarRow
                        label={t('summary.nps.promoters')}
                        percent={promotersPercent}
                        variant="promoters"
                        numberFormat={numberFormat}
                    />
                    <NpsBarRow
                        label={t('summary.nps.passives')}
                        percent={passivesPercent}
                        variant="passives"
                        numberFormat={numberFormat}
                    />
                    <NpsBarRow
                        label={t('summary.nps.detractors')}
                        percent={detractorsPercent}
                        variant="detractors"
                        numberFormat={numberFormat}
                    />
                </div>
                <div className={styles.score}>
                    <span className={styles.scoreValue}>
                        {formatOutcomeValue(score, { numberFormat, signed: true })}
                    </span>
                    <span className={styles.scoreCaption}>{t('summary.nps.score')}</span>
                </div>
            </div>
        </div>
    );
};
