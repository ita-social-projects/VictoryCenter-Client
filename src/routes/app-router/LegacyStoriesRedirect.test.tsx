import { render, screen } from '@testing-library/react';
import { LegacyStoriesRedirect } from '@/routes/app-router/LegacyStoriesRedirect';

let mockLocation = { pathname: '/stories', search: '', hash: '' };

jest.mock('react-router-dom', () => {
    const actual = jest.requireActual('react-router-dom');
    return {
        ...actual,
        useLocation: () => mockLocation,
        Navigate: ({ to, replace }: { to: string; replace: boolean }) => (
            <div data-testid="navigate" data-to={to} data-replace={replace} />
        ),
    };
});

describe('LegacyStoriesRedirect', () => {
    beforeEach(() => {
        mockLocation = { pathname: '/stories', search: '', hash: '' };
    });

    it.each([
        ['/stories', '/publications'],
        ['/en/stories?source=legacy#articles', '/en/publications?source=legacy#articles'],
    ])('redirects %s to %s', (legacyPath, expectedPath) => {
        const { pathname, search, hash } = new URL(legacyPath, 'https://victorycenter.online');
        mockLocation = { pathname, search, hash };

        render(<LegacyStoriesRedirect />);

        expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', expectedPath);
        expect(screen.getByTestId('navigate')).toHaveAttribute('data-replace', 'true');
    });
});
