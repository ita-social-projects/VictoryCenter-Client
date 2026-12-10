import { mapHippotherapyPageToAbout } from './hippotherapy';
import { HippotherapyPageContentDto, HippotherapyPageEmbeddedLocalizationDto } from '@/types/admin/hippotherapy-page';
import { TranslationStatus } from '@/types/common/language';

const withImage = (name: string) => ({
    image: { id: 1, url: `https://example.com/${name}.png`, mimeType: 'image/png' },
    imageId: 1,
});

const noImage = { image: null, imageId: null };

const LINK = '<a href="https://x.com">x</a>';

const buildDto = (): HippotherapyPageContentDto => ({
    localizations: [],
    translationStatuses: [],
    introSection: {
        id: 1,
        title: '<h3>Intro title</h3>',
        description: '<p>Intro description</p>',
        ...withImage('intro'),
    },
    descriptionSection: { id: 1, title: 'Description title', description: '<p>Description text</p>' },
    quoteSection: { id: 1, quoteText: 'Quote text', authorName: '<p>Author</p>', ...withImage('quote') },
    hippoventionSection: { id: 1, title: 'Hippovention title', description: 'Hippovention text' },
    hippoventionCenterSection: {
        id: 1,
        title: '<p>Center title</p>',
        description: '<p>Center text</p>',
        pros: 'First<br>Second<br />Third',
        ...withImage('center'),
    },
    advantagesSection: {
        id: 1,
        title: '<p>Advantages title</p>',
        cards: [
            { id: 1, description: '<p>Advantage one</p>', ...withImage('card1') },
            { id: 2, description: '<p>Advantage two</p>', ...withImage('card2') },
        ],
    },
    analysisSection: { id: 1, title: 'Analysis title', description: 'Analysis text' },
    scientificReferencesSection: {
        id: 1,
        title: '<p>Research title</p>',
        description: '<p>Research description</p>',
        scientificReferences: [
            { id: 100, name: 'Reference one', url: 'https://example.com/ref1' },
            { id: 200, name: 'Reference two', url: 'https://example.com/ref2' },
        ],
    },
    anotherQuoteSection: { id: 1, quoteText: 'Another quote', authorName: '', ...noImage },
    participantsSection: {
        id: 1,
        title: 'Participants title',
        cards: [{ id: 1, description: 'Participant one', ...noImage }],
    },
    ethicsSection: {
        id: 1,
        title: '<p>Ethics title</p>',
        description: '<p>Ethics text</p>',
        principles: [
            { id: 1, text: '<p>Principle one</p>' },
            { id: 2, text: 'Principle two' },
        ],
        ...withImage('ethics'),
    },
});

const mapResearchUrl = (url: string): string | undefined => {
    const dto = buildDto();
    dto.scientificReferencesSection.scientificReferences = [{ id: 100, name: 'Reference', url }];

    return mapHippotherapyPageToAbout(dto).researchSection.researches[0].url;
};

describe('mapHippotherapyPageToAbout', () => {
    const result = mapHippotherapyPageToAbout(buildDto());

    it('takes the image url from the image object and falls back to an empty string', () => {
        expect(result.introSection.imgURL).toBe('https://example.com/intro.png');
        expect(result.anotherQuoteSection.imgURL).toBe('');
    });

    it('adds the image version so a replaced image is not served from the browser cache', () => {
        const updatedAt = '2025-01-01T00:00:00Z';
        const dto = buildDto();
        dto.introSection.image = { ...withImage('intro').image, updatedAt };

        expect(mapHippotherapyPageToAbout(dto).introSection.imgURL).toBe(
            `https://example.com/intro.png?v=${new Date(updatedAt).getTime()}`,
        );
    });

    it('keeps html in the sections that render it', () => {
        expect(result.introSection.title).toBe('<h3>Intro title</h3>');
        expect(result.descriptionSection.text).toBe('<p>Description text</p>');
    });

    it('keeps html in the sections that used to render plain text', () => {
        expect(result.hippoventionCenterSection.title).toBe('<p>Center title</p>');
        expect(result.hippoventionCenterSection.text).toBe('<p>Center text</p>');
        expect(result.advantagesSection.title).toBe('<p>Advantages title</p>');
        expect(result.ethicsSection.title).toBe('<p>Ethics title</p>');
        expect(result.ethicsSection.text).toBe('<p>Ethics text</p>');
        expect(result.ethicsSection.principles).toEqual([
            { id: 1, text: '<p>Principle one</p>' },
            { id: 2, text: 'Principle two' },
        ]);
        expect(result.advantagesSection.advantages[0].text).toBe('<p>Advantage one</p>');
        expect(result.researchSection.title).toBe('<p>Research title</p>');
        expect(result.researchSection.description).toBe('<p>Research description</p>');
    });

    it('keeps links in every field that renders rich text', () => {
        const dto = buildDto();
        dto.hippoventionCenterSection.title = `<p>Center ${LINK}</p>`;
        dto.hippoventionCenterSection.pros = `<p>Pro ${LINK}<br>Second</p>`;
        dto.hippoventionCenterSection.description = `<p>Center text ${LINK}</p>`;
        dto.advantagesSection.title = `<p>Advantages ${LINK}</p>`;
        dto.advantagesSection.cards[0].description = `<p>Card ${LINK}</p>`;
        dto.scientificReferencesSection.title = `<p>Research ${LINK}</p>`;
        dto.scientificReferencesSection.description = `<p>Research text ${LINK}</p>`;
        dto.participantsSection.title = `<p>Participants ${LINK}</p>`;
        dto.participantsSection.cards[0].description = `<p>Participant ${LINK}</p>`;
        dto.ethicsSection.title = `<p>Ethics ${LINK}</p>`;
        dto.ethicsSection.description = `<p>Ethics text ${LINK}</p>`;
        dto.ethicsSection.principles[0].text = `<p>Principle ${LINK}</p>`;

        const mapped = mapHippotherapyPageToAbout(dto);

        expect(mapped.hippoventionCenterSection.title).toBe(`<p>Center ${LINK}</p>`);
        expect(mapped.hippoventionCenterSection.pros).toEqual([`Pro ${LINK}`, 'Second']);
        expect(mapped.hippoventionCenterSection.text).toBe(`<p>Center text ${LINK}</p>`);
        expect(mapped.advantagesSection.title).toBe(`<p>Advantages ${LINK}</p>`);
        expect(mapped.advantagesSection.advantages[0].text).toBe(`<p>Card ${LINK}</p>`);
        expect(mapped.researchSection.title).toBe(`<p>Research ${LINK}</p>`);
        expect(mapped.researchSection.description).toBe(`<p>Research text ${LINK}</p>`);
        expect(mapped.participantsSection.title).toBe(`<p>Participants ${LINK}</p>`);
        expect(mapped.participantsSection.participants[0].text).toBe(`<p>Participant ${LINK}</p>`);
        expect(mapped.ethicsSection.title).toBe(`<p>Ethics ${LINK}</p>`);
        expect(mapped.ethicsSection.text).toBe(`<p>Ethics text ${LINK}</p>`);
        expect(mapped.ethicsSection.principles[0].text).toBe(`<p>Principle ${LINK}</p>`);
    });

    it('joins the quote with its author and leaves it alone when there is none', () => {
        expect(result.quoteSection.text).toBe('Quote text<br /><br /><p>Author</p>');
        expect(result.anotherQuoteSection.text).toBe('Another quote');
    });

    it('splits pros into a list regardless of the br notation', () => {
        expect(result.hippoventionCenterSection.pros).toEqual(['First', 'Second', 'Third']);
    });

    describe('pros list', () => {
        const mapPros = (pros: string): string[] => {
            const dto = buildDto();
            dto.hippoventionCenterSection.pros = pros;
            return mapHippotherapyPageToAbout(dto).hippoventionCenterSection.pros;
        };

        it('keeps a link inside an item and splits on br', () => {
            expect(mapPros('<p>a <a href="https://x.com">b</a><br>c</p>')).toEqual([
                'a <a href="https://x.com">b</a>',
                'c',
            ]);
        });

        it('keeps inline formatting that spans a br balanced in each item', () => {
            expect(mapPros('<p><strong>a<br>b</strong> c</p>')).toEqual(['<strong>a</strong>', '<strong>b</strong> c']);
        });

        it('clones the whole ancestor chain when a br is nested deeply', () => {
            expect(mapPros('<p><strong><em>a<br>b</em> c</strong> d</p>')).toEqual([
                '<strong><em>a</em></strong>',
                '<strong><em>b</em> c</strong> d',
            ]);
        });

        it('keeps a link that is split by a br as two balanced links', () => {
            expect(mapPros('<a href="https://x.com">a<br>b</a>')).toEqual([
                '<a href="https://x.com">a</a>',
                '<a href="https://x.com">b</a>',
            ]);
        });

        it('starts a new item at every block boundary', () => {
            expect(mapPros('<p>one</p><p>two<br>three</p><div><b>four</b></div>')).toEqual([
                'one',
                'two',
                'three',
                '<b>four</b>',
            ]);
        });

        it('drops items without visible text', () => {
            expect(mapPros('<p>a<br><br> <br><strong> </strong><br>&nbsp;<br>b</p><p></p>')).toEqual(['a', 'b']);
        });

        it('splits plain text input and trims each item', () => {
            expect(mapPros('First<br> Second <br/>Third<BR>')).toEqual(['First', 'Second', 'Third']);
        });

        it('returns an empty list for empty editor content', () => {
            expect(mapPros('<p><br></p>')).toEqual([]);
        });

        it('keeps empty inline elements such as images inside an item', () => {
            expect(mapPros('a<img src="x.png"><br>b')).toEqual(['a<img src="x.png">', 'b']);
        });

        it('drops scripts and comments', () => {
            expect(mapPros('a<script>alert(1)</script><!-- note --><br>b')).toEqual(['a', 'b']);
        });

        it('handles the editor export shape with a trailing br', () => {
            expect(mapPros('<p>a<br>b<br><br></p>')).toEqual(['a', 'b']);
        });

        it('keeps escaped entities in the text', () => {
            expect(mapPros('<p>Tom &amp; Jerry &lt;3<br>x</p>')).toEqual(['Tom &amp; Jerry &lt;3', 'x']);
        });

        it.each([
            ['a trailing nbsp', '<p>a&nbsp; <br>c</p>'],
            ['a trailing double space', '<p>a  <br>c</p>'],
            ['a sanitized trailing double space', '<p>a &nbsp;<br>c</p>'],
            ['a leading nbsp', '<p>&nbsp; a<br>c</p>'],
        ])('trims %s at the item edges', (_, pros) => {
            expect(mapPros(pros)).toEqual(['a', 'c']);
        });

        it('trims whitespace inside inline tags at the item edges', () => {
            expect(mapPros('<p><strong> word </strong><br>c</p>')).toEqual(['<strong>word</strong>', 'c']);
        });

        it('keeps trimming past edge text nodes that are only whitespace', () => {
            expect(mapPros('<p> <em>&nbsp;</em><strong> a </strong>&nbsp; <br>c</p>')).toEqual([
                '<em></em><strong>a</strong>',
                'c',
            ]);
        });

        it('preserves whitespace inside an item', () => {
            expect(mapPros('<p>a  b<br>c</p>')).toEqual(['a  b', 'c']);
            expect(mapPros('<p>a &nbsp;b<br>c</p>')).toEqual(['a &nbsp;b', 'c']);
        });
    });

    it('maps scientific references into researches', () => {
        expect(result.researchSection.researches).toEqual([
            { text: 'Reference one', url: 'https://example.com/ref1' },
            { text: 'Reference two', url: 'https://example.com/ref2' },
        ]);
    });

    it('ignores an author that only contains empty html', () => {
        const dto = buildDto();
        dto.quoteSection.authorName = '<p><br></p>';

        expect(mapHippotherapyPageToAbout(dto).quoteSection.text).toBe('Quote text');
    });

    it.each([
        ['a trailing space', 'https://pubmed.ncbi.nlm.nih.gov/12345/ ', 'https://pubmed.ncbi.nlm.nih.gov/12345/'],
        ['no scheme', 'www.example.org/paper', 'https://www.example.org/paper'],
    ])('normalizes a research URL with %s', (_, url, expected) => {
        expect(mapResearchUrl(url)).toBe(expected);
    });

    it.each([
        // eslint-disable-next-line no-script-url
        ['javascript:', 'javascript:alert(1)'],
        ['an empty value', ''],
        ['a blank value', '   '],
        ['credentials', 'https://google.com@evil.com'],
        ['a relative path', '/programs'],
    ])('gives no url for %s', (_, url) => {
        expect(mapResearchUrl(url)).toBeUndefined();
    });

    describe('Localization support', () => {
        const englishLocalization: HippotherapyPageEmbeddedLocalizationDto = {
            localizationInfoDto: { id: 2, code: 'en' },
            translationStatus: TranslationStatus.Relevant,
            introSection: { title: '<h3>EN Intro</h3>', description: '<p>EN Intro desc</p>' },
            descriptionSection: { title: 'EN Desc title', description: '<p>EN Desc text</p>' },
            quoteSection: { quoteText: 'EN Quote text', authorName: 'EN Author' },
            hippoventionSection: { title: 'EN Hippovention title', description: 'EN Hippovention text' },
            hippoventionCenterSection: {
                title: '<p>EN Center title</p>',
                description: '<p>EN Center text</p>',
                pros: 'EN First<br>EN Second',
            },
            advantagesSection: {
                title: 'EN Advantages title',
                cards: [
                    { cardId: 10, description: 'EN Advantage one' },
                    { cardId: 20, description: 'EN Advantage two' },
                ],
            },
            analysisSection: { title: 'EN Analysis title', description: 'EN Analysis text' },
            scientificReferencesSection: {
                title: 'EN Research title',
                description: 'EN Research description',
                references: [
                    { referenceId: 100, name: 'EN Reference one' },
                    { referenceId: 200, name: 'EN Reference two' },
                ],
            },
            anotherQuoteSection: { quoteText: 'EN Another quote', authorName: 'EN Another author' },
            participantsSection: {
                title: 'EN Participants title',
                cards: [{ cardId: 30, description: 'EN Participant one' }],
            },
            ethicsSection: {
                title: 'EN Ethics title',
                description: 'EN Ethics text',
                principles: [
                    { principleId: 1, text: 'EN Principle one' },
                    { principleId: 2, text: 'EN Principle two' },
                ],
            },
        };

        it('returns Ukrainian original when language is uk even if English localization exists', () => {
            const dto = buildDto();
            dto.localizations = [englishLocalization];

            const localized = mapHippotherapyPageToAbout(dto, 'uk');

            expect(localized.introSection.title).toBe('<h3>Intro title</h3>');
            expect(localized.ethicsSection.title).toBe('<p>Ethics title</p>');
        });

        it('maps all 11 sections to English when language is en and full localization is present', () => {
            const dto = buildDto();
            dto.localizations = [englishLocalization];

            const localized = mapHippotherapyPageToAbout(dto, 'en');

            expect(localized.introSection.title).toBe('<h3>EN Intro</h3>');
            expect(localized.introSection.description).toBe('<p>EN Intro desc</p>');
            expect(localized.descriptionSection.title).toBe('EN Desc title');
            expect(localized.descriptionSection.text).toBe('<p>EN Desc text</p>');
            expect(localized.quoteSection.text).toBe('EN Quote text<br /><br />EN Author');
            expect(localized.hippoventionSection.title).toBe('EN Hippovention title');
            expect(localized.hippoventionSection.text).toBe('EN Hippovention text');
            expect(localized.hippoventionCenterSection.title).toBe('<p>EN Center title</p>');
            expect(localized.hippoventionCenterSection.text).toBe('<p>EN Center text</p>');
            expect(localized.hippoventionCenterSection.pros).toEqual(['EN First', 'EN Second']);
            expect(localized.advantagesSection.title).toBe('EN Advantages title');
            expect(localized.advantagesSection.advantages[0].text).toBe('EN Advantage one');
            expect(localized.advantagesSection.advantages[1].text).toBe('EN Advantage two');
            expect(localized.analysisSection.title).toBe('EN Analysis title');
            expect(localized.analysisSection.text).toBe('EN Analysis text');
            expect(localized.researchSection.title).toBe('EN Research title');
            expect(localized.researchSection.description).toBe('EN Research description');
            expect(localized.researchSection.researches[0].text).toBe('EN Reference one');
            expect(localized.anotherQuoteSection.text).toBe('EN Another quote<br /><br />EN Another author');
            expect(localized.participantsSection.title).toBe('EN Participants title');
            expect(localized.participantsSection.participants[0].text).toBe('EN Participant one');
            expect(localized.ethicsSection.title).toBe('EN Ethics title');
            expect(localized.ethicsSection.text).toBe('EN Ethics text');
            expect(localized.ethicsSection.principles).toEqual([
                { id: 1, text: 'EN Principle one' },
                { id: 2, text: 'EN Principle two' },
            ]);
        });

        it('falls back to Ukrainian when English translation is missing', () => {
            const dto = buildDto();
            dto.localizations = [];

            const localized = mapHippotherapyPageToAbout(dto, 'en');

            expect(localized.introSection.title).toBe('<h3>Intro title</h3>');
            expect(localized.ethicsSection.principles).toEqual([
                { id: 1, text: '<p>Principle one</p>' },
                { id: 2, text: 'Principle two' },
            ]);
        });

        it('keeps links in the English localization', () => {
            const dto = buildDto();
            dto.localizations = [
                {
                    localizationInfoDto: { id: 2, code: 'en' },
                    translationStatus: TranslationStatus.Relevant,
                    hippoventionCenterSection: {
                        title: `<p>EN Center ${LINK}</p>`,
                        description: `<p>EN Center text ${LINK}</p>`,
                        pros: `<p>EN Pro ${LINK}<br>EN Second</p>`,
                    },
                    advantagesSection: {
                        title: `<p>EN Advantages ${LINK}</p>`,
                        cards: [{ cardId: 10, description: `<p>EN Card ${LINK}</p>` }],
                    },
                    scientificReferencesSection: {
                        title: `<p>EN Research ${LINK}</p>`,
                        description: `<p>EN Research text ${LINK}</p>`,
                    },
                    participantsSection: {
                        title: `<p>EN Participants ${LINK}</p>`,
                        cards: [{ cardId: 30, description: `<p>EN Participant ${LINK}</p>` }],
                    },
                    ethicsSection: {
                        title: `<p>EN Ethics ${LINK}</p>`,
                        description: `<p>EN Ethics text ${LINK}</p>`,
                        principles: [{ principleId: 1, text: `<p>EN Principle ${LINK}</p>` }],
                    },
                },
            ];

            const localized = mapHippotherapyPageToAbout(dto, 'en');

            expect(localized.hippoventionCenterSection.title).toBe(`<p>EN Center ${LINK}</p>`);
            expect(localized.hippoventionCenterSection.pros).toEqual([`EN Pro ${LINK}`, 'EN Second']);
            expect(localized.hippoventionCenterSection.text).toBe(`<p>EN Center text ${LINK}</p>`);
            expect(localized.advantagesSection.title).toBe(`<p>EN Advantages ${LINK}</p>`);
            expect(localized.advantagesSection.advantages[0].text).toBe(`<p>EN Card ${LINK}</p>`);
            expect(localized.researchSection.title).toBe(`<p>EN Research ${LINK}</p>`);
            expect(localized.researchSection.description).toBe(`<p>EN Research text ${LINK}</p>`);
            expect(localized.participantsSection.title).toBe(`<p>EN Participants ${LINK}</p>`);
            expect(localized.participantsSection.participants[0].text).toBe(`<p>EN Participant ${LINK}</p>`);
            expect(localized.ethicsSection.title).toBe(`<p>EN Ethics ${LINK}</p>`);
            expect(localized.ethicsSection.text).toBe(`<p>EN Ethics text ${LINK}</p>`);
            expect(localized.ethicsSection.principles[0].text).toBe(`<p>EN Principle ${LINK}</p>`);
        });

        it('partially falls back to Ukrainian when specific localized fields are empty or whitespace', () => {
            const dto = buildDto();
            dto.localizations = [
                {
                    localizationInfoDto: { id: 2, code: 'en' },
                    translationStatus: TranslationStatus.Relevant,
                    introSection: { title: 'EN Intro only', description: '   ' },
                    ethicsSection: {
                        title: '',
                        description: 'EN Ethics desc only',
                        principles: [
                            { principleId: 1, text: 'EN Principle 1' },
                            { principleId: 2, text: '' },
                        ],
                    },
                    advantagesSection: {
                        cards: [
                            { cardId: 10, description: 'EN Card 1' },
                            { cardId: 20, description: '' },
                        ],
                    },
                },
            ];

            const localized = mapHippotherapyPageToAbout(dto, 'en');

            expect(localized.introSection.title).toBe('EN Intro only');
            expect(localized.introSection.description).toBe('<p>Intro description</p>');
            expect(localized.ethicsSection.title).toBe('<p>Ethics title</p>');
            expect(localized.ethicsSection.text).toBe('EN Ethics desc only');
            expect(localized.ethicsSection.principles).toEqual([
                { id: 1, text: 'EN Principle 1' },
                { id: 2, text: 'Principle two' },
            ]);
            expect(localized.advantagesSection.advantages[0].text).toBe('EN Card 1');
            expect(localized.advantagesSection.advantages[1].text).toBe('<p>Advantage two</p>');
        });

        it('falls back to Ukrainian author when English quote author is empty string or whitespace', () => {
            const dto = buildDto();
            dto.quoteSection.authorName = 'Український Автор';
            dto.localizations = [
                {
                    localizationInfoDto: { id: 2, code: 'en' },
                    translationStatus: TranslationStatus.Relevant,
                    quoteSection: { quoteText: 'EN Quote', authorName: '   ' },
                },
            ];

            const localized = mapHippotherapyPageToAbout(dto, 'en');

            expect(localized.quoteSection.text).toBe('EN Quote<br /><br />Український Автор');
        });

        it('falls back to Ukrainian when localized fields contain empty HTML like <p><br></p>', () => {
            const dto = buildDto();
            dto.quoteSection.authorName = 'Український Автор';
            dto.localizations = [
                {
                    localizationInfoDto: { id: 2, code: 'en' },
                    translationStatus: TranslationStatus.Relevant,
                    introSection: {
                        title: '<p><br></p>',
                        description: '<p>&nbsp;</p>',
                    },
                    quoteSection: {
                        quoteText: '<p><br></p>',
                        authorName: '<p><br></p>',
                    },
                    hippoventionCenterSection: {
                        title: '<p><br></p>',
                        description: '<p><br></p>',
                        pros: '<p><br></p>',
                    },
                    advantagesSection: {
                        title: '<p><br></p>',
                        cards: [{ cardId: 10, description: '<p><br></p>' }],
                    },
                    participantsSection: {
                        title: '<p>&nbsp;</p>',
                        cards: [{ cardId: 30, description: '<p><br></p>' }],
                    },
                    ethicsSection: {
                        title: '<p><br></p>',
                        description: '<p> </p>',
                        principles: [{ principleId: 1, text: '<p><br></p>' }],
                    },
                    scientificReferencesSection: {
                        title: '<p><br></p>',
                        description: '<p><br></p>',
                        references: [{ referenceId: 100, name: '<p><br></p>' }],
                    },
                },
            ];

            const localized = mapHippotherapyPageToAbout(dto, 'en');

            expect(localized.introSection.title).toBe('<h3>Intro title</h3>');
            expect(localized.introSection.description).toBe('<p>Intro description</p>');
            expect(localized.quoteSection.text).toBe('Quote text<br /><br />Український Автор');
            expect(localized.hippoventionCenterSection.title).toBe('<p>Center title</p>');
            expect(localized.hippoventionCenterSection.text).toBe('<p>Center text</p>');
            expect(localized.hippoventionCenterSection.pros).toEqual(['First', 'Second', 'Third']);
            expect(localized.advantagesSection.title).toBe('<p>Advantages title</p>');
            expect(localized.advantagesSection.advantages[0].text).toBe('<p>Advantage one</p>');
            expect(localized.researchSection.title).toBe('<p>Research title</p>');
            expect(localized.researchSection.description).toBe('<p>Research description</p>');
            expect(localized.researchSection.researches[0].text).toBe('Reference one');
            expect(localized.participantsSection.title).toBe('Participants title');
            expect(localized.participantsSection.participants[0].text).toBe('Participant one');
            expect(localized.ethicsSection.title).toBe('<p>Ethics title</p>');
            expect(localized.ethicsSection.text).toBe('<p>Ethics text</p>');
            expect(localized.ethicsSection.principles[0].text).toBe('<p>Principle one</p>');
        });
    });
});
