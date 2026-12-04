import { render, screen } from '@testing-library/react';
import { HippotherapyPage } from './HippotherapyPage';
import { axiosInstance } from '@/services/api/axios';
import { useMediaQuery } from '@/hooks/common/use-media-query/useMediaQuery';
import { HippotherapyPageContentDto } from '@/types/admin/hippotherapy-page';

jest.mock('@/services/api/axios');
const mockedGet = axiosInstance.get as jest.Mock;

jest.mock('@/hooks/common/use-locale/useLocale', () => ({
    useLocale: () => ({ currentLanguage: 'uk' }),
}));

jest.mock('@/hooks/common/use-media-query/useMediaQuery', () => ({
    useMediaQuery: jest.fn(),
}));

jest.mock('@/components/public/faq-section/FaqSection', () => ({
    FaqSection: () => null,
}));

jest.mock('@/pages/public/programs-page/contact-section/ContactSection', () => ({
    ContactSection: () => null,
}));

const noImage = { image: null, imageId: null };

const buildDto = (): HippotherapyPageContentDto => ({
    localizations: [],
    translationStatuses: [],
    introSection: { id: 1, title: '<p>Intro title</p>', description: '<p>Intro description</p>', ...noImage },
    descriptionSection: { id: 1, title: 'Description title', description: 'Description text' },
    quoteSection: { id: 1, quoteText: 'Quote text', authorName: 'Author', ...noImage },
    hippoventionSection: { id: 1, title: 'Hippovention title', description: 'Hippovention text' },
    hippoventionCenterSection: {
        id: 1,
        title: '<p>Center title</p>',
        description: '<p>Center text</p>',
        pros: '<p>First pro<br>Pro with <a href="https://x.com/pro">pro link</a></p>',
        ...noImage,
    },
    advantagesSection: {
        id: 1,
        title: '<p>Advantages title</p>',
        cards: [{ id: 1, description: '<p>Card with <a href="https://x.com/card">card link</a></p>', ...noImage }],
    },
    analysisSection: { id: 1, title: 'Analysis title', description: 'Analysis text' },
    scientificReferencesSection: {
        id: 1,
        title: '<p>Research title</p>',
        description: '<p>Research description</p>',
        scientificReferences: [{ id: 100, name: 'Reference one', url: 'https://example.com/ref1' }],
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
        description: '<p>Ethics with <a href="https://x.com/ethics">ethics link</a></p>',
        principles: [{ id: 1, text: '<p>Principle one</p>' }],
        ...noImage,
    },
});

describe('HippotherapyPage links', () => {
    beforeEach(() => {
        (useMediaQuery as jest.Mock).mockReturnValue(false);
        mockedGet.mockResolvedValue({ data: buildDto() });
    });

    it('renders links from the API response as safe links on the page', async () => {
        render(<HippotherapyPage />);

        const ethicsLink = await screen.findByRole('link', { name: 'ethics link' });
        const cardLink = screen.getByRole('link', { name: 'card link' });
        const proLink = screen.getByRole('link', { name: 'pro link' });

        expect(ethicsLink).toHaveAttribute('href', 'https://x.com/ethics');
        expect(cardLink).toHaveAttribute('href', 'https://x.com/card');
        expect(proLink).toHaveAttribute('href', 'https://x.com/pro');
        [ethicsLink, cardLink, proLink].forEach((link) => {
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        });

        expect(ethicsLink.closest('p')).toHaveTextContent('Ethics with ethics link');
        expect(proLink.closest('li')).toHaveTextContent('Pro with pro link');
        expect(screen.getByText('First pro').closest('li')).toBeInTheDocument();
    });
});
