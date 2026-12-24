import { REPORTS_PROGRAM_OUTCOMES_TEXT } from '@/const/admin/reports';
import {
    ProgramOutcomeField,
    ProgramOutcomesFormValues,
    validateProgramOutcomes,
    validateProgramOutcomeValue,
} from './reports-program-outcomes-schema';

const { VALIDATION } = REPORTS_PROGRAM_OUTCOMES_TEXT;

const EMPTY_VALUES: ProgramOutcomesFormValues = {
    eventsConductedCount: '',
    avgDistressBefore: '',
    avgDistressAfter: '',
    distressChangePercent: '',
    npsPromotersPercent: '',
    npsPassivesPercent: '',
    npsDetractorsPercent: '',
    npsScore: '',
};

describe('validateProgramOutcomeValue', () => {
    it.each(Object.keys(EMPTY_VALUES) as ProgramOutcomeField[])('accepts an empty %s as "not entered"', (field) => {
        expect(validateProgramOutcomeValue(field, '')).toBeUndefined();
    });

    describe('eventsConductedCount', () => {
        it.each(['0', '34', '2147483647'])('accepts %p', (raw) => {
            expect(validateProgramOutcomeValue('eventsConductedCount', raw)).toBeUndefined();
        });

        it('rejects a negative count', () => {
            expect(validateProgramOutcomeValue('eventsConductedCount', '-1')).toBe(
                VALIDATION.getRangeError(0, 2147483647),
            );
        });

        it('rejects a count above the 32-bit integer maximum', () => {
            expect(validateProgramOutcomeValue('eventsConductedCount', '2147483648')).toBe(
                VALIDATION.getRangeError(0, 2147483647),
            );
        });

        it.each(['3,5', '34,0', 'abc'])('rejects %p as not an integer', (raw) => {
            expect(validateProgramOutcomeValue('eventsConductedCount', raw)).toBe(VALIDATION.INVALID_INTEGER);
        });
    });

    describe.each(['avgDistressBefore', 'avgDistressAfter'] as ProgramOutcomeField[])('%s', (field) => {
        it.each(['0', '10', '6,8', '6.8'])('accepts %p', (raw) => {
            expect(validateProgramOutcomeValue(field, raw)).toBeUndefined();
        });

        it.each(['-0,1', '10,1'])('rejects %p as out of the SUDS scale', (raw) => {
            expect(validateProgramOutcomeValue(field, raw)).toBe(VALIDATION.getRangeError(0, 10));
        });

        it('rejects more than one decimal place', () => {
            expect(validateProgramOutcomeValue(field, '6,85')).toBe(VALIDATION.TOO_MANY_DECIMALS);
        });

        it('rejects text', () => {
            expect(validateProgramOutcomeValue(field, 'abc')).toBe(VALIDATION.INVALID_NUMBER);
        });
    });

    describe('distressChangePercent', () => {
        it.each(['-100', '-39,7', '0', '25,5', '999,9'])('accepts the signed value %p', (raw) => {
            expect(validateProgramOutcomeValue('distressChangePercent', raw)).toBeUndefined();
        });

        it.each(['-100,1', '1000'])('rejects %p as out of range', (raw) => {
            expect(validateProgramOutcomeValue('distressChangePercent', raw)).toBe(
                VALIDATION.getRangeError(-100, 999.9),
            );
        });

        it('rejects more than one decimal place', () => {
            expect(validateProgramOutcomeValue('distressChangePercent', '-39,75')).toBe(VALIDATION.TOO_MANY_DECIMALS);
        });
    });

    describe.each(['npsPromotersPercent', 'npsPassivesPercent', 'npsDetractorsPercent'] as ProgramOutcomeField[])(
        '%s',
        (field) => {
            it.each(['0', '100', '33,3'])('accepts %p', (raw) => {
                expect(validateProgramOutcomeValue(field, raw)).toBeUndefined();
            });

            it.each(['-0,1', '100,1'])('rejects %p as out of range', (raw) => {
                expect(validateProgramOutcomeValue(field, raw)).toBe(VALIDATION.getRangeError(0, 100));
            });

            it('rejects more than one decimal place', () => {
                expect(validateProgramOutcomeValue(field, '33,33')).toBe(VALIDATION.TOO_MANY_DECIMALS);
            });
        },
    );

    describe('npsScore', () => {
        it.each(['-100', '-15,5', '0', '+60', '100'])('accepts %p', (raw) => {
            expect(validateProgramOutcomeValue('npsScore', raw)).toBeUndefined();
        });

        it.each(['-100,1', '100,1'])('rejects %p as out of range', (raw) => {
            expect(validateProgramOutcomeValue('npsScore', raw)).toBe(VALIDATION.getRangeError(-100, 100));
        });
    });
});

describe('validateProgramOutcomes', () => {
    it('returns no errors when nothing is entered', () => {
        const errors = validateProgramOutcomes(EMPTY_VALUES);

        expect(Object.values(errors).every((error) => error === undefined)).toBe(true);
    });

    it('does not compare NPS percentages with each other or with the score', () => {
        const errors = validateProgramOutcomes({
            ...EMPTY_VALUES,
            npsPromotersPercent: '70',
            npsPassivesPercent: '20',
            npsDetractorsPercent: '5',
            npsScore: '99',
        });

        expect(Object.values(errors).every((error) => error === undefined)).toBe(true);
    });

    it('returns an error for each invalid field', () => {
        const errors = validateProgramOutcomes({ ...EMPTY_VALUES, avgDistressBefore: '11', npsScore: 'abc' });

        expect(errors.avgDistressBefore).toBe(VALIDATION.getRangeError(0, 10));
        expect(errors.npsScore).toBe(VALIDATION.INVALID_NUMBER);
        expect(errors.eventsConductedCount).toBeUndefined();
    });
});

describe('range error messages', () => {
    it('uses a decimal comma and keeps the sign', () => {
        expect(VALIDATION.getRangeError(-100, 999.9)).toBe('Значення має бути від -100 до 999,9');
    });
});
