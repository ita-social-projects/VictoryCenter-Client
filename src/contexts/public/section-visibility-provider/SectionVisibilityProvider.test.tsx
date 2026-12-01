import { render, screen, waitFor } from '@testing-library/react';
import { axiosInstance } from '@/services/api/axios';
import { SectionVisibilityProvider, useSectionHidden, useSectionVisibilityLoading } from './SectionVisibilityProvider';

jest.mock('@/services/api/axios', () => ({
    axiosInstance: { get: jest.fn() },
}));

const mockedGet = axiosInstance.get as jest.Mock;

const TestConsumer = ({ section }: { section: 'events' }) => {
    const isHidden = useSectionHidden(section);
    const isLoading = useSectionVisibilityLoading();

    return (
        <div>
            <span data-testid="loading">{String(isLoading)}</span>
            <span data-testid="hidden">{String(isHidden)}</span>
        </div>
    );
};

const renderWithProvider = () =>
    render(
        <SectionVisibilityProvider>
            <TestConsumer section="events" />
        </SectionVisibilityProvider>,
    );

describe('SectionVisibilityProvider', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('sets events hidden to true when API returns isEventsSectionHidden true', async () => {
        mockedGet.mockResolvedValueOnce({ data: { isEventsSectionHidden: true } });

        renderWithProvider();

        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });

        expect(screen.getByTestId('hidden').textContent).toBe('true');
    });

    it('sets events hidden to false when API returns isEventsSectionHidden false', async () => {
        mockedGet.mockResolvedValueOnce({ data: { isEventsSectionHidden: false } });

        renderWithProvider();

        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });

        expect(screen.getByTestId('hidden').textContent).toBe('false');
    });

    it('defaults to visible when API call fails', async () => {
        mockedGet.mockRejectedValueOnce(new Error('Network error'));

        renderWithProvider();

        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });

        expect(screen.getByTestId('hidden').textContent).toBe('false');
    });

    it('defaults to visible when API returns no isEventsSectionHidden field', async () => {
        mockedGet.mockResolvedValueOnce({ data: {} });

        renderWithProvider();

        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });

        expect(screen.getByTestId('hidden').textContent).toBe('false');
    });

    it('is loading initially before API responds', () => {
        mockedGet.mockReturnValueOnce(new Promise(() => {}));

        renderWithProvider();

        expect(screen.getByTestId('loading').textContent).toBe('true');
    });
});
