import { SCIENTIFIC_RESEARCH_TEXT, SCIENTIFIC_RESEARCH_VALIDATION } from '@/const/admin/scientific-research';
import { normalizeExternalUrl, SCIENTIFIC_RESEARCH_VALIDATION_FUNCTIONS as V } from './scientific-research-schema';

const { INVALID_URL, TITLE_REQUIRED, RESOURCE_REQUIRED } = SCIENTIFIC_RESEARCH_TEXT.VALIDATION;

describe('normalizeExternalUrl', () => {
    it.each([
        ['example.com', 'https://example.com'],
        ['  example.com/path  ', 'https://example.com/path'],
        ['http://example.com', 'http://example.com'],
        ['https://example.com', 'https://example.com'],
        ['', ''],
        ['   ', ''],
    ])('normalizes %j to %j', (input, expected) => {
        expect(normalizeExternalUrl(input)).toBe(expected);
    });
});

describe('validateTitle', () => {
    it.each(['', '   '])('requires a title (%j)', (value) => {
        expect(V.validateTitle(value)).toBe(TITLE_REQUIRED);
    });

    it('accepts a title within the limit', () => {
        expect(V.validateTitle('a'.repeat(SCIENTIFIC_RESEARCH_VALIDATION.title.max))).toBeUndefined();
    });

    it('rejects a title over the limit', () => {
        expect(V.validateTitle('a'.repeat(SCIENTIFIC_RESEARCH_VALIDATION.title.max + 1))).toBeDefined();
    });
});

describe('validateUrl', () => {
    it.each(['', '   ', 'https://example.com', 'http://example.com/path?x=1#hash', 'example.com'])(
        'accepts %j',
        (value) => {
            expect(V.validateUrl(value)).toBeUndefined();
        },
    );

    it.each([
        // eslint-disable-next-line no-script-url
        'javascript:alert(1)',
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
    it('is valid with a pdf', () => expect(V.validateResource(true, '')).toBeUndefined());
    it('is valid with a url', () => expect(V.validateResource(false, 'https://example.com')).toBeUndefined());
    it('is invalid with neither', () => expect(V.validateResource(false, '  ')).toBe(RESOURCE_REQUIRED));
});
