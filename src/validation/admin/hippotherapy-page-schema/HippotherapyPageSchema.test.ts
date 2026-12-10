import { HippotherapyPageContentModel } from '@/types/admin/hippotherapy-page';
import {
    HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS,
    isHippotherapyPageContentValid,
    isValidReferenceUrl,
} from './HippotherapyPageSchema';
import { HIPPOTHERAPY_PAGE_TEXT } from '@/const/admin/hippotherapy-page';

const buildValidContent = (): HippotherapyPageContentModel => ({
    localizations: [],
    translationStatuses: [],
    introSection: { id: 1, title: 'Valid title text', description: 'Valid description text', image: null, imageId: 1 },
    descriptionSection: { id: 1, title: 'Valid title text', description: 'Valid description text' },
    quoteSection: { id: 1, quoteText: 'Valid quote text', authorName: 'Valid author', image: null, imageId: 2 },
    hippoventionSection: { id: 1, title: 'Valid title text', description: 'Valid description text' },
    hippoventionCenterSection: {
        id: 1,
        title: 'Valid title text',
        description: 'Valid description text',
        pros: 'Valid pro one and pro two',
        image: null,
        imageId: 3,
    },
    advantagesSection: {
        id: 1,
        title: 'Valid title text',
        cards: [{ id: 1, description: 'Valid card description', image: null, imageId: 4 }],
    },
    analysisSection: { id: 1, title: 'Valid title text', description: 'Valid description text' },
    scientificReferencesSection: {
        id: 1,
        title: 'Valid title text',
        description: 'Valid description text',
        scientificReferences: [
            { localId: 'local-1', id: 1, name: 'Valid research citation', url: 'https://example.com/citation' },
        ],
    },
    anotherQuoteSection: { id: 1, quoteText: 'Valid quote text', authorName: 'Valid author', image: null, imageId: 5 },
    participantsSection: {
        id: 1,
        title: 'Valid title text',
        cards: [{ id: 6, description: 'Valid card description', image: null, imageId: 6 }],
    },
    ethicsSection: {
        id: 1,
        title: 'Valid title text',
        description: 'Valid description text',
        principles: [{ id: 7, text: 'Valid principle one' }],
        image: null,
        imageId: 7,
    },
});

describe('HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText', () => {
    it('returns undefined for text meeting the minimum length', () => {
        expect(HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText('A sufficiently long value')).toBeUndefined();
    });

    it('returns an error message for empty text', () => {
        expect(HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText('')).toBeDefined();
    });

    it('returns an error message for null text', () => {
        expect(HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText(null)).toBeDefined();
    });

    it('returns an error message for text shorter than the minimum length', () => {
        expect(HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateText('short')).toBeDefined();
    });
});

describe('isHippotherapyPageContentValid', () => {
    it('returns true when every required field is valid', () => {
        expect(isHippotherapyPageContentValid(buildValidContent())).toBe(true);
    });

    it('returns false when the intro title is too short', () => {
        const content = buildValidContent();
        content.introSection.title = 'x';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns true when a quote author name is empty', () => {
        const content = buildValidContent();
        content.anotherQuoteSection.authorName = '';

        expect(isHippotherapyPageContentValid(content)).toBe(true);
    });

    it('returns false when a field is short visible text padded with HTML markup', () => {
        const content = buildValidContent();
        content.introSection.title = '<p>Hipp</p>';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns false when the hippovention center pros text is invalid', () => {
        const content = buildValidContent();
        content.hippoventionCenterSection.pros = '';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns false when a gallery card description is invalid', () => {
        const content = buildValidContent();
        content.advantagesSection.cards[0].description = '';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns false when a research citation name is invalid', () => {
        const content = buildValidContent();
        content.scientificReferencesSection.scientificReferences[0].name = '';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns false when a research citation url is invalid', () => {
        const content = buildValidContent();
        content.scientificReferencesSection.scientificReferences[0].url = '';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns false when an ethics principle is invalid', () => {
        const content = buildValidContent();
        content.ethicsSection.principles[0].text = '';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns true when a section has no image (the public page shows a default one)', () => {
        const content = buildValidContent();
        content.introSection.image = null;
        content.introSection.imageId = null;

        expect(isHippotherapyPageContentValid(content)).toBe(true);
    });

    it('returns true when a gallery card has no image', () => {
        const content = buildValidContent();
        content.advantagesSection.cards[0].image = null;
        content.advantagesSection.cards[0].imageId = null;

        expect(isHippotherapyPageContentValid(content)).toBe(true);
    });

    it('returns true when no section or card has an image', () => {
        const content = buildValidContent();
        [
            content.introSection,
            content.quoteSection,
            content.hippoventionCenterSection,
            content.anotherQuoteSection,
            content.ethicsSection,
            ...content.advantagesSection.cards,
            ...content.participantsSection.cards,
        ].forEach((imageValue) => {
            imageValue.image = null;
            imageValue.imageId = null;
        });

        expect(isHippotherapyPageContentValid(content)).toBe(true);
    });

    it('accepts a title with 5 visible characters', () => {
        const content = buildValidContent();
        content.introSection.title = 'Hippo';

        expect(isHippotherapyPageContentValid(content)).toBe(true);
    });

    it('rejects a description shorter than 10 characters', () => {
        const content = buildValidContent();
        content.introSection.description = 'Short';

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('accepts an empty additional description in the hippovention center section', () => {
        const content = buildValidContent();
        content.hippoventionCenterSection.description = '';

        expect(isHippotherapyPageContentValid(content)).toBe(true);
    });
});

describe('isValidReferenceUrl', () => {
    it.each([
        ['https://example.com/paper', true],
        ['www.example.org/paper', true],
        [' https://example.com ', true],
        ['mailto:a@b.com', false],
        ['tel:+380671234567', false],
        ['foo bar', false],
        ['/programs', false],
        // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
        ['javascript:alert(1)', false],
        ['https://google.com@evil.com', false],
    ])('isValidReferenceUrl(%p) is %p', (url, expected) => {
        expect(isValidReferenceUrl(url)).toBe(expected);
    });
});

describe('HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS.validateReferenceUrl', () => {
    const { validateReferenceUrl } = HIPPOTHERAPY_PAGE_VALIDATION_FUNCTIONS;

    it('returns a length error for an empty value', () => {
        const error = validateReferenceUrl('');

        expect(error).toBeDefined();
        expect(error).not.toBe(HIPPOTHERAPY_PAGE_TEXT.INVALID_REFERENCE_URL);
    });

    it('returns INVALID_REFERENCE_URL for a long value that is not a web link', () => {
        expect(validateReferenceUrl('foo bar baz qux')).toBe(HIPPOTHERAPY_PAGE_TEXT.INVALID_REFERENCE_URL);
    });

    it.each(['https://example.com/paper', 'www.example.org/paper'])('returns undefined for %s', (url) => {
        expect(validateReferenceUrl(url)).toBeUndefined();
    });
});

describe('isHippotherapyPageContentValid: research citation url', () => {
    it.each([
        ['is not a web link', 'foo bar baz qux'],
        ['is a mailto: link', 'mailto:info@example.com'],
        ['has credentials', 'https://google.com@evil.com'],
    ])('returns false when the url %s', (_, url) => {
        const content = buildValidContent();
        content.scientificReferencesSection.scientificReferences[0].url = url;

        expect(isHippotherapyPageContentValid(content)).toBe(false);
    });

    it('returns true for a url with surrounding spaces and no scheme', () => {
        const content = buildValidContent();
        content.scientificReferencesSection.scientificReferences[0].url = ' www.example.org/paper ';

        expect(isHippotherapyPageContentValid(content)).toBe(true);
    });
});
