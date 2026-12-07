import { render, screen, waitFor } from '@testing-library/react';
import { SectionVisibilityApi } from '@/services/api/public/section-visibility/section-visibility-api';
import { PublicSection } from '@/types/common/section-visibility';
import {
    SectionVisibilityProvider,
    useSectionHidden,
    useSectionVisibilityLoading,
    useSectionVisible,
} from './SectionVisibilityProvider';

jest.mock('@/services/api/public/section-visibility/section-visibility-api', () => ({
    SectionVisibilityApi: { getAll: jest.fn() },
}));

const mockedGetAll = SectionVisibilityApi.getAll as jest.Mock;

const TestConsumer = ({ section }: { section: PublicSection }) => {
    const isHidden = useSectionHidden(section);
    const isLoading = useSectionVisibilityLoading();
    const isVisible = useSectionVisible(section);

    return (
        <div data-testid={section}>
            <span data-testid={`${section}-loading`}>{String(isLoading)}</span>
            <span data-testid={`${section}-hidden`}>{String(isHidden)}</span>
            <span data-testid={`${section}-visible`}>{String(isVisible)}</span>
        </div>
    );
};

const renderWithProvider = () =>
    render(
        <SectionVisibilityProvider>
            <TestConsumer section="EventsAndNews" />
            <TestConsumer section="History" />
        </SectionVisibilityProvider>,
    );

const waitForLoaded = () =>
    waitFor(() => {
        expect(screen.getByTestId('EventsAndNews-loading').textContent).toBe('false');
    });

const expectState = (section: PublicSection, hidden: boolean) => {
    expect(screen.getByTestId(`${section}-hidden`).textContent).toBe(String(hidden));
    expect(screen.getByTestId(`${section}-visible`).textContent).toBe(String(!hidden));
};

describe('SectionVisibilityProvider', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('applies the visibility of each section independently', async () => {
        mockedGetAll.mockResolvedValueOnce([
            { section: 'EventsAndNews', isHidden: false },
            { section: 'History', isHidden: true },
        ]);

        renderWithProvider();
        await waitForLoaded();

        expectState('EventsAndNews', false);
        expectState('History', true);
    });

    it('treats sections missing from the response as visible and ignores unknown sections', async () => {
        mockedGetAll.mockResolvedValueOnce([
            { section: 'EventsAndNews', isHidden: true },
            { section: 'UnknownSection', isHidden: true },
        ]);

        renderWithProvider();
        await waitForLoaded();

        expectState('EventsAndNews', true);
        expectState('History', false);
    });

    it('defaults every section to visible when the API call fails', async () => {
        mockedGetAll.mockRejectedValueOnce(new Error('Network error'));

        renderWithProvider();
        await waitForLoaded();

        expectState('EventsAndNews', false);
        expectState('History', false);
    });

    it('is loading and reports sections not visible before the API responds', () => {
        mockedGetAll.mockReturnValueOnce(new Promise(() => {}));

        renderWithProvider();

        expect(screen.getByTestId('History-loading').textContent).toBe('true');
        expect(screen.getByTestId('History-visible').textContent).toBe('false');
        expect(screen.getByTestId('EventsAndNews-visible').textContent).toBe('false');
    });

    it('fetches visibility only once', async () => {
        mockedGetAll.mockResolvedValueOnce([]);

        renderWithProvider();
        await waitForLoaded();

        expect(mockedGetAll).toHaveBeenCalledTimes(1);
    });

    it('treats sections as visible and loaded when rendered without a provider', () => {
        render(<TestConsumer section="History" />);

        expect(screen.getByTestId('History-loading').textContent).toBe('false');
        expectState('History', false);
        expect(mockedGetAll).not.toHaveBeenCalled();
    });
});
