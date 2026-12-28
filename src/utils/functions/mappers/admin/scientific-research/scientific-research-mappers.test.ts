import {
    createLocalization,
    createPublication,
    createPublicationDto,
} from '@/utils/mock-data/admin/scientific-research';
import { mapScientificPublicationDtoToModel, sortByPriority } from './scientific-research-mappers';

describe('mapScientificPublicationDtoToModel', () => {
    it('maps scalar fields', () => {
        const dto = createPublicationDto({ id: 7, title: 'T', description: 'D', priority: 3 });
        expect(mapScientificPublicationDtoToModel(dto)).toMatchObject({
            id: 7,
            title: 'T',
            description: 'D',
            priority: 3,
            status: dto.status,
            createdAt: dto.createdAt,
            updatedAt: dto.updatedAt,
        });
    });

    it('builds the pdf object when the publication has a pdf', () => {
        const model = mapScientificPublicationDtoToModel(createPublicationDto());
        expect(model.pdf).toEqual({ fileName: 'paper.pdf', sizeBytes: 1048576, url: '/files/paper.pdf' });
    });

    it.each([
        ['hasPdf is false', { hasPdf: false }],
        ['pdfUrl is missing', { pdfUrl: null }],
    ])('has no pdf when %s', (_label, overrides) => {
        expect(mapScientificPublicationDtoToModel(createPublicationDto(overrides)).pdf).toBeNull();
    });

    it('falls back to empty file name and size when the backend omits them', () => {
        const model = mapScientificPublicationDtoToModel(
            createPublicationDto({ pdfFileName: null, pdfFileSizeBytes: null }),
        );
        expect(model.pdf).toEqual({ fileName: '', sizeBytes: 0, url: '/files/paper.pdf' });
    });

    it('keeps a safe external url', () => {
        expect(mapScientificPublicationDtoToModel(createPublicationDto()).externalUrl).toBe('https://example.com');
    });

    // eslint-disable-next-line no-script-url
    it.each([null, '', 'javascript:alert(1)'])('drops the unsafe or empty external url %j', (externalUrl) => {
        expect(mapScientificPublicationDtoToModel(createPublicationDto({ externalUrl })).externalUrl).toBeNull();
    });

    it('keeps localizations and defaults to an empty list', () => {
        const localization = createLocalization();
        expect(
            mapScientificPublicationDtoToModel(createPublicationDto({ localizations: [localization] })).localizations,
        ).toEqual([localization]);
        expect(
            mapScientificPublicationDtoToModel(createPublicationDto({ localizations: undefined as never }))
                .localizations,
        ).toEqual([]);
    });
});

describe('sortByPriority', () => {
    const items = [
        createPublication({ id: 1, priority: 3 }),
        createPublication({ id: 2, priority: 1 }),
        createPublication({ id: 3, priority: 2 }),
    ];

    it('sorts ascending by priority', () => {
        expect(sortByPriority(items).map((i) => i.id)).toEqual([2, 3, 1]);
    });

    it('does not mutate the input array', () => {
        sortByPriority(items);
        expect(items.map((i) => i.id)).toEqual([1, 2, 3]);
    });
});
