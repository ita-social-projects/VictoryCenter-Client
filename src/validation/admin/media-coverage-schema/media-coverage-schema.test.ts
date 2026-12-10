import { MEDIA_COVERAGE_VALIDATION } from '@/const/admin/feedback';
import { MediaCoverageFormValues, MediaCoverageValidationSchema } from './media-coverage-schema';

const validValues: MediaCoverageFormValues = {
    image: { base64: 'abc', mimeType: 'image/png', size: 1 } as any,
    externalUrl: 'https://news.example.com/article',
    altText: 'Логотип видання',
};

const validationError = (values: Partial<MediaCoverageFormValues>): string | undefined => {
    try {
        MediaCoverageValidationSchema.validateSync({ ...validValues, ...values });
        return undefined;
    } catch (error: any) {
        return error.message;
    }
};

describe('MediaCoverageValidationSchema', () => {
    it('accepts valid values', () => {
        expect(validationError({})).toBeUndefined();
    });

    it('requires an image', () => {
        expect(validationError({ image: null })).toBe(MEDIA_COVERAGE_VALIDATION.image.getRequiredError());
    });

    it('requires an external url', () => {
        expect(validationError({ externalUrl: '   ' })).toBe(MEDIA_COVERAGE_VALIDATION.externalUrl.getRequiredError());
    });

    test.each([
        // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
        'javascript:alert(1)',
        'ftp://example.com/file',
        'https://user:pass@example.com',
        '/relative/path',
    ])('rejects the unsafe external url %p', (externalUrl) => {
        expect(validationError({ externalUrl })).toBe(MEDIA_COVERAGE_VALIDATION.externalUrl.getFormatError());
    });

    it('rejects an external url longer than the maximum', () => {
        const externalUrl = `https://example.com/${'a'.repeat(MEDIA_COVERAGE_VALIDATION.externalUrl.max)}`;

        expect(validationError({ externalUrl })).toBe(MEDIA_COVERAGE_VALIDATION.externalUrl.getMaxError());
    });

    it('requires alt text', () => {
        expect(validationError({ altText: '  ' })).toBe(MEDIA_COVERAGE_VALIDATION.altText.getRequiredError());
    });

    it('rejects alt text longer than the maximum', () => {
        const altText = 'a'.repeat(MEDIA_COVERAGE_VALIDATION.altText.max + 1);

        expect(validationError({ altText })).toBe(MEDIA_COVERAGE_VALIDATION.altText.getMaxError());
    });
});
