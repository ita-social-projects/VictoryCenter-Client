import { EMPTY_OUTCOME_PLACEHOLDER, formatOutcomePercent, formatOutcomeValue } from './outcome-formatters';

describe('outcome-formatters', () => {
    describe('formatOutcomeValue', () => {
        it('uses the Ukrainian number format by default', () => {
            expect(formatOutcomeValue(6.8)).toBe('6,8');
        });

        it('uses the provided number format', () => {
            expect(formatOutcomeValue(6.8, { numberFormat: 'en-US' })).toBe('6.8');
        });

        it.each([
            [60, '+60'],
            [-15.5, '-15,5'],
            [0, '0'],
        ])('formats signed value %s as %s', (value, expected) => {
            expect(formatOutcomeValue(value, { signed: true })).toBe(expected);
        });

        it('does not add a plus sign to unsigned values', () => {
            expect(formatOutcomeValue(60)).toBe('60');
        });

        it.each([null, undefined])('returns the placeholder for %s', (value) => {
            expect(formatOutcomeValue(value, { signed: true })).toBe(EMPTY_OUTCOME_PLACEHOLDER);
        });
    });

    describe('formatOutcomePercent', () => {
        it.each([
            [-39.7, '-39,7%', '-39.7%'],
            [999.9, '+999,9%', '+999.9%'],
            [0, '0%', '0%'],
        ])('formats signed percentage %s in both languages', (value, ukrainian, english) => {
            expect(formatOutcomePercent(value, { signed: true })).toBe(ukrainian);
            expect(formatOutcomePercent(value, { numberFormat: 'en-US', signed: true })).toBe(english);
        });

        it('formats unsigned percentages', () => {
            expect(formatOutcomePercent(70)).toBe('70%');
        });

        it.each([null, undefined])('returns the placeholder without a percent symbol for %s', (value) => {
            expect(formatOutcomePercent(value)).toBe(EMPTY_OUTCOME_PLACEHOLDER);
        });
    });
});
