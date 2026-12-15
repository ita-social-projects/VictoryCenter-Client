import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { VisibilityStatus } from '@/types/admin/common';
import { ToastType } from '@/types/admin/toast';
import { TranslationStatusFilter } from '@/types/common/language';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';
import { createDeferred, createPublicationDto } from '@/utils/mock-data/admin/scientific-research';
import { ScientificResearchPageContent } from './ScientificResearchPageContent';

const mockClient = {};
const mockAddToast = jest.fn();
let mockSearchResult: any;

jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({ useAdminClient: () => mockClient }));
jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({ addToast: mockAddToast }),
}));
const mockUkLanguage = { id: 1, code: 'uk', name: 'Ukrainian' };
const mockToolkit: any = {
    allLanguages: [],
    translationLanguages: [],
    selectedLanguage: mockUkLanguage,
    onLanguageChange: jest.fn(),
    translationStatusFilter: undefined,
    onTranslationStatusFilterChange: jest.fn(),
    retryFetchLanguages: jest.fn(),
};
let mockSetErrorState: (message: string) => void;
jest.mock('@/hooks/admin/use-localization-toolkit/useLocalizationToolkit', () => ({
    useLocalizationToolkit: ({ setErrorState }: any) => {
        mockSetErrorState = setErrorState;
        return mockToolkit;
    },
}));
jest.mock('@/services/api/admin/scientific-research/scientific-research-api', () => ({
    ScientificPublicationsApi: { fetchAll: jest.fn(), reorder: jest.fn(), openPdfInNewTab: jest.fn() },
}));
jest.mock('@/components/admin/toast/toast-container/ToastContainer', () => ({ ToastContainer: () => null }));
jest.mock('@/components/admin/admin-panel-toolbar/AdminPageToolbar', () => {
    const { VisibilityStatus } = require('@/types/admin/common');
    return {
        AdminPanelToolbar: (p: any) => (
            <div data-testid="toolbar">
                <button onClick={p.onAddItem}>add</button>
                <button onClick={() => p.onStatusFilterChange(VisibilityStatus.Draft)}>filter-draft</button>
                <button onClick={() => p.onStatusFilterChange(undefined)}>filter-all</button>
                <button
                    onClick={async () => {
                        mockSearchResult = await p.fetchSearchItems('alp', { offset: 0, limit: 5 });
                    }}
                >
                    search
                </button>
                <button onClick={() => p.onSuggestionSelect(2, { id: 2, title: 'x' })}>select-suggestion</button>
                <button onClick={p.onSearchClear}>clear-search</button>
            </div>
        ),
    };
});
jest.mock('@/components/admin/infinite-scroll-list/InfiniteScrollList', () => ({
    InfiniteScrollList: ({ items, renderItem, isLoading, emptyStateMessage }: any) => (
        <div data-testid="list">
            {isLoading && <span>loading</span>}
            {items.map((item: any) => renderItem(item))}
            {!isLoading && items.length === 0 && <p>{emptyStateMessage}</p>}
        </div>
    ),
}));
jest.mock('@/components/admin/draggable-list-item/DraggableListItem', () => ({
    DraggableListItem: ({ entity, renderEntityComponent, entities, onEntitiesReordered, hideDragHandle }: any) => (
        <div data-testid={`draggable-${entity.id}`} data-handle-hidden={String(!!hideDragHandle)}>
            {renderEntityComponent(entity)}
            <button onClick={() => onEntitiesReordered([...entities].reverse())}>reorder-{entity.id}</button>
        </div>
    ),
}));
jest.mock('../scientific-research-list-item/ScientificResearchListItem', () => ({
    ScientificResearchListItem: (p: any) => (
        <div>
            <span>{p.publication.title}</span>
            <button onClick={() => p.handleOnViewPdf(p.publication)}>pdf-{p.publication.id}</button>
            <button onClick={() => p.handleOnEdit(p.publication)}>edit-{p.publication.id}</button>
        </div>
    ),
}));
jest.mock('../scientific-research-page-modals/ScientificResearchPageModals', () => {
    const { VisibilityStatus } = require('@/types/admin/common');
    return {
        ScientificResearchPageModals: (p: any) => (
            <div data-testid="modals" data-add-open={String(p.modalsStateControl.modalState.isAddModalOpen)}>
                <button onClick={() => p.onAdd({ id: 99, status: VisibilityStatus.Published })}>saved-published</button>
                <button onClick={() => p.onEdit({ id: 99, status: VisibilityStatus.Draft })}>saved-draft</button>
                <button onClick={() => p.onDelete({ id: 1 })}>deleted</button>
                <button onClick={() => p.onTranslate({ id: 1 })}>translated</button>
            </div>
        ),
    };
});

const fetchAllMock = ScientificPublicationsApi.fetchAll as jest.Mock;
const reorderMock = ScientificPublicationsApi.reorder as jest.Mock;
const openPdfMock = ScientificPublicationsApi.openPdfInNewTab as jest.Mock;

const alpha = createPublicationDto({ id: 1, title: 'Alpha', priority: 1, status: VisibilityStatus.Published });
const beta = createPublicationDto({ id: 2, title: 'Beta', priority: 2, status: VisibilityStatus.Draft });
const gamma = createPublicationDto({ id: 3, title: 'Gamma', priority: 3, status: VisibilityStatus.Published });

const renderPage = async (items = [beta, alpha, gamma]) => {
    fetchAllMock.mockResolvedValue(items);
    render(<ScientificResearchPageContent />);
    if (items.length) await screen.findByText(items[0].title);
};
const click = (text: string) => fireEvent.click(screen.getByText(text));
const getRenderedIds = () =>
    screen.queryAllByTestId(/^draggable-/).map((el) => el.getAttribute('data-testid')!.replace('draggable-', ''));

describe('ScientificResearchPageContent', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSearchResult = undefined;
        mockToolkit.selectedLanguage = mockUkLanguage;
        mockToolkit.translationStatusFilter = undefined;
        reorderMock.mockResolvedValue(undefined);
        openPdfMock.mockResolvedValue(undefined);
    });

    describe('loading', () => {
        it('requests the list and renders it ordered by priority', async () => {
            await renderPage();

            expect(fetchAllMock).toHaveBeenCalledWith(mockClient, undefined);
            expect(getRenderedIds()).toEqual(['1', '2', '3']);
        });

        it('shows the loading state while the list is being fetched', async () => {
            const deferred = createDeferred<unknown[]>();
            fetchAllMock.mockReturnValue(deferred.promise);
            render(<ScientificResearchPageContent />);

            expect(await screen.findByText('loading')).toBeInTheDocument();

            deferred.resolve([alpha]);
            await screen.findByText('Alpha');
            expect(screen.queryByText('loading')).not.toBeInTheDocument();
        });

        it('shows the empty state when there are no publications', async () => {
            await renderPage([]);

            expect(await screen.findByText(COMMON_TEXT_ADMIN.LIST.NOT_FOUND)).toBeInTheDocument();
        });

        it('shows an error with retry and loads the list after retrying', async () => {
            fetchAllMock.mockRejectedValueOnce(new Error('boom')).mockResolvedValue([alpha]);
            render(<ScientificResearchPageContent />);

            expect(await screen.findByText(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_FETCH)).toBeInTheDocument();
            click(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN);

            expect(await screen.findByText('Alpha')).toBeInTheDocument();
            expect(screen.queryByText(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_FETCH)).not.toBeInTheDocument();
        });
    });

    describe('filtering and search', () => {
        it('filters by status on the client and disables reordering while filtered', async () => {
            await renderPage();
            click('filter-draft');

            expect(getRenderedIds()).toEqual(['2']);
            expect(screen.getByTestId('draggable-2')).toHaveAttribute('data-handle-hidden', 'true');

            click('filter-all');
            expect(getRenderedIds()).toEqual(['1', '2', '3']);
            expect(screen.getByTestId('draggable-1')).toHaveAttribute('data-handle-hidden', 'false');
            expect(fetchAllMock).toHaveBeenCalledTimes(1);
        });

        it('searches loaded titles case-insensitively with offset and limit', async () => {
            await renderPage();
            click('search');

            await waitFor(() => expect(mockSearchResult).toBeDefined());
            expect(mockSearchResult).toEqual({ items: [{ id: 1, title: 'Alpha' }], totalItemsCount: 1 });
        });

        it('shows only the selected search result and restores the list on clear', async () => {
            await renderPage();
            click('select-suggestion');

            expect(getRenderedIds()).toEqual(['2']);

            click('clear-search');
            expect(getRenderedIds()).toEqual(['1', '2', '3']);
        });

        it('keeps the search result draggable', async () => {
            await renderPage();
            click('select-suggestion');

            expect(screen.getByTestId('draggable-2')).toHaveAttribute('data-handle-hidden', 'false');
        });
    });

    describe('drag handle', () => {
        const getHandleFlags = () =>
            screen.getAllByTestId(/^draggable-/).map((el) => el.getAttribute('data-handle-hidden'));

        it('is visible on the full list', async () => {
            await renderPage();

            expect(getHandleFlags()).toEqual(['false', 'false', 'false']);
        });

        it.each([TranslationStatusFilter.Outdated, TranslationStatusFilter.Missing])(
            'is hidden while the translation status filter is %s, because the fetched list is only a subset',
            async (filter) => {
                mockToolkit.translationStatusFilter = filter;
                await renderPage();

                expect(getHandleFlags()).toEqual(['true', 'true', 'true']);
            },
        );

        it('stays visible when the translation status filter is "all"', async () => {
            mockToolkit.translationStatusFilter = TranslationStatusFilter.All;
            await renderPage();

            expect(getHandleFlags()).toEqual(['false', 'false', 'false']);
        });
    });

    describe('retry', () => {
        const showError = () => act(() => mockSetErrorState('Languages failed'));

        it('reloads the languages together with the publications when no language is available', async () => {
            mockToolkit.selectedLanguage = null;
            fetchAllMock.mockResolvedValue([alpha]);
            render(<ScientificResearchPageContent />);
            await waitFor(() => expect(fetchAllMock).toHaveBeenCalledTimes(1));

            showError();
            click(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN);

            expect(mockToolkit.retryFetchLanguages).toHaveBeenCalledTimes(1);
            await waitFor(() => expect(fetchAllMock).toHaveBeenCalledTimes(2));
        });

        it('does not reload the languages when one is already selected', async () => {
            await renderPage();

            showError();
            click(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN);

            expect(mockToolkit.retryFetchLanguages).not.toHaveBeenCalled();
            await waitFor(() => expect(fetchAllMock).toHaveBeenCalledTimes(2));
        });
    });

    describe('reordering', () => {
        it('sends the new order to the backend', async () => {
            await renderPage();
            click('reorder-1');

            expect(getRenderedIds()).toEqual(['3', '2', '1']);
            await waitFor(() => expect(reorderMock).toHaveBeenCalledWith(mockClient, { orderedIds: [3, 2, 1] }));
        });

        it('restores the previous order and shows an error when reordering fails', async () => {
            reorderMock.mockRejectedValue(new Error('boom'));
            await renderPage();
            click('reorder-1');

            expect(await screen.findByText(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_REORDER)).toBeInTheDocument();
            expect(getRenderedIds()).toEqual(['1', '2', '3']);
        });
    });

    describe('modals and callbacks', () => {
        it('opens the add modal from the toolbar', async () => {
            await renderPage();
            expect(screen.getByTestId('modals')).toHaveAttribute('data-add-open', 'false');

            click('add');
            expect(screen.getByTestId('modals')).toHaveAttribute('data-add-open', 'true');
        });

        it.each([
            ['published', 'saved-published', SCIENTIFIC_RESEARCH_TEXT.MESSAGE.PUBLISHED],
            ['draft', 'saved-draft', SCIENTIFIC_RESEARCH_TEXT.MESSAGE.SAVED],
        ])('shows the %s toast and reloads the list after saving', async (_label, button, message) => {
            await renderPage();
            click(button);

            expect(mockAddToast).toHaveBeenCalledWith(message, ToastType.Info);
            await waitFor(() => expect(fetchAllMock).toHaveBeenCalledTimes(2));
        });

        it('removes a deleted publication and shows a toast', async () => {
            await renderPage();
            click('deleted');

            expect(getRenderedIds()).toEqual(['2', '3']);
            expect(mockAddToast).toHaveBeenCalledWith(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.DELETED, ToastType.Info);
        });

        it('shows a toast and reloads the list after a translation is saved', async () => {
            await renderPage();
            click('translated');

            expect(mockAddToast).toHaveBeenCalledWith(
                COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_SAVED_SUCCESS,
                ToastType.Success,
            );
            await waitFor(() => expect(fetchAllMock).toHaveBeenCalledTimes(2));
        });
    });

    describe('pdf preview', () => {
        it('opens the pdf of the clicked publication', async () => {
            await renderPage();
            fireEvent.click(within(screen.getByTestId('draggable-2')).getByText('pdf-2'));

            await waitFor(() => expect(openPdfMock).toHaveBeenCalledWith(mockClient, 2));
        });

        it('shows an error toast when the pdf cannot be opened', async () => {
            openPdfMock.mockRejectedValue(new Error('404'));
            await renderPage();
            click('pdf-1');

            await waitFor(() =>
                expect(mockAddToast).toHaveBeenCalledWith(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.VIEW_ERROR, ToastType.Error),
            );
        });
    });
});
