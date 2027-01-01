import { DEFAULT_LOCALE, getLocaleSettings } from '@/const/common/locales';

const DEFAULT_NUMBER_FORMAT = getLocaleSettings(DEFAULT_LOCALE).numberFormat;

export const EMPTY_OUTCOME_PLACEHOLDER = '—';

export type OutcomeValue = number | null | undefined;

interface OutcomeFormatOptions {
    numberFormat?: string;
    signed?: boolean;
}

export const formatOutcomeValue = (
    value: OutcomeValue,
    { numberFormat = DEFAULT_NUMBER_FORMAT, signed = false }: OutcomeFormatOptions = {},
): string => {
    if (value === null || value === undefined) return EMPTY_OUTCOME_PLACEHOLDER;

    return new Intl.NumberFormat(numberFormat, {
        maximumFractionDigits: 1,
        signDisplay: signed ? 'exceptZero' : 'auto',
    }).format(value);
};

export const formatOutcomePercent = (value: OutcomeValue, options?: OutcomeFormatOptions): string => {
    const formattedValue = formatOutcomeValue(value, options);

    return formattedValue === EMPTY_OUTCOME_PLACEHOLDER ? formattedValue : `${formattedValue}%`;
};
