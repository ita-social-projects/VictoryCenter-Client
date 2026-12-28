import { countMetricDecimalPlaces, formatMetricValue, parseMetricInput } from './parse-metric-input';

describe('parseMetricInput', () => {
    it.each(['', '   '])('returns null for empty input %p', (raw) => {
        expect(parseMetricInput(raw)).toBeNull();
    });

    it.each([
        ['0', 0],
        ['34', 34],
        ['6.8', 6.8],
        ['6,8', 6.8],
        ['-39,7', -39.7],
        ['+60', 60],
        [' 4,1 ', 4.1],
    ])('parses %p as %p', (raw, expected) => {
        expect(parseMetricInput(raw)).toBe(expected);
    });

    it.each(['abc', '6,8,1', '6 8', '1e3', '6.', ',8', '--1', '50%'])('returns NaN for %p', (raw) => {
        expect(parseMetricInput(raw)).toBeNaN();
    });
});

describe('countMetricDecimalPlaces', () => {
    it.each([
        ['34', 0],
        ['6,8', 1],
        ['6.85', 2],
        ['-39,75', 2],
    ])('counts decimal places in %p as %p', (raw, expected) => {
        expect(countMetricDecimalPlaces(raw)).toBe(expected);
    });
});

describe('formatMetricValue', () => {
    it('returns an empty string for null', () => {
        expect(formatMetricValue(null)).toBe('');
    });

    it.each([
        [0, '0'],
        [6.8, '6,8'],
        [-39.7, '-39,7'],
        [60, '60'],
    ])('formats %p as %p', (value, expected) => {
        expect(formatMetricValue(value)).toBe(expected);
    });
});
