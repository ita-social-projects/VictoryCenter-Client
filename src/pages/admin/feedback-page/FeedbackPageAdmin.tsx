import { useCallback, useState, useMemo, useEffect, useRef } from 'react';
import { ReactComponent as PlusIcon } from '@/assets/icons/plus.svg';
import { COMMON_TEXT_ADMIN, UI_CONFIG } from '@/const/admin/common';
import { AdminPanelToolbar } from '@/components/admin/admin-panel-toolbar/AdminPageToolbar';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { ModalMode, PaginationResult, VisibilityStatus } from '@/types/admin/common';
import { PaginationRequestParams } from '@/hooks/admin/fetch/use-data-pagination-fetch/useDataPaginationFetch';
import { useLocalizationToolkit } from '@/hooks/admin/use-localization-toolkit/useLocalizationToolkit';
import { useModalsState } from '@/hooks/admin/use-modals-state/useModalsState';
import {
    FeedbackCategory,
    FeedbackCategoryItem,
    FeedbackHistoryDto,
    FeedbackListItem,
    FeedbackReviewDto,
    FeedbackVideoDto,
    MediaCoverageItemDto,
} from '@/types/admin/feedback';
import { TranslationStatusFilter } from '@/types/common/language';
import { FeedbackApi } from '@/services/api/admin/feedback/feedback-api';
import {
    FEEDBACK_CATEGORIES,
    FEEDBACK_PAGINATION_LIMIT,
    FEEDBACK_SEARCH_PAGE_SIZE,
    FEEDBACK_TEXT,
} from '@/const/admin/feedback';
import { BLOCK_TITLE_KEYS, BlockTitleKey } from '@/const/common/block-titles';
import { BlockTitleEditor } from '@/components/admin/block-title-editor/BlockTitleEditor';
import { CategoryBar } from '@/components/admin/category-bar/CategoryBar';
import { InfiniteScrollList } from '@/components/admin/infinite-scroll-list/InfiniteScrollList';
import { DraggableListItem } from '@/components/admin/draggable-list-item/DraggableListItem';
import { FeedbackComponent } from './components/feedback-component/FeedbackComponent';
import { DeleteFeedbackModal } from './components/delete-feedback-modal/DeleteFeedbackModal';
import { ImageApi } from '@/services/api/admin/image/image-api';
import {
    AddFeedbackHistoryModal,
    FeedbackHistoryPayload,
} from './components/add-feedback-history-modal/AddFeedbackHistoryModal';
import {
    AddFeedbackReviewModal,
    FeedbackReviewPayload,
} from './components/add-feedback-review-modal/AddFeedbackReviewModal';
import { AddVideoReviewModal, VideoReviewPayload } from './components/add-video-review-modal/AddVideoReviewModal';
import { TranslateFeedbackHistoryModal } from './components/translate-feedback-history-modal/TranslateFeedbackHistoryModal';
import { TranslateFeedbackReviewModal } from './components/translate-feedback-review-modal/TranslateFeedbackReviewModal';
import { TranslateFeedbackVideoModal } from './components/translate-feedback-video-modal/TranslateFeedbackVideoModal';
import {
    AddMediaCoverageModal,
    MediaCoveragePayload,
} from './components/add-media-coverage-modal/AddMediaCoverageModal';
import { TranslateMediaCoverageModal } from './components/translate-media-coverage-modal/TranslateMediaCoverageModal';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { ToastType } from '@/types/admin/toast';
import { ToastContainer } from '@/components/admin/toast/toast-container/ToastContainer';
import { Button } from '@/components/admin/button/Button';
import './FeedbackPageAdmin.scss';

const SEARCH_PLACEHOLDERS: Record<FeedbackCategory, string> = {
    [FeedbackCategory.HISTORY]: FEEDBACK_TEXT.PLACEHOLDER.SEARCH_HISTORY,
    [FeedbackCategory.REVIEWS]: FEEDBACK_TEXT.PLACEHOLDER.SEARCH_REVIEWS,
    [FeedbackCategory.VIDEOS]: FEEDBACK_TEXT.PLACEHOLDER.SEARCH_VIDEOS,
    [FeedbackCategory.MEDIA_COVERAGE]: FEEDBACK_TEXT.PLACEHOLDER.SEARCH_MEDIA_COVERAGE,
};

const CATEGORY_BLOCK_TITLE_KEYS: Partial<Record<FeedbackCategory, BlockTitleKey>> = {
    [FeedbackCategory.REVIEWS]: BLOCK_TITLE_KEYS.PUBLICATIONS_REVIEWS,
    [FeedbackCategory.VIDEOS]: BLOCK_TITLE_KEYS.PUBLICATIONS_VIDEO_REVIEWS,
};

export const isFeedbackHistory = (item: FeedbackListItem): item is FeedbackHistoryDto =>
    typeof item === 'object' && item !== null && 'story' in item;

export const isFeedbackReview = (item: FeedbackListItem): item is FeedbackReviewDto =>
    typeof item === 'object' && item !== null && 'authorName' in item;

export const isFeedbackVideo = (item: FeedbackListItem): item is FeedbackVideoDto =>
    typeof item === 'object' && item !== null && 'link' in item;

export const isMediaCoverageItem = (item: FeedbackListItem): item is MediaCoverageItemDto =>
    typeof item === 'object' && item !== null && 'externalUrl' in item;

const fetchCategoryPage = (
    client: Parameters<typeof FeedbackApi.fetchHistory>[0],
    category: FeedbackCategory,
    params: Parameters<typeof FeedbackApi.fetchHistory>[1],
): Promise<PaginationResult<FeedbackListItem>> => {
    switch (category) {
        case FeedbackCategory.HISTORY:
            return FeedbackApi.fetchHistory(client, params);
        case FeedbackCategory.REVIEWS:
            return FeedbackApi.fetchReviews(client, params);
        case FeedbackCategory.MEDIA_COVERAGE:
            return FeedbackApi.fetchMediaCoverage(client, params);
        default:
            return FeedbackApi.fetchVideos(client, params);
    }
};

export const FeedbackPageAdmin = () => {
    const [error, setError] = useState<{
        message: string | null;
        type: string | null;
        reorderData?: {
            category: FeedbackCategory;
            orderedIds: number[];
            previousItems?: FeedbackListItem[];
        };
    }>({ message: null, type: null });
    const [activeCategory, setActiveCategory] = useState<FeedbackCategory>(FeedbackCategory.HISTORY);
    const [items, setItems] = useState<FeedbackListItem[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [hasMore, setHasMore] = useState<boolean>(false);
    const [selectedSearchItem, setSelectedSearchItem] = useState<FeedbackListItem | null>(null);

    const client = useAdminClient();
    const { addToast } = useToast();

    const setErrorState = useCallback((message: string, type: string) => setError({ message, type }), []);
    const {
        allLanguages,
        translationLanguages,
        selectedLanguage,
        translationStatusFilter,
        onLanguageChange,
        onTranslationStatusFilterChange,
        retryFetchLanguages,
    } = useLocalizationToolkit({
        setErrorState: setErrorState as any,
    });

    const englishLanguage = useMemo(() => allLanguages.find((l) => l.code === 'en'), [allLanguages]);
    const { modalState, openModalActions, closeModalActions, isAnyModalOpened } = useModalsState<FeedbackListItem>();

    const selectedCategoryItem = useMemo(
        () => FEEDBACK_CATEGORIES.find((c) => c.id === activeCategory) || FEEDBACK_CATEGORIES[0],
        [activeCategory],
    );

    const handleNotImplemented = useCallback(() => {
        addToast('Функція не реалізована', ToastType.Info);
    }, [addToast]);

    const [itemToDelete, setItemToDelete] = useState<{ item: FeedbackListItem; category: FeedbackCategory } | null>(
        null,
    );
    const [historyToEdit, setHistoryToEdit] = useState<FeedbackHistoryDto | null>(null);
    const [isAddHistoryModalOpen, setIsAddHistoryModalOpen] = useState<boolean>(false);
    const [isAddVideoReviewModalOpen, setIsAddVideoReviewModalOpen] = useState(false);
    const [isAddReviewModalOpen, setIsAddReviewModalOpen] = useState(false);
    const [reviewToEdit, setReviewToEdit] = useState<FeedbackReviewDto | null>(null);
    const [videoToEdit, setVideoToEdit] = useState<FeedbackVideoDto | null>(null);
    const [isAddMediaCoverageModalOpen, setIsAddMediaCoverageModalOpen] = useState(false);
    const [mediaCoverageToEdit, setMediaCoverageToEdit] = useState<MediaCoverageItemDto | null>(null);

    const handleAddItemClick = useCallback(() => {
        if (activeCategory === FeedbackCategory.HISTORY) {
            setHistoryToEdit(null);
            setIsAddHistoryModalOpen(true);
        } else if (activeCategory === FeedbackCategory.VIDEOS) {
            setVideoToEdit(null);
            setIsAddVideoReviewModalOpen(true);
        } else if (activeCategory === FeedbackCategory.REVIEWS) {
            setIsAddReviewModalOpen(true);
        } else if (activeCategory === FeedbackCategory.MEDIA_COVERAGE) {
            setMediaCoverageToEdit(null);
            setIsAddMediaCoverageModalOpen(true);
        } else {
            handleNotImplemented();
        }
    }, [activeCategory, handleNotImplemented]);

    const handleEditClick = useCallback(
        (item: FeedbackListItem) => {
            if (activeCategory === FeedbackCategory.HISTORY && isFeedbackHistory(item)) {
                setHistoryToEdit(item);
                setIsAddHistoryModalOpen(true);
            } else if (activeCategory === FeedbackCategory.REVIEWS && isFeedbackReview(item)) {
                setReviewToEdit(item);
                setIsAddReviewModalOpen(true);
            } else if (activeCategory === FeedbackCategory.VIDEOS && isFeedbackVideo(item)) {
                setVideoToEdit(item);
                setIsAddVideoReviewModalOpen(true);
            } else if (activeCategory === FeedbackCategory.MEDIA_COVERAGE && isMediaCoverageItem(item)) {
                setMediaCoverageToEdit(item);
                setIsAddMediaCoverageModalOpen(true);
            }
        },
        [activeCategory],
    );

    const handleDeleteClick = useCallback(
        (item: FeedbackListItem) => {
            setItemToDelete({ item, category: activeCategory });
        },
        [activeCategory],
    );
    const handleDeleteConfirm = useCallback(
        (deletedItem: FeedbackListItem) => {
            setItems((prev) => prev.filter((item) => item.id !== deletedItem.id));
            if (selectedSearchItem?.id === deletedItem.id) {
                setSelectedSearchItem(null);
            }
            addToast(FEEDBACK_TEXT.MESSAGE.SUCCESS_DELETE, ToastType.Success);
        },
        [selectedSearchItem, addToast],
    );

    const handleTranslateClick = useCallback(
        (item: FeedbackListItem) => {
            if (isAnyModalOpened) return;

            const hasTranslation = item.localizations?.some((l) => l.language?.id === englishLanguage?.id);

            if (hasTranslation) {
                openModalActions.openEditTranslationModal(item);
            } else {
                openModalActions.openTranslateItemModal(item);
            }
        },
        [isAnyModalOpened, openModalActions, englishLanguage],
    );

    const handleCloseTranslateModal = useCallback(() => {
        closeModalActions.closeTranslateItemModal();
        closeModalActions.closeEditTranslationModal();
    }, [closeModalActions]);

    const searchPlaceholder = SEARCH_PLACEHOLDERS[activeCategory];
    const blockTitleKey = CATEGORY_BLOCK_TITLE_KEYS[activeCategory];

    const latestRequestId = useRef<number>(0);

    const fetchCategoryItems = useCallback(
        async (category: FeedbackCategory, skip = 0) => {
            if (selectedSearchItem) return;

            const requestId = ++latestRequestId.current;
            try {
                if (skip === 0) setIsLoading(true);
                setError({ message: null, type: null });

                const params = {
                    translationStatusFilter,
                    skip,
                    take: FEEDBACK_PAGINATION_LIMIT,
                };

                const result = await fetchCategoryPage(client, category, params);

                if (requestId !== latestRequestId.current) return;

                setItems((prev) => (skip === 0 ? result.items : [...prev, ...result.items]));
                setHasMore(skip + result.items.length < result.totalItemsCount);
            } catch {
                if (requestId !== latestRequestId.current) return;
                setError({ message: FEEDBACK_TEXT.MESSAGE.FAIL_TO_FETCH_ITEMS, type: 'fetch' });
            } finally {
                if (requestId === latestRequestId.current) {
                    setIsLoading(false);
                }
            }
        },
        [client, translationStatusFilter, selectedSearchItem],
    );

    useEffect(() => {
        if (!selectedSearchItem) {
            setItems([]);
            fetchCategoryItems(activeCategory);
        }
    }, [activeCategory, fetchCategoryItems, selectedSearchItem]);

    const isTranslationFilterActive =
        translationStatusFilter !== undefined && translationStatusFilter !== TranslationStatusFilter.All;

    const handleSaveSuccess = useCallback(
        (savedItem: FeedbackListItem, mode: ModalMode) => {
            if (mode === ModalMode.Edit && selectedSearchItem) {
                setSelectedSearchItem((prev) => (prev?.id === savedItem.id ? savedItem : prev));
            } else {
                setSelectedSearchItem(null);
                fetchCategoryItems(activeCategory, 0);
            }

            let message = FEEDBACK_TEXT.MESSAGE.SUCCESS_PUBLISH;
            if (savedItem.status === VisibilityStatus.Draft) {
                message = FEEDBACK_TEXT.MESSAGE.SUCCESS_SAVE_DRAFT;
            } else if (mode === ModalMode.Edit) {
                message = FEEDBACK_TEXT.MESSAGE.SUCCESS_UPDATE;
            }
            addToast(message, ToastType.Success);
        },
        [selectedSearchItem, fetchCategoryItems, activeCategory, addToast],
    );

    const handleSaveError = useCallback(
        (mode: ModalMode) => {
            addToast(
                mode === ModalMode.Edit ? FEEDBACK_TEXT.MESSAGE.FAIL_TO_UPDATE : FEEDBACK_TEXT.MESSAGE.FAIL_TO_PUBLISH,
                ToastType.Error,
            );
        },
        [addToast],
    );

    const handleSubmitReview = useCallback(
        (payload: FeedbackReviewPayload, itemToEdit?: FeedbackReviewDto) =>
            itemToEdit
                ? FeedbackApi.updateReview(client, itemToEdit.id, payload)
                : FeedbackApi.createReview(client, payload),
        [client],
    );

    const handleCloseReviewModal = useCallback(() => {
        setIsAddReviewModalOpen(false);
        setReviewToEdit(null);
    }, []);

    const handleSubmitHistory = useCallback(
        async (payload: FeedbackHistoryPayload, itemToEdit?: FeedbackHistoryDto) => {
            const initialImageId = itemToEdit?.image && 'id' in itemToEdit.image ? itemToEdit.image.id : null;
            const { finalImageId } = await ImageApi.getUpdateImageId(client, payload.image, initialImageId);

            const request = {
                title: payload.title,
                story: payload.story,
                imageId: finalImageId,
                status: payload.status,
            };

            return itemToEdit
                ? FeedbackApi.updateHistory(client, itemToEdit.id, request)
                : FeedbackApi.createHistory(client, request);
        },
        [client],
    );

    const handleCloseHistoryModal = useCallback(() => {
        setIsAddHistoryModalOpen(false);
        setHistoryToEdit(null);
    }, []);

    const handleSubmitVideo = useCallback(
        (payload: VideoReviewPayload, itemToEdit?: FeedbackVideoDto) =>
            itemToEdit
                ? FeedbackApi.updateVideo(client, itemToEdit.id, payload)
                : FeedbackApi.createVideoReview(client, payload),
        [client],
    );

    const handleCloseVideoModal = useCallback(() => {
        setIsAddVideoReviewModalOpen(false);
        setVideoToEdit(null);
    }, []);

    const handleSubmitMediaCoverage = useCallback(
        (payload: MediaCoveragePayload, itemToEdit?: MediaCoverageItemDto) =>
            FeedbackApi.saveMediaCoverage(client, payload, itemToEdit),
        [client],
    );

    const handleCloseMediaCoverageModal = useCallback(() => {
        setIsAddMediaCoverageModalOpen(false);
        setMediaCoverageToEdit(null);
    }, []);

    const applyUpdatedItem = useCallback(
        (updatedItem: FeedbackListItem) => {
            setSelectedSearchItem((prev) => (prev && prev.id === updatedItem.id ? updatedItem : prev));

            if (isTranslationFilterActive) {
                if (!selectedSearchItem) {
                    fetchCategoryItems(activeCategory, 0);
                }
                return;
            }

            setItems((prev) => prev.map((item) => (item.id === updatedItem.id ? updatedItem : item)));
        },
        [isTranslationFilterActive, fetchCategoryItems, activeCategory, selectedSearchItem],
    );

    const handleTranslateSuccess = useCallback(
        (updatedItem: FeedbackListItem) => {
            applyUpdatedItem(updatedItem);
            handleCloseTranslateModal();
            addToast(FEEDBACK_TEXT.MESSAGE.SUCCESS_TRANSLATE, ToastType.Success);
        },
        [applyUpdatedItem, handleCloseTranslateModal, addToast],
    );

    const getFeedbackSearchItems = useCallback(
        async (
            searchTerm: string,
            requestOptions?: PaginationRequestParams & { skip?: number; take?: number },
        ): Promise<PaginationResult<any>> => {
            const skip = requestOptions?.skip ?? requestOptions?.offset ?? 0;
            const take = requestOptions?.take ?? requestOptions?.limit ?? FEEDBACK_PAGINATION_LIMIT;
            const params = {
                translationStatusFilter,
                searchTerm,
                skip,
                take,
            };
            return fetchCategoryPage(client, activeCategory, params);
        },
        [client, activeCategory, translationStatusFilter],
    );

    const handleCategorySelect = useCallback((category: FeedbackCategoryItem) => {
        setActiveCategory(category.id);
        setSelectedSearchItem(null);
    }, []);

    const handleSearchItemSelect = useCallback((key: string | number, item: FeedbackListItem) => {
        setSelectedSearchItem(item);
    }, []);

    const handleSearchClearSelection = useCallback(() => {
        const wasSelected = selectedSearchItem !== null;
        setSelectedSearchItem(null);
        setActiveCategory(FeedbackCategory.HISTORY);
        if (!wasSelected) {
            fetchCategoryItems(FeedbackCategory.HISTORY);
        }
    }, [selectedSearchItem, fetchCategoryItems]);

    const handleEntitiesReordered = useCallback(
        async (reorderedItems: FeedbackListItem[]) => {
            if (selectedSearchItem) return;
            const previousItems = items;
            setItems(reorderedItems);
            const orderedIds = reorderedItems.map((item) => item.id);
            try {
                setError({ message: null, type: null });
                await FeedbackApi.reorderFeedback(client, activeCategory, orderedIds);
            } catch {
                setError({
                    message: FEEDBACK_TEXT.MESSAGE.FAIL_TO_REORDER,
                    type: 'reorder',
                    reorderData: {
                        category: activeCategory,
                        orderedIds,
                        previousItems,
                    },
                });
            }
        },
        [client, activeCategory, selectedSearchItem, items],
    );

    const handleRetry = useCallback(async () => {
        if (error.type === 'languages') {
            retryFetchLanguages();
        } else if (error.type === 'reorder' && error.reorderData) {
            const { category, orderedIds } = error.reorderData;
            setError({ message: null, type: null });
            try {
                await FeedbackApi.reorderFeedback(client, category, orderedIds);
            } catch {
                setError({
                    message: FEEDBACK_TEXT.MESSAGE.FAIL_TO_REORDER,
                    type: 'reorder',
                    reorderData: error.reorderData,
                });
            }
        } else {
            fetchCategoryItems(activeCategory);
        }
    }, [error, retryFetchLanguages, client, activeCategory, fetchCategoryItems]);

    const itemToTranslate = modalState.itemToTranslate ?? modalState.itemToEditTranslation;
    const historyToTranslate = itemToTranslate && isFeedbackHistory(itemToTranslate) ? itemToTranslate : null;
    const reviewToTranslate = itemToTranslate && isFeedbackReview(itemToTranslate) ? itemToTranslate : null;
    const videoToTranslate = itemToTranslate && isFeedbackVideo(itemToTranslate) ? itemToTranslate : null;
    const mediaCoverageToTranslate = itemToTranslate && isMediaCoverageItem(itemToTranslate) ? itemToTranslate : null;

    const itemsToRender = useMemo(() => {
        if (selectedSearchItem) {
            return [selectedSearchItem];
        }
        return items;
    }, [selectedSearchItem, items]);

    const hasMoreToShow = useMemo(() => {
        if (selectedSearchItem) return false;
        return hasMore;
    }, [selectedSearchItem, hasMore]);

    const renderFeedbackItem = useCallback(
        (item: FeedbackListItem) => (
            <DraggableListItem
                key={item.id}
                entity={item}
                id={item.id}
                ariaLabel={FEEDBACK_TEXT.ACTIONS.REORDER}
                renderEntityComponent={(i) => (
                    <FeedbackComponent
                        key={i.id}
                        item={i}
                        showPhoto={
                            activeCategory === FeedbackCategory.HISTORY ||
                            activeCategory === FeedbackCategory.MEDIA_COVERAGE
                        }
                        language={selectedLanguage}
                        translationLanguages={translationLanguages}
                        onEdit={handleEditClick}
                        onDelete={handleDeleteClick}
                        onTranslate={handleTranslateClick}
                    />
                )}
                entities={itemsToRender}
                idSelector={(i) => i.id}
                onEntitiesReordered={handleEntitiesReordered}
            />
        ),
        [
            itemsToRender,
            activeCategory,
            selectedLanguage,
            translationLanguages,
            handleEntitiesReordered,
            handleEditClick,
            handleDeleteClick,
            handleTranslateClick,
        ],
    );

    const isFilteredView = Boolean(selectedSearchItem) || translationStatusFilter !== undefined;

    return (
        <div className="feedback-page-wrapper" data-testid="feedback-page-content">
            <div className="feedback-page-toolbar-container">
                <AdminPanelToolbar<any>
                    getSearchItemKey={(item) => item.id}
                    getSearchItemLabel={(item) => item.title || item.altText || item.authorName || ''}
                    fetchSearchItems={getFeedbackSearchItems}
                    placeholder={searchPlaceholder}
                    onSearchClear={handleSearchClearSelection}
                    onAddItem={handleAddItemClick}
                    AddItemButtonText={FEEDBACK_TEXT.BUTTON.ADD_MATERIAL}
                    onSuggestionSelect={handleSearchItemSelect}
                    languages={allLanguages}
                    onLanguageChange={onLanguageChange}
                    onTranslationStatusFilterChange={onTranslationStatusFilterChange}
                    maxCharactersToSearch={UI_CONFIG.SEARCH_BAR.MAX_CHARACTERS_FOR_SEARCH.FEEDBACK}
                    minCharactersToSearch={2}
                    searchPageSize={FEEDBACK_SEARCH_PAGE_SIZE}
                />
            </div>

            <div className="feedback-page-list-container">
                <CategoryBar<FeedbackCategoryItem>
                    categories={FEEDBACK_CATEGORIES}
                    selectedCategory={selectedCategoryItem}
                    getCategoryDisplayName={(item) => item.name}
                    getCategoryKey={(item) => item.id}
                    onCategorySelect={handleCategorySelect}
                    displayContextMenuButton={false}
                />

                {blockTitleKey && (
                    <BlockTitleEditor
                        blockKey={blockTitleKey}
                        selectedLanguage={selectedLanguage}
                        translationLanguages={translationLanguages}
                    />
                )}

                {error.message && (
                    <div className="feedback-page-error-container" data-testid="feedback-error-container">
                        <span>{error.message}</span>
                        <button onClick={handleRetry} type="button" className="retry-link">
                            {COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN}
                        </button>
                    </div>
                )}

                <InfiniteScrollList<FeedbackListItem>
                    items={itemsToRender}
                    renderItem={renderFeedbackItem}
                    onLoadMore={() => fetchCategoryItems(activeCategory, items.length)}
                    hasMore={hasMoreToShow}
                    isLoading={isLoading}
                    emptyStateMessage={
                        isFilteredView ? COMMON_TEXT_ADMIN.LIST.NOT_FOUND : FEEDBACK_TEXT.LIST.NO_MATERIALS
                    }
                    emptyStateAction={
                        !isFilteredView ? (
                            <Button className="btn-add" buttonStyle="secondary" onClick={handleAddItemClick}>
                                {FEEDBACK_TEXT.BUTTON.ADD_MATERIAL}
                                <PlusIcon className="plus-icon" aria-hidden="true" />
                            </Button>
                        ) : undefined
                    }
                />
            </div>

            <DeleteFeedbackModal
                isOpen={!!itemToDelete}
                onClose={() => setItemToDelete(null)}
                category={itemToDelete?.category ?? activeCategory}
                itemToDelete={itemToDelete?.item ?? null}
                onDeleteItem={handleDeleteConfirm}
            />
            <AddFeedbackHistoryModal
                mode={historyToEdit ? ModalMode.Edit : ModalMode.Add}
                isOpen={isAddHistoryModalOpen}
                onClose={handleCloseHistoryModal}
                historyToEdit={historyToEdit ?? undefined}
                onSubmit={handleSubmitHistory}
                onSuccess={handleSaveSuccess}
                onError={handleSaveError}
            />
            <AddVideoReviewModal
                mode={videoToEdit ? ModalMode.Edit : ModalMode.Add}
                isOpen={isAddVideoReviewModalOpen}
                onClose={handleCloseVideoModal}
                videoToEdit={videoToEdit ?? undefined}
                onSubmit={handleSubmitVideo}
                onSuccess={handleSaveSuccess}
                onError={handleSaveError}
            />
            <AddFeedbackReviewModal
                mode={reviewToEdit ? ModalMode.Edit : ModalMode.Add}
                isOpen={isAddReviewModalOpen}
                onClose={handleCloseReviewModal}
                reviewToEdit={reviewToEdit ?? undefined}
                onSubmit={handleSubmitReview}
                onSuccess={handleSaveSuccess}
                onError={handleSaveError}
            />
            <AddMediaCoverageModal
                mode={mediaCoverageToEdit ? ModalMode.Edit : ModalMode.Add}
                isOpen={isAddMediaCoverageModalOpen}
                onClose={handleCloseMediaCoverageModal}
                itemToEdit={mediaCoverageToEdit ?? undefined}
                onSubmit={handleSubmitMediaCoverage}
                onSuccess={handleSaveSuccess}
                onError={handleSaveError}
            />
            <TranslateFeedbackHistoryModal
                isOpen={!!historyToTranslate}
                onClose={handleCloseTranslateModal}
                historyToTranslate={historyToTranslate}
                onTranslateHistory={handleTranslateSuccess}
                translatedLanguages={translationLanguages}
            />
            <TranslateFeedbackReviewModal
                isOpen={!!reviewToTranslate}
                onClose={handleCloseTranslateModal}
                reviewToTranslate={reviewToTranslate}
                onTranslateReview={handleTranslateSuccess}
                translatedLanguages={translationLanguages}
            />
            <TranslateFeedbackVideoModal
                isOpen={!!videoToTranslate}
                onClose={handleCloseTranslateModal}
                videoToTranslate={videoToTranslate}
                onTranslateVideo={handleTranslateSuccess}
                translatedLanguages={translationLanguages}
            />
            <TranslateMediaCoverageModal
                isOpen={!!mediaCoverageToTranslate}
                onClose={handleCloseTranslateModal}
                itemToTranslate={mediaCoverageToTranslate}
                onTranslateItem={handleTranslateSuccess}
                translatedLanguages={translationLanguages}
            />
            <ToastContainer />
        </div>
    );
};
