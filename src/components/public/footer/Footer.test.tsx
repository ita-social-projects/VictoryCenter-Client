import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Footer } from './Footer';
import { MemoryRouter } from 'react-router-dom';
import { PUBLIC_ROUTES } from '@/const/public/routes';
import footerUk from '@/locales/uk/footer.json';
import i18n from '@/locales/i18n';
import { getPublicCompanyProfile } from '@/services/api/public/company-profile/company-profile-api';

jest.mock('@/services/api/public/company-profile/company-profile-api', () => ({
    getPublicCompanyProfile: jest.fn(),
}));

let mockHiddenSections: string[] = [];

jest.mock('@/assets/icons/logo-equirehab-uk.svg', () => 'logo-equirehab-uk.svg');
jest.mock('@/assets/icons/logo-equirehab-en.svg', () => 'logo-equirehab-en.svg');

jest.mock('@/contexts/public/section-visibility-provider/SectionVisibilityProvider', () => ({
    useSectionVisible: (section: string) => !mockHiddenSections.includes(section),
}));

jest.mock('@/assets/icons/mail.svg', () => ({
    ReactComponent: (props: any) => <svg {...props} data-testid="mail-icon" />,
}));

const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);

Object.assign(navigator, {
    clipboard: {
        writeText: jest.fn(),
    },
});

function escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const expectedLogoCount = 2;

describe('Footer', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (navigator.clipboard.writeText as jest.Mock).mockClear();
    });

    it('renders the logo and icons', () => {
        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

        render(<Footer />, { wrapper: MemoryRouter });

        expect(screen.getAllByAltText('EquiRehab')).toHaveLength(expectedLogoCount);
        expect(screen.getByTestId('mail-icon')).toBeInTheDocument();
    });

    it('renders the menu section with correct links', () => {
        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

        render(<Footer />, { wrapper: MemoryRouter });
        expect(screen.getByText(footerUk['MENU'])).toBeInTheDocument();

        expect(screen.getByRole('link', { name: footerUk['REPORTING'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.REPORTS.FULL,
        );

        expect(screen.getByRole('link', { name: footerUk['HOW_TO_SUPPORT'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.SUPPORT_US.FULL,
        );

        expect(screen.getByRole('link', { name: footerUk['STORIES_OF_VICTORIES'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.PUBLICATIONS.FULL,
        );
    });

    it('renders the English publications label and localized link', async () => {
        await act(async () => {
            await i18n.changeLanguage('en');
        });

        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));
        const { unmount } = render(<Footer />, { wrapper: MemoryRouter });

        const publicationsLink = screen.getByRole('link', { name: 'Publications' });
        expect(publicationsLink).toHaveAttribute('href', '/en/publications');

        unmount();
        await act(async () => {
            await i18n.changeLanguage('uk');
        });
    });

    it('renders the Ukrainian logo when the language is Ukrainian', () => {
        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

        render(<Footer />, { wrapper: MemoryRouter });

        screen.getAllByAltText('EquiRehab').forEach((logo) => {
            expect(logo).toHaveAttribute('src', expect.stringContaining('logo-equirehab-uk'));
        });
    });

    it('renders the English logo when the language is English', async () => {
        await act(async () => {
            await i18n.changeLanguage('en');
        });

        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));
        const { unmount } = render(<Footer />, { wrapper: MemoryRouter });

        screen.getAllByAltText('EquiRehab').forEach((logo) => {
            expect(logo).toHaveAttribute('src', expect.stringContaining('logo-equirehab-en'));
        });

        unmount();
        await act(async () => {
            await i18n.changeLanguage('uk');
        });
    });

    it('renders the about us section with correct links', () => {
        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

        render(<Footer />, { wrapper: MemoryRouter });
        expect(screen.getAllByText(footerUk['ABOUT_US'])[1]).toBeInTheDocument();

        expect(screen.getByRole('link', { name: footerUk['ABOUT_US'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.ABOUT_US.FULL,
        );
        expect(screen.getByRole('link', { name: footerUk['OUR_HISTORY'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.HISTORY.FULL,
        );
        expect(screen.getByRole('link', { name: footerUk['OUR_TEAM'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.TEAM.FULL,
        );
        expect(screen.getByRole('link', { name: footerUk['PARTNERS'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.PARTNERS.FULL,
        );
        expect(screen.getByRole('link', { name: footerUk['EVENTS_AND_NEWS'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.EVENTS_AND_NEWS.FULL,
        );
    });

    it('renders the hippotherapy section with correct links', () => {
        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

        render(<Footer />, { wrapper: MemoryRouter });
        expect(screen.getByText(footerUk['HIPPOTHERAPY'])).toBeInTheDocument();

        expect(screen.getByRole('link', { name: footerUk['WHAT_IS_HIPPOTHERAPY'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.HIPPOTHERAPY.FULL,
        );
        expect(screen.getByRole('link', { name: footerUk['PROGRAMS'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.PROGRAMS.FULL,
        );
    });

    it('fallback: renders contact buttons from i18n and no social links when API fails', async () => {
        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

        render(<Footer />, { wrapper: MemoryRouter });

        expect(
            screen.getByRole('button', { name: new RegExp(escapeRegExp(footerUk['EMAIL']), 'i') }),
        ).toBeInTheDocument();
        expect(screen.queryByText(/\+380/)).not.toBeInTheDocument();

        expect(screen.queryByRole('button', { name: /facebook/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /telegram/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /instagram/i })).not.toBeInTheDocument();
    });

    it('copies email to clipboard on click (fallback mode)', () => {
        (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

        render(<Footer />, { wrapper: MemoryRouter });

        const emailButton = screen.getByRole('button', {
            name: new RegExp(escapeRegExp(footerUk['EMAIL']), 'i'),
        });

        fireEvent.click(emailButton);
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(footerUk['EMAIL']);
    });

    it('API success: renders contacts and social links from API and opens correct URL', async () => {
        (getPublicCompanyProfile as jest.Mock).mockResolvedValueOnce({
            contacts: {
                email: 'api@email.com',
                motto: 'UA motto',
                localizations: [{ localizationInfoDto: { code: 'en' }, motto: 'EN motto' }],
            },
            socialLinks: [
                { socialPlatform: 1, url: 'https://facebook.com/from-api' },
                { socialPlatform: 0, url: 'https://instagram.com/from-api' },
            ],
        });

        render(<Footer />, { wrapper: MemoryRouter });

        await waitFor(() => {
            expect(screen.getByText('api@email.com')).toBeInTheDocument();
        });

        const fbButton = screen.getByRole('button', { name: /facebook/i });
        fireEvent.click(fbButton);
        expect(openSpy).toHaveBeenCalledWith('https://facebook.com/from-api', '_blank', 'noopener,noreferrer');
    });

    describe('section visibility', () => {
        afterEach(() => {
            mockHiddenSections = [];
        });

        it('hides only the Events & News link when that section is not visible', () => {
            mockHiddenSections = ['EventsAndNews'];
            (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

            render(<Footer />, { wrapper: MemoryRouter });

            expect(screen.queryByRole('link', { name: footerUk['EVENTS_AND_NEWS'] })).not.toBeInTheDocument();
            expect(screen.getByRole('link', { name: footerUk['OUR_HISTORY'] })).toHaveAttribute(
                'href',
                PUBLIC_ROUTES.HISTORY.FULL,
            );
        });

        it('hides only the History link when that section is not visible', () => {
            mockHiddenSections = ['History'];
            (getPublicCompanyProfile as jest.Mock).mockRejectedValueOnce(new Error('fail'));

            render(<Footer />, { wrapper: MemoryRouter });

            expect(screen.queryByRole('link', { name: footerUk['OUR_HISTORY'] })).not.toBeInTheDocument();
            expect(screen.getByRole('link', { name: footerUk['EVENTS_AND_NEWS'] })).toHaveAttribute(
                'href',
                PUBLIC_ROUTES.EVENTS_AND_NEWS.FULL,
            );
        });
    });
});
