import { render, screen } from '@testing-library/react';
import { SectionGuard } from './SectionGuard';

const mockUseSectionHidden = jest.fn();
const mockUseSectionVisibilityLoading = jest.fn();

jest.mock('@/contexts/public/section-visibility-provider/SectionVisibilityProvider', () => ({
    useSectionHidden: (...args: unknown[]) => mockUseSectionHidden(...args),
    useSectionVisibilityLoading: () => mockUseSectionVisibilityLoading(),
}));

jest.mock('@/pages/public/not-found-page/NotFound', () => ({
    NotFound: () => <div data-testid="not-found">NotFound</div>,
}));

describe('SectionGuard', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders children when section is visible and not loading', () => {
        mockUseSectionHidden.mockReturnValue(false);
        mockUseSectionVisibilityLoading.mockReturnValue(false);

        render(
            <SectionGuard section="EventsAndNews">
                <div data-testid="child">Content</div>
            </SectionGuard>,
        );

        expect(screen.getByTestId('child')).toBeInTheDocument();
    });

    it('renders NotFound when section is hidden', () => {
        mockUseSectionHidden.mockReturnValue(true);
        mockUseSectionVisibilityLoading.mockReturnValue(false);

        render(
            <SectionGuard section="EventsAndNews">
                <div data-testid="child">Content</div>
            </SectionGuard>,
        );

        expect(screen.getByTestId('not-found')).toBeInTheDocument();
        expect(screen.queryByTestId('child')).not.toBeInTheDocument();
    });

    it('renders loading indicator while visibility is being fetched', () => {
        mockUseSectionHidden.mockReturnValue(false);
        mockUseSectionVisibilityLoading.mockReturnValue(true);

        render(
            <SectionGuard section="EventsAndNews">
                <div data-testid="child">Content</div>
            </SectionGuard>,
        );

        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(screen.queryByTestId('child')).not.toBeInTheDocument();
    });

    it('passes the correct section key to useSectionHidden', () => {
        mockUseSectionHidden.mockReturnValue(false);
        mockUseSectionVisibilityLoading.mockReturnValue(false);

        render(
            <SectionGuard section="EventsAndNews">
                <div>Content</div>
            </SectionGuard>,
        );

        expect(mockUseSectionHidden).toHaveBeenCalledWith('EventsAndNews');
    });
});
