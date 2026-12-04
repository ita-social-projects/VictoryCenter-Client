import { render, screen, waitFor } from '@testing-library/react';
import { EventsNewsPageApi } from '@/services/api/public/events-news/events-new-page-api';
import {
    SectionVisibilityProvider,
    useSectionHidden,
    useSectionVisibilityLoading,
    useSectionVisible,
} from './SectionVisibilityProvider';

jest.mock('@/services/api/public/events-news/events-new-page-api', () => ({
    EventsNewsPageApi: { getIsSectionHidden: jest.fn() },
}));

const mockedGetIsSectionHidden = EventsNewsPageApi.getIsSectionHidden as jest.Mock;

const TestConsumer = ({ section }: { section: 'events' }) => {
    const isHidden = useSectionHidden(section);
    const isLoading = useSectionVisibilityLoading();
    const isVisible = useSectionVisible(section);

    return (
        <div>
            <span data-testid="loading">{String(isLoading)}</span>
            <span data-testid="hidden">{String(isHidden)}</span>
            <span data-testid="visible">{String(isVisible)}</span>
        </div>
    );
};

const renderWithProvider = () =>
    render(
        <SectionVisibilityProvider>
            <TestConsumer section="events" />
        </SectionVisibilityProvider>,
    );

const waitForLoaded = () =>
    waitFor(() => {
        expect(screen.getByTestId('loading').textContent).toBe('false');
    });

describe('SectionVisibilityProvider', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('marks the section hidden and not visible when the API reports it hidden', async () => {
        mockedGetIsSectionHidden.mockResolvedValueOnce(true);

        renderWithProvider();
        await waitForLoaded();

        expect(screen.getByTestId('hidden').textContent).toBe('true');
        expect(screen.getByTestId('visible').textContent).toBe('false');
    });

    it('marks the section visible when the API reports it not hidden', async () => {
        mockedGetIsSectionHidden.mockResolvedValueOnce(false);

        renderWithProvider();
        await waitForLoaded();

        expect(screen.getByTestId('hidden').textContent).toBe('false');
        expect(screen.getByTestId('visible').textContent).toBe('true');
    });

    it('defaults to visible when the API call fails', async () => {
        mockedGetIsSectionHidden.mockRejectedValueOnce(new Error('Network error'));

        renderWithProvider();
        await waitForLoaded();

        expect(screen.getByTestId('hidden').textContent).toBe('false');
        expect(screen.getByTestId('visible').textContent).toBe('true');
    });

    it('is loading and reports the section not visible before the API responds', () => {
        mockedGetIsSectionHidden.mockReturnValueOnce(new Promise(() => {}));

        renderWithProvider();

        expect(screen.getByTestId('loading').textContent).toBe('true');
        expect(screen.getByTestId('visible').textContent).toBe('false');
    });

    it('fetches visibility only once', async () => {
        mockedGetIsSectionHidden.mockResolvedValueOnce(false);

        renderWithProvider();
        await waitForLoaded();

        expect(mockedGetIsSectionHidden).toHaveBeenCalledTimes(1);
    });

    it('treats sections as visible and loaded when rendered without a provider', () => {
        render(<TestConsumer section="events" />);

        expect(screen.getByTestId('loading').textContent).toBe('false');
        expect(screen.getByTestId('hidden').textContent).toBe('false');
        expect(screen.getByTestId('visible').textContent).toBe('true');
        expect(mockedGetIsSectionHidden).not.toHaveBeenCalled();
    });
});
