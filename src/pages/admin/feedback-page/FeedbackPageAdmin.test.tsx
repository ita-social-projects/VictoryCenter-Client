import { render, screen, waitFor, fireEvent, act, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
    FeedbackPageAdmin,
    isFeedbackHistory,
    isFeedbackReview,
    isFeedbackVideo,
    isMediaCoverageItem,
} from './FeedbackPageAdmin';
import { FEEDBACK_TEXT } from '@/const/admin/feedback';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { FeedbackApi } from '@/services/api/admin/feedback/feedback-api';
import { ImageApi } from '@/services/api/admin/image/image-api';
import { FeedbackCategory } from '@/types/admin/feedback';
import { ToastType } from '@/types/admin/toast';
import { VisibilityStatus } from '@/types/admin/common';
import { TranslationStatus, TranslationStatusFilter } from '@/types/common/language';

beforeAll(() => {
    class MockResizeObserver {
        observe = jest.fn();
        unobserve = jest.fn();
        disconnect = jest.fn();
    }
    global.ResizeObserver = MockResizeObserver as any;
    window.ResizeObserver = MockResizeObserver as any;
});

const mockAdminClient = { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() };
jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({
    useAdminClient: () => mockAdminClient,
}));

let mockLocalizationToolkitProps: any = null;
const mockRetryFetchLanguages = jest.fn();

let mockLocalizationValues: {
    allLanguages: { id: number; code: string; name: string }[];
    translationLanguages: { id: number; code: string; name: string }[];
    selectedLanguage: { id: number; code: string; name: string };
    translationStatusFilter: TranslationStatusFilter | undefined;
    onLanguageChange: jest.Mock;
    onTranslationStatusFilterChange: jest.Mock;
} = {
    allLanguages: [
        { id: 1, code: 'uk', name: 'Українська' },
        { id: 2, code: 'en', name: 'English' },
    ],
    translationLanguages: [{ id: 2, code: 'en', name: 'English' }],
    selectedLanguage: { id: 1, code: 'uk', name: 'Українська' },
    translationStatusFilter: 0,
    onLanguageChange: jest.fn(),
    onTranslationStatusFilterChange: jest.fn(),
};

jest.mock('@/hooks/admin/use-localization-toolkit/useLocalizationToolkit', () => ({
    useLocalizationToolkit: (props: any) => {
        mockLocalizationToolkitProps = props;
        return {
            ...mockLocalizationValues,
            retryFetchLanguages: mockRetryFetchLanguages,
        };
    },
}));

const mockAddToast = jest.fn();
jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({
        addToast: mockAddToast,
        toasts: [],
        removeToast: jest.fn(),
    }),
}));

jest.mock('@/components/admin/admin-panel-toolbar/AdminPageToolbar', () => ({
    AdminPanelToolbar: ({
        placeholder,
        AddItemButtonText,
        onAddItem,
        onStatusFilterChange,
        fetchSearchItems,
        getSearchItemKey,
        getSearchItemLabel,
        onSearchClear,
        onSuggestionSelect,
    }: any) => {
        getSearchItemKey?.({ id: 1 });
        getSearchItemLabel?.({ id: 1, title: 'Item Title' });
        getSearchItemLabel?.({ id: 2, authorName: 'Author Name' });
        getSearchItemLabel?.({ id: 3 });

        return (
            <div data-testid="feedback-toolbar">
                <span data-testid="toolbar-placeholder">{placeholder}</span>
                <button data-testid="toolbar-add-button" onClick={onAddItem}>
                    {AddItemButtonText}
                </button>
                {onStatusFilterChange && (
                    <button data-testid="toolbar-filter-published" onClick={() => onStatusFilterChange(1)}>
                        Filter Published
                    </button>
                )}
                <button
                    data-testid="toolbar-fetch-search"
                    onClick={() => fetchSearchItems?.('search', { offset: 7, limit: 7 })}
                >
                    Trigger Search
                </button>
                <button data-testid="toolbar-clear-search" onClick={() => onSearchClear?.()}>
                    Clear Search
                </button>
                <button
                    data-testid="toolbar-select-suggestion"
                    onClick={() => onSuggestionSelect?.(1, { id: 1, title: 'Test Item', status: 1 })}
                >
                    Select Suggestion
                </button>
            </div>
        );
    },
}));

jest.mock('@/components/admin/block-title-editor/BlockTitleEditor', () => ({
    BlockTitleEditor: ({ blockKey, selectedLanguage, translationLanguages }: any) => (
        <div data-testid="block-title-editor">
            {[blockKey, selectedLanguage?.code, ...translationLanguages.map((l: any) => l.code)].join(' ')}
        </div>
    ),
}));

jest.mock('@/components/admin/draggable-list-item/DraggableListItem', () => ({
    DraggableListItem: ({ entity, renderEntityComponent, entities, onEntitiesReordered, idSelector }: any) => {
        idSelector?.(entity);
        return (
            <div data-testid={`draggable-item-${entity.id}`}>
                {renderEntityComponent(entity)}
                <button
                    data-testid={`trigger-reorder-${entity.id}`}
                    onClick={() => {
                        const reversed = [...entities].reverse();
                        onEntitiesReordered(reversed);
                    }}
                >
                    Reorder
                </button>
            </div>
        );
    },
}));

jest.mock('@/components/admin/infinite-scroll-list/InfiniteScrollList', () => ({
    InfiniteScrollList: ({ items, renderItem, onLoadMore, isLoading, emptyStateMessage, emptyStateAction }: any) => (
        <div data-testid="infinite-scroll-list">
            {isLoading && <div data-testid="infinite-scroll-loader">Loading...</div>}
            {items.length === 0 && !isLoading && (
                <div data-testid="empty-state">
                    {emptyStateMessage}
                    {emptyStateAction}
                </div>
            )}
            {items.map((item: any) => (
                <div key={item.id} data-testid={`list-item-${item.id}`}>
                    {renderItem(item)}
                </div>
            ))}
            <button data-testid="load-more-btn" onClick={onLoadMore}>
                Load More
            </button>
        </div>
    ),
}));

jest.mock('@/pages/admin/feedback-page/components/add-feedback-history-modal/AddFeedbackHistoryModal', () => {
    const { createMockFeedbackModal } = require('@/utils/test-mocks/feedback-modal-mocks');
    const { FEEDBACK_TEXT: TEXT } = require('@/const/admin/feedback');
    return {
        AddFeedbackHistoryModal: createMockFeedbackModal({
            testIdPrefix: 'add-history',
            entityProp: 'historyToEdit',
            addTitle: TEXT.ADD_HISTORY_MODAL.TITLE,
            editTitle: TEXT.EDIT_HISTORY_MODAL.TITLE,
            payload: { title: 'History title', story: 'History story', image: null, status: 1 },
        }),
    };
});

jest.mock('@/pages/admin/feedback-page/components/add-feedback-review-modal/AddFeedbackReviewModal', () => {
    const { createMockFeedbackModal } = require('@/utils/test-mocks/feedback-modal-mocks');
    const { FEEDBACK_TEXT: TEXT } = require('@/const/admin/feedback');
    return {
        AddFeedbackReviewModal: createMockFeedbackModal({
            testIdPrefix: 'add-review',
            entityProp: 'reviewToEdit',
            addTitle: TEXT.ADD_REVIEW_MODAL.TITLE,
            editTitle: TEXT.EDIT_REVIEW_MODAL.TITLE,
            payload: { authorName: 'Author', text: 'Review text', status: 1 },
        }),
    };
});

jest.mock('@/pages/admin/feedback-page/components/add-video-review-modal/AddVideoReviewModal', () => {
    const { createMockFeedbackModal } = require('@/utils/test-mocks/feedback-modal-mocks');
    const { FEEDBACK_TEXT: TEXT } = require('@/const/admin/feedback');
    return {
        AddVideoReviewModal: createMockFeedbackModal({
            testIdPrefix: 'add-video-review',
            entityProp: 'videoToEdit',
            addTitle: TEXT.ADD_VIDEO_REVIEW_MODAL.TITLE,
            editTitle: TEXT.EDIT_VIDEO_REVIEW_MODAL.TITLE,
            payload: { title: 't', link: 'l', status: 1 },
        }),
    };
});

jest.mock('@/pages/admin/feedback-page/components/add-media-coverage-modal/AddMediaCoverageModal', () => {
    const { createMockFeedbackModal } = require('@/utils/test-mocks/feedback-modal-mocks');
    const { FEEDBACK_TEXT: TEXT } = require('@/const/admin/feedback');
    const { VisibilityStatus: Status } = require('@/types/admin/common');
    return {
        AddMediaCoverageModal: createMockFeedbackModal({
            testIdPrefix: 'add-media-coverage',
            entityProp: 'itemToEdit',
            addTitle: TEXT.ADD_MEDIA_COVERAGE_MODAL.TITLE,
            editTitle: TEXT.EDIT_MEDIA_COVERAGE_MODAL.TITLE,
            payload: {
                image: { base64: 'abc', mimeType: 'image/png', size: 1 },
                externalUrl: 'https://news.example.com/article',
                altText: 'News logo',
                status: Status.Draft,
            },
        }),
    };
});

jest.mock('@/services/api/admin/image/image-api', () => ({
    ImageApi: {
        getUpdateImageId: jest.fn(),
    },
}));

jest.mock('@/services/api/admin/feedback/feedback-api', () => ({
    FeedbackApi: {
        fetchHistory: jest.fn(),
        fetchReviews: jest.fn(),
        fetchVideos: jest.fn(),
        reorderFeedback: jest.fn(),
        deleteFeedback: jest.fn(),
        createHistory: jest.fn(),
        updateHistory: jest.fn(),
        createReview: jest.fn(),
        updateReview: jest.fn(),
        createVideoReview: jest.fn(),
        updateVideo: jest.fn(),
        fetchMediaCoverage: jest.fn(),
        saveMediaCoverage: jest.fn(),
        deleteMediaCoverage: jest.fn(),
    },
}));

const mockFeedbackApi = FeedbackApi as jest.Mocked<typeof FeedbackApi>;
const mockImageApi = ImageApi as jest.Mocked<typeof ImageApi>;

const mockHistoryData = {
    items: [
        {
            id: 1,
            title: 'Історія 1',
            story: 'Опис історії 1',
            image: null,
            status: VisibilityStatus.Published,
            priority: 0,
            localizations: [],
        },
        {
            id: 2,
            title: 'Історія 2',
            story: 'Опис історії 2',
            image: null,
            status: VisibilityStatus.Published,
            priority: 1,
            localizations: [],
        },
    ],
    totalItemsCount: 2,
};

const mockReviewsData = {
    items: [
        {
            id: 10,
            authorName: 'Учасник 10',
            text: 'Відгук учасника 10',
            status: VisibilityStatus.Published,
            priority: 0,
            localizations: [],
        },
    ],
    totalItemsCount: 1,
};

const mockVideosData = {
    items: [
        {
            id: 20,
            title: 'Відео 20',
            link: 'https://youtube.com/watch?v=20',
            status: VisibilityStatus.Published,
            priority: 0,
            localizations: [],
        },
    ],
    totalItemsCount: 1,
};

const mockMediaCoverageData = {
    items: [
        {
            id: 30,
            image: {
                id: 7,
                blobName: 'logo',
                base64: '',
                mimeType: 'image/png',
                url: 'https://cdn.example.com/logo.png',
            },
            externalUrl: 'https://news.example.com/about-us',
            altText: 'Логотип видання',
            status: VisibilityStatus.Draft,
            priority: 1,
            localizations: [],
        },
    ],
    totalItemsCount: 1,
};

describe('FeedbackPageAdmin', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockFeedbackApi.fetchHistory.mockResolvedValue(mockHistoryData);
        mockFeedbackApi.fetchReviews.mockResolvedValue(mockReviewsData);
        mockFeedbackApi.fetchVideos.mockResolvedValue(mockVideosData);
        mockFeedbackApi.reorderFeedback.mockResolvedValue();
        mockFeedbackApi.deleteFeedback.mockResolvedValue();
        mockFeedbackApi.createVideoReview.mockResolvedValue(mockVideosData.items[0]);
        mockFeedbackApi.fetchMediaCoverage.mockResolvedValue(mockMediaCoverageData as any);
        mockFeedbackApi.saveMediaCoverage.mockResolvedValue(mockMediaCoverageData.items[0] as any);
        mockFeedbackApi.deleteMediaCoverage.mockResolvedValue();
        mockImageApi.getUpdateImageId.mockResolvedValue({ finalImageId: 15, imageIdToDelete: null } as any);
    });

    it('should render page content with toolbar, categories and list container', async () => {
        render(<FeedbackPageAdmin />);

        expect(screen.getByTestId('feedback-page-content')).toBeInTheDocument();
        expect(screen.getByText(FEEDBACK_TEXT.BUTTON.ADD_MATERIAL)).toBeInTheDocument();
        expect(screen.getByText(FEEDBACK_TEXT.TABS.HISTORY)).toBeInTheDocument();
        expect(screen.getByText(FEEDBACK_TEXT.TABS.REVIEWS)).toBeInTheDocument();
        expect(screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS)).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
            expect(screen.getByText('Історія 2')).toBeInTheDocument();
        });

        expect(mockFeedbackApi.fetchHistory).toHaveBeenCalledTimes(1);
    });

    it('shows the block title editor only on the reviews and videos tabs', async () => {
        render(<FeedbackPageAdmin />);
        await screen.findByText('Історія 1');
        expect(screen.queryByTestId('block-title-editor')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText(FEEDBACK_TEXT.TABS.REVIEWS));
        await screen.findByText('Учасник 10');
        expect(screen.getByTestId('block-title-editor')).toHaveTextContent('publications-reviews uk en');

        fireEvent.click(screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS));
        await screen.findByText('Відео 20');
        expect(screen.getByTestId('block-title-editor')).toHaveTextContent('publications-video-reviews uk en');
    });

    it('should switch categories and fetch corresponding items', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        // Switch to Reviews tab
        const reviewsTab = screen.getByText(FEEDBACK_TEXT.TABS.REVIEWS);
        fireEvent.click(reviewsTab);

        await waitFor(() => {
            expect(screen.getByText('Учасник 10')).toBeInTheDocument();
        });
        expect(mockFeedbackApi.fetchReviews).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('toolbar-placeholder')).toHaveTextContent(FEEDBACK_TEXT.PLACEHOLDER.SEARCH_REVIEWS);

        // Switch to Videos tab
        const videosTab = screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS);
        fireEvent.click(videosTab);

        await waitFor(() => {
            expect(screen.getByText('Відео 20')).toBeInTheDocument();
        });
        expect(mockFeedbackApi.fetchVideos).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('toolbar-placeholder')).toHaveTextContent(FEEDBACK_TEXT.PLACEHOLDER.SEARCH_VIDEOS);

        const videoLink = screen.getByRole('link', { name: mockVideosData.items[0].link });
        expect(videoLink).toHaveAttribute('href', mockVideosData.items[0].link);
        expect(videoLink).toHaveAttribute('target', '_blank');
        expect(videoLink).toHaveAttribute('rel', 'noreferrer');
    });

    const openMediaCoverageTab = async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText(FEEDBACK_TEXT.TABS.MEDIA_COVERAGE));
        await waitFor(() => {
            expect(screen.getByText('Логотип видання')).toBeInTheDocument();
        });
    };

    it('should fetch and render media coverage items on the media coverage tab', async () => {
        await openMediaCoverageTab();

        expect(mockFeedbackApi.fetchMediaCoverage).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('toolbar-placeholder')).toHaveTextContent(
            FEEDBACK_TEXT.PLACEHOLDER.SEARCH_MEDIA_COVERAGE,
        );

        const link = screen.getByRole('link', { name: mockMediaCoverageData.items[0].externalUrl });
        expect(link).toHaveAttribute('href', mockMediaCoverageData.items[0].externalUrl);
        expect(link).toHaveAttribute('target', '_blank');
        expect(screen.getByRole('img', { name: 'Логотип видання' })).toHaveAttribute(
            'src',
            'https://cdn.example.com/logo.png',
        );
        expect(screen.getByText(COMMON_TEXT_ADMIN.STATUS.DRAFT)).toBeInTheDocument();
    });

    it('creates a media coverage item as a draft', async () => {
        await openMediaCoverageTab();

        fireEvent.click(screen.getByTestId('toolbar-add-button'));
        expect(screen.getByText(FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.TITLE)).toBeInTheDocument();

        fireEvent.click(screen.getByTestId('add-media-coverage-submit'));

        await waitFor(() => {
            expect(mockFeedbackApi.saveMediaCoverage).toHaveBeenCalledWith(
                mockAdminClient,
                {
                    image: expect.objectContaining({ base64: 'abc' }),
                    externalUrl: 'https://news.example.com/article',
                    altText: 'News logo',
                    status: VisibilityStatus.Draft,
                },
                undefined,
            );
        });
        expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_SAVE_DRAFT, ToastType.Success);
    });

    it('updates a media coverage item by passing the edited item to the save API', async () => {
        await openMediaCoverageTab();

        fireEvent.click(screen.getByRole('button', { name: FEEDBACK_TEXT.ACTIONS.EDIT }));
        expect(screen.getByText(FEEDBACK_TEXT.EDIT_MEDIA_COVERAGE_MODAL.TITLE)).toBeInTheDocument();

        fireEvent.click(screen.getByTestId('add-media-coverage-submit'));

        await waitFor(() => {
            expect(mockFeedbackApi.saveMediaCoverage).toHaveBeenCalledWith(
                mockAdminClient,
                expect.objectContaining({ altText: 'News logo' }),
                expect.objectContaining({ id: 30 }),
            );
        });
    });

    it('deletes a media coverage item through the media coverage delete API', async () => {
        await openMediaCoverageTab();

        fireEvent.click(screen.getByRole('button', { name: FEEDBACK_TEXT.ACTIONS.DELETE }));
        fireEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(mockFeedbackApi.deleteMediaCoverage).toHaveBeenCalledWith(
                mockAdminClient,
                expect.objectContaining({ id: 30 }),
            );
        });
        expect(mockFeedbackApi.deleteFeedback).not.toHaveBeenCalled();
    });

    it('should open AddFeedbackHistoryModal when Add button in toolbar is clicked in History tab', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const addBtn = screen.getByTestId('toolbar-add-button');
        fireEvent.click(addBtn);

        expect(screen.getByText(FEEDBACK_TEXT.ADD_HISTORY_MODAL.TITLE)).toBeInTheDocument();
    });

    const openAddVideoReviewModalOnVideosTab = async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS));
        await waitFor(() => {
            expect(screen.getByText('Відео 20')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByTestId('toolbar-add-button'));
        expect(screen.getByTestId('add-video-review-modal')).toBeInTheDocument();
    };

    it('should open AddVideoReviewModal when Add button is clicked on the videos tab', async () => {
        await openAddVideoReviewModalOnVideosTab();

        expect(mockAddToast).not.toHaveBeenCalledWith('Функція не реалізована', ToastType.Info);
    });

    it('creates a video review and shows the success toast when the modal submits', async () => {
        await openAddVideoReviewModalOnVideosTab();

        fireEvent.click(screen.getByTestId('add-video-review-submit'));

        await waitFor(() => {
            expect(mockFeedbackApi.createVideoReview).toHaveBeenCalledWith(mockAdminClient, {
                title: 't',
                link: 'l',
                status: VisibilityStatus.Published,
            });
            expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_PUBLISH, ToastType.Success);
            expect(mockFeedbackApi.fetchVideos).toHaveBeenCalledTimes(2);
        });
        expect(mockFeedbackApi.fetchVideos).toHaveBeenLastCalledWith(
            mockAdminClient,
            expect.objectContaining({ skip: 0 }),
        );
    });

    it('should close AddVideoReviewModal when its onClose is called', async () => {
        await openAddVideoReviewModalOnVideosTab();

        fireEvent.click(screen.getByTestId('add-video-review-close'));
        expect(screen.queryByTestId('add-video-review-modal')).not.toBeInTheDocument();
    });

    it('should open edit modal when Edit button is clicked on a history card', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const editBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.EDIT });
        fireEvent.click(editBtns[0]);
        expect(screen.getByText(FEEDBACK_TEXT.EDIT_HISTORY_MODAL.TITLE)).toBeInTheDocument();
    });

    it('should open EditFeedbackReviewModal when Edit button is clicked on a review card', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const reviewsTab = screen.getByRole('button', { name: FEEDBACK_TEXT.TABS.REVIEWS });
        fireEvent.click(reviewsTab);

        await waitFor(() => {
            expect(screen.getByText('Відгук учасника 10')).toBeInTheDocument();
        });

        const editBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.EDIT });
        fireEvent.click(editBtns[0]);

        await waitFor(() => {
            expect(screen.getByText(FEEDBACK_TEXT.EDIT_REVIEW_MODAL.TITLE)).toBeInTheDocument();
        });
        expect(mockAddToast).not.toHaveBeenCalledWith('Функція не реалізована', ToastType.Info);
    });

    describe('editing a video review (#3467)', () => {
        const openEditVideoReviewModal = async () => {
            render(<FeedbackPageAdmin />);

            await waitFor(() => {
                expect(screen.getByText('Історія 1')).toBeInTheDocument();
            });

            fireEvent.click(screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS));
            await waitFor(() => {
                expect(screen.getByText('Відео 20')).toBeInTheDocument();
            });

            const editBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.EDIT });
            fireEvent.click(editBtns[0]);
        };

        it('opens AddVideoReviewModal with the clicked record instead of showing a toast', async () => {
            await openEditVideoReviewModal();

            expect(screen.getByTestId('add-video-review-modal')).toBeInTheDocument();
            expect(screen.getByText(FEEDBACK_TEXT.EDIT_VIDEO_REVIEW_MODAL.TITLE)).toBeInTheDocument();
            expect(screen.getByTestId('add-video-review-initial-title')).toHaveTextContent(
                mockVideosData.items[0].title,
            );
            expect(mockAddToast).not.toHaveBeenCalledWith('Функція не реалізована', ToastType.Info);
        });

        it('refetches the list and shows a success toast when the edit is confirmed', async () => {
            const updatedVideo = { ...mockVideosData.items[0], title: 'Updated title' };
            mockFeedbackApi.updateVideo.mockResolvedValueOnce(updatedVideo);
            await openEditVideoReviewModal();
            mockFeedbackApi.fetchVideos.mockResolvedValueOnce({ items: [updatedVideo], totalItemsCount: 1 });

            fireEvent.click(screen.getByTestId('add-video-review-submit'));

            const list = screen.getByTestId('infinite-scroll-list');
            await waitFor(() => {
                expect(within(list).getByText('Updated title')).toBeInTheDocument();
            });
            expect(mockFeedbackApi.updateVideo).toHaveBeenCalledWith(mockAdminClient, mockVideosData.items[0].id, {
                title: 't',
                link: 'l',
                status: VisibilityStatus.Published,
            });
            expect(mockFeedbackApi.fetchVideos).toHaveBeenLastCalledWith(
                mockAdminClient,
                expect.objectContaining({ skip: 0 }),
            );
            expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_UPDATE, ToastType.Success);
        });

        it('shows a failure toast and keeps the original record when the edit request fails', async () => {
            mockFeedbackApi.updateVideo.mockRejectedValueOnce(new Error('network error'));
            await openEditVideoReviewModal();

            fireEvent.click(screen.getByTestId('add-video-review-submit'));

            await waitFor(() => {
                expect(mockFeedbackApi.updateVideo).toHaveBeenCalledTimes(1);
            });
            expect(mockAddToast).not.toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_UPDATE, ToastType.Success);
            expect(screen.getByTestId('add-video-review-modal')).toBeInTheDocument();
            expect(
                within(screen.getByTestId('infinite-scroll-list')).getByText(mockVideosData.items[0].title),
            ).toBeInTheDocument();
            expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.FAIL_TO_UPDATE, ToastType.Error);
        });

        it('resets the edited record when the modal is closed without saving', async () => {
            await openEditVideoReviewModal();

            fireEvent.click(screen.getByTestId('add-video-review-close'));
            expect(screen.queryByTestId('add-video-review-modal')).not.toBeInTheDocument();

            fireEvent.click(screen.getByTestId('toolbar-add-button'));
            expect(screen.queryByTestId('add-video-review-initial-title')).not.toBeInTheDocument();
            expect(screen.getByText(FEEDBACK_TEXT.ADD_VIDEO_REVIEW_MODAL.TITLE)).toBeInTheDocument();
        });
    });

    describe('saving histories and reviews (#4276)', () => {
        const openReviewsTab = async () => {
            render(<FeedbackPageAdmin />);

            await waitFor(() => {
                expect(screen.getByText('Історія 1')).toBeInTheDocument();
            });

            fireEvent.click(screen.getByRole('button', { name: FEEDBACK_TEXT.TABS.REVIEWS }));
            await waitFor(() => {
                expect(screen.getByText('Відгук учасника 10')).toBeInTheDocument();
            });
        };

        it('should upload the image, create a history, refetch the list and show the publish toast', async () => {
            mockFeedbackApi.createHistory.mockResolvedValueOnce(mockHistoryData.items[0] as any);
            render(<FeedbackPageAdmin />);
            await waitFor(() => {
                expect(screen.getByText('Історія 1')).toBeInTheDocument();
            });

            fireEvent.click(screen.getByTestId('toolbar-add-button'));
            fireEvent.click(screen.getByTestId('add-history-submit'));

            await waitFor(() => {
                expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_PUBLISH, ToastType.Success);
            });
            expect(mockImageApi.getUpdateImageId).toHaveBeenCalledWith(mockAdminClient, null, null);
            expect(mockFeedbackApi.createHistory).toHaveBeenCalledWith(mockAdminClient, {
                title: 'History title',
                story: 'History story',
                imageId: 15,
                status: VisibilityStatus.Published,
            });
            expect(mockFeedbackApi.fetchHistory).toHaveBeenCalledTimes(2);
            expect(mockFeedbackApi.fetchHistory).toHaveBeenLastCalledWith(
                mockAdminClient,
                expect.objectContaining({ skip: 0 }),
            );
        });

        it('should update an existing history and show the update toast', async () => {
            mockFeedbackApi.updateHistory.mockResolvedValueOnce(mockHistoryData.items[0] as any);
            render(<FeedbackPageAdmin />);
            await waitFor(() => {
                expect(screen.getByText('Історія 1')).toBeInTheDocument();
            });

            fireEvent.click(screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.EDIT })[0]);
            fireEvent.click(screen.getByTestId('add-history-submit'));

            await waitFor(() => {
                expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_UPDATE, ToastType.Success);
            });
            expect(mockFeedbackApi.updateHistory).toHaveBeenCalledWith(
                mockAdminClient,
                mockHistoryData.items[0].id,
                expect.objectContaining({ imageId: 15, status: VisibilityStatus.Published }),
            );
            expect(mockFeedbackApi.createHistory).not.toHaveBeenCalled();
        });

        it('should create a review, refetch the list and show the publish toast', async () => {
            mockFeedbackApi.createReview.mockResolvedValueOnce(mockReviewsData.items[0] as any);
            await openReviewsTab();

            fireEvent.click(screen.getByTestId('toolbar-add-button'));
            expect(screen.getByText(FEEDBACK_TEXT.ADD_REVIEW_MODAL.TITLE)).toBeInTheDocument();
            fireEvent.click(screen.getByTestId('add-review-submit'));

            await waitFor(() => {
                expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_PUBLISH, ToastType.Success);
            });
            expect(mockFeedbackApi.createReview).toHaveBeenCalledWith(mockAdminClient, {
                authorName: 'Author',
                text: 'Review text',
                status: VisibilityStatus.Published,
            });
            expect(mockFeedbackApi.fetchReviews).toHaveBeenCalledTimes(2);
        });

        it('should update an existing review and show the update toast', async () => {
            mockFeedbackApi.updateReview.mockResolvedValueOnce(mockReviewsData.items[0] as any);
            await openReviewsTab();

            fireEvent.click(screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.EDIT })[0]);
            expect(screen.getByTestId('add-review-initial-title')).toHaveTextContent(
                mockReviewsData.items[0].authorName,
            );
            fireEvent.click(screen.getByTestId('add-review-submit'));

            await waitFor(() => {
                expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_UPDATE, ToastType.Success);
            });
            expect(mockFeedbackApi.updateReview).toHaveBeenCalledWith(mockAdminClient, mockReviewsData.items[0].id, {
                authorName: 'Author',
                text: 'Review text',
                status: VisibilityStatus.Published,
            });
        });

        it('should reset the edited review when the modal is closed', async () => {
            await openReviewsTab();

            fireEvent.click(screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.EDIT })[0]);
            fireEvent.click(screen.getByTestId('add-review-close'));
            fireEvent.click(screen.getByTestId('toolbar-add-button'));

            expect(screen.queryByTestId('add-review-initial-title')).not.toBeInTheDocument();
            expect(screen.getByText(FEEDBACK_TEXT.ADD_REVIEW_MODAL.TITLE)).toBeInTheDocument();
        });

        it('should show the publish failure toast when creating a review fails', async () => {
            mockFeedbackApi.createReview.mockRejectedValueOnce(new Error('network error'));
            await openReviewsTab();

            fireEvent.click(screen.getByTestId('toolbar-add-button'));
            fireEvent.click(screen.getByTestId('add-review-submit'));

            await waitFor(() => {
                expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.FAIL_TO_PUBLISH, ToastType.Error);
            });
            expect(screen.getByTestId('add-review-modal')).toBeInTheDocument();
        });
    });

    it('should open AddFeedbackReviewModal when Add button in toolbar is clicked in REVIEWS tab', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const reviewsTab = screen.getByRole('button', { name: FEEDBACK_TEXT.TABS.REVIEWS });
        fireEvent.click(reviewsTab);

        await waitFor(() => {
            expect(screen.getByText('Відгук учасника 10')).toBeInTheDocument();
        });

        const addBtn = screen.getByTestId('toolbar-add-button');
        fireEvent.click(addBtn);

        expect(screen.getByText(FEEDBACK_TEXT.ADD_REVIEW_MODAL.TITLE)).toBeInTheDocument();
    });

    it('should open delete modal when Delete button is clicked on history card and delete item upon confirmation', async () => {
        mockFeedbackApi.deleteFeedback.mockResolvedValueOnce(undefined);
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const deleteBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.DELETE });
        fireEvent.click(deleteBtns[0]);

        expect(screen.getByText(FEEDBACK_TEXT.DELETE_MODAL.TITLE)).toBeInTheDocument();

        const yesBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES });
        fireEvent.click(yesBtn);

        await waitFor(() => {
            expect(mockFeedbackApi.deleteFeedback).toHaveBeenCalledWith(mockAdminClient, FeedbackCategory.HISTORY, 1);
            expect(screen.queryByText('Історія 1')).not.toBeInTheDocument();
            expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_DELETE, ToastType.Success);
        });
    });

    it('should open delete modal when Delete button is clicked on a non-history card and delete item upon confirmation', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const reviewsTab = screen.getByRole('button', { name: FEEDBACK_TEXT.TABS.REVIEWS });
        fireEvent.click(reviewsTab);

        await waitFor(() => {
            expect(screen.getByText('Відгук учасника 10')).toBeInTheDocument();
        });

        const deleteBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.DELETE });
        fireEvent.click(deleteBtns[0]);

        expect(screen.getByText(FEEDBACK_TEXT.DELETE_MODAL.TITLE)).toBeInTheDocument();

        const yesBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES });
        fireEvent.click(yesBtn);

        await waitFor(() => {
            expect(mockFeedbackApi.deleteFeedback).toHaveBeenCalledWith(
                mockAdminClient,
                FeedbackCategory.REVIEWS,
                mockReviewsData.items[0].id,
            );
            expect(screen.queryByText('Відгук учасника 10')).not.toBeInTheDocument();
            expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_DELETE, ToastType.Success);
        });
    });

    it('should open the Add-translation modal when translate icon is clicked on a card without an existing EN localization', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const translateBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.TRANSLATE });
        fireEvent.click(translateBtns[0]);

        expect(screen.getByText(COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION)).toBeInTheDocument();
    });

    it('should open the Update-translation modal when translate icon is clicked on a card with an existing EN localization', async () => {
        mockFeedbackApi.fetchHistory.mockResolvedValueOnce({
            items: [
                {
                    id: 1,
                    title: 'Історія 1',
                    story: 'Опис історії 1',
                    image: null,
                    status: VisibilityStatus.Published,
                    priority: 0,
                    localizations: [
                        { language: { id: 2, code: 'en' }, title: 'Story', story: 'Story text', translationStatus: 1 },
                    ],
                },
            ],
            totalItemsCount: 1,
        });

        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const translateBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.TRANSLATE });
        fireEvent.click(translateBtns[0]);

        expect(screen.getByText(COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.UPDATE_TRANSLATION)).toBeInTheDocument();
    });

    it('should save a new translation, update the list, show a success toast and close the modal', async () => {
        mockAdminClient.post.mockResolvedValueOnce({
            data: {
                entityId: 1,
                title: 'Success Story',
                story: 'English story text',
                localizationInfoDto: { id: 2, code: 'en', name: 'English' },
                translationStatus: 1,
            },
        });

        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const translateBtns = screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.TRANSLATE });
        fireEvent.click(translateBtns[0]);

        expect(screen.getByText(COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION)).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText(/Заголовок/), { target: { value: 'Success Story' } });
        fireEvent.change(screen.getByLabelText(/Історія/), { target: { value: 'English story text' } });

        const saveBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE_TRANSLATION });
        await waitFor(() => expect(saveBtn).toBeEnabled());
        fireEvent.click(saveBtn);

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_TRANSLATE, ToastType.Success);
        });

        expect(screen.queryByText(COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION)).not.toBeInTheDocument();
    });

    it('isFeedbackHistory correctly identifies valid and invalid items', () => {
        expect(
            isFeedbackHistory({
                id: 1,
                title: 'T',
                story: 'S',
                image: null,
                priority: 0,
                status: VisibilityStatus.Published,
                localizations: [],
            }),
        ).toBe(true);
        expect(
            isFeedbackHistory({
                id: 2,
                authorName: 'A',
                text: 'Txt',
                priority: 0,
                status: VisibilityStatus.Published,
                localizations: [],
            }),
        ).toBe(false);
        expect(isFeedbackHistory(null as any)).toBe(false);
        expect(isFeedbackHistory(undefined as any)).toBe(false);
    });

    it('isFeedbackReview correctly identifies valid and invalid items', () => {
        expect(
            isFeedbackReview({
                id: 2,
                authorName: 'A',
                text: 'Txt',
                priority: 0,
                status: VisibilityStatus.Published,
                localizations: [],
            }),
        ).toBe(true);
        expect(
            isFeedbackReview({
                id: 1,
                title: 'T',
                story: 'S',
                image: null,
                priority: 0,
                status: VisibilityStatus.Published,
                localizations: [],
            }),
        ).toBe(false);
        expect(isFeedbackReview(null as any)).toBe(false);
    });

    it('isMediaCoverageItem correctly identifies valid and invalid items', () => {
        expect(isMediaCoverageItem(mockMediaCoverageData.items[0] as any)).toBe(true);
        expect(isMediaCoverageItem(mockVideosData.items[0])).toBe(false);
        expect(isMediaCoverageItem(null as any)).toBe(false);
    });

    it('isFeedbackVideo correctly identifies valid and invalid items', () => {
        expect(
            isFeedbackVideo({
                id: 3,
                title: 'Відео',
                link: 'https://youtube.com/watch?v=1',
                priority: 0,
                status: VisibilityStatus.Published,
                localizations: [],
            }),
        ).toBe(true);
        expect(
            isFeedbackVideo({
                id: 1,
                title: 'T',
                story: 'S',
                image: null,
                priority: 0,
                status: VisibilityStatus.Published,
                localizations: [],
            }),
        ).toBe(false);
        expect(isFeedbackVideo(null as any)).toBe(false);
    });

    it('should not show the status filter on the feedback page', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        expect(screen.queryByTestId('toolbar-filter-published')).not.toBeInTheDocument();
    });

    describe('translation indicators and language/translation filtering', () => {
        const english = { id: 2, code: 'en', name: 'English' };
        let originalLocalizationValues: typeof mockLocalizationValues;

        beforeEach(() => {
            originalLocalizationValues = mockLocalizationValues;
        });

        afterEach(() => {
            mockLocalizationValues = originalLocalizationValues;
        });

        it('sends translationStatusFilter to the API and no language param', async () => {
            mockLocalizationValues = {
                ...mockLocalizationValues,
                translationStatusFilter: TranslationStatusFilter.Missing,
            };

            render(<FeedbackPageAdmin />);

            await waitFor(() => {
                expect(mockFeedbackApi.fetchHistory).toHaveBeenCalledWith(
                    mockAdminClient,
                    expect.objectContaining({ translationStatusFilter: TranslationStatusFilter.Missing }),
                );
            });
            const params = mockFeedbackApi.fetchHistory.mock.calls[0][1];
            expect(params).not.toHaveProperty('language');
        });

        it('shows the English text and an EN indicator per record when English is selected', async () => {
            mockLocalizationValues = { ...mockLocalizationValues, selectedLanguage: english };
            mockFeedbackApi.fetchHistory.mockResolvedValue({
                ...mockHistoryData,
                items: [
                    {
                        ...mockHistoryData.items[0],
                        localizations: [
                            {
                                language: english,
                                translationStatus: TranslationStatus.Relevant,
                                title: 'Story 1',
                                story: 'Story 1 text',
                            },
                        ],
                    },
                    mockHistoryData.items[1],
                ],
            });

            render(<FeedbackPageAdmin />);

            await waitFor(() => {
                expect(screen.getByText('Story 1')).toBeInTheDocument();
            });
            expect(screen.getByText('Історія 2')).toBeInTheDocument();
            expect(screen.getAllByText('EN')).toHaveLength(2);
        });

        it('refetches the list after a translation is saved while a translation filter is active', async () => {
            mockLocalizationValues = {
                ...mockLocalizationValues,
                translationStatusFilter: TranslationStatusFilter.Missing,
            };
            mockAdminClient.post.mockResolvedValueOnce({
                data: {
                    entityId: 1,
                    title: 'Success Story',
                    story: 'English story text',
                    localizationInfoDto: { id: 2, code: 'en', name: 'English' },
                    translationStatus: TranslationStatus.Relevant,
                },
            });

            render(<FeedbackPageAdmin />);

            await waitFor(() => {
                expect(screen.getByText('Історія 1')).toBeInTheDocument();
            });
            expect(mockFeedbackApi.fetchHistory).toHaveBeenCalledTimes(1);

            fireEvent.click(screen.getAllByRole('button', { name: FEEDBACK_TEXT.ACTIONS.TRANSLATE })[0]);
            fireEvent.change(screen.getByLabelText(/Заголовок/), { target: { value: 'Success Story' } });
            fireEvent.change(screen.getByLabelText(/Історія/), { target: { value: 'English story text' } });

            const saveBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE_TRANSLATION });
            await waitFor(() => expect(saveBtn).toBeEnabled());
            fireEvent.click(saveBtn);

            await waitFor(() => {
                expect(mockFeedbackApi.fetchHistory).toHaveBeenCalledTimes(2);
            });
            expect(mockAddToast).toHaveBeenCalledWith(FEEDBACK_TEXT.MESSAGE.SUCCESS_TRANSLATE, ToastType.Success);
        });
    });

    it('should show error container when fetching items fails and allow retrying', async () => {
        mockFeedbackApi.fetchHistory.mockRejectedValueOnce(new Error('Network error'));

        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByTestId('feedback-error-container')).toBeInTheDocument();
            expect(screen.getByText(FEEDBACK_TEXT.MESSAGE.FAIL_TO_FETCH_ITEMS)).toBeInTheDocument();
        });

        // Click retry button
        const retryBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN });
        fireEvent.click(retryBtn);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });
    });

    it('should handle reordering items and call FeedbackApi.reorderFeedback', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const reorderBtn = screen.getByTestId('trigger-reorder-1');
        fireEvent.click(reorderBtn);

        expect(mockFeedbackApi.reorderFeedback).toHaveBeenCalledWith(mockAdminClient, FeedbackCategory.HISTORY, [2, 1]);
    });

    const setupReorderFailure = async () => {
        mockFeedbackApi.reorderFeedback.mockRejectedValueOnce(new Error('Reorder failure'));

        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const reorderBtn = screen.getByTestId('trigger-reorder-1');
        fireEvent.click(reorderBtn);

        await waitFor(() => {
            expect(screen.getByText(FEEDBACK_TEXT.MESSAGE.FAIL_TO_REORDER)).toBeInTheDocument();
        });
    };

    it('should display error message if reordering fails', async () => {
        await setupReorderFailure();
    });

    it('should retry reordering with preserved category and orderedIds when retry button is clicked', async () => {
        await setupReorderFailure();

        mockFeedbackApi.fetchHistory.mockClear();
        mockFeedbackApi.reorderFeedback.mockClear();
        mockFeedbackApi.reorderFeedback.mockResolvedValueOnce(undefined);

        const retryBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN });
        fireEvent.click(retryBtn);

        await waitFor(() => {
            expect(mockFeedbackApi.reorderFeedback).toHaveBeenCalledWith(
                mockAdminClient,
                FeedbackCategory.HISTORY,
                [2, 1],
            );
            expect(mockFeedbackApi.fetchHistory).not.toHaveBeenCalled();
            expect(screen.queryByText(FEEDBACK_TEXT.MESSAGE.FAIL_TO_REORDER)).not.toBeInTheDocument();
        });
    });

    it('should keep error message if reorder retry fails again', async () => {
        await setupReorderFailure();

        mockFeedbackApi.reorderFeedback.mockClear();
        mockFeedbackApi.reorderFeedback.mockRejectedValueOnce(new Error('Reorder retry failure'));

        const retryBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN });
        fireEvent.click(retryBtn);

        await waitFor(() => {
            expect(mockFeedbackApi.reorderFeedback).toHaveBeenCalledWith(
                mockAdminClient,
                FeedbackCategory.HISTORY,
                [2, 1],
            );
            expect(screen.getByText(FEEDBACK_TEXT.MESSAGE.FAIL_TO_REORDER)).toBeInTheDocument();
        });
    });

    it('should guard against race conditions when switching categories quickly', async () => {
        let resolveHistoryPromise: (val: any) => void;
        const delayedHistoryPromise = new Promise((resolve) => {
            resolveHistoryPromise = resolve;
        });

        mockFeedbackApi.fetchHistory.mockReturnValueOnce(delayedHistoryPromise as any);
        mockFeedbackApi.fetchReviews.mockResolvedValueOnce(mockReviewsData);

        render(<FeedbackPageAdmin />);

        // Switch to Reviews while History request is still pending
        const reviewsTab = screen.getByText(FEEDBACK_TEXT.TABS.REVIEWS);
        fireEvent.click(reviewsTab);

        await waitFor(() => {
            expect(screen.getByText('Учасник 10')).toBeInTheDocument();
        });

        // Now late History response resolves
        await act(async () => {
            resolveHistoryPromise!(mockHistoryData);
            await new Promise((resolve) => setTimeout(resolve, 50));
        });

        expect(screen.getByText('Учасник 10')).toBeInTheDocument();
        expect(screen.queryByText('Історія 1')).not.toBeInTheDocument();
    });

    it('should invoke fetchSearchItems callback according to active category', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        mockFeedbackApi.fetchHistory.mockClear();
        const triggerSearchBtn = screen.getByTestId('toolbar-fetch-search');
        fireEvent.click(triggerSearchBtn);

        expect(mockFeedbackApi.fetchHistory).toHaveBeenCalledTimes(1);

        // Switch to Reviews and trigger search
        const reviewsTab = screen.getByText(FEEDBACK_TEXT.TABS.REVIEWS);
        fireEvent.click(reviewsTab);

        await waitFor(() => {
            expect(screen.getByText('Учасник 10')).toBeInTheDocument();
        });
        mockFeedbackApi.fetchReviews.mockClear();

        fireEvent.click(triggerSearchBtn);
        expect(mockFeedbackApi.fetchReviews).toHaveBeenCalledTimes(1);

        // Switch to Videos and trigger search
        const videosTab = screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS);
        fireEvent.click(videosTab);

        await waitFor(() => {
            expect(screen.getByText('Відео 20')).toBeInTheDocument();
        });
        mockFeedbackApi.fetchVideos.mockClear();

        fireEvent.click(triggerSearchBtn);
        expect(mockFeedbackApi.fetchVideos).toHaveBeenCalledTimes(1);
    });

    it('should trigger fetchCategoryItems when onLoadMore is called', async () => {
        mockFeedbackApi.fetchHistory.mockResolvedValueOnce(mockHistoryData);
        mockFeedbackApi.fetchHistory.mockResolvedValueOnce({
            items: [
                {
                    id: 3,
                    title: 'Історія 3',
                    story: 'Опис історії 3',
                    image: null,
                    status: VisibilityStatus.Published,
                    priority: 2,
                    localizations: [],
                },
            ],
            totalItemsCount: 3,
        });

        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const loadMoreBtn = screen.getByTestId('load-more-btn');
        fireEvent.click(loadMoreBtn);

        await waitFor(() => {
            expect(mockFeedbackApi.fetchHistory).toHaveBeenCalledTimes(2);
            expect(screen.getByText('Історія 3')).toBeInTheDocument();
        });
    });

    it('should retry fetching languages when retry button is clicked after language error', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        act(() => {
            mockLocalizationToolkitProps.setErrorState('Languages error', 'languages');
        });

        await waitFor(() => {
            expect(screen.getByText('Languages error')).toBeInTheDocument();
        });

        const retryBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN });
        fireEvent.click(retryBtn);

        expect(mockRetryFetchLanguages).toHaveBeenCalledTimes(1);
    });

    it('should handle selecting a search suggestion and clearing it', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const selectSuggestionBtn = screen.getByTestId('toolbar-select-suggestion');
        fireEvent.click(selectSuggestionBtn);

        await waitFor(() => {
            // "Test Item" comes from the mock suggestion
            expect(screen.getByText('Test Item')).toBeInTheDocument();
        });

        const clearSearchBtn = screen.getByTestId('toolbar-clear-search');
        fireEvent.click(clearSearchBtn);

        await waitFor(() => {
            // It should fetch history again and show "Історія 1"
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });
    });

    it('should keep or refresh items when clearing search without prior suggestion selection', async () => {
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const clearSearchBtn = screen.getByTestId('toolbar-clear-search');
        fireEvent.click(clearSearchBtn);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });
    });

    it('should show standard empty state when videos list is empty', async () => {
        mockFeedbackApi.fetchVideos.mockResolvedValueOnce({ items: [], totalItemsCount: 0 });
        render(<FeedbackPageAdmin />);

        await waitFor(() => {
            expect(screen.getByText('Історія 1')).toBeInTheDocument();
        });

        const videosTab = screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS);
        fireEvent.click(videosTab);

        await waitFor(() => {
            expect(screen.getByTestId('empty-state')).toHaveTextContent(COMMON_TEXT_ADMIN.LIST.NOT_FOUND);
        });
    });

    it('should open AddVideoReviewModal from the empty-state "Додати матеріал" button on the videos tab', async () => {
        const originalTranslationStatusFilter = mockLocalizationValues.translationStatusFilter;
        mockLocalizationValues = { ...mockLocalizationValues, translationStatusFilter: undefined };
        mockFeedbackApi.fetchVideos.mockResolvedValueOnce({ items: [], totalItemsCount: 0 });

        try {
            render(<FeedbackPageAdmin />);

            await waitFor(() => {
                expect(screen.getByText('Історія 1')).toBeInTheDocument();
            });

            fireEvent.click(screen.getByText(FEEDBACK_TEXT.TABS.VIDEOS));

            const emptyState = await screen.findByTestId('empty-state');
            expect(emptyState).toHaveTextContent(FEEDBACK_TEXT.LIST.NO_MATERIALS);

            const addButton = within(emptyState).getByRole('button', { name: FEEDBACK_TEXT.BUTTON.ADD_MATERIAL });
            expect(addButton).toHaveClass('btn-add');
            expect(addButton.querySelector('svg.plus-icon')).toBeInTheDocument();

            fireEvent.click(addButton);

            expect(screen.getByTestId('add-video-review-modal')).toBeInTheDocument();
            expect(mockAddToast).not.toHaveBeenCalledWith('Функція не реалізована', ToastType.Info);
        } finally {
            mockLocalizationValues = {
                ...mockLocalizationValues,
                translationStatusFilter: originalTranslationStatusFilter,
            };
        }
    });
});
