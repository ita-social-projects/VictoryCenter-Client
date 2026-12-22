import '@testing-library/jest-dom';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { Header } from './Header';
import { MemoryRouter } from 'react-router-dom';
import { PUBLIC_ROUTES } from '@/const/public/routes';
import headerUk from '@/locales/uk/header.json';

jest.mock('./Header.scss', () => ({}));

let mockHiddenSections: string[] = [];

jest.mock('@/contexts/public/section-visibility-provider/SectionVisibilityProvider', () => ({
    useSectionVisible: (section: string) => !mockHiddenSections.includes(section),
}));

jest.mock('@/assets/icons/logo-equirehab.svg', () => 'logo-equirehab.svg');

jest.mock('@/assets/icons/chevron-up.svg', () => ({
    ReactComponent: () => <svg data-testid="chevron-up" />,
}));
jest.mock('@/assets/icons/chevron-down.svg', () => ({
    ReactComponent: () => <svg data-testid="chevron-down" />,
}));
jest.mock('@/assets/icons/menu.svg', () => ({
    ReactComponent: () => <svg data-testid="menu" />,
}));
jest.mock('@/assets/icons/cross.svg', () => ({
    ReactComponent: () => <svg data-testid="close" />,
}));
jest.mock('@/assets/icons/burger.svg', () => ({
    ReactComponent: () => <div data-testid="burger-icon" />,
}));

jest.mock('@/components/public/dropdown-menu/DropdownMenu', () => ({
    DropdownMenu: ({
        mainText,
        links,
        trigger,
        className,
        onLinkClick,
    }: {
        mainText: string;
        links: any[];
        trigger?: 'hover' | 'click';
        className?: string;
        onLinkClick?: () => void;
    }) => (
        <div data-testid="dropdown-mock" className={className} data-trigger={trigger}>
            <span>{mainText}</span>
            <ul>
                {links.map((link) => (
                    <li key={link.text}>
                        <a href={link.navigateTo || '#'} data-disabled={link.isDisabled} onClick={onLinkClick}>
                            {link.text}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    ),
}));

jest.mock('@/components/public/ui/button', () => ({
    Button: ({
        children,
        onClick,
        href,
        icon: Icon,
        className,
        ariaLabel,
    }: {
        children?: React.ReactNode;
        onClick?: () => void;
        href?: string;
        icon?: React.ElementType;
        className?: string;
        ariaLabel?: string;
    }) => {
        const content = (
            <>
                {Icon && <Icon />}
                {children}
            </>
        );
        if (href) {
            return (
                <a href={href} className={className} aria-label={ariaLabel}>
                    {content}
                </a>
            );
        }
        return (
            <button onClick={onClick} className={className} aria-label={ariaLabel}>
                {content}
            </button>
        );
    },
}));

jest.mock('@/components/public/language-switcher/LanguageSwitcher', () => ({
    LanguageSwitcher: ({ onValueChange, className }: { onValueChange?: () => void; className?: string }) => (
        <button data-testid="mock-lang-switcher" className={className} onClick={onValueChange}>
            Switch Lang
        </button>
    ),
}));
let mockHeaderLocale = 'uk';
let mockCurrentLanguage = 'uk';

jest.mock('react-i18next', () => {
    const headerUk = require('@/locales/uk/header.json');
    const headerEn = require('@/locales/en/header.json');
    return {
        useTranslation: () => ({
            t: (key: string) => (mockHeaderLocale === 'en' ? headerEn[key] : headerUk[key]) ?? key,
        }),
    };
});

jest.mock('@/hooks/common/use-locale/useLocale', () => ({
    useLocale: () => ({ currentLanguage: mockCurrentLanguage }),
}));

describe('Header', () => {
    beforeEach(() => {
        mockHeaderLocale = 'uk';
        mockCurrentLanguage = 'uk';
    });

    it('renders the logo inside a link to "/"', () => {
        render(<Header />, { wrapper: MemoryRouter });
        expect(screen.getByRole('link', { name: 'EquiRehab' })).toHaveAttribute('href', '/');
        expect(screen.getByAltText('EquiRehab')).toHaveAttribute('src', 'logo-equirehab.svg');
    });

    it('renders nav links with correct text and href', () => {
        render(<Header />, { wrapper: MemoryRouter });
        expect(screen.getByRole('link', { name: headerUk['REPORTING'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.REPORTS.FULL,
        );
        expect(screen.getByRole('link', { name: headerUk['HOW_TO_SUPPORT'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.SUPPORT_US.FULL,
        );
        expect(screen.getByRole('link', { name: headerUk['STORIES_OF_VICTORIES'] })).toHaveAttribute(
            'href',
            PUBLIC_ROUTES.PUBLICATIONS.FULL,
        );
    });

    it.each([
        ['uk', 'Публікації', '/publications'],
        ['en', 'Publications', '/en/publications'],
    ])('renders the publications link in %s', (locale, label, href) => {
        mockHeaderLocale = locale;
        mockCurrentLanguage = locale;

        render(<Header />, { wrapper: MemoryRouter });

        expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
    });

    it('renders Contact Us and Donate buttons', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const contactUsLink = screen.getByRole('link', { name: headerUk['CONTACT_US'] });
        expect(contactUsLink).toBeInTheDocument();
        expect(contactUsLink).toHaveAttribute('href', PUBLIC_ROUTES.CONTACT_US.FULL);

        const donateLink = screen.getByRole('link', { name: headerUk['DONATE'] });
        expect(donateLink).toBeInTheDocument();
        expect(donateLink).toHaveAttribute('href', PUBLIC_ROUTES.DONATE.FULL);
    });

    it('renders burger menu correctly', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const burgerMenuButton = screen.getByTestId('burger-icon').closest('button');

        expect(document.querySelector('.mobile-menu')).not.toBeInTheDocument();
        fireEvent.click(burgerMenuButton!);
        expect(document.querySelector('.mobile-menu')).toBeInTheDocument();
    });

    it('closes mobile menu when a link inside it is clicked', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const burgerMenuButton = screen.getByTestId('burger-icon').closest('button');
        fireEvent.click(burgerMenuButton!);

        const mobileMenu = document.querySelector('.mobile-menu');
        expect(mobileMenu).toBeInTheDocument();

        const reportingLink = within(mobileMenu as HTMLElement).getByText(headerUk['REPORTING']);

        fireEvent.click(reportingLink);

        expect(mobileMenu).not.toBeInTheDocument();
    });

    it('closes mobile menu when a sublink inside mobile dropdown is clicked', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const burgerMenuButton = screen.getByTestId('burger-icon').closest('button');
        fireEvent.click(burgerMenuButton!);

        const mobileMenu = document.querySelector('.mobile-menu');
        expect(mobileMenu).toBeInTheDocument();

        const whoWeAreLink = within(mobileMenu as HTMLElement).getByText(headerUk['WHO_WE_ARE']);
        fireEvent.click(whoWeAreLink);

        expect(mobileMenu).not.toBeInTheDocument();
    });

    it('closes mobile menu when language is switched in mobile menu', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const burgerMenuButton = screen.getByTestId('burger-icon').closest('button');
        fireEvent.click(burgerMenuButton!);

        const mobileMenu = document.querySelector('.mobile-menu');

        const langSwitcher = within(mobileMenu as HTMLElement).getByTestId('mock-lang-switcher');

        fireEvent.click(langSwitcher);

        expect(mobileMenu).not.toBeInTheDocument();
    });

    it('passes correct links to DropdownMenu components', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const dropdowns = screen.getAllByTestId('dropdown-mock');
        expect(dropdowns).toHaveLength(2);

        const aboutUsDropdown = dropdowns.find((d) => d.textContent?.includes(headerUk['ABOUT_US']));
        expect(aboutUsDropdown).toBeInTheDocument();

        const teamLink = within(aboutUsDropdown as HTMLElement).getByText(headerUk['TEAM']);
        expect(teamLink).toBeInTheDocument();
        expect(teamLink).toHaveAttribute('data-disabled', 'false');

        const historyLink = within(aboutUsDropdown as HTMLElement).getByText(headerUk['HISTORY']);
        expect(historyLink).toHaveAttribute('data-disabled', 'false');

        const programsDropdown = dropdowns.find((d) => d.textContent?.includes(headerUk['HIPPOTHERAPY']));
        expect(programsDropdown).toBeInTheDocument();

        const programsLink = within(programsDropdown as HTMLElement).getByRole('link', {
            name: headerUk['PROGRAMS'],
        });
        expect(programsLink).toHaveAttribute('data-disabled', 'false');

        const hippotherapyLink = within(programsDropdown as HTMLElement).getByRole('link', {
            name: headerUk['HIPPOTHERAPY'],
        });
        expect(hippotherapyLink).toHaveAttribute('data-disabled', 'false');
    });

    it('toggles mobile menu open and closed', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const burgerMenuButton = screen.getByTestId('burger-icon').closest('button');

        fireEvent.click(burgerMenuButton!);
        expect(document.querySelector('.mobile-menu')).toBeInTheDocument();

        fireEvent.click(burgerMenuButton!);
        expect(document.querySelector('.mobile-menu')).not.toBeInTheDocument();
    });

    it('renders all mobile menu links when menu is open', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const burgerMenuButton = screen.getByTestId('burger-icon').closest('button');
        fireEvent.click(burgerMenuButton!);

        const mobileMenu = document.querySelector('.mobile-menu');
        expect(mobileMenu).toBeInTheDocument();

        expect(within(mobileMenu as HTMLElement).getByText(headerUk['ABOUT_US'])).toBeInTheDocument();
        expect(within(mobileMenu as HTMLElement).getAllByText(headerUk['PROGRAMMES'])).toHaveLength(2);
        expect(within(mobileMenu as HTMLElement).getByText(headerUk['HIPPOTHERAPY'])).toBeInTheDocument();
        const storiesLink = within(mobileMenu as HTMLElement).getByText(headerUk['STORIES_OF_VICTORIES']);
        expect(storiesLink).toHaveAttribute('href', PUBLIC_ROUTES.PUBLICATIONS.FULL);

        const reportingLink = within(mobileMenu as HTMLElement).getByText(headerUk['REPORTING']);
        expect(reportingLink).toHaveAttribute('href', PUBLIC_ROUTES.REPORTS.FULL);
    });

    it('renders desktop language switcher', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const langSwitchers = screen.getAllByTestId('mock-lang-switcher');
        const desktopSwitcher = langSwitchers.find((switcher) => switcher.className.includes('language-switcher'));
        expect(desktopSwitcher).toBeInTheDocument();
    });

    it('renders both dropdown menus with correct main text', () => {
        render(<Header />, { wrapper: MemoryRouter });

        expect(screen.getByText(headerUk['ABOUT_US'])).toBeInTheDocument();
        expect(screen.getAllByText(headerUk['PROGRAMMES'])).toHaveLength(2);
        expect(screen.getByText(headerUk['HIPPOTHERAPY'])).toBeInTheDocument();
    });

    it('renders the programs dropdown title as "Programs" in English', () => {
        mockHeaderLocale = 'en';
        mockCurrentLanguage = 'en';

        render(<Header />, { wrapper: MemoryRouter });

        expect(screen.getAllByText('Programs')).toHaveLength(2);
        expect(screen.queryByText('Programmes')).not.toBeInTheDocument();
    });

    it('passes correct aboutUs links to first DropdownMenu', () => {
        render(<Header />, { wrapper: MemoryRouter });

        const dropdowns = screen.getAllByTestId('dropdown-mock');
        const aboutUsDropdown = dropdowns.find((d) => d.textContent?.includes(headerUk['WHO_WE_ARE']));

        expect(aboutUsDropdown).toBeInTheDocument();

        const whoWeAreLink = within(aboutUsDropdown as HTMLElement).getByText(headerUk['WHO_WE_ARE']);
        expect(whoWeAreLink).toHaveAttribute('href', PUBLIC_ROUTES.ABOUT_US.FULL);
        expect(whoWeAreLink).toHaveAttribute('data-disabled', 'false');

        const partnersLink = within(aboutUsDropdown as HTMLElement).getByText(headerUk['PARTNERS']);
        expect(partnersLink).toHaveAttribute('href', PUBLIC_ROUTES.PARTNERS.FULL);
        expect(partnersLink).toHaveAttribute('data-disabled', 'false');

        const eventsLink = within(aboutUsDropdown as HTMLElement).getByText(headerUk['EVENTS_AND_NEWS']);
        expect(eventsLink).toHaveAttribute('data-disabled', 'false');
    });

    it('renders header spacer element', () => {
        const { container } = render(<Header />, { wrapper: MemoryRouter });
        expect(container.querySelector('.header-spacer')).toBeInTheDocument();
    });

    describe('section visibility', () => {
        const getAboutUsDropdown = () =>
            screen
                .getAllByTestId('dropdown-mock')
                .find((d) => d.textContent?.includes(headerUk['ABOUT_US'])) as HTMLElement;

        afterEach(() => {
            mockHiddenSections = [];
        });

        it('shows the History and Events & News links in the About us dropdown when both sections are visible', () => {
            render(<Header />, { wrapper: MemoryRouter });

            const aboutUsDropdown = getAboutUsDropdown();

            expect(within(aboutUsDropdown).getByRole('link', { name: headerUk['HISTORY'] })).toHaveAttribute(
                'href',
                PUBLIC_ROUTES.HISTORY.FULL,
            );
            expect(within(aboutUsDropdown).getByRole('link', { name: headerUk['EVENTS_AND_NEWS'] })).toHaveAttribute(
                'href',
                PUBLIC_ROUTES.EVENTS_AND_NEWS.FULL,
            );
        });

        it('hides only the Events & News link when that section is not visible', () => {
            mockHiddenSections = ['EventsAndNews'];

            render(<Header />, { wrapper: MemoryRouter });

            expect(screen.queryByText(headerUk['EVENTS_AND_NEWS'])).not.toBeInTheDocument();
            expect(within(getAboutUsDropdown()).getByText(headerUk['HISTORY'])).toBeInTheDocument();
        });

        it('hides only the History link when that section is not visible', () => {
            mockHiddenSections = ['History'];

            render(<Header />, { wrapper: MemoryRouter });

            expect(screen.queryByText(headerUk['HISTORY'])).not.toBeInTheDocument();
            expect(within(getAboutUsDropdown()).getByText(headerUk['EVENTS_AND_NEWS'])).toBeInTheDocument();
            expect(within(getAboutUsDropdown()).getByText(headerUk['TEAM'])).toBeInTheDocument();
        });
    });
});
