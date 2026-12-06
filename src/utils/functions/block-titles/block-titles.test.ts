import { getBlockTitle, getSavedBlockTitle } from './block-titles';
import { BLOCK_TITLE_KEYS } from '@/const/common/block-titles';
import successEn from '@/locales/en/success.json';
import successUk from '@/locales/uk/success.json';
import { PublicBlockTitle } from '@/types/common/block-titles';
import { TranslationStatus } from '@/types/common/language';

const { PUBLICATIONS_REVIEWS, PUBLICATIONS_VIDEO_REVIEWS } = BLOCK_TITLE_KEYS;

const savedTitle: PublicBlockTitle = {
    key: PUBLICATIONS_REVIEWS,
    title: 'Відгуки',
    localizations: [
        { language: { id: 2, code: 'en' }, title: 'Reviews', translationStatus: TranslationStatus.Relevant },
    ],
};

describe('getBlockTitle', () => {
    it.each([
        ['uk', 'Відгуки'],
        ['en', 'Reviews'],
    ])('returns the saved title for %s', (locale, expected) => {
        expect(getBlockTitle([savedTitle], PUBLICATIONS_REVIEWS, locale)).toBe(expected);
    });

    it.each([
        [PUBLICATIONS_REVIEWS, 'uk', successUk.REVIEWS.TITLE],
        [PUBLICATIONS_REVIEWS, 'en', successEn.REVIEWS.TITLE],
        [PUBLICATIONS_VIDEO_REVIEWS, 'uk', successUk.VIDEO_SECTION.TITLE],
        [PUBLICATIONS_VIDEO_REVIEWS, 'en', successEn.VIDEO_SECTION.TITLE],
    ])('returns the default of %s for %s when nothing is saved', (key, locale, expected) => {
        expect(getBlockTitle([], key, locale)).toBe(expected);
    });

    it('returns the English default when only the Ukrainian title is saved', () => {
        const withoutEnglish = { ...savedTitle, localizations: [] };

        expect(getBlockTitle([withoutEnglish], PUBLICATIONS_REVIEWS, 'en')).toBe(successEn.REVIEWS.TITLE);
    });

    it('returns the Ukrainian title for a language without a translation or a default', () => {
        expect(getBlockTitle([savedTitle], PUBLICATIONS_REVIEWS, 'pl')).toBe('Відгуки');
        expect(getBlockTitle([], PUBLICATIONS_REVIEWS, 'pl')).toBe(successUk.REVIEWS.TITLE);
    });

    it('does not use the saved title of another block', () => {
        expect(getBlockTitle([savedTitle], PUBLICATIONS_VIDEO_REVIEWS, 'uk')).toBe(successUk.VIDEO_SECTION.TITLE);
    });
});

describe('getSavedBlockTitle', () => {
    it('returns undefined when the title is not saved for the locale', () => {
        expect(getSavedBlockTitle([], PUBLICATIONS_REVIEWS, 'uk')).toBeUndefined();
        expect(getSavedBlockTitle([{ ...savedTitle, localizations: [] }], PUBLICATIONS_REVIEWS, 'en')).toBeUndefined();
    });
});
