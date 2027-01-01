import React, { useCallback } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { useLocale } from '@/hooks/common/use-locale/useLocale';
import { useDataFetch } from '@/hooks/common/use-data-fetch/useDataFetch';
import { formatCollectedAmount } from '@/utils/functions/formatters/report-amount-formatters';
import { localizationLanguagesDataFetch } from '@/services/api/public/localization/languages/languages-api';
import { ReportsPublicApi } from '@/services/api/public/reports/reports-api';
import { PublishedReportFundsExpendituresDto } from '@/types/public/reports';
import { Currency } from '@/types/common/currency';
import { LocaleCurrency } from '@/const/common/currency';
import { getLocaleSettings } from '@/const/common/locales';
import { InlineLoader } from '@/components/common/inline-loader/InlineLoader';
import { StatCard } from './stat-card';
import { DistressLevelChart } from './distress-level-chart';
import { NpsChart } from './nps-chart';
import styles from './SummarySection.module.scss';

const REPORT_CURRENCY_LABELS: Record<LocaleCurrency, string> = {
    [Currency.UAH]: 'грн',
    [Currency.USD]: 'USD',
};

export const SummarySection = () => {
    const { t } = useTranslation('reportsPage');
    const { isEn, currentLanguage } = useLocale();
    const fetchHandler = useCallback(async () => {
        try {
            const languages = await localizationLanguagesDataFetch();
            const langCode = currentLanguage?.startsWith('en') ? 'en' : 'uk';
            const language = languages.find((l) => l.code === langCode);

            if (!language) return null;

            const report = await ReportsPublicApi.getPublishedReports(language.id);

            if (!report.outcomes) {
                // eslint-disable-next-line no-console
                console.error('Published report response is missing "outcomes"');
            }

            return report;
        } catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 404) {
                return null;
            }
            throw err;
        }
    }, [currentLanguage]);

    const { data, isLoading, error } = useDataFetch<PublishedReportFundsExpendituresDto | null>({
        initialData: null,
        autoFetchDependencies: [currentLanguage],
        fetchHandler,
    });

    const { currency, numberFormat } = getLocaleSettings(currentLanguage);
    const isUsd = currency === Currency.USD;
    const currencyLabel = REPORT_CURRENCY_LABELS[currency];

    if (isLoading) {
        return (
            <div
                className={styles.root}
                style={{ minHeight: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
                <InlineLoader size={3} />
            </div>
        );
    }

    if (error) {
        return (
            <div
                className={styles.root}
                style={{ minHeight: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
                <p style={{ color: 'var(--vc-error-main, #d32f2f)' }}>
                    {t('summary.error', 'Unable to load reports. Please try again later.')}
                </p>
            </div>
        );
    }

    if (!data) return null;

    const collectedAmount = isUsd ? data.funding.totalUsd : data.funding.totalUah;
    const formattedCollectedValue = `${formatCollectedAmount(collectedAmount, numberFormat)} ${currencyLabel}`;

    const { collectedFunds, changedLives } = data.mediaSettings;
    const distress = data.outcomes?.distress;
    const nps = data.outcomes?.nps;

    return (
        <section className={styles.root}>
            <StatCard
                className={styles.participants}
                value={changedLives.value}
                label={changedLives.title || t('summary.participants')}
                imageUrl={changedLives.imageUrl}
            />
            <StatCard className={styles.events} value={data.outcomes?.eventsConducted} label={t('summary.events')} />
            <div className={styles.distress} data-testid="distress-chart-area">
                <DistressLevelChart
                    before={distress?.before}
                    after={distress?.after}
                    changePercent={distress?.changePercent}
                    scaleMin={distress?.scaleMin}
                    scaleMax={distress?.scaleMax}
                    numberFormat={numberFormat}
                />
            </div>
            <div className={styles.nps} data-testid="nps-chart-area">
                <NpsChart
                    promotersPercent={nps?.promotersPercent}
                    passivesPercent={nps?.passivesPercent}
                    detractorsPercent={nps?.detractorsPercent}
                    score={nps?.score}
                    numberFormat={numberFormat}
                />
            </div>
            <StatCard
                className={styles.funds}
                size="compact"
                value={collectedAmount}
                formattedValue={formattedCollectedValue}
                label={collectedFunds.title || t('summary.collected')}
                imageUrl={collectedFunds.imageUrl}
            />
            {isEn && data.settings.disclaimerTitle && (
                <p className={styles.disclaimer}>{data.settings.disclaimerTitle}</p>
            )}
        </section>
    );
};
