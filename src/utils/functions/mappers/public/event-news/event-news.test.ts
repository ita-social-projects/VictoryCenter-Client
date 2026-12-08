import { createPublishedEventNewsDto } from '@/utils/mock-data/public/published-event-news';
import { DEFAULT_LOCALE } from '@/const/common/locales';
import { mapToEventsNews } from './event-news';

describe('mapToEventsNews', () => {
    it('maps a full backend dto to the frontend model', () => {
        const background = { id: 2, url: '/background.webp', mimeType: 'image/webp' };
        const dto = createPublishedEventNewsDto({
            id: 42,
            category: { id: 10, name: 'Media', localizations: [] },
            backgroundImage: background,
        });

        expect(mapToEventsNews(dto)).toEqual({
            id: '42',
            name: 'Event title',
            description: 'Event description',
            date: '15/02/2025',
            tag: { id: '10', name: 'Media' },
            resource: 'NV',
            previewImage: '/preview.webp',
            backgroundImage: background,
            slug: 'event-title',
            localizations: [],
        });
    });

    it('converts numeric ids to strings', () => {
        const result = mapToEventsNews(createPublishedEventNewsDto({ id: 7 }));

        expect(result.id).toBe('7');
        expect(result.tag?.id).toBe('10');
    });

    it('maps the additional description', () => {
        const dto = createPublishedEventNewsDto({ additionalDescription: 'Additional text' });

        expect(mapToEventsNews(dto).additionalDescription).toBe('Additional text');
    });

    it.each([
        ['title', { title: undefined }, 'name', ''],
        ['description', { description: undefined }, 'description', ''],
        ['publishedAt', { publishedAt: undefined }, 'date', ''],
        ['preview image', { previewImage: undefined }, 'previewImage', ''],
        ['background image', { backgroundImage: null }, 'backgroundImage', null],
        ['slug', { slug: undefined }, 'slug', ''],
        ['resource', { resource: undefined }, 'resource', undefined],
    ] as const)('uses a fallback when %s is missing', (_field, overrides, resultKey, expected) => {
        const result = mapToEventsNews(createPublishedEventNewsDto(overrides as any));

        expect(result[resultKey as keyof typeof result]).toBe(expected);
    });

    it('returns an empty date when publishedAt has an unexpected format', () => {
        expect(mapToEventsNews(createPublishedEventNewsDto({ publishedAt: 'not-a-date' } as any)).date).toBe('');
    });

    it('returns no tags when the news has no categories', () => {
        expect(mapToEventsNews(createPublishedEventNewsDto({ category: undefined })).tag).toEqual(undefined);
    });

    describe('translation fallback', () => {
        const english = { id: 2, code: 'en' };

        it('shows the Ukrainian content on the English page when there is no translation', () => {
            const result = mapToEventsNews(createPublishedEventNewsDto(), 'en');

            expect(result.name).toBe('Event title');
            expect(result.description).toBe('Event description');
            expect(result.resource).toBe('NV');
            expect(result.tag?.name).toBe('Media');
        });

        it('uses the English additional description on the English page when it is set', () => {
            const dto = createPublishedEventNewsDto({
                additionalDescription: 'Український опис',
                localizations: [{ language: english, title: 'English title', additionalDescription: 'English text' }],
            });

            expect(mapToEventsNews(dto, 'en').additionalDescription).toBe('English text');
        });

        it('mixes translated and Ukrainian fields when only some fields are translated', () => {
            const dto = createPublishedEventNewsDto({
                localizations: [{ language: english, title: 'English title', description: undefined }],
            });

            const result = mapToEventsNews(dto, 'en');

            expect(result.name).toBe('English title');
            expect(result.description).toBe('Event description');
        });

        it('uses the English link on the English page when it is set', () => {
            const dto = createPublishedEventNewsDto({ resourceEn: 'https://example.com/en' });

            expect(mapToEventsNews(dto, 'en').resource).toBe('https://example.com/en');
        });

        it('keeps the Ukrainian content on the Ukrainian page even when a translation exists', () => {
            const dto = createPublishedEventNewsDto({
                localizations: [{ language: english, title: 'English title', description: 'English description' }],
            });

            const result = mapToEventsNews(dto, DEFAULT_LOCALE);

            expect(result.name).toBe('Event title');
            expect(result.description).toBe('Event description');
        });
    });
});
