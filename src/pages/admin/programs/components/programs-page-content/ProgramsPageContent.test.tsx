import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ProgramsPageContent } from './ProgramsPageContent';
import { HippotherapyProgram, HippotherapyProgramDto, ProgramCategory } from '@/types/admin/programs';
import { VisibilityStatus } from '@/types/admin/common';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { PROGRAMS_TEXT } from '@/const/admin/programs';
import { ProgramsApi, ProgramsCategoriesApi } from '@/services/api/admin/programs/programs-api';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { ProgramsPageModalsProps } from '@/pages/admin/programs/components/programs-page-modals/ProgramsPageModals';
import { InfiniteScrollListProps } from '@/components/admin/infinite-scroll-list/InfiniteScrollList';
import { AdminPanelToolbarProps } from '@/components/admin/admin-panel-toolbar/AdminPageToolbar';

jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({
    useAdminClient: jest.fn(),
}));

jest.mock('@/hooks/admin/use-localization-toolkit/useLocalizationToolkit', () => ({
    useLocalizationToolkit: () => ({
        allLanguages: [
            { id: 1, code: 'uk', name: 'Українська' },
            { id: 2, code: 'en', name: 'Англійська' },
        ],
        selectedLanguage: { id: 1, code: 'uk', name: 'Українська' },
        translationStatusFilter: undefined,
        onLanguageChange: jest.fn(),
        onTranslationStatusFilterChange: jest.fn(),
        translationLanguages: [{ id: 1, code: 'en', name: 'Англійська' }],
    }),
}));

jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({
        addToast: jest.fn(),
        removeToast: jest.fn(),
        toasts: [],
    }),
    ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/services/api/admin/programs/programs-api', () => ({
    ProgramsApi: {
        fetchProgramCategories: jest.fn(),
        fetchPrograms: jest.fn(),
        fetchProgramById: jest.fn(),
        fetchProgramSearchItems: jest.fn(),
    },
    ProgramsCategoriesApi: {
        fetchProgramCategories: jest.fn(),
        deleteProgramCategory: jest.fn(),
    },
}));

jest.mock('@/hooks/admin/use-modals-state/useModalsState', () => ({
    __esModule: true,
    useModalsState: jest.fn(),
}));

jest.mock('@/components/admin/admin-panel-toolbar/AdminPageToolbar', () => ({
    AdminPanelToolbar: ({
        onSearchClear,
        onStatusFilterChange,
        onAddItem,
        AddItemButtonText,
        onSuggestionSelect,
        fetchSearchItems,
    }: AdminPanelToolbarProps<any>) => (
        <div data-testid="programs-toolbar">
            <button
                data-testid="select-program"
                onClick={() => onSuggestionSelect(1, { id: 1, name: 'Alpha', categories: ['Category A'] })}
            >
                Select Program
            </button>
            <button
                data-testid="select-program-string"
                onClick={() => onSuggestionSelect('1', { id: 1, name: 'Alpha', categories: ['Category A'] })}
            >
                Select Program String
            </button>
            <button
                data-testid="trigger-fetch-search-items"
                onClick={() =>
                    fetchSearchItems('abc', {
                        offset: 0,
                        limit: 5,
                        requestOptions: { cancellationSignal: { aborted: false } as any },
                    })
                }
            >
                Trigger Fetch Search Items
            </button>
            <button data-testid="clear-search" onClick={onSearchClear}>
                Clear Search
            </button>
            <button onClick={() => onStatusFilterChange?.(1)}>Filter Published</button>
            <button data-testid="add-item-button" onClick={onAddItem}>
                {AddItemButtonText}
            </button>
        </div>
    ),
}));

jest.mock('@/components/admin/category-bar/CategoryBar', () => ({
    CategoryBar: ({
        categories,
        selectedCategory,
        onCategorySelect,
        onContextMenuOptionSelected,
        renderCategoryExtra,
    }: any) => (
        <div data-testid="category-bar">
            {categories.map((cat: any) => (
                <button
                    key={cat.id}
                    data-testid={`category-${cat.id}`}
                    onClick={() => onCategorySelect(cat)}
                    disabled={selectedCategory?.id === cat.id}
                >
                    {cat.name}
                    {renderCategoryExtra?.(cat)}
                </button>
            ))}
            <button data-testid="ctx-add" onClick={() => onContextMenuOptionSelected?.('add')}>
                Add Category
            </button>
            <button data-testid="ctx-edit" onClick={() => onContextMenuOptionSelected?.('edit')}>
                Edit Category
            </button>
            <button data-testid="ctx-delete" onClick={() => onContextMenuOptionSelected?.('delete')}>
                Delete Category
            </button>
            <button data-testid="ctx-addTranslation" onClick={() => onContextMenuOptionSelected?.('addTranslation')}>
                Add Translation
            </button>
        </div>
    ),
}));

jest.mock('@/components/admin/infinite-scroll-list/InfiniteScrollList', () => ({
    InfiniteScrollList: ({
        items,
        renderItem,
        isLoading,
        hasMore,
        onLoadMore,
        emptyStateMessage,
        listClassName,
    }: InfiniteScrollListProps<HippotherapyProgram>) => (
        <div data-testid="infinite-scroll-list" className={listClassName}>
            {isLoading && <div data-testid="loader">Loading</div>}
            {!isLoading && items.length === 0 && <div data-testid="empty">{emptyStateMessage}</div>}
            {items.map((item) => (
                <div key={item.id} data-testid="program-item">
                    {renderItem(item)}
                </div>
            ))}
            {!isLoading && hasMore && <button data-testid="load-more" onClick={onLoadMore} />}
        </div>
    ),
}));

jest.mock('../program-list-item/ProgramListItem', () => ({
    ProgramListItem: ({ program, handleOnEditProgram, handleOnDeleteProgram, handleOnTranslateProgram }: any) => (
        <div>
            <span>{program.name}</span>
            <button data-testid="translate-program" onClick={() => handleOnTranslateProgram(program)} />
            <button data-testid="edit-program" onClick={() => handleOnEditProgram(program)} />
            <button data-testid="delete-program" onClick={() => handleOnDeleteProgram(program)} />
        </div>
    ),
}));

jest.mock('../programs-page-modals/ProgramsPageModals', () => {
    const { VisibilityStatus } = require('@/types/admin/common');

    return {
        ProgramsPageModals: (props: ProgramsPageModalsProps) => (
            <div data-testid="programs-modals">
                <button
                    data-testid="trigger-add"
                    onClick={() =>
                        props.onAddProgram({
                            id: 999,
                            name: 'New Program',
                            description: 'New Description',
                            meetingsCount: '123',
                            participantsCount: '123',
                            location: 'New Location',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Published,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'new-program',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-translate"
                    onClick={() =>
                        props.onTranslateProgram({
                            id: 10,
                            name: 'To Translate',
                            description: '',
                            meetingsCount: '',
                            participantsCount: '',
                            location: '',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Draft,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'alpha',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-add-draft"
                    onClick={() =>
                        props.onAddProgram({
                            id: 998,
                            name: 'Draft Program',
                            description: 'Draft Description',
                            meetingsCount: '123',
                            participantsCount: '123',
                            location: 'Draft Location',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Draft,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'draft-program',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-edit"
                    onClick={() =>
                        props.onEditProgram({
                            id: 10,
                            name: 'Alpha Edited',
                            description: 'Edited Description',
                            meetingsCount: '1234',
                            participantsCount: '1234',
                            location: 'Edited Location',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Published,
                            sections: [],
                            categories: [{ id: 2, name: 'Category B', programsCount: 1 }],
                            slug: 'alpha-edited',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-edit-in-category-with-images"
                    onClick={() => {
                        const p = {
                            id: 10,
                            name: 'Alpha Edited With Images',
                            description: 'Edited Description',
                            meetingsCount: '1234',
                            participantsCount: '1234',
                            location: 'Edited Location',
                            previewImage: { url: 'http://example.com/p.png', mimeType: 'image/png', id: 1 },
                            backgroundImage: { url: 'http://example.com/b.png', mimeType: 'image/png', id: 2 },
                            status: VisibilityStatus.Published,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'alpha-edited-with-images',
                            localizations: [],
                        } as any;

                        (globalThis as any).__lastEditedProgram = p;
                        props.onEditProgram(p);
                    }}
                />
                <button
                    data-testid="trigger-edit-search"
                    onClick={() =>
                        props.onEditProgram({
                            id: 10,
                            name: 'Alpha Search Edited',
                            description: 'Edited Description',
                            meetingsCount: '1234',
                            participantsCount: '1234',
                            location: 'Edited Location',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Published,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'alpha-search-edited',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-edit-with-images"
                    onClick={() =>
                        props.onEditProgram({
                            id: 10,
                            name: 'Alpha Edited',
                            description: 'Edited Description',
                            meetingsCount: '1234',
                            participantsCount: '1234',
                            location: 'Edited Location',
                            previewImage: { id: 1, url: 'http://example.com/preview.jpg', mimeType: 'image/jpeg' },
                            backgroundImage: { id: 2, url: 'http://example.com/bg.jpg', mimeType: 'image/jpeg' },
                            status: VisibilityStatus.Published,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'alpha-edited',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-edit-unknown"
                    onClick={() =>
                        props.onEditProgram({
                            id: 777,
                            name: 'Unknown Edited',
                            description: 'Edited Description',
                            meetingsCount: '1',
                            participantsCount: '1',
                            location: 'Edited Location',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Published,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'unknown-edited',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-edit-draft"
                    onClick={() =>
                        props.onEditProgram({
                            id: 10,
                            name: 'Alpha Draft',
                            description: 'Draft Description',
                            meetingsCount: '1234',
                            participantsCount: '1234',
                            location: 'Draft Location',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Draft,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'alpha-draft',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-delete"
                    onClick={() =>
                        props.onDeleteProgram({
                            id: 10,
                            name: 'Alpha',
                            description: 'Description',
                            meetingsCount: '12',
                            participantsCount: '12',
                            location: 'DeletedLocation',
                            previewImage: null,
                            backgroundImage: null,
                            status: VisibilityStatus.Published,
                            sections: [],
                            categories: [{ id: 1, name: 'Category A', programsCount: 2 }],
                            slug: 'alpha',
                            localizations: [],
                        })
                    }
                />
                <button
                    data-testid="trigger-add-category"
                    onClick={() => props.onAddCategory({ id: 3, name: 'Category C', programsCount: 0 })}
                />
                <button
                    data-testid="trigger-edit-category-b"
                    onClick={() => props.onEditCategory({ id: 2, name: 'Category B Updated', programsCount: 1 })}
                />
                <button
                    data-testid="trigger-edit-category-a"
                    onClick={() => props.onEditCategory({ id: 1, name: 'Category A Updated', programsCount: 5 })}
                />
                <button data-testid="trigger-delete-category" onClick={() => props.onDeleteCategory(1)} />
            </div>
        ),
    };
});

const mockUseModalsState = require('@/hooks/admin/use-modals-state/useModalsState');
const mockProgramsApi = ProgramsApi as jest.Mocked<typeof ProgramsApi>;
const mockProgramsCategoriesApi = ProgramsCategoriesApi as jest.Mocked<typeof ProgramsCategoriesApi>;

const mockedUseAdminClient = useAdminClient as jest.Mock;

beforeEach(() => {
    mockedUseAdminClient.mockReturnValue({
        client: {
            get: jest.fn(),
            post: jest.fn(),
            put: jest.fn(),
            delete: jest.fn(),
        },
    });
});

const mockCategories: ProgramCategory[] = [
    { id: 1, name: 'Category A', programsCount: 2 },
    { id: 2, name: 'Category B', programsCount: 1 },
];

const mockProgramsDto: HippotherapyProgramDto[] = [
    {
        id: 10,
        name: 'Alpha',
        description: 'Description',
        location: 'So? Uhm yeah',
        participantsCount: 'I must add some test data',
        meetingsCount: 'To do list is not meeting count',
        previewImage: null,
        backgroundImage: null,
        status: VisibilityStatus.Published,
        sections: [],
        categories: [mockCategories[0]],
        slug: 'alpha',
        localizations: [],
    },
    {
        id: 11,
        name: 'Beta',
        description: 'Description',
        location: 'So? Uhm yeah',
        participantsCount: 'I must add some test data',
        meetingsCount: 'To do list is not meeting count',
        previewImage: null,
        backgroundImage: null,
        status: VisibilityStatus.Draft,
        sections: [],
        categories: [mockCategories[0]],
        slug: 'beta',
        localizations: [],
    },
];

describe('ProgramsPageContent', () => {
    let openActions: any;
    let closeActions: any;

    const renderAndWaitForPrograms = async (expectedCount = 2) => {
        render(<ProgramsPageContent />);
        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(expectedCount);
        });
    };

    const renderAndWaitForCategoryBar = async () => {
        render(<ProgramsPageContent />);
        await waitFor(() => {
            expect(screen.getByTestId('category-bar')).toBeInTheDocument();
        });
    };

    const applyPublishedFilterAndExpectFetch = async () => {
        fireEvent.click(screen.getByText('Filter Published'));

        await waitFor(() => {
            expect(mockProgramsApi.fetchPrograms).toHaveBeenCalledWith(
                expect.any(Object),
                1,
                0,
                5,
                undefined,
                VisibilityStatus.Published,
            );
        });
    };

    beforeEach(() => {
        jest.clearAllMocks();

        openActions = {
            openAddItemModal: jest.fn(),
            openEditItemModal: jest.fn(),
            openDeleteItemModal: jest.fn(),
            openTranslateItemModal: jest.fn(),
            openAddCategoryModal: jest.fn(),
            openEditCategoryModal: jest.fn(),
            openDeleteCategoryModal: jest.fn(),
            openTranslateCategoryModal: jest.fn(),
        };

        closeActions = {
            closeAddItemModal: jest.fn(),
            closeEditItemModal: jest.fn(),
            closeDeleteItemModal: jest.fn(),
            closeTranslateItemModal: jest.fn(),
            closeAddCategoryModal: jest.fn(),
            closeEditCategoryModal: jest.fn(),
            closeDeleteCategoryModal: jest.fn(),
        };

        mockUseModalsState.useModalsState.mockReturnValue({
            modalState: {
                isAddModalOpen: false,
                isAddCategoryModalOpen: false,
                isEditCategoryModalOpen: false,
                isDeleteCategoryModalOpen: false,
                isCategoryToTranslate: false,
                itemToEdit: null,
                itemToDelete: null,
                itemToTranslate: null,
            },
            isAnyModalOpened: false,
            openModalActions: openActions,
            closeModalActions: closeActions,
        });

        (globalThis as any).__lastEditedProgram = undefined;

        mockProgramsCategoriesApi.fetchProgramCategories.mockResolvedValue(mockCategories);
        mockProgramsApi.fetchPrograms.mockResolvedValue({
            items: mockProgramsDto,
            totalItemsCount: mockProgramsDto.length,
        });
        mockProgramsApi.fetchProgramById.mockResolvedValue(mockProgramsDto[0]);
        mockProgramsApi.fetchProgramSearchItems.mockResolvedValue({ items: [], totalItemsCount: 0 });
    });

    it('renders main sections and program items', async () => {
        render(<ProgramsPageContent />);

        expect(screen.getByTestId('programs-toolbar')).toBeInTheDocument();
        expect(screen.getByTestId('category-bar')).toBeInTheDocument();
        expect(screen.getByTestId('infinite-scroll-list')).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });
    });

    it('shows empty state when no programs', async () => {
        mockProgramsApi.fetchPrograms.mockResolvedValue({
            items: [],
            totalItemsCount: 0,
        });

        render(<ProgramsPageContent />);

        await waitFor(() => {
            expect(screen.getByTestId('empty')).toBeInTheDocument();
            expect(screen.getByText(COMMON_TEXT_ADMIN.LIST.NOT_FOUND)).toBeInTheDocument();
        });
    });

    it('displays categories fetch error and retries', async () => {
        mockProgramsCategoriesApi.fetchProgramCategories.mockRejectedValue(new Error('Categories fetch failed'));

        render(<ProgramsPageContent />);

        await waitFor(() => {
            expect(screen.getByText(COMMON_TEXT_ADMIN.CATEGORIES.MESSAGE.FAIL_TO_FETCH_CATEGORIES)).toBeInTheDocument();
            expect(screen.getByText(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN)).toBeInTheDocument();
        });

        mockProgramsCategoriesApi.fetchProgramCategories.mockResolvedValue(mockCategories);

        fireEvent.click(screen.getByText(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN));

        await waitFor(() => {
            expect(mockProgramsCategoriesApi.fetchProgramCategories).toHaveBeenCalledTimes(2);
        });
    });

    it('switches to search view on program select (number or string) and clears on request', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('select-program'));

        await waitFor(() => {
            expect(mockProgramsApi.fetchProgramById).toHaveBeenCalledTimes(1);
            expect(mockProgramsApi.fetchProgramById).toHaveBeenNthCalledWith(1, 1, expect.any(Object));
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
            expect(screen.getByText('Alpha')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('clear-search'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });

        fireEvent.click(screen.getByTestId('select-program-string'));

        await waitFor(() => {
            expect(mockProgramsApi.fetchProgramById).toHaveBeenCalledTimes(2);
            expect(mockProgramsApi.fetchProgramById).toHaveBeenNthCalledWith(2, 1, expect.any(Object));
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
        });

        fireEvent.click(screen.getByTestId('clear-search'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });
    });

    it('resets search state on status filter change', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('select-program'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
        });

        await applyPublishedFilterAndExpectFetch();
    });

    it('opens category modals from context menu', async () => {
        await renderAndWaitForCategoryBar();

        fireEvent.click(screen.getByTestId('ctx-add'));
        expect(openActions.openAddCategoryModal).toHaveBeenCalled();

        fireEvent.click(screen.getByTestId('ctx-edit'));
        expect(openActions.openEditCategoryModal).toHaveBeenCalled();

        fireEvent.click(screen.getByTestId('ctx-delete'));
        expect(openActions.openDeleteCategoryModal).toHaveBeenCalled();

        fireEvent.click(screen.getByTestId('ctx-addTranslation'));
        expect(openActions.openTranslateCategoryModal).toHaveBeenCalled();
    });

    it('shows loader when data is loading', async () => {
        mockProgramsCategoriesApi.fetchProgramCategories.mockImplementation(
            () => new Promise((resolve) => setTimeout(() => resolve(mockCategories), 100)),
        );

        render(<ProgramsPageContent />);

        expect(screen.getByTestId('loader')).toBeInTheDocument();

        await waitFor(
            () => {
                expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
            },
            { timeout: 200 },
        );
    });

    it('handles empty categories: still renders bar and empty state for programs', async () => {
        mockProgramsCategoriesApi.fetchProgramCategories.mockResolvedValue([]);
        mockProgramsApi.fetchPrograms.mockResolvedValue({
            items: [],
            totalItemsCount: 0,
        });

        render(<ProgramsPageContent />);

        await waitFor(() => {
            expect(screen.getByTestId('category-bar')).toBeInTheDocument();
            expect(screen.getByTestId('empty')).toBeInTheDocument();
        });
    });

    it('displays programs fetch error and retries', async () => {
        mockProgramsApi.fetchPrograms.mockRejectedValue(new Error('Programs fetch failed'));

        render(<ProgramsPageContent />);

        await waitFor(() => {
            expect(screen.getByText(PROGRAMS_TEXT.MESSAGE.FAIL_TO_FETCH_PROGRAMS)).toBeInTheDocument();
            expect(screen.getByText(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN)).toBeInTheDocument();
        });

        mockProgramsApi.fetchPrograms.mockResolvedValue({
            items: mockProgramsDto,
            totalItemsCount: mockProgramsDto.length,
        });

        fireEvent.click(screen.getByText(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });
    });

    it('handles no selected category in getFilteredPrograms', async () => {
        mockProgramsCategoriesApi.fetchProgramCategories.mockResolvedValue([]);

        render(<ProgramsPageContent />);

        await waitFor(() => {
            expect(screen.getByTestId('empty')).toBeInTheDocument();
        });
    });

    it('handles search mode: clear search and retry on error', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('select-program'));
        fireEvent.click(screen.getByTestId('clear-search'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });

        mockProgramsApi.fetchProgramById.mockRejectedValue(new Error('Search failed'));
        fireEvent.click(screen.getByTestId('select-program'));

        await waitFor(() => {
            expect(screen.getByText(PROGRAMS_TEXT.MESSAGE.FAIL_TO_FETCH_PROGRAM)).toBeInTheDocument();
        });

        mockProgramsApi.fetchProgramById.mockResolvedValue(mockProgramsDto[0]);
        fireEvent.click(screen.getByText(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
        });
    });

    it('handles category selection change', async () => {
        await renderAndWaitForCategoryBar();

        await waitFor(() => {
            expect(screen.getByTestId('category-1')).toBeDisabled();
            expect(screen.getByTestId('category-2')).not.toBeDisabled();
        });

        fireEvent.click(screen.getByTestId('category-2'));

        await waitFor(() => {
            expect(screen.getByTestId('category-1')).not.toBeDisabled();
            expect(screen.getByTestId('category-2')).toBeDisabled();
            expect(mockProgramsApi.fetchPrograms).toHaveBeenCalledTimes(2);
        });
    });

    it('calls fetchProgramSearchItems through toolbar and forwards cancellation signal', async () => {
        render(<ProgramsPageContent />);

        fireEvent.click(screen.getByTestId('trigger-fetch-search-items'));

        await waitFor(() => {
            const call = mockProgramsApi.fetchProgramSearchItems.mock.calls[0];
            expect(call[1]).toBe('abc');
            expect(call[2]).toBe(0);
            expect(call[3]).toBe(5);
            expect(call[4]).toEqual(expect.objectContaining({ aborted: false }));
        });
    });

    it('adds draft program when no status filter and it matches selected category', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('trigger-add-draft'));

        await waitFor(() => {
            expect(screen.getByText('Draft Program')).toBeInTheDocument();
            expect(screen.getAllByTestId('program-item')).toHaveLength(3);
        });
    });

    it('does not add program when status filter mismatches', async () => {
        await renderAndWaitForPrograms();

        await applyPublishedFilterAndExpectFetch();

        fireEvent.click(screen.getByTestId('trigger-add-draft'));

        await waitFor(() => {
            expect(screen.queryByText('Draft Program')).not.toBeInTheDocument();
        });
    });

    it('keeps edited program in list when it matches selected category and adds cache buster to image urls', async () => {
        const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(123456);

        try {
            render(<ProgramsPageContent />);

            await waitFor(() => {
                expect(screen.getByText('Alpha')).toBeInTheDocument();
            });

            fireEvent.click(screen.getByTestId('trigger-edit-in-category-with-images'));

            await waitFor(() => {
                expect(screen.getByText('Alpha Edited With Images')).toBeInTheDocument();
            });

            const edited = (globalThis as any).__lastEditedProgram;
            expect(edited.previewImage.url).toBe('http://example.com/p.png?cb=123456');
            expect(edited.backgroundImage.url).toBe('http://example.com/b.png?cb=123456');
        } finally {
            nowSpy.mockRestore();
        }
    });

    it('opens translate flow and updates list when translation succeeds', async () => {
        await renderAndWaitForPrograms();

        // click translate button on first item
        fireEvent.click(screen.getAllByTestId('translate-program')[0]);
        // modal mock triggers translation via button
        fireEvent.click(screen.getByTestId('trigger-translate'));

        await waitFor(() => {
            expect(screen.getByText('To Translate')).toBeInTheDocument();
        });
    });

    it('ignores edit when original program is not found in local lists', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('trigger-edit-unknown'));

        await waitFor(() => {
            expect(screen.queryByText('Unknown Edited')).not.toBeInTheDocument();
            expect(screen.getByText('Alpha')).toBeInTheDocument();
            expect(screen.getByText('Beta')).toBeInTheDocument();
        });
    });

    it('updates searched program on edit in search view', async () => {
        render(<ProgramsPageContent />);

        fireEvent.click(screen.getByTestId('select-program'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
            expect(screen.getByText('Alpha')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('trigger-edit-search'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
            expect(screen.getByText('Alpha Search Edited')).toBeInTheDocument();
        });
    });

    it('deletes program from search view and exits search mode', async () => {
        mockProgramsApi.fetchPrograms
            .mockResolvedValueOnce({ items: mockProgramsDto, totalItemsCount: mockProgramsDto.length })
            .mockResolvedValueOnce({ items: [mockProgramsDto[1]], totalItemsCount: 1 });

        render(<ProgramsPageContent />);

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });

        fireEvent.click(screen.getByTestId('select-program'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
            expect(screen.getByText('Alpha')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('trigger-delete'));

        await waitFor(() => {
            expect(screen.getByText('Beta')).toBeInTheDocument();
        });
    });

    it('selects next category when deleting selected category', async () => {
        await renderAndWaitForCategoryBar();

        await waitFor(() => {
            expect(screen.getByTestId('category-1')).toBeDisabled();
        });

        fireEvent.click(screen.getByTestId('trigger-add-category'));

        await waitFor(() => {
            expect(screen.getByTestId('category-3')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('trigger-edit-category-b'));

        await waitFor(() => {
            expect(screen.getByText('Category B Updated')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('trigger-delete-category'));

        await waitFor(() => {
            expect(screen.queryByTestId('category-1')).not.toBeInTheDocument();
            expect(screen.getByTestId('category-2')).toBeDisabled();
        });
    });

    it('handles program operations in search view', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('select-program'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
        });

        fireEvent.click(screen.getByTestId('trigger-edit'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
        });

        fireEvent.click(screen.getByTestId('trigger-delete'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });

        fireEvent.click(screen.getByTestId('select-program'));
        fireEvent.click(screen.getByTestId('category-2'));

        await waitFor(() => {
            expect(mockProgramsApi.fetchPrograms).toHaveBeenCalledWith(
                expect.any(Object),
                2,
                0,
                5,
                undefined,
                undefined,
            );
        });
    });

    it('handles program filtering and category changes', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('trigger-edit'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(1);
        });

        await applyPublishedFilterAndExpectFetch();
    });

    it('renders programs in a grid list', async () => {
        await renderAndWaitForPrograms();

        expect(screen.getByTestId('infinite-scroll-list')).toHaveClass('programs-page-grid');
    });

    it('requests enough programs to fill two grid columns', async () => {
        const clientHeightSpy = jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(900);

        try {
            render(<ProgramsPageContent />);

            await waitFor(() => {
                expect(mockProgramsApi.fetchPrograms).toHaveBeenCalledWith(
                    expect.any(Object),
                    expect.any(Number),
                    0,
                    8,
                    undefined,
                    undefined,
                );
            });
        } finally {
            clientHeightSpy.mockRestore();
        }
    });

    it('calls modal handlers for add, edit, and delete actions', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('add-item-button'));
        expect(openActions.openAddItemModal).toHaveBeenCalled();

        fireEvent.click(screen.getAllByTestId('edit-program')[0]);
        expect(openActions.openEditItemModal).toHaveBeenCalledWith(expect.objectContaining({ id: 10 }));

        fireEvent.click(screen.getAllByTestId('delete-program')[0]);
        expect(openActions.openDeleteItemModal).toHaveBeenCalledWith(expect.objectContaining({ id: 10 }));

        act(() => {
            global.dispatchEvent(new Event('resize'));
        });

        await waitFor(() => {
            expect(screen.getByTestId('programs-page-content')).toBeInTheDocument();
        });
    });

    it('clears error when category selection changes', async () => {
        mockProgramsApi.fetchPrograms.mockRejectedValueOnce(new Error('Error'));

        render(<ProgramsPageContent />);

        await waitFor(() => {
            expect(screen.getByText(PROGRAMS_TEXT.MESSAGE.FAIL_TO_FETCH_PROGRAMS)).toBeInTheDocument();
        });

        mockProgramsApi.fetchPrograms.mockResolvedValueOnce({
            items: mockProgramsDto,
            totalItemsCount: 2,
        });

        fireEvent.click(screen.getByTestId('category-2'));

        await waitFor(() => {
            expect(screen.queryByText(PROGRAMS_TEXT.MESSAGE.FAIL_TO_FETCH_PROGRAMS)).not.toBeInTheDocument();
        });
    });

    it('updates categories count on add and delete', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('trigger-add'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(3);
        });

        fireEvent.click(screen.getByTestId('trigger-delete'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });
    });

    it('handles special edit scenarios: Draft status and image cache busting', async () => {
        await renderAndWaitForPrograms();

        fireEvent.click(screen.getByTestId('trigger-edit-draft'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });

        fireEvent.click(screen.getByTestId('trigger-edit-with-images'));

        await waitFor(() => {
            expect(screen.getAllByTestId('program-item')).toHaveLength(2);
        });
    });

    it('adds and edits categories', async () => {
        await renderAndWaitForCategoryBar();

        await waitFor(() => {
            expect(screen.getByTestId('category-1')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('trigger-add-category'));

        await waitFor(() => {
            expect(screen.getByTestId('category-3')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('trigger-edit-category-a'));

        await waitFor(() => {
            expect(screen.getByText('Category A Updated')).toBeInTheDocument();
        });
    });

    it('switches category tab to the one assigned to selected search result', async () => {
        await renderAndWaitForCategoryBar();

        await waitFor(() => {
            expect(screen.getByTestId('category-1')).toBeDisabled();
            expect(screen.getByTestId('category-2')).not.toBeDisabled();
        });

        fireEvent.click(screen.getByTestId('category-2'));
        await waitFor(() => expect(screen.getByTestId('category-2')).toBeDisabled());

        fireEvent.click(screen.getByTestId('select-program'));

        await waitFor(() => {
            expect(screen.getByTestId('category-1')).toBeDisabled();
            expect(screen.getByTestId('category-2')).not.toBeDisabled();
        });
    });

    it('renders localization statuses indicator for category tabs via renderCategoryExtra', async () => {
        await renderAndWaitForCategoryBar();

        await waitFor(() => {
            const statuses = screen.getAllByTestId('localization-statuses');
            expect(statuses.length).toBeGreaterThan(0);
        });
    });
});
