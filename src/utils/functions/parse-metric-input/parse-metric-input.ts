const METRIC_INPUT_PATTERN = /^[+-]?\d+(?:[.,]\d+)?$/;

// Returns null for empty input and NaN for input that is not a number.
export const parseMetricInput = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (trimmed === '') return null;
    if (!METRIC_INPUT_PATTERN.test(trimmed)) return Number.NaN;
    return Number(trimmed.replace(',', '.'));
};

export const countMetricDecimalPlaces = (raw: string): number => {
    const [, decimals = ''] = raw.trim().split(/[.,]/);
    return decimals.length;
};

export const formatMetricValue = (value: number | null): string =>
    value === null ? '' : String(value).replace('.', ',');
