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

jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({ useAdminClient: () => mockClient }));
jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({ addToast: mockAddToast }),
}));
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
jest.mock('@/components/admin/admin-panel-toolbar/AdminPageToolbar', () => ({
    AdminPanelToolbar: require('@/utils/mock-data/admin/scientific-research-page-mocks').ToolbarMock,
}));
jest.mock('@/components/admin/infinite-scroll-list/InfiniteScrollList', () => ({
    InfiniteScrollList: require('@/utils/mock-data/admin/scientific-research-page-mocks').InfiniteScrollListMock,
}));
jest.mock('@/components/admin/draggable-list-item/DraggableListItem', () => ({
    DraggableListItem: require('@/utils/mock-data/admin/scientific-research-page-mocks').DraggableListItemMock,
}));
jest.mock('../scientific-research-list-item/ScientificResearchListItem', () => ({
    ScientificResearchListItem: require('@/utils/mock-data/admin/scientific-research-page-mocks').ListItemMock,
}));
jest.mock('../scientific-research-page-modals/ScientificResearchPageModals', () => ({
    ScientificResearchPageModals: require('@/utils/mock-data/admin/scientific-research-page-mocks').PageModalsMock,
}));

const fetchAllMock = ScientificPublicationsApi.fetchAll as jest.Mock;
const reorderMock = ScientificPublicationsApi.reorder as jest.Mock;
const openPdfMock = ScientificPublicationsApi.openPdfInNewTab as jest.Mock;

const alpha = createPublicationDto({ id: 1, title: 'Alpha', priority: 1, status: VisibilityStatus.Published });
const beta = createPublicationDto({ id: 2, title: 'Beta', priority: 2, status: VisibilityStatus.Draft });
const gamma = createPublicationDto({ id: 3, title: 'Gamma', priority: 3, status: VisibilityStatus.Published });
const ALL_IDS = [1, 2, 3];

const renderPage = async (items = [beta, alpha, gamma]) => {
    fetchAllMock.mockResolvedValue(items);
    render(<ScientificResearchPageContent />);
    if (items.length) await screen.findByText(items[0].title);
};
const renderPageWithTranslationFilter = async (filter: TranslationStatusFilter) => {
    mockToolkit.translationStatusFilter = filter;
    await renderPage();
};

const click = (text: string) => fireEvent.click(screen.getByText(text));
const clickAll = (...texts: string[]) => texts.forEach(click);
const clickRetry = () => click(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN);
const showErrorBanner = (message = 'Languages failed') => act(() => mockSetErrorState(message));

const getRows = () => screen.queryAllByTestId(/^draggable-/);
const getRenderedIds = () => getRows().map((row) => Number(row.getAttribute('data-testid')!.replace('draggable-', '')));
const getSearchResult = () => JSON.parse(screen.getByTestId('search-result').textContent ?? 'null');

const expectRenderedIds = (ids: number[]) => expect(getRenderedIds()).toEqual(ids);
const expectHandlesHidden = (hidden: boolean) => {
    expect(getRows().length).toBeGreaterThan(0);
    getRows().forEach((row) => expect(row).toHaveAttribute('data-handle-hidden', String(hidden)));
};
const expectFetchedTimes = (times: number) => waitFor(() => expect(fetchAllMock).toHaveBeenCalledTimes(times));
const expectToast = (message: string, type: ToastType) => expect(mockAddToast).toHaveBeenCalledWith(message, type);

describe('ScientificResearchPageContent', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockToolkit.selectedLanguage = mockUkLanguage;
        mockToolkit.translationStatusFilter = undefined;
        reorderMock.mockResolvedValue(undefined);
        openPdfMock.mockResolvedValue(undefined);
    });

    describe('loading', () => {
        it('requests the list and renders it ordered by priority', async () => {
            await renderPage();

            expect(fetchAllMock).toHaveBeenCalledWith(mockClient, undefined);
            expectRenderedIds(ALL_IDS);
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
            clickRetry();

            expect(await screen.findByText('Alpha')).toBeInTheDocument();
            expect(screen.queryByText(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_FETCH)).not.toBeInTheDocument();
        });
    });

    describe('filtering and search', () => {
        it('filters by status on the client and restores the list', async () => {
            await renderPage();

            click('filter-draft');
            expectRenderedIds([2]);

            click('filter-all');
            expectRenderedIds(ALL_IDS);
            expect(fetchAllMock).toHaveBeenCalledTimes(1);
        });

        it('searches loaded titles case-insensitively with offset and limit', async () => {
            await renderPage();
            click('search');

            await waitFor(() => expect(screen.getByTestId('search-result')).not.toBeEmptyDOMElement());
            expect(getSearchResult()).toEqual({ items: [{ id: 1, title: 'Alpha' }], totalItemsCount: 1 });
        });

        it('shows only the selected search result and restores the list on clear', async () => {
            await renderPage();

            click('select-suggestion');
            expectRenderedIds([2]);

            click('clear-search');
            expectRenderedIds(ALL_IDS);
        });
    });

    describe('drag handle', () => {
        it('is visible on the full list', async () => {
            await renderPage();

            expectHandlesHidden(false);
        });

        it.each([
            ['a status filter is active', 'filter-draft'],
            ['a search result is selected', 'select-suggestion'],
        ])('is hidden while %s, because only part of the list is on screen', async (_label, action) => {
            await renderPage();
            click(action);

            expectRenderedIds([2]);
            expectHandlesHidden(true);
        });

        it.each([
            ['Outdated', TranslationStatusFilter.Outdated],
            ['Missing', TranslationStatusFilter.Missing],
        ])(
            'is hidden while the translation status filter is %s, because the fetched list is only a subset',
            async (_label, filter) => {
                await renderPageWithTranslationFilter(filter);

                expectRenderedIds(ALL_IDS);
                expectHandlesHidden(true);
            },
        );

        it('stays visible when the translation status filter is "all"', async () => {
            await renderPageWithTranslationFilter(TranslationStatusFilter.All);

            expectHandlesHidden(false);
        });

        it.each([
            ['the status filter is cleared', ['filter-draft', 'filter-all']],
            ['the search is cleared', ['select-suggestion', 'clear-search']],
        ])('is visible again after %s', async (_label, actions) => {
            await renderPage();
            clickAll(...actions);

            expectRenderedIds(ALL_IDS);
            expectHandlesHidden(false);
        });
    });

    describe('retry', () => {
        it('reloads the languages together with the publications when no language is available', async () => {
            mockToolkit.selectedLanguage = null;
            fetchAllMock.mockResolvedValue([alpha]);
            render(<ScientificResearchPageContent />);
            await expectFetchedTimes(1);

            showErrorBanner();
            clickRetry();

            expect(mockToolkit.retryFetchLanguages).toHaveBeenCalledTimes(1);
            await expectFetchedTimes(2);
        });

        it('does not reload the languages when one is already selected', async () => {
            await renderPage();

            showErrorBanner();
            clickRetry();

            expect(mockToolkit.retryFetchLanguages).not.toHaveBeenCalled();
            await expectFetchedTimes(2);
        });
    });

    describe('reordering', () => {
        it('sends the new order to the backend', async () => {
            await renderPage();
            click('reorder-1');

            expectRenderedIds([3, 2, 1]);
            await waitFor(() => expect(reorderMock).toHaveBeenCalledWith(mockClient, { orderedIds: [3, 2, 1] }));
        });

        it('restores the previous order and shows an error when reordering fails', async () => {
            reorderMock.mockRejectedValue(new Error('boom'));
            await renderPage();
            click('reorder-1');

            expect(await screen.findByText(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_REORDER)).toBeInTheDocument();
            expectRenderedIds(ALL_IDS);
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

            expectToast(message, ToastType.Info);
            await expectFetchedTimes(2);
        });

        it('removes a deleted publication and shows a toast', async () => {
            await renderPage();
            click('deleted');

            expectRenderedIds([2, 3]);
            expectToast(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.DELETED, ToastType.Info);
        });

        it('shows a toast and reloads the list after a translation is saved', async () => {
            await renderPage();
            click('translated');

            expectToast(COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_SAVED_SUCCESS, ToastType.Success);
            await expectFetchedTimes(2);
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

            await waitFor(() => expectToast(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.VIEW_ERROR, ToastType.Error));
        });
    });
});
