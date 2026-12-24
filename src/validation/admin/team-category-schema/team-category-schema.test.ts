import { TEAM_CATEGORY_TRANSLATION_VALIDATION, TEAM_CATEGORY_VALIDATION } from '@/const/admin/team';
import {
    TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS,
    TEAM_CATEGORY_VALIDATION_FUNCTIONS,
} from './team-category-schema';

interface FieldValidationCase {
    field: 'name' | 'description';
    validate: (value: string) => string | undefined;
    min: number;
    max: number;
    getRequiredError: () => string;
    getMinError: () => string;
    getMaxError: () => string;
    getNoSpacesError: () => string;
}

const createFieldCase = (
    field: 'name' | 'description',
    validate: (value: string) => string | undefined,
    minConfig: { min: number; getMinError: () => string } = TEAM_CATEGORY_VALIDATION[field],
): FieldValidationCase => ({
    field,
    validate,
    min: minConfig.min,
    max: TEAM_CATEGORY_VALIDATION[field].max,
    getRequiredError: TEAM_CATEGORY_VALIDATION[field].getRequiredError,
    getMinError: minConfig.getMinError,
    getMaxError: TEAM_CATEGORY_VALIDATION[field].getMaxError,
    getNoSpacesError: TEAM_CATEGORY_VALIDATION[field].getNoSpacesError,
});

const runFieldValidationSuite = (cases: FieldValidationCase[]) => {
    describe.each(cases)('$field validation', (config) => {
        const validValue = 'A'.repeat(config.min + 1);
        const minValue = 'A'.repeat(config.min);
        const maxValue = 'A'.repeat(config.max);
        const shortValue = 'A'.repeat(config.min - 1);
        const longValue = 'A'.repeat(config.max + 1);

        it('passes with valid lengths including min and max boundaries', () => {
            expect(config.validate(minValue)).toBeUndefined();
            expect(config.validate(validValue)).toBeUndefined();
            expect(config.validate(maxValue)).toBeUndefined();
        });

        it.each([
            ['missing', null as unknown as string],
            ['empty', ''],
            ['only whitespace', '   '],
        ])('fails when value is %s', (_label, input) => {
            expect(config.validate(input)).toBe(config.getRequiredError());
        });

        it('fails when value is too short', () => {
            expect(config.validate(shortValue)).toBe(config.getMinError());
        });

        it('fails when value is too long', () => {
            expect(config.validate(longValue)).toBe(config.getMaxError());
        });

        it.each([
            ['a leading space', ` ${validValue}`],
            ['a trailing space', `${validValue} `],
        ])('fails when value has %s', (_label, input) => {
            expect(config.validate(input)).toBe(config.getNoSpacesError());
        });
    });
};

describe('TeamCategoryValidationSchema', () => {
    runFieldValidationSuite([
        createFieldCase('name', TEAM_CATEGORY_VALIDATION_FUNCTIONS.validateName),
        createFieldCase('description', TEAM_CATEGORY_VALIDATION_FUNCTIONS.validateDescription),
    ]);
});

describe('TeamCategoryTranslationValidationSchema', () => {
    runFieldValidationSuite([
        createFieldCase(
            'name',
            TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS.validateName,
            TEAM_CATEGORY_TRANSLATION_VALIDATION.name,
        ),
        createFieldCase(
            'description',
            TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS.validateDescription,
            TEAM_CATEGORY_TRANSLATION_VALIDATION.description,
        ),
    ]);

    it.each([
        [
            'name',
            2,
            'ab',
            TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS.validateName,
            TEAM_CATEGORY_VALIDATION_FUNCTIONS.validateName,
            true,
            false,
        ],
        [
            'description',
            5,
            'a'.repeat(5),
            TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS.validateDescription,
            TEAM_CATEGORY_VALIDATION_FUNCTIONS.validateDescription,
            false,
            true,
        ],
    ] as const)(
        'applies separate %s minimum (%i chars) between translation and main schemas',
        (_field, _len, value, validateTranslation, validateMain, expectTranslationValid, expectMainValid) => {
            expect(validateTranslation(value) === undefined).toBe(expectTranslationValid);
            expect(validateMain(value) === undefined).toBe(expectMainValid);
        },
    );
});
