import { render, screen } from '@testing-library/react';
import { SingleEventNews } from './SingleEventNews';
import { EventsNews } from '@/types/public/events-news';
import { PUBLIC_ROUTES } from '@/const/public/routes';
import { DEFAULT_LOCALE, LOCALES } from '@/const/common/locales';
import { localizePath } from '@/utils/functions/localize-path/localize-path';
import { LINK_REL, LINK_TARGET } from '@/utils/functions/link-url/link-url';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
        i18n: {
            language: 'uk',
            resolvedLanguage: 'uk',
        },
    }),
}));

jest.mock('react-router-dom', () => ({
    useLocation: () => ({
        pathname: '/',
        search: '',
    }),
}));

let mockCurrentLanguage: string = DEFAULT_LOCALE;

jest.mock('@/hooks/common/use-locale/useLocale', () => ({
    useLocale: () => ({ currentLanguage: mockCurrentLanguage }),
}));

const mockEventData: EventsNews = {
    id: '1',
    name: 'Test Event',
    date: '2026-05-15',
    description: 'This is a test event description',
    previewImage: 'https://example.com/image.jpg',
    backgroundImage: 'https://example.com/image.jpg',
    tag: { id: '1', name: 'Media' },
    additionalDescription: 'Test additional description',
    slug: 'test-event',
    localizations: [],
};

const renderCard = (overrides: Partial<EventsNews> = {}) =>
    render(<SingleEventNews {...mockEventData} {...overrides} />);

const getLinkButton = () => screen.getByRole('button', { name: /LINK_TO_ARTICLE/i });

const clickLinkButton = () => getLinkButton().click();

const getByClass = (container: HTMLElement, className: string): HTMLElement => {
    const element = container.querySelector<HTMLElement>(`[class*="${className}"]`);

    if (!element) {
        throw new Error(`Element with class containing "${className}" was not found`);
    }

    return element;
};

const queryAllByClass = (container: HTMLElement, className: string) =>
    container.querySelectorAll(`[class*="${className}"]`);

describe('SingleEventNews', () => {
    let openSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.clearAllMocks();
        mockCurrentLanguage = DEFAULT_LOCALE;
        openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
    });

    afterEach(() => {
        openSpy.mockRestore();
    });

    describe('rendering', () => {
        it('should render event image, title, date, and description', () => {
            renderCard();
            const image = screen.getByRole('img', { name: mockEventData.name });

            expect(image).toHaveAttribute('src', mockEventData.previewImage);
            expect(image).toHaveAttribute('alt', mockEventData.name);
            expect(screen.getByText(mockEventData.name)).toBeInTheDocument();
            expect(screen.getByText(new RegExp(mockEventData.date))).toBeInTheDocument();
            expect(screen.getByText(mockEventData.description)).toBeInTheDocument();
        });

        it('should use the fallback alt text when the event has no name', () => {
            renderCard({ name: '' });

            expect(screen.getByRole('img', { name: 'Event' })).toHaveAttribute('alt', 'Event');
        });

        it('should not display the resource link in the card', () => {
            renderCard({ resource: 'https://example.com/uk' });

            expect(screen.queryByText(/example\.com/)).not.toBeInTheDocument();
        });

        it('should render event tag', () => {
            renderCard();

            expect(screen.getByText('Media')).toBeInTheDocument();
        });

        it('should render correctly with empty tag', () => {
            const { container } = renderCard({ tag: undefined });

            expect(screen.getByText(mockEventData.name)).toBeInTheDocument();
            expect(screen.getByText(mockEventData.description)).toBeInTheDocument();
            expect(screen.queryByText('Media')).not.toBeInTheDocument();
            expect(queryAllByClass(container, 'event-tag')).toHaveLength(0);
        });

        it('should render with proper heading level h4 for title', () => {
            renderCard();

            expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent(mockEventData.name);
        });

        it('should render event card with correct structure', () => {
            const { container } = renderCard();
            const eventCard = getByClass(container, 'event-card');

            expect(eventCard).toBeInTheDocument();
            ['event-image', 'event-header', 'event-title', 'event-description'].forEach((className) => {
                expect(getByClass(eventCard, className)).toBeInTheDocument();
            });
        });
    });

    describe('date and additional description', () => {
        it('should display additionalDescription and date with separator', () => {
            renderCard();

            expect(
                screen.getByText(`${mockEventData.additionalDescription} | ${mockEventData.date}`),
            ).toBeInTheDocument();
        });

        it('should not display separator when additionalDescription is empty', () => {
            renderCard({ additionalDescription: '' });

            expect(screen.getByText(mockEventData.date)).toBeInTheDocument();
            expect(screen.queryByText(/\|/)).not.toBeInTheDocument();
        });
    });

    describe('default values', () => {
        it('should use default values when optional props are not provided', () => {
            const minimalEventData: EventsNews = {
                id: '1',
                name: 'Minimal Event',
                date: '2026-05-15',
                previewImage: 'https://example.com/minimal.jpg',
                backgroundImage: 'https://example.com/minimal.jpg',
                description: 'Minimal description',
                tag: { id: '1', name: 'Media' },
                slug: 'minimal-event',
            };
            render(<SingleEventNews {...minimalEventData} />);

            expect(screen.getByText('Minimal Event')).toBeInTheDocument();
            expect(screen.getByText('Minimal description')).toBeInTheDocument();
            expect(screen.getByText('2026-05-15')).toBeInTheDocument();
        });

        it('should fall back to default values when props are undefined', () => {
            const { container } = render(<SingleEventNews {...({} as EventsNews)} />);
            const image = screen.getByRole('img', { name: 'Event' });

            expect(image).toHaveAttribute('alt', 'Event');
            expect(image.getAttribute('src')).toBeFalsy();
            expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent('');
            expect(getByClass(container, 'event-description')).toHaveTextContent('');
            expect(queryAllByClass(container, 'event-tag')).toHaveLength(0);
        });
    });

    describe('link to article', () => {
        const detailPath = PUBLIC_ROUTES.EVENTS_NEWS_DETAIL.getPath(mockEventData.slug);

        it.each(LOCALES)('should open the localized article in a new tab for "%s"', (language) => {
            mockCurrentLanguage = language;
            renderCard();

            clickLinkButton();

            expect(openSpy).toHaveBeenCalledTimes(1);
            expect(openSpy).toHaveBeenCalledWith(localizePath(detailPath, language), LINK_TARGET, LINK_REL);
        });

        it('should not add a locale prefix for the default locale', () => {
            renderCard();

            clickLinkButton();

            expect(openSpy).toHaveBeenCalledWith(detailPath, LINK_TARGET, LINK_REL);
        });

        it('should prefix the path with /en for English', () => {
            mockCurrentLanguage = 'en';
            renderCard();

            clickLinkButton();

            expect(openSpy).toHaveBeenCalledWith(`/en${detailPath}`, LINK_TARGET, LINK_REL);
        });

        it('should not open a new tab when slug is not provided', () => {
            renderCard({ slug: '' });

            clickLinkButton();

            expect(openSpy).not.toHaveBeenCalled();
        });
    });
});
