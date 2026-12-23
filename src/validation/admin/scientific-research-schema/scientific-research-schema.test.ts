import { SCIENTIFIC_RESEARCH_TEXT, SCIENTIFIC_RESEARCH_VALIDATION } from '@/const/admin/scientific-research';
import { normalizeExternalUrl, SCIENTIFIC_RESEARCH_VALIDATION_FUNCTIONS as V } from './scientific-research-schema';

const { INVALID_URL, TITLE_REQUIRED, DESCRIPTION_REQUIRED, RESOURCE_REQUIRED } = SCIENTIFIC_RESEARCH_TEXT.VALIDATION;

describe('normalizeExternalUrl', () => {
    it.each([
        ['example.com', 'https://example.com'],
        ['  example.com/path  ', 'https://example.com/path'],
        ['http://example.com', 'http://example.com'],
        ['journal.example.org:8443/article', 'https://journal.example.org:8443/article'],
        ['ftp://example.com', 'ftp://example.com'],
        ['mailto:someone@example.com', 'mailto:someone@example.com'],
        ['tel:+380501234567', 'tel:+380501234567'],
        ['https://example.com', 'https://example.com'],
        ['', ''],
        ['   ', ''],
    ])('normalizes %j to %j', (input, expected) => {
        expect(normalizeExternalUrl(input)).toBe(expected);
    });
});

describe.each([
    ['validateTitle', V.validateTitle, TITLE_REQUIRED, SCIENTIFIC_RESEARCH_VALIDATION.title.max],
    [
        'validateDescription',
        V.validateDescription,
        DESCRIPTION_REQUIRED,
        SCIENTIFIC_RESEARCH_VALIDATION.description.max,
    ],
])('%s', (_name, validate, requiredMessage, max) => {
    it.each(['', '   '])('is required (%j)', (value) => {
        expect(validate(value)).toBe(requiredMessage);
    });

    it('accepts a value within the limit', () => {
        expect(validate('a'.repeat(max))).toBeUndefined();
    });

    it('rejects a value over the limit', () => {
        expect(validate('a'.repeat(max + 1))).toBeDefined();
    });

    it('ignores surrounding whitespace when checking the limit', () => {
        expect(validate(` ${'a'.repeat(max)} `)).toBeUndefined();
    });
});

describe('validateUrl', () => {
    it.each(['', '   '])('treats an empty value as valid (a pdf can be used instead): %j', (value) => {
        expect(V.validateUrl(value)).toBeUndefined();
    });

    it.each([
        'https://example.com',
        'http://example.com/path?x=1#hash',
        'example.com',
        'journal.example.org:8443/article',
    ])('accepts %j', (value) => {
        expect(V.validateUrl(value)).toBeUndefined();
    });

    it.each([
        // eslint-disable-next-line no-script-url
        'javascript:alert(1)',
        'data:text/html,hi',
        'mailto:someone@example.com',
        'tel:+380501234567',
        'ftp://example.com',
        'https://user:pass@example.com',
        'https://exa\\mple.com',
        'https://example',
        'https://exa mple.com',
    ])('rejects %j', (value) => {
        expect(V.validateUrl(value)).toBe(INVALID_URL);
    });
});

describe('validateResource', () => {
    it('is valid with a pdf and no url', () => expect(V.validateResource(true, '')).toBeUndefined());
    it('is valid with a url and no pdf', () =>
        expect(V.validateResource(false, 'https://example.com')).toBeUndefined());
    it('is valid with both', () => expect(V.validateResource(true, 'https://example.com')).toBeUndefined());
    it.each(['', '   '])('requires a pdf or a url when both are missing (%j)', (url) => {
        expect(V.validateResource(false, url)).toBe(RESOURCE_REQUIRED);
    });
});
