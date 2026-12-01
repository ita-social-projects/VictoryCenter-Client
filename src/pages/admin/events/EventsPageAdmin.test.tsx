import React, { act } from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventsPageAdmin } from './EventsPageAdmin';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { EventCategoriesApi } from '@/services/api/admin/events/event-categories-api';
import { EventsApi } from '@/services/api/admin/events/events-api';
import { EventsIntroSectionLocalizationsApi } from '@/services/api/admin/events/events-intro-section-localizations/events-intro-section-localizations-api';
import { EventCategoryDto } from '@/types/admin/event-category';
import { ToastType } from '@/types/admin/toast';
import { EventItemDto, EventsIntroSectionDto } from '@/types/admin/events';
import { VisibilityStatus } from '@/types/admin/common';
import { TranslationStatusFilter } from '@/types/common/language';
import { EVENTS_TEXT, EVENT_ITEMS_TEXT, EVENT_NOTIFICATION_TIMERS } from '@/const/admin/events';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';

const mockedEventsApi = EventsApi as jest.Mocked<typeof EventsApi>;
const mockedIntroLocalizationsApi = EventsIntroSectionLocalizationsApi as jest.Mocked<
    typeof EventsIntroSectionLocalizationsApi
>;

jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({
    useAdminClient: jest.fn(),
}));

jest.mock('@/hooks/admin/use-localization-toolkit/useLocalizationToolkit', () => ({
    useLocalizationToolkit: () => {
        const ReactActual = require('react') as {
            useState: <T>(initialState: T) => [T, (nextState: T) => void];
        };
        const [translationStatusFilter, setTranslationStatusFilter] = ReactActual.useState<number | undefined>(
            undefined,
        );

        return {
            allLanguages: [{ id: 1, code: 'uk', name: 'Українська' }],
            translationLanguages: [{ id: 2, code: 'en', name: 'English' }],
            selectedLanguage: { code: 'en', id: 2 },
            translationStatusFilter,
            onLanguageChange: jest.fn(),
            onTranslationStatusFilterChange: setTranslationStatusFilter,
        };
    },
}));

jest.mock('@/services/api/admin/events/events-api', () => ({
    EventsApi: {
        getEventsIntroSection: jest.fn(),
        updateEventsIntroSection: jest.fn(),
        fetchEventSearchItems: jest.fn(),
        fetchEvents: jest.fn(),
        toggleEventsTitleVisibility: jest.fn(),
        toggleEventsDescriptionVisibility: jest.fn(),
        toggleEventsSectionVisibility: jest.fn(),
        reorder: jest.fn(),
        deleteEvent: jest.fn(),
    },
}));

jest.mock('@/services/api/admin/events/event-categories-api', () => ({
    EventCategoriesApi: {
        getAll: jest.fn(),
    },
}));

jest.mock(
    '@/services/api/admin/events/events-intro-section-localizations/events-intro-section-localizations-api',
    () => ({
        EventsIntroSectionLocalizationsApi: {
            create: jest.fn(),
            update: jest.fn(),
        },
    }),
);

jest.mock('@/components/admin/admin-panel-toolbar/AdminPageToolbar', () => ({
    AdminPanelToolbar: ({
        placeholder,
        AddItemButtonText,
        onAddItem,
        onSearchClear,
        onSuggestionSelect,
        onStatusFilterChange,
        onTranslationStatusFilterChange,
        statusFilter,
        fetchSearchItems,
    }: any) => (
        <div data-testid="events-toolbar">
            <span>{placeholder}</span>

            <button type="button" data-testid="toolbar-add-item" onClick={onAddItem}>
                {AddItemButtonText}
            </button>

            <button type="button" onClick={onSearchClear}>
                Clear Search
            </button>

            <button
                type="button"
                onClick={() =>
                    onSuggestionSelect?.(1, { id: 1, title: 'Test event', categories: [{ id: 1, name: 'Category' }] })
                }
            >
                Select Suggestion
            </button>

            <button
                type="button"
                data-testid="select-suggestion-category-2"
                onClick={() =>
                    onSuggestionSelect?.(2, {
                        id: 2,
                        title: 'Other category event',
                        categories: [{ id: 2, name: 'Category 2' }],
                    })
                }
            >
                Select Suggestion From Category 2
            </button>

            <button type="button" data-testid="enable-status-filter" onClick={() => onStatusFilterChange?.(1)}>
                Enable status filter
            </button>

            <button type="button" data-testid="clear-status-filter" onClick={() => onStatusFilterChange?.(undefined)}>
                Clear status filter
            </button>

            <button
                type="button"
                data-testid="enable-translation-filter"
                onClick={() => onTranslationStatusFilterChange?.(2)}
            >
                Enable translation filter
            </button>

            <button type="button" onClick={() => fetchSearchItems?.('query', { offset: 0, limit: 10 })}>
                Fetch Search
            </button>

            {statusFilter !== undefined && <span data-testid="active-status-filter">{String(statusFilter)}</span>}
        </div>
    ),
}));

jest.mock('@/components/admin/localization-statuses/LocalizationStatuses', () => ({
    LocalizationStatuses: ({
        languages,
        localizedEntity,
    }: {
        languages: { id: number; code: string }[];
        localizedEntity: EventCategoryDto & { localizations?: unknown[] };
    }) => (
        <span
            data-testid="localization-statuses-mock"
            data-languages={languages?.map((lang) => lang.code).join(',')}
            data-entity-id={localizedEntity?.id}
            data-localizations={JSON.stringify(localizedEntity?.localizations ?? [])}
        />
    ),
}));

const mockOpenAddCategoryModal = jest.fn();
const mockOpenEditCategoryModal = jest.fn();
const mockOpenDeleteCategoryModal = jest.fn();
const mockOpenAddItemModal = jest.fn();
const mockCloseTranslateCategoryModal = jest.fn();

jest.mock('@/hooks/admin/use-modals-state/useModalsState', () => ({
    useModalsState: () => ({
        openModalActions: {
            openAddCategoryModal: mockOpenAddCategoryModal,
            openEditCategoryModal: mockOpenEditCategoryModal,
            openDeleteCategoryModal: mockOpenDeleteCategoryModal,
            openAddItemModal: mockOpenAddItemModal,
        },
        closeModalActions: {
            closeTranslateCategoryModal: mockCloseTranslateCategoryModal,
        },
    }),
}));

jest.mock('@/components/admin/category-bar/CategoryBar', () => ({
    CategoryBar: ({
        categories,
        contextMenuOptions,
        onContextMenuOptionSelected,
        onCategorySelect,
        getCategoryDisplayName,
        renderCategoryExtra,
    }: any) => (
        <div data-testid="category-bar">
            {categories.map((category: EventCategoryDto) => (
                <button
                    key={category.id}
                    type="button"
                    data-testid={`category-${category.id}`}
                    onClick={() => onCategorySelect && onCategorySelect(category)}
                >
                    {getCategoryDisplayName ? getCategoryDisplayName(category) : category.name}
                    {renderCategoryExtra && renderCategoryExtra(category)}
                </button>
            ))}

            {contextMenuOptions.map((option: any) => (
                <button key={option.id} type="button" onClick={() => onContextMenuOptionSelected(option.id)}>
                    {option.name}
                </button>
            ))}

            <button onClick={() => onContextMenuOptionSelected('unknown')}>Unknown Option</button>
        </div>
    ),
}));

const mockOnAddCategory = jest.fn();
const mockOnUpdateCategory = jest.fn();
const mockOnDeleteCategory = jest.fn();
const mockOnTranslateEvent = jest.fn();
const mockOnTranslateCategory = jest.fn();
const mockOnEventSaveSuccess = jest.fn();

jest.mock('./event-page-modals/EventsPageModals', () => ({
    EventsPageModals: ({
        onEventSaveSuccess,
        onAddCategory,
        onUpdateCategory,
        onDeleteCategory,
        onTranslateCategory,
        onTranslateEvent,
    }: {
        onEventSaveSuccess?: (data: {
            event: EventItemDto;
            categoryId: number | null;
            isFirstPublication: boolean;
            shouldMoveDraftToTop: boolean;
        }) => void;
        onAddCategory: (category: EventCategoryDto) => void;
        onUpdateCategory: (category: EventCategoryDto) => void;
        onDeleteCategory: (categoryId: number) => void;
        onTranslateCategory: (category: EventCategoryDto) => void;
        onTranslateEvent?: (event: EventItemDto) => void;
    }) => {
        mockOnEventSaveSuccess.mockImplementation(onEventSaveSuccess);
        mockOnAddCategory.mockImplementation(onAddCategory);
        mockOnUpdateCategory.mockImplementation(onUpdateCategory);
        mockOnDeleteCategory.mockImplementation(onDeleteCategory);
        mockOnTranslateCategory.mockImplementation(onTranslateCategory);
        if (onTranslateEvent) mockOnTranslateEvent.mockImplementation(onTranslateEvent);

        return <div data-testid="events-page-modals" />;
    },
}));

jest.mock('./editable-header-section/EditableHeaderSection', () => {
    const mockReact = require('react');
    const { EVENTS_TEXT } = require('@/const/admin/events');

    return {
        EditableHeaderSection: ({
            sectionId,
            mode,
            onEnterEditMode,
            onDraftChange,
            onCancelEdit,
            onPublish,
            initialPublishedHtml,
            isPublishDisabled,
            disabled,
            onTranslate,
            isHidden: _isHidden,
            onToggleVisibility,
            isToggleVisibilityDisabled,
            headerExtra,
        }: {
            sectionId: string;
            mode: 'edit' | 'view';
            onEnterEditMode: () => void;
            onDraftChange: (value: string) => void;
            onCancelEdit: () => void;
            onPublish: (value: string) => void;
            initialPublishedHtml: string;
            isPublishDisabled?: boolean;
            disabled?: boolean;
            onTranslate?: () => void;
            isHidden?: boolean;
            onToggleVisibility?: () => void;
            isToggleVisibilityDisabled?: boolean;
            headerExtra?: React.ReactNode;
        }) => {
            const [isCancelConfirmationOpen, setIsCancelConfirmationOpen] = mockReact.useState(false);

            return (
                <section data-testid={`${sectionId}-section`}>
                    <span>{mode}</span>
                    {headerExtra}
                    <span data-testid={`${sectionId}-html`}>{initialPublishedHtml}</span>

                    <button
                        type="button"
                        onClick={onEnterEditMode}
                        aria-label={`Редагувати ${sectionId}`}
                        disabled={disabled}
                    >
                        Edit section
                    </button>

                    <button
                        type="button"
                        onClick={onTranslate}
                        aria-label={`Перекласти ${sectionId}`}
                        disabled={disabled}
                    >
                        Translate section
                    </button>

                    <button
                        type="button"
                        onClick={onToggleVisibility}
                        aria-label={`${_isHidden ? EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.SHOW_SECTION : EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.HIDE_SECTION}: ${sectionId === EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID ? EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.TITLE : EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.TITLE}`}
                        disabled={disabled || isToggleVisibilityDisabled}
                    >
                        Toggle visibility
                    </button>

                    {mode === 'edit' && (
                        <>
                            <input
                                aria-label={`Змінити ${sectionId}`}
                                onChange={(event) => onDraftChange(`<p>${event.target.value}</p>`)}
                            />
                            <button
                                type="button"
                                onClick={() => setIsCancelConfirmationOpen(true)}
                                aria-label={`Скасувати редагування ${sectionId}`}
                            >
                                Draft
                            </button>
                        </>
                    )}

                    <button
                        type="button"
                        onClick={() => onPublish('<p>Updated content</p>')}
                        aria-label={`Опублікувати ${sectionId}`}
                        disabled={isPublishDisabled}
                    >
                        Publish section
                    </button>

                    <button
                        type="button"
                        onClick={() => onPublish('<p>short</p>')}
                        aria-label={`Опублікувати невалідне ${sectionId}`}
                    >
                        Publish invalid section
                    </button>

                    {isCancelConfirmationOpen && (
                        <div data-testid={`${sectionId}-cancel-confirmation-modal`}>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsCancelConfirmationOpen(false);
                                    onCancelEdit();
                                }}
                                aria-label={`Підтвердити скасування ${sectionId}`}
                            >
                                Confirm Cancel
                            </button>
                        </div>
                    )}
                </section>
            );
        },
    };
});

const mockedUseAdminClient = useAdminClient as jest.Mock;
const mockedEventCategoriesApi = EventCategoriesApi as jest.Mocked<typeof EventCategoriesApi>;

jest.mock('@/components/admin/infinite-scroll-list/InfiniteScrollList', () => ({
    InfiniteScrollList: ({
        items,
        onLoadMore,
        hasMore,
        isLoading,
        emptyStateMessage,
        emptyStateAction,
        renderItem,
    }: {
        items: EventItemDto[];
        onLoadMore: () => void;
        hasMore: boolean;
        isLoading: boolean;
        emptyStateMessage: string;
        emptyStateAction: React.ReactNode;
        renderItem: (item: EventItemDto) => React.ReactNode;
    }) => (
        <div data-testid="infinite-scroll-list">
            {items.length === 0 ? (
                <>
                    <div>{emptyStateMessage}</div>
                    {emptyStateAction}
                </>
            ) : (
                items.map((item) => (
                    <div key={item.id} data-testid={`event-item-${item.id}`}>
                        {renderItem(item)}
                    </div>
                ))
            )}

            <button type="button" data-testid="load-more-events" onClick={onLoadMore} disabled={!hasMore || isLoading}>
                Load more
            </button>
        </div>
    ),
}));

jest.mock('./event-item-component/EventItemComponent', () => ({
    EventItemComponent: ({ item, onDelete }: { item: EventItemDto; onDelete: (itemId: number) => void }) => (
        <div data-testid={`rendered-event-${item.id}`}>
            <span>{item.title}</span>
            <span>{item.description}</span>
            <button type="button" onClick={() => onDelete(item.id)}>
                Delete event {item.id}
            </button>
        </div>
    ),
}));

jest.mock('@/components/admin/confirmation-modal/ConfirmationModal', () => ({
    ConfirmationModal: ({
        isOpen,
        title,
        onConfirm,
        onCancel,
        isButtonsDisabled,
        confirmText,
        cancelText,
    }: {
        isOpen: boolean;
        title: string;
        onConfirm: () => void;
        onCancel: () => void;
        isButtonsDisabled?: boolean;
        confirmText: string;
        cancelText: string;
    }) =>
        isOpen ? (
            <div role="dialog">
                <span>{title}</span>

                <button type="button" onClick={onCancel} disabled={isButtonsDisabled}>
                    {cancelText}
                </button>

                <button type="button" onClick={onConfirm} disabled={isButtonsDisabled}>
                    {confirmText}
                </button>
            </div>
        ) : null,
}));

const mockAddToast = jest.fn();

jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({
        toasts: [],
        addToast: mockAddToast,
    }),
}));

jest.mock('@/components/admin/draggable-list-item/DraggableListItem', () => ({
    DraggableListItem: ({
        entity,
        renderEntityComponent,
        onEntitiesReordered,
        entities,
    }: {
        entity: EventItemDto;
        renderEntityComponent: (item: EventItemDto) => React.ReactNode;
        onEntitiesReordered?: (items: EventItemDto[]) => void;
        entities?: EventItemDto[];
    }) => (
        <div data-testid={`draggable-event-${entity.id}`}>
            {renderEntityComponent(entity)}
            <button
                type="button"
                data-testid={`reorder-btn-${entity.id}`}
                onClick={() => {
                    const newOrder = entities ? [...entities].reverse() : [];
                    onEntitiesReordered?.(newOrder);
                }}
            >
                Reorder
            </button>
        </div>
    ),
}));

class ResizeObserverMock {
    observe = jest.fn();
    unobserve = jest.fn();
    disconnect = jest.fn();
}

Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    configurable: true,
    value: ResizeObserverMock,
});

Object.defineProperty(global, 'ResizeObserver', {
    writable: true,
    configurable: true,
    value: ResizeObserverMock,
});

const renderEventsPage = async () => {
    render(<EventsPageAdmin />);

    await waitFor(() => {
        expect(mockedEventCategoriesApi.getAll).toHaveBeenCalled();
        expect(mockedEventsApi.getEventsIntroSection).toHaveBeenCalled();
    });

    expect(await screen.findByTestId('events-page-content')).toBeInTheDocument();
};

const getToolbarAddButton = () => screen.getByTestId('toolbar-add-item');

const queryEmptyStateAddButton = () =>
    within(screen.getByTestId('infinite-scroll-list')).queryByRole('button', {
        name: EVENTS_TEXT.BUTTON.ADD_MATERIAL,
    });

const getEmptyStateAddButton = () => {
    const button = queryEmptyStateAddButton();
    if (!button) throw new Error('Empty state add button is not rendered');
    return button;
};

describe('EventsPageAdmin', () => {
    const categories: EventCategoryDto[] = [
        {
            id: 1,
            name: 'Category 1',
            relatedEventNewsCount: 0,
            localizations: [
                {
                    entityId: 1,
                    language: { id: 2, code: 'en' } as any,
                    name: 'Localized Cat 1',
                    translationStatus: 1,
                },
            ],
        },
        {
            id: 2,
            name: 'Category 2',
            relatedEventNewsCount: 0,
            localizations: [],
        },
    ];

    const eventItems: EventItemDto[] = [
        {
            id: 101,
            title: 'First event',
            description: 'First event description',
            publishedAt: '2024-01-15T00:00:00.000Z',
            status: 1,
        } as EventItemDto,
        {
            id: 102,
            title: 'Second event',
            description: 'Second event description',
            publishedAt: '2024-02-15T00:00:00.000Z',
            status: 0,
        } as EventItemDto,
    ];

    beforeEach(() => {
        jest.clearAllMocks();

        mockedUseAdminClient.mockReturnValue({});

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: [],
            totalItemsCount: 0,
        });

        mockedEventsApi.getEventsIntroSection.mockResolvedValue({
            id: 1,
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Loaded description</p>',
            isEventsBlockTitleHidden: false,
            isPageDescriptionHidden: false,
            isEventsSectionHidden: false,
            localizations: [],
        });

        mockedEventsApi.updateEventsIntroSection.mockResolvedValue({
            id: 1,
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Loaded description</p>',
            isEventsBlockTitleHidden: false,
            isPageDescriptionHidden: false,
            isEventsSectionHidden: false,
            localizations: [],
        });

        mockedEventsApi.deleteEvent.mockReset();
        mockedIntroLocalizationsApi.create.mockReset();
        mockedIntroLocalizationsApi.update.mockReset();

        mockAddToast.mockClear();
        mockOpenAddCategoryModal.mockClear();
        mockOpenEditCategoryModal.mockClear();
        mockOpenDeleteCategoryModal.mockClear();
        mockOpenAddItemModal.mockClear();
        mockCloseTranslateCategoryModal.mockClear();

        mockOnAddCategory.mockClear();
        mockOnUpdateCategory.mockClear();
        mockOnDeleteCategory.mockClear();
        mockOnTranslateCategory.mockClear();
        mockOnEventSaveSuccess.mockClear();
    });

    it('refreshes the event list and shows the three-second order reminder after first publication', async () => {
        await renderEventsPage();
        const savedEvent = { ...eventItems[0], status: 1 };

        await act(async () => {
            await mockOnEventSaveSuccess({
                event: savedEvent,
                categoryId: categories[0].id,
                isFirstPublication: true,
                shouldMoveDraftToTop: false,
            });
        });

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenCalledTimes(2);
        });
        expect(mockAddToast).toHaveBeenCalledWith(
            EVENTS_TEXT.MESSAGE.DONT_FORGET_TO_ORDER,
            ToastType.Info,
            EVENT_NOTIFICATION_TIMERS.SYNC_SUCCESS_MS,
        );
        expect(mockedEventsApi.reorder).not.toHaveBeenCalled();
    });

    it('does not show the order reminder when an already published event is updated', async () => {
        await renderEventsPage();

        await act(async () => {
            await mockOnEventSaveSuccess({
                event: { ...eventItems[0], status: 1 },
                categoryId: categories[0].id,
                isFirstPublication: false,
                shouldMoveDraftToTop: false,
            });
        });

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenCalledTimes(2);
        });
        expect(mockAddToast).not.toHaveBeenCalled();
        expect(mockedEventsApi.reorder).not.toHaveBeenCalled();
    });

    it('moves a saved draft to the first position of the active category', async () => {
        const savedDraft = { ...eventItems[0], id: 103, status: 0 };
        const reorderedItems = [eventItems[0], eventItems[1], savedDraft];
        mockedEventsApi.fetchEvents
            .mockResolvedValueOnce({ items: eventItems, totalItemsCount: eventItems.length })
            .mockResolvedValueOnce({ items: reorderedItems, totalItemsCount: reorderedItems.length })
            .mockResolvedValueOnce({ items: [savedDraft, ...eventItems], totalItemsCount: reorderedItems.length });
        mockedEventsApi.reorder.mockResolvedValueOnce(undefined);

        await renderEventsPage();

        await act(async () => {
            await mockOnEventSaveSuccess({
                event: savedDraft,
                categoryId: categories[0].id,
                isFirstPublication: false,
                shouldMoveDraftToTop: true,
            });
        });

        expect(mockedEventsApi.reorder).toHaveBeenCalledWith({}, categories[0].id, [103, 101, 102]);
        expect(mockedEventsApi.fetchEvents).toHaveBeenLastCalledWith({}, categories[0].id, 0, 5, undefined, undefined);
    });

    it('shows reorder error feedback without repeating a successful draft save', async () => {
        const savedDraft = { ...eventItems[0], id: 103, status: 0 };
        mockedEventsApi.fetchEvents
            .mockResolvedValueOnce({ items: eventItems, totalItemsCount: eventItems.length })
            .mockResolvedValueOnce({ items: [eventItems[0], savedDraft], totalItemsCount: 2 })
            .mockResolvedValueOnce({ items: [eventItems[0], savedDraft], totalItemsCount: 2 });
        mockedEventsApi.reorder.mockRejectedValueOnce(new Error('Reorder failed'));

        await renderEventsPage();

        await act(async () => {
            await mockOnEventSaveSuccess({
                event: savedDraft,
                categoryId: categories[0].id,
                isFirstPublication: false,
                shouldMoveDraftToTop: true,
            });
        });

        expect(mockedEventsApi.reorder).toHaveBeenCalledTimes(1);
        expect(mockAddToast).toHaveBeenCalledWith(
            EVENT_ITEMS_TEXT.MESSAGE.FAILED_TO_REORDER_ITEMS,
            ToastType.Error,
            EVENT_NOTIFICATION_TIMERS.SYNC_ERROR_MS,
        );
    });

    it('passes languages and localizedEntity props to LocalizationStatuses for each category', async () => {
        await renderEventsPage();

        const statusMocks = await screen.findAllByTestId('localization-statuses-mock');
        const categoryStatusMocks = statusMocks.slice(-categories.length);

        expect(categoryStatusMocks).toHaveLength(categories.length);
        expect(categoryStatusMocks[0]).toHaveAttribute('data-languages', 'en');
        expect(categoryStatusMocks[0]).toHaveAttribute('data-entity-id', String(categories[0].id));
        expect(categoryStatusMocks[1]).toHaveAttribute('data-languages', 'en');
        expect(categoryStatusMocks[1]).toHaveAttribute('data-entity-id', String(categories[1].id));
    });

    it('passes languages and the intro section as localizedEntity to LocalizationStatuses for each editable block', async () => {
        await renderEventsPage();

        const descriptionSection = await screen.findByTestId(
            `${EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID}-section`,
        );
        const titleSection = screen.getByTestId(`${EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID}-section`);

        const descriptionStatusMock = await within(descriptionSection).findByTestId('localization-statuses-mock');
        const titleStatusMock = await within(titleSection).findByTestId('localization-statuses-mock');

        expect(descriptionStatusMock).toHaveAttribute('data-languages', 'en');
        expect(descriptionStatusMock).toHaveAttribute('data-entity-id', '1');
        expect(titleStatusMock).toHaveAttribute('data-languages', 'en');
        expect(titleStatusMock).toHaveAttribute('data-entity-id', '1');
    });

    it('updates intro localization statuses without refetching the intro section after translation is saved', async () => {
        const user = userEvent.setup();
        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        mockedIntroLocalizationsApi.create.mockResolvedValueOnce({
            entityId: 1,
            pageDescription: 'English description',
            eventsBlockTitle: '',
            localizationInfoDto: { id: 2, code: 'en' },
            translationStatus: 1,
        } as never);

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Перекласти ${descriptionId}` }));
        await user.type(
            screen.getByRole('textbox', { name: new RegExp(EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.TITLE) }),
            'English description',
        );
        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE_TRANSLATION }));

        const descriptionSection = screen.getByTestId(`${descriptionId}-section`);
        const statusMock = within(descriptionSection).getByTestId('localization-statuses-mock');

        expect(JSON.parse(statusMock.getAttribute('data-localizations') ?? '[]')).toEqual([
            expect.objectContaining({
                language: { id: 2, code: 'en' },
                pageDescription: 'English description',
            }),
        ]);
        expect(mockedEventsApi.getEventsIntroSection).toHaveBeenCalledTimes(1);
    });

    it('refreshes translation status indicators for both blocks after publishing a section', async () => {
        const user = userEvent.setup();
        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;
        const outdatedLocalizations = [
            {
                entityId: 1,
                language: { id: 2, code: 'en' },
                translationStatus: 2,
                eventsBlockTitle: '<p>Title</p>',
                pageDescription: '<p>Description</p>',
            },
        ];

        mockedEventsApi.updateEventsIntroSection.mockResolvedValueOnce({
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Updated content</p>',
            isEventsBlockTitleHidden: false,
            isPageDescriptionHidden: false,
            isEventsSectionHidden: false,
            id: 1,
            localizations: outdatedLocalizations,
        });

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Редагувати ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: `Опублікувати ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            const descriptionSection = screen.getByTestId(`${descriptionId}-section`);
            const descriptionStatusMock = within(descriptionSection).getByTestId('localization-statuses-mock');
            expect(descriptionStatusMock).toHaveAttribute('data-localizations', JSON.stringify(outdatedLocalizations));
        });

        const titleSection = screen.getByTestId(`${titleId}-section`);
        const titleStatusMock = within(titleSection).getByTestId('localization-statuses-mock');
        expect(titleStatusMock).toHaveAttribute('data-localizations', JSON.stringify(outdatedLocalizations));
    });

    it('renders the toolbar with the events placeholder and add-item text', async () => {
        await renderEventsPage();

        expect(await screen.findByTestId('events-toolbar')).toBeInTheDocument();
        expect(screen.getByText(EVENTS_TEXT.PLACEHOLDER.SEARCH_EVENTS)).toBeInTheDocument();
        expect(getToolbarAddButton()).toHaveTextContent(EVENTS_TEXT.BUTTON.ADD_MATERIAL);
    });

    it('keeps both content sections in edit mode independently', async () => {
        const user = userEvent.setup();

        await renderEventsPage();

        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;

        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('view');
        expect(screen.getByTestId(`${titleId}-section`)).toHaveTextContent('view');

        await user.click(screen.getByRole('button', { name: `Редагувати ${descriptionId}` }));

        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('edit');
        expect(screen.getByTestId(`${titleId}-section`)).toHaveTextContent('view');

        await user.click(screen.getByRole('button', { name: `Редагувати ${titleId}` }));

        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('edit');
        expect(screen.getByTestId(`${titleId}-section`)).toHaveTextContent('edit');
    });

    it('loads intro content and passes each API value to its matching section', async () => {
        render(<EventsPageAdmin />);

        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;

        await waitFor(() => {
            expect(mockedEventsApi.getEventsIntroSection).toHaveBeenCalled();
        });

        expect(await screen.findByTestId(`${descriptionId}-html`)).toHaveTextContent('<p>Loaded description</p>');
        expect(screen.getByTestId(`${titleId}-html`)).toHaveTextContent('<p>Loaded title</p>');
    });

    it.each([
        [EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID, EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.TITLE],
        [
            EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID,
            EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.TITLE,
        ],
    ])('opens the matching translation modal for %s', async (sectionId, fieldLabel) => {
        const user = userEvent.setup();

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Перекласти ${sectionId}` }));

        expect(screen.getByRole('textbox', { name: new RegExp(fieldLabel) })).toBeInTheDocument();
    });

    it('drafts content and cancels edit mode successfully', async () => {
        const user = userEvent.setup();
        render(<EventsPageAdmin />);
        await waitFor(() => expect(mockedEventsApi.getEventsIntroSection).toHaveBeenCalled());

        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;

        await user.click(await screen.findByRole('button', { name: `Редагувати ${descriptionId}` }));
        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('edit');

        await user.type(screen.getByRole('textbox', { name: `Змінити ${descriptionId}` }), 'Draft text');
        await user.click(screen.getByRole('button', { name: `Скасувати редагування ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: `Підтвердити скасування ${descriptionId}` }));

        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('view');
    });

    it('disables intro section editing until the published content is loaded', async () => {
        type IntroSection = EventsIntroSectionDto;

        let resolveIntroSection!: (section: IntroSection) => void;

        const introSectionPromise = new Promise<IntroSection>((resolve) => {
            resolveIntroSection = resolve;
        });

        mockedEventsApi.getEventsIntroSection.mockReturnValueOnce(introSectionPromise);

        render(<EventsPageAdmin />);

        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;

        const editButton = await screen.findByRole('button', {
            name: `Редагувати ${descriptionId}`,
        });

        expect(editButton).toBeDisabled();

        await waitFor(() => {
            resolveIntroSection({
                id: 1,
                eventsBlockTitle: '<p>Loaded title</p>',
                pageDescription: '<p>Loaded description</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            });
        });

        await introSectionPromise;

        await waitFor(() => {
            expect(editButton).toBeEnabled();
        });
    });

    it.each([
        [EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID],
        [EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID],
    ])('does not call the API for an invalid %s draft', async (sectionId) => {
        const user = userEvent.setup();

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Опублікувати невалідне ${sectionId}` }));

        expect(mockedEventsApi.updateEventsIntroSection).not.toHaveBeenCalled();
        expect(mockAddToast).toHaveBeenCalledWith(
            COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.getMinError(10),
            ToastType.Error,
            EVENT_NOTIFICATION_TIMERS.SYNC_ERROR_MS,
        );
    });
    it.each([
        [
            EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID,
            'pageDescription',
            {
                id: 1,
                pageDescription: '<p>Updated content</p>',
                eventsBlockTitle: '<p>Loaded title</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            },
        ],
        [
            EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID,
            'eventsBlockTitle',
            {
                id: 1,
                pageDescription: '<p>Loaded description</p>',
                eventsBlockTitle: '<p>Updated content</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            },
        ],
    ])('publishes a valid %s draft with the existing field and payload', async (sectionId, field, payload) => {
        const user = userEvent.setup();

        mockedEventsApi.updateEventsIntroSection.mockResolvedValueOnce(payload);

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Редагувати ${sectionId}` }));

        expect(screen.getByTestId(`${sectionId}-section`)).toHaveTextContent('edit');

        await user.click(screen.getByRole('button', { name: `Опублікувати ${sectionId}` }));

        expect(screen.getByText('Опублікувати зміни?')).toBeInTheDocument();
        expect(mockedEventsApi.updateEventsIntroSection).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(mockedEventsApi.updateEventsIntroSection).toHaveBeenCalledWith({}, field, payload);
        });

        expect(screen.getByTestId(`${sectionId}-section`)).toHaveTextContent('view');
        expect(screen.getByTestId(`${sectionId}-html`)).toHaveTextContent(
            payload[field as 'pageDescription' | 'eventsBlockTitle'],
        );
        expect(mockAddToast).toHaveBeenCalledWith(
            COMMON_TEXT_ADMIN.MESSAGE.UPDATES_SUCCESSFULLY_PUBLISHED,
            ToastType.Success,
            EVENT_NOTIFICATION_TIMERS.SYNC_SUCCESS_MS,
        );
    });

    it('preserves another section draft and edit mode after publishing the current section', async () => {
        const user = userEvent.setup();
        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;

        mockedEventsApi.updateEventsIntroSection
            .mockResolvedValueOnce({
                id: 1,
                pageDescription: '<p>Updated content</p>',
                eventsBlockTitle: '<p>Loaded title</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            })
            .mockResolvedValueOnce({
                id: 1,
                pageDescription: '<p>Updated content</p>',
                eventsBlockTitle: '<p>Updated content</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            });

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Редагувати ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: `Редагувати ${titleId}` }));
        await user.type(screen.getByRole('textbox', { name: `Змінити ${titleId}` }), 'Чернетка заголовка');
        await user.click(screen.getByRole('button', { name: `Опублікувати ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(mockedEventsApi.updateEventsIntroSection).toHaveBeenCalledWith({}, 'pageDescription', {
                id: 1,
                pageDescription: '<p>Updated content</p>',
                eventsBlockTitle: '<p>Чернетка заголовка</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            });
        });

        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('view');
        expect(screen.getByTestId(`${titleId}-section`)).toHaveTextContent('edit');

        await user.click(screen.getByRole('button', { name: `Опублікувати ${titleId}` }));
        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(mockedEventsApi.updateEventsIntroSection).toHaveBeenLastCalledWith(
                {},
                'eventsBlockTitle',
                expect.objectContaining({
                    pageDescription: '<p>Updated content</p>',
                    eventsBlockTitle: '<p>Updated content</p>',
                    isEventsBlockTitleHidden: false,
                    isPageDescriptionHidden: false,
                    isEventsSectionHidden: false,
                }),
            );
        });
    });

    it('cancels one section without changing another section edit mode', async () => {
        const user = userEvent.setup();
        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Редагувати ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: `Редагувати ${titleId}` }));
        await user.click(screen.getByRole('button', { name: `Скасувати редагування ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: `Підтвердити скасування ${descriptionId}` }));

        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('view');
        expect(screen.getByTestId(`${titleId}-section`)).toHaveTextContent('edit');
    });

    it('closes the publish confirmation without calling the API when publishing is declined', async () => {
        const user = userEvent.setup();
        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Редагувати ${descriptionId}` }));
        await user.type(screen.getByRole('textbox', { name: `Змінити ${descriptionId}` }), 'Оновлений текст');
        await user.click(screen.getByRole('button', { name: `Опублікувати ${descriptionId}` }));

        expect(screen.getByText(COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.NO }));

        expect(screen.queryByText(COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES)).not.toBeInTheDocument();
        expect(mockedEventsApi.updateEventsIntroSection).not.toHaveBeenCalled();
        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('edit');
    });
    it('keeps another intro section available for publishing while a publish request is pending', async () => {
        type IntroSection = EventsIntroSectionDto;

        const user = userEvent.setup();

        let resolvePublish!: (section: IntroSection) => void;

        const publishPromise = new Promise<IntroSection>((resolve) => {
            resolvePublish = resolve;
        });

        mockedEventsApi.updateEventsIntroSection.mockReturnValueOnce(publishPromise);

        render(<EventsPageAdmin />);

        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;

        expect(
            await screen.findByRole('button', {
                name: `Опублікувати ${descriptionId}`,
            }),
        ).toBeEnabled();

        await user.click(
            screen.getByRole('button', {
                name: `Опублікувати ${descriptionId}`,
            }),
        );

        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        expect(mockedEventsApi.updateEventsIntroSection).toHaveBeenCalledTimes(1);

        expect(
            screen.getByRole('button', {
                name: `Опублікувати ${descriptionId}`,
            }),
        ).toBeDisabled();

        expect(
            screen.getByRole('button', {
                name: `Опублікувати ${titleId}`,
            }),
        ).toBeEnabled();

        await waitFor(() => {
            resolvePublish({
                id: 1,
                eventsBlockTitle: '<p>Loaded title</p>',
                pageDescription: '<p>Updated content</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            });
        });

        await publishPromise;

        expect(
            await screen.findByRole('button', {
                name: `Опублікувати ${descriptionId}`,
            }),
        ).toBeEnabled();

        expect(
            screen.getByRole('button', {
                name: `Опублікувати ${titleId}`,
            }),
        ).toBeEnabled();
    });

    it('preserves both section updates when they are published concurrently', async () => {
        type IntroSection = EventsIntroSectionDto;

        const user = userEvent.setup();
        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;

        let resolveDescriptionPublish!: (section: IntroSection) => void;
        let resolveTitlePublish!: (section: IntroSection) => void;

        const descriptionPublishPromise = new Promise<IntroSection>((resolve) => {
            resolveDescriptionPublish = resolve;
        });
        const titlePublishPromise = new Promise<IntroSection>((resolve) => {
            resolveTitlePublish = resolve;
        });

        mockedEventsApi.updateEventsIntroSection
            .mockReturnValueOnce(descriptionPublishPromise)
            .mockReturnValueOnce(titlePublishPromise);

        await renderEventsPage();
        await user.click(screen.getByRole('button', { name: `Редагувати ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: `Редагувати ${titleId}` }));

        await user.click(screen.getByRole('button', { name: `Опублікувати ${descriptionId}` }));
        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));
        await user.click(screen.getByRole('button', { name: `Опублікувати ${titleId}` }));
        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        expect(mockedEventsApi.updateEventsIntroSection).toHaveBeenCalledTimes(2);

        await act(async () => {
            resolveTitlePublish({
                id: 1,
                eventsBlockTitle: '<p>Updated title</p>',
                pageDescription: '<p>Loaded description</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            });
            await titlePublishPromise;
        });
        await act(async () => {
            resolveDescriptionPublish({
                id: 1,
                eventsBlockTitle: '<p>Loaded title</p>',
                pageDescription: '<p>Updated description</p>',
                isEventsBlockTitleHidden: false,
                isPageDescriptionHidden: false,
                isEventsSectionHidden: false,
                localizations: [],
            });
            await descriptionPublishPromise;
        });

        expect(screen.getByTestId(`${descriptionId}-section`)).toHaveTextContent('view');
        expect(screen.getByTestId(`${titleId}-section`)).toHaveTextContent('view');
        expect(screen.getByTestId(`${descriptionId}-html`)).toHaveTextContent('<p>Updated description</p>');
        expect(screen.getByTestId(`${titleId}-html`)).toHaveTextContent('<p>Updated title</p>');
    });

    it('executes toolbar inline callbacks without errors', async () => {
        const user = userEvent.setup();
        render(<EventsPageAdmin />);

        await user.click(await screen.findByText('Clear Search'));
        await user.click(screen.getByText('Select Suggestion'));
        await user.click(screen.getByTestId('enable-status-filter'));
        await user.click(screen.getByText('Fetch Search'));

        expect(mockedEventsApi.fetchEventSearchItems).toHaveBeenCalledWith(
            expect.anything(),
            'query',
            0,
            10,
            undefined,
        );
    });

    it('calls toggleEventsDescriptionVisibility when toggling visibility for page description', async () => {
        const user = userEvent.setup();
        const baseIntroSection = {
            id: 1,
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Loaded description</p>',
            isEventsBlockTitleHidden: false,
            isPageDescriptionHidden: false,
            isEventsSectionHidden: false,
            localizations: [],
        };
        const mockResponse = { ...baseIntroSection, isPageDescriptionHidden: true };

        mockedEventsApi.toggleEventsDescriptionVisibility.mockResolvedValueOnce(mockResponse);

        await renderEventsPage();

        await user.click(
            screen.getByRole('button', {
                name: `${EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.HIDE_SECTION}: ${EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.TITLE}`,
            }),
        );

        await waitFor(() => {
            expect(mockedEventsApi.toggleEventsDescriptionVisibility).toHaveBeenCalledWith({});
        });
    });

    it('calls toggleEventsTitleVisibility when toggling visibility for events block title', async () => {
        const user = userEvent.setup();
        const baseIntroSection = {
            id: 1,
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Loaded description</p>',
            isEventsBlockTitleHidden: false,
            isPageDescriptionHidden: false,
            isEventsSectionHidden: false,
            localizations: [],
        };
        const mockResponse = { ...baseIntroSection, isEventsBlockTitleHidden: true };

        mockedEventsApi.toggleEventsTitleVisibility.mockResolvedValueOnce(mockResponse);

        await renderEventsPage();

        await user.click(
            screen.getByRole('button', {
                name: `${EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.HIDE_SECTION}: ${EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.TITLE}`,
            }),
        );

        await waitFor(() => {
            expect(mockedEventsApi.toggleEventsTitleVisibility).toHaveBeenCalledWith({});
        });
    });

    it('disables visibility toggle buttons and prevents concurrent toggle requests while a toggle is in progress', async () => {
        const user = userEvent.setup();
        const baseIntroSection = {
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Loaded description</p>',
            isEventsBlockTitleHidden: false,
            isPageDescriptionHidden: false,
            isEventsSectionHidden: false,
            id: 1,
            localizations: [],
        };
        const mockResponse = { ...baseIntroSection, isPageDescriptionHidden: true };

        let resolveToggle: (val: any) => void = () => {};
        const togglePromise = new Promise((resolve) => {
            resolveToggle = resolve;
        });
        mockedEventsApi.toggleEventsDescriptionVisibility.mockImplementationOnce(() => togglePromise as any);

        await renderEventsPage();

        const descToggleButton = screen.getByRole('button', {
            name: `${EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.HIDE_SECTION}: ${EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.TITLE}`,
        });
        const titleToggleButton = screen.getByRole('button', {
            name: `${EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.HIDE_SECTION}: ${EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.TITLE}`,
        });

        expect(descToggleButton).toBeEnabled();
        expect(titleToggleButton).toBeEnabled();

        await user.click(descToggleButton);

        expect(mockedEventsApi.toggleEventsDescriptionVisibility).toHaveBeenCalledTimes(1);
        expect(descToggleButton).toBeDisabled();
        expect(titleToggleButton).toBeDisabled();

        await user.click(descToggleButton);
        expect(mockedEventsApi.toggleEventsDescriptionVisibility).toHaveBeenCalledTimes(1);

        await user.click(titleToggleButton);
        expect(mockedEventsApi.toggleEventsTitleVisibility).not.toHaveBeenCalled();

        act(() => {
            resolveToggle(mockResponse);
        });

        await waitFor(() => {
            expect(descToggleButton).toBeEnabled();
            expect(titleToggleButton).toBeEnabled();
        });
    });

    it('renders with eye-closed icons when sections are initially hidden', async () => {
        mockedEventsApi.getEventsIntroSection.mockResolvedValueOnce({
            id: 1,
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Loaded description</p>',
            isEventsBlockTitleHidden: true,
            isPageDescriptionHidden: true,
            isEventsSectionHidden: false,
            localizations: [],
        });

        await renderEventsPage();

        expect(
            screen.getByRole('button', {
                name: `${EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.SHOW_SECTION}: ${EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.TITLE}`,
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', {
                name: `${EVENTS_TEXT.PAGE_CONTENT.ARIA_LABEL.SHOW_SECTION}: ${EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.TITLE}`,
            }),
        ).toBeInTheDocument();
    });

    it.each([
        [EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID, '<p>Loaded description</p>'],
        [EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID, '<p>Loaded title</p>'],
    ])('restores published content after confirming cancellation for %s', async (sectionId, publishedContent) => {
        const user = userEvent.setup();

        await renderEventsPage();

        await user.click(screen.getByRole('button', { name: `Редагувати ${sectionId}` }));
        await user.type(screen.getByRole('textbox', { name: `Змінити ${sectionId}` }), 'Оновлений текст');
        await user.click(screen.getByRole('button', { name: `Скасувати редагування ${sectionId}` }));

        expect(screen.getByTestId(`${sectionId}-cancel-confirmation-modal`)).toBeInTheDocument();
        expect(screen.getByTestId(`${sectionId}-section`)).toHaveTextContent('edit');
        expect(mockedEventsApi.updateEventsIntroSection).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: `Підтвердити скасування ${sectionId}` }));

        expect(screen.getByTestId(`${sectionId}-section`)).toHaveTextContent('view');
        expect(screen.getByTestId(`${sectionId}-html`)).toHaveTextContent(publishedContent);
        expect(mockedEventsApi.updateEventsIntroSection).not.toHaveBeenCalled();
    });

    it('does not render an error message when there is no error', async () => {
        const { container } = render(<EventsPageAdmin />);

        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();
        expect(container.querySelector('.error-message')).not.toBeInTheDocument();
    });

    it('renders an error message when categories fetch fails', async () => {
        const errorMessage = COMMON_TEXT_ADMIN.CATEGORIES.MESSAGE.FAIL_TO_FETCH_CATEGORIES;

        mockedEventCategoriesApi.getAll.mockRejectedValueOnce(new Error(errorMessage));

        render(<EventsPageAdmin />);

        expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    });

    it('keeps category and intro-section errors independent', async () => {
        mockedEventCategoriesApi.getAll.mockRejectedValueOnce(new Error('Categories failed'));
        mockedEventsApi.getEventsIntroSection.mockRejectedValueOnce(new Error('Intro section failed'));

        render(<EventsPageAdmin />);

        expect(
            await screen.findByText(COMMON_TEXT_ADMIN.CATEGORIES.MESSAGE.FAIL_TO_FETCH_CATEGORIES),
        ).toBeInTheDocument();
        expect(await screen.findByText(COMMON_TEXT_ADMIN.MESSAGE.FAIL_TO_FETCH_DATA)).toBeInTheDocument();
    });

    it('disables intro section editing when intro content fetch fails', async () => {
        mockedEventsApi.getEventsIntroSection.mockRejectedValueOnce(new Error('Failed to fetch intro content'));

        render(<EventsPageAdmin />);

        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;
        const titleId = EVENTS_TEXT.PAGE_CONTENT.SECTION.EVENTS_BLOCK_TITLE.ID;

        expect(
            await screen.findByRole('button', {
                name: `Редагувати ${descriptionId}`,
            }),
        ).toBeDisabled();

        expect(
            screen.getByRole('button', {
                name: `Редагувати ${titleId}`,
            }),
        ).toBeDisabled();

        expect(mockAddToast).not.toHaveBeenCalled();
        expect(await screen.findByText(COMMON_TEXT_ADMIN.MESSAGE.FAIL_TO_FETCH_DATA)).toBeInTheDocument();
    });

    it('allows another publish attempt after a publish failure', async () => {
        const user = userEvent.setup();

        mockedEventsApi.updateEventsIntroSection.mockRejectedValueOnce(new Error('Failed to publish intro content'));

        render(<EventsPageAdmin />);

        const descriptionId = EVENTS_TEXT.PAGE_CONTENT.SECTION.PAGE_DESCRIPTION.ID;

        expect(
            await screen.findByRole('button', {
                name: `Опублікувати ${descriptionId}`,
            }),
        ).toBeEnabled();

        await user.click(
            screen.getByRole('button', {
                name: `Опублікувати ${descriptionId}`,
            }),
        );

        await user.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(mockedEventsApi.updateEventsIntroSection).toHaveBeenCalledTimes(1);
        });

        expect(
            await screen.findByRole('button', {
                name: `Опублікувати ${descriptionId}`,
            }),
        ).toBeEnabled();

        expect(mockAddToast).toHaveBeenCalledWith(
            COMMON_TEXT_ADMIN.MESSAGE.FAIL_TO_PUBLISH_CHANGES,
            ToastType.Error,
            EVENT_NOTIFICATION_TIMERS.SYNC_ERROR_MS,
        );
    });

    it('renders add category context menu option', async () => {
        await renderEventsPage();

        expect(await screen.findByText(COMMON_TEXT_ADMIN.CATEGORIES.BUTTON.ADD_CATEGORY)).toBeInTheDocument();
    });

    it('renders edit category context menu option', async () => {
        await renderEventsPage();

        expect(await screen.findByText(COMMON_TEXT_ADMIN.CATEGORIES.BUTTON.EDIT_CATEGORY)).toBeInTheDocument();
    });

    it('opens add category modal when add option is selected', async () => {
        const user = userEvent.setup();

        await renderEventsPage();

        await user.click(await screen.findByText(COMMON_TEXT_ADMIN.CATEGORIES.BUTTON.ADD_CATEGORY));

        expect(mockOpenAddCategoryModal).toHaveBeenCalledTimes(1);
    });

    it('opens edit category modal when edit option is selected', async () => {
        const user = userEvent.setup();

        await renderEventsPage();

        await user.click(await screen.findByText(COMMON_TEXT_ADMIN.CATEGORIES.BUTTON.EDIT_CATEGORY));

        expect(mockOpenEditCategoryModal).toHaveBeenCalledTimes(1);
    });

    it('does nothing when an unknown context menu option is selected', async () => {
        const user = userEvent.setup();
        render(<EventsPageAdmin />);

        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();
        await user.click(screen.getByText('Unknown Option'));

        expect(mockOpenAddCategoryModal).not.toHaveBeenCalled();
        expect(mockOpenEditCategoryModal).not.toHaveBeenCalled();
        expect(mockOpenDeleteCategoryModal).not.toHaveBeenCalled();
    });

    it('opens add event modal when add event button is clicked', async () => {
        const user = userEvent.setup();

        await renderEventsPage();

        await user.click(getToolbarAddButton());

        expect(mockOpenAddItemModal).toHaveBeenCalledTimes(1);
    });

    it('adds a new category to the categories list', async () => {
        render(<EventsPageAdmin />);

        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();
        expect(screen.getByText('Category 2')).toBeInTheDocument();

        const newCategory: EventCategoryDto = {
            id: 3,
            name: 'Category 3',
            relatedEventNewsCount: 0,
            localizations: [],
        };

        act(() => {
            mockOnAddCategory(newCategory);
        });

        await waitFor(() => {
            expect(screen.getByText('Category 3')).toBeInTheDocument();
        });
    });

    it('updates an existing category in the categories list', async () => {
        render(<EventsPageAdmin />);

        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();
        expect(screen.getByText('Category 2')).toBeInTheDocument();

        const updatedCategory: EventCategoryDto = {
            id: 1,
            name: 'Updated Category',
            relatedEventNewsCount: 0,
            localizations: [],
        };

        act(() => {
            mockOnUpdateCategory(updatedCategory);
        });

        await waitFor(() => {
            expect(screen.getByText('Updated Category')).toBeInTheDocument();
            expect(screen.queryByText('Category 1')).not.toBeInTheDocument();
            expect(screen.getByText('Category 2')).toBeInTheDocument();
        });
    });

    it('updates a non-selected category without changing the selected category state', async () => {
        render(<EventsPageAdmin />);
        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();

        const updatedCategory2: EventCategoryDto = {
            id: 2,
            name: 'Updated Category 2',
            relatedEventNewsCount: 0,
            localizations: [],
        };

        act(() => {
            mockOnUpdateCategory(updatedCategory2);
        });

        expect(await screen.findByText('Updated Category 2')).toBeInTheDocument();
        expect(screen.getByText('Localized Cat 1')).toBeInTheDocument();
    });

    it('deletes an existing category from the categories list', async () => {
        render(<EventsPageAdmin />);

        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();
        expect(screen.getByText('Category 2')).toBeInTheDocument();

        act(() => {
            mockOnDeleteCategory(1);
        });

        await waitFor(() => {
            expect(screen.queryByText('Category 1')).not.toBeInTheDocument();
        });

        expect(screen.getByText('Category 2')).toBeInTheDocument();
    });

    it('updates a category translation and displays a success toast', async () => {
        render(<EventsPageAdmin />);

        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();

        const translatedCategory: EventCategoryDto = {
            id: 1,
            name: 'Translated Category Name',
            relatedEventNewsCount: 0,
            localizations: [],
        };

        act(() => {
            mockOnTranslateCategory(translatedCategory);
        });

        await waitFor(() => {
            expect(screen.getByText('Translated Category Name')).toBeInTheDocument();
        });

        expect(mockCloseTranslateCategoryModal).toHaveBeenCalled();
        expect(mockAddToast).toHaveBeenCalledWith(
            COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_SAVED_SUCCESS,
            ToastType.Success,
        );
    });

    it('fetches and renders event items for the selected category', async () => {
        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: eventItems,
            totalItemsCount: eventItems.length,
        });

        render(<EventsPageAdmin />);

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenCalledWith({}, categories[0].id, 0, 5, undefined, undefined);
        });

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();
        expect(screen.getByText('First event')).toBeInTheDocument();
        expect(screen.getByText('First event description')).toBeInTheDocument();

        expect(screen.getByTestId('rendered-event-102')).toBeInTheDocument();
        expect(screen.getByText('Second event')).toBeInTheDocument();
    });

    it('renders the empty state with add material button when no status filter is selected', async () => {
        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: [],
            totalItemsCount: 0,
        });

        render(<EventsPageAdmin />);

        expect(await screen.findByText(EVENT_ITEMS_TEXT.NO_RECORDS)).toBeInTheDocument();
        expect(getEmptyStateAddButton()).toBeInTheDocument();
    });

    it('renders filtered empty state without add material button', async () => {
        const user = userEvent.setup();

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: [],
            totalItemsCount: 0,
        });

        render(<EventsPageAdmin />);

        expect(await screen.findByText(EVENT_ITEMS_TEXT.NO_RECORDS)).toBeInTheDocument();
        expect(getEmptyStateAddButton()).toBeInTheDocument();

        await user.click(screen.getByTestId('enable-status-filter'));

        expect(await screen.findByText(COMMON_TEXT_ADMIN.LIST.NOT_FOUND)).toBeInTheDocument();
        expect(queryEmptyStateAddButton()).not.toBeInTheDocument();

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenLastCalledWith({}, categories[0].id, 0, 5, undefined, 1);
        });
    });

    it('applies the translation filter to the active category and keeps it when switching categories', async () => {
        const user = userEvent.setup();

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: [],
            totalItemsCount: 0,
        });

        await renderEventsPage();
        await user.click(screen.getByTestId('enable-translation-filter'));

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenLastCalledWith(
                {},
                categories[0].id,
                0,
                5,
                TranslationStatusFilter.Missing,
                undefined,
            );
        });
        expect(screen.getByText(COMMON_TEXT_ADMIN.LIST.NOT_FOUND)).toBeInTheDocument();
        expect(queryEmptyStateAddButton()).not.toBeInTheDocument();

        await user.click(screen.getByTestId('category-2'));

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenLastCalledWith(
                {},
                categories[1].id,
                0,
                5,
                TranslationStatusFilter.Missing,
                undefined,
            );
        });
    });

    it('renders add material button after clearing the status filter', async () => {
        const user = userEvent.setup();

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: [],
            totalItemsCount: 0,
        });

        render(<EventsPageAdmin />);

        expect(await screen.findByText(EVENT_ITEMS_TEXT.NO_RECORDS)).toBeInTheDocument();

        await user.click(screen.getByTestId('enable-status-filter'));

        expect(await screen.findByText(COMMON_TEXT_ADMIN.LIST.NOT_FOUND)).toBeInTheDocument();
        expect(queryEmptyStateAddButton()).not.toBeInTheDocument();

        await user.click(screen.getByTestId('clear-status-filter'));

        expect(await screen.findByText(EVENT_ITEMS_TEXT.NO_RECORDS)).toBeInTheDocument();
        expect(getEmptyStateAddButton()).toBeInTheDocument();
    });

    it('loads more event items when the load-more action is triggered', async () => {
        const user = userEvent.setup();

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents
            .mockResolvedValueOnce({
                items: [eventItems[0]],
                totalItemsCount: 2,
            })
            .mockResolvedValueOnce({
                items: [eventItems[1]],
                totalItemsCount: 2,
            });

        render(<EventsPageAdmin />);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        await user.click(screen.getByTestId('load-more-events'));

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenNthCalledWith(
                2,
                {},
                categories[0].id,
                5,
                5,
                undefined,
                undefined,
            );
        });

        expect(screen.getByTestId('rendered-event-101')).toBeInTheDocument();
        expect(await screen.findByTestId('rendered-event-102')).toBeInTheDocument();
    });

    it('does not load more items when there are no more events', async () => {
        const user = userEvent.setup();

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: eventItems,
            totalItemsCount: eventItems.length,
        });

        render(<EventsPageAdmin />);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        const loadMoreButton = screen.getByTestId('load-more-events');

        expect(loadMoreButton).toBeDisabled();

        await user.click(loadMoreButton);

        expect(mockedEventsApi.fetchEvents).toHaveBeenCalledTimes(1);
    });

    it('shows a toast when fetching event items fails', async () => {
        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);
        mockedEventsApi.fetchEvents.mockRejectedValueOnce(new Error('Request failed'));

        render(<EventsPageAdmin />);

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith(
                EVENT_ITEMS_TEXT.MESSAGE.FAILED_TO_FETCH_ITEMS,
                ToastType.Error,
                EVENT_NOTIFICATION_TIMERS.SYNC_ERROR_MS,
            );
        });
    });

    it('fetches event items for another selected category', async () => {
        const user = userEvent.setup();

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents
            .mockResolvedValueOnce({
                items: [eventItems[0]],
                totalItemsCount: 1,
            })
            .mockResolvedValueOnce({
                items: [eventItems[1]],
                totalItemsCount: 1,
            });

        render(<EventsPageAdmin />);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        await user.click(screen.getByTestId('category-2'));

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenNthCalledWith(
                2,
                {},
                categories[1].id,
                0,
                5,
                undefined,
                undefined,
            );

            expect(screen.getByTestId('rendered-event-102')).toBeInTheDocument();
        });

        expect(screen.queryByTestId('rendered-event-101')).not.toBeInTheDocument();
    });

    const setUpSingleEventPage = async () => {
        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: [eventItems[0]],
            totalItemsCount: 1,
        });

        const user = userEvent.setup();
        render(<EventsPageAdmin />);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        return user;
    };

    const enableStatusFilter = async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(screen.getByTestId('enable-status-filter'));

        expect(await screen.findByTestId('active-status-filter')).toBeInTheDocument();
    };

    const setUpStatusAwareEventPage = async () => {
        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);
        mockedEventsApi.fetchEvents.mockImplementation(async (_filters, _categoryId, _offset, _limit, _sort, status) =>
            status === undefined
                ? { items: [eventItems[1]], totalItemsCount: 1 }
                : { items: [eventItems[0]], totalItemsCount: 1 },
        );

        const user = userEvent.setup();
        render(<EventsPageAdmin />);

        expect(await screen.findByTestId('rendered-event-102')).toBeInTheDocument();

        return user;
    };

    it('narrows the list to the selected event, switches category and clears the status filter when a suggestion from another category is selected', async () => {
        const user = await setUpSingleEventPage();

        await enableStatusFilter(user);

        await user.click(screen.getByTestId('select-suggestion-category-2'));

        expect(screen.queryByTestId('active-status-filter')).not.toBeInTheDocument();
        expect(await screen.findByTestId('rendered-event-2')).toBeInTheDocument();
        expect(screen.getByText('Other category event')).toBeInTheDocument();
        expect(screen.queryByTestId('rendered-event-101')).not.toBeInTheDocument();
        expect(screen.getByTestId('load-more-events')).toBeDisabled();
    });

    it('narrows the list to the selected event and clears the status filter when the suggestion already belongs to the current category', async () => {
        const user = await setUpSingleEventPage();

        await enableStatusFilter(user);

        await user.click(screen.getByText('Select Suggestion'));

        expect(screen.queryByTestId('active-status-filter')).not.toBeInTheDocument();
        expect(await screen.findByTestId('rendered-event-1')).toBeInTheDocument();
        expect(screen.getByText('Test event')).toBeInTheDocument();
        expect(screen.queryByTestId('rendered-event-101')).not.toBeInTheDocument();
    });

    it('restores the full paginated list for the active category when the search is cleared after selecting a suggestion', async () => {
        const user = await setUpSingleEventPage();

        await user.click(screen.getByText('Select Suggestion'));

        expect(await screen.findByTestId('rendered-event-1')).toBeInTheDocument();
        expect(screen.queryByTestId('rendered-event-101')).not.toBeInTheDocument();

        await user.click(screen.getByText('Clear Search'));

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();
        expect(screen.queryByTestId('rendered-event-1')).not.toBeInTheDocument();
    });

    it('refetches the current category without the status filter when the search is cleared after selecting a same-category suggestion', async () => {
        const user = await setUpStatusAwareEventPage();

        await enableStatusFilter(user);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        await user.click(screen.getByText('Select Suggestion'));

        expect(await screen.findByTestId('rendered-event-1')).toBeInTheDocument();

        await user.click(screen.getByText('Clear Search'));

        expect(await screen.findByTestId('rendered-event-102')).toBeInTheDocument();
        expect(screen.queryByTestId('rendered-event-101')).not.toBeInTheDocument();
    });

    it('clears a selected search result when the status filter changes, so the filter actually takes effect', async () => {
        const user = await setUpStatusAwareEventPage();

        await user.click(screen.getByText('Select Suggestion'));

        expect(await screen.findByTestId('rendered-event-1')).toBeInTheDocument();
        expect(screen.queryByTestId('rendered-event-102')).not.toBeInTheDocument();

        await enableStatusFilter(user);

        expect(screen.queryByTestId('rendered-event-1')).not.toBeInTheDocument();
        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();
    });

    it('keeps the filtered list when the already selected status is selected again', async () => {
        const user = await setUpStatusAwareEventPage();

        await enableStatusFilter(user);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        const fetchCallsBeforeReselect = mockedEventsApi.fetchEvents.mock.calls.length;

        await user.click(screen.getByTestId('enable-status-filter'));

        expect(screen.getByTestId('rendered-event-101')).toBeInTheDocument();
        expect(mockedEventsApi.fetchEvents).toHaveBeenCalledTimes(fetchCallsBeforeReselect);
    });

    it('keeps the full list when "all statuses" is selected while no status filter is active', async () => {
        const user = await setUpStatusAwareEventPage();

        const fetchCallsBeforeReselect = mockedEventsApi.fetchEvents.mock.calls.length;

        await user.click(screen.getByTestId('clear-status-filter'));

        expect(screen.getByTestId('rendered-event-102')).toBeInTheDocument();
        expect(mockedEventsApi.fetchEvents).toHaveBeenCalledTimes(fetchCallsBeforeReselect);
    });

    it('shows the matching events after switching the status filter away and back again', async () => {
        const user = await setUpStatusAwareEventPage();

        await enableStatusFilter(user);
        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        await user.click(screen.getByTestId('clear-status-filter'));
        expect(await screen.findByTestId('rendered-event-102')).toBeInTheDocument();

        await enableStatusFilter(user);
        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();
    });

    it('reorders items and calls EventsApi.reorder with ordered ids', async () => {
        const user = userEvent.setup();

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: eventItems,
            totalItemsCount: eventItems.length,
        });

        mockedEventsApi.reorder = jest.fn().mockResolvedValue(undefined);

        render(<EventsPageAdmin />);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();
        expect(screen.getByTestId('rendered-event-102')).toBeInTheDocument();

        await user.click(screen.getByTestId('reorder-btn-101'));

        await waitFor(() => {
            expect(mockedEventsApi.reorder).toHaveBeenCalledTimes(1);
            expect(mockedEventsApi.reorder).toHaveBeenCalledWith(expect.any(Object), categories[0].id, [102, 101]);
        });

        const renderedNodes = Array.from(document.querySelectorAll('[data-testid^="rendered-event-"]'));
        expect(renderedNodes[0].textContent).toContain('Second event');
        expect(renderedNodes[1].textContent).toContain('First event');
    });

    it('shows toast and sets error when reorder fails', async () => {
        const user = userEvent.setup();

        mockedEventCategoriesApi.getAll.mockResolvedValue(categories);

        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: eventItems,
            totalItemsCount: eventItems.length,
        });

        mockedEventsApi.reorder = jest.fn().mockRejectedValue(new Error('Reorder failed'));

        render(<EventsPageAdmin />);

        expect(await screen.findByTestId('rendered-event-101')).toBeInTheDocument();

        await user.click(screen.getByTestId('reorder-btn-101'));

        await waitFor(() => {
            expect(mockedEventsApi.reorder).toHaveBeenCalledTimes(1);
        });

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith(
                EVENT_ITEMS_TEXT.MESSAGE.FAILED_TO_REORDER_ITEMS,
                ToastType.Error,
                EVENT_NOTIFICATION_TIMERS.SYNC_ERROR_MS,
            );
        });
    });

    it('deletes a non-selected category without changing the list integrity', async () => {
        render(<EventsPageAdmin />);
        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();

        act(() => {
            mockOnDeleteCategory(2);
        });

        await waitFor(() => {
            expect(screen.queryByText('Category 2')).not.toBeInTheDocument();
        });

        expect(screen.getByText('Localized Cat 1')).toBeInTheDocument();
    });

    it('deletes the last category and clears the selection state gracefully', async () => {
        render(<EventsPageAdmin />);
        expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();

        act(() => {
            mockOnDeleteCategory(1);
        });

        await waitFor(() => {
            expect(screen.queryByText('Localized Cat 1')).not.toBeInTheDocument();
        });

        act(() => {
            mockOnDeleteCategory(2);
        });

        await waitFor(() => {
            expect(screen.queryByText('Category 2')).not.toBeInTheDocument();
        });
    });

    it.each([
        [VisibilityStatus.Published, COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_PUBLISHED_SUCCESS],
        [VisibilityStatus.Draft, COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_SAVED_SUCCESS],
    ])(
        'updates event item and shows the toast for a %s event when onTranslateEvent is called',
        async (status, toast) => {
            const eventsResponse = {
                items: [
                    {
                        id: 1,
                        title: 'Initial Event',
                        description: 'Initial Description',
                        publishedAt: '2024-01-01',
                        status,
                        previewImage: null,
                        backgroundImage: null,
                        priority: 1,
                        resource: '',
                        localizations: [],
                    },
                ],
                totalItemsCount: 1,
            };

            mockedEventsApi.fetchEvents.mockResolvedValueOnce(eventsResponse);

            render(<EventsPageAdmin />);

            expect(await screen.findByText('Localized Cat 1')).toBeInTheDocument();

            const updatedEvent: EventItemDto = {
                ...eventsResponse.items[0],
                title: 'Initial Event',
                localizations: [
                    {
                        language: { id: 2, code: 'en' },
                        title: 'Translated Title',
                        description: 'Translated Description',
                        translationStatus: 1 as any,
                    },
                ],
            };

            act(() => {
                mockOnTranslateEvent(updatedEvent);
            });

            expect(mockAddToast).toHaveBeenCalledWith(toast, ToastType.Success);
            expect(mockAddToast).toHaveBeenCalledTimes(1);
        },
    );

    it('opens delete confirmation modal for the selected event', async () => {
        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: eventItems,
            totalItemsCount: eventItems.length,
        });

        await renderEventsPage();

        const deleteButton = await screen.findByRole('button', {
            name: 'Delete event 101',
        });

        await userEvent.click(deleteButton);

        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText(EVENTS_TEXT.QUESTION.DELETE_MATERIAL)).toBeInTheDocument();
        expect(mockedEventsApi.deleteEvent).not.toHaveBeenCalled();
    });

    it('deletes the event and refreshes the event list', async () => {
        const remainingEvents = [eventItems[1]];

        mockedEventsApi.fetchEvents
            .mockResolvedValueOnce({
                items: eventItems,
                totalItemsCount: eventItems.length,
            })
            .mockResolvedValueOnce({
                items: remainingEvents,
                totalItemsCount: remainingEvents.length,
            });

        mockedEventsApi.deleteEvent.mockResolvedValue(101);

        await renderEventsPage();

        const deleteButton = await screen.findByRole('button', {
            name: 'Delete event 101',
        });

        await userEvent.click(deleteButton);
        await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(mockedEventsApi.deleteEvent).toHaveBeenCalledWith({}, 101);
        });

        await waitFor(() => {
            expect(mockedEventsApi.fetchEvents).toHaveBeenLastCalledWith(
                {},
                categories[0].id,
                0,
                5,
                undefined,
                undefined,
            );
        });

        await waitFor(() => {
            expect(mockedEventCategoriesApi.getAll).toHaveBeenCalledTimes(2);
        });

        expect(screen.queryByTestId('rendered-event-101')).not.toBeInTheDocument();
        expect(screen.getByTestId('rendered-event-102')).toBeInTheDocument();
    });

    it('shows an error and keeps the event when deletion fails', async () => {
        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: eventItems,
            totalItemsCount: eventItems.length,
        });

        mockedEventsApi.deleteEvent.mockRejectedValue(new Error('Delete failed'));

        await renderEventsPage();

        const deleteButton = await screen.findByRole('button', {
            name: 'Delete event 101',
        });

        await userEvent.click(deleteButton);
        await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith(
                EVENTS_TEXT.MESSAGE.FAIL_TO_DELETE_EVENT,
                ToastType.Error,
                EVENT_NOTIFICATION_TIMERS.SYNC_ERROR_MS,
            );
        });

        expect(mockedEventsApi.fetchEvents).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('rendered-event-101')).toBeInTheDocument();
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('cancels event deletion without calling the API', async () => {
        mockedEventsApi.fetchEvents.mockResolvedValue({
            items: eventItems,
            totalItemsCount: eventItems.length,
        });

        await renderEventsPage();

        const deleteButton = await screen.findByRole('button', {
            name: 'Delete event 101',
        });

        await userEvent.click(deleteButton);
        await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.NO }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(mockedEventsApi.deleteEvent).not.toHaveBeenCalled();
        expect(screen.getByTestId('rendered-event-101')).toBeInTheDocument();
    });

    describe('events section visibility toggle', () => {
        const introSection: EventsIntroSectionDto = {
            id: 1,
            eventsBlockTitle: '<p>Loaded title</p>',
            pageDescription: '<p>Loaded description</p>',
            isEventsBlockTitleHidden: false,
            isPageDescriptionHidden: false,
            isEventsSectionHidden: false,
            localizations: [],
        };

        const findSectionToggle = async (label: string) => {
            const button = await screen.findByRole('button', { name: label });
            await waitFor(() => expect(button).toBeEnabled());
            return button;
        };

        it('hides the section after confirmation and shows a success toast', async () => {
            mockedEventsApi.toggleEventsSectionVisibility.mockResolvedValue({
                ...introSection,
                isEventsSectionHidden: true,
            });

            await renderEventsPage();

            await userEvent.click(await findSectionToggle(EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_VISIBLE));

            expect(screen.getByRole('dialog')).toBeInTheDocument();
            expect(screen.getByText(EVENTS_TEXT.QUESTION.HIDE_SECTION)).toBeInTheDocument();

            await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

            await waitFor(() => {
                expect(mockedEventsApi.toggleEventsSectionVisibility).toHaveBeenCalledWith({});
            });

            expect(
                await screen.findByRole('button', { name: EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_HIDDEN }),
            ).toHaveClass('events-page-section-toggle-button--hidden');
            expect(mockAddToast).toHaveBeenCalledWith(
                EVENTS_TEXT.MESSAGE.SECTION_HIDDEN_SUCCESS,
                ToastType.Success,
                EVENT_NOTIFICATION_TIMERS.SYNC_SUCCESS_MS,
            );
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });

        it('shows the section again when it is initially hidden', async () => {
            mockedEventsApi.getEventsIntroSection.mockResolvedValue({ ...introSection, isEventsSectionHidden: true });
            mockedEventsApi.toggleEventsSectionVisibility.mockResolvedValue({
                ...introSection,
                isEventsSectionHidden: false,
            });

            await renderEventsPage();

            const toggle = await findSectionToggle(EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_HIDDEN);
            expect(toggle).toHaveClass('events-page-section-toggle-button--hidden');

            await userEvent.click(toggle);

            expect(screen.getByText(EVENTS_TEXT.QUESTION.SHOW_SECTION)).toBeInTheDocument();

            await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

            expect(
                await screen.findByRole('button', { name: EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_VISIBLE }),
            ).not.toHaveClass('events-page-section-toggle-button--hidden');
            expect(mockAddToast).toHaveBeenCalledWith(
                EVENTS_TEXT.MESSAGE.SECTION_SHOWN_SUCCESS,
                ToastType.Success,
                EVENT_NOTIFICATION_TIMERS.SYNC_SUCCESS_MS,
            );
        });

        it('shows an error toast and keeps the current state when the toggle request fails', async () => {
            mockedEventsApi.toggleEventsSectionVisibility.mockRejectedValue(new Error('Toggle failed'));

            await renderEventsPage();

            await userEvent.click(await findSectionToggle(EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_VISIBLE));
            await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

            await waitFor(() => {
                expect(mockAddToast).toHaveBeenCalledWith(
                    EVENTS_TEXT.MESSAGE.FAIL_TO_TOGGLE_SECTION,
                    ToastType.Error,
                    EVENT_NOTIFICATION_TIMERS.SYNC_ERROR_MS,
                );
            });

            expect(await findSectionToggle(EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_VISIBLE)).not.toHaveClass(
                'events-page-section-toggle-button--hidden',
            );
        });

        it('closes the confirmation without calling the API when the toggle is declined', async () => {
            await renderEventsPage();

            await userEvent.click(await findSectionToggle(EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_VISIBLE));
            await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.NO }));

            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            expect(mockedEventsApi.toggleEventsSectionVisibility).not.toHaveBeenCalled();
        });

        it('disables the toggle while the request is pending and prevents a second request', async () => {
            let resolveToggle: (value: EventsIntroSectionDto) => void = () => {};
            mockedEventsApi.toggleEventsSectionVisibility.mockReturnValue(
                new Promise<EventsIntroSectionDto>((resolve) => {
                    resolveToggle = resolve;
                }),
            );

            await renderEventsPage();

            const toggle = await findSectionToggle(EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_VISIBLE);
            await userEvent.click(toggle);
            await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

            await waitFor(() => expect(toggle).toBeDisabled());
            await userEvent.click(toggle);

            expect(mockedEventsApi.toggleEventsSectionVisibility).toHaveBeenCalledTimes(1);

            await act(async () => {
                resolveToggle({ ...introSection, isEventsSectionHidden: true });
            });

            expect(await findSectionToggle(EVENTS_TEXT.PAGE_CONTENT.SECTION_TOGGLE.LABEL_HIDDEN)).toBeInTheDocument();
        });
    });
});
