import { AxiosInstance } from 'axios';
import { PaginationResult, VisibilityStatus } from '@/types/admin/common';
import {
    CreateFeedbackHistoryDto,
    UpdateFeedbackHistoryDto,
    FeedbackCategory,
    FeedbackHistoryDto,
    FeedbackHistoryLocalization,
    FeedbackHistoryLocalizationDto,
    FeedbackHistoryResponseDto,
    FeedbackReviewDto,
    FeedbackReviewLocalization,
    FeedbackReviewLocalizationDto,
    FeedbackReviewResponseDto,
    FeedbackVideoDto,
    FeedbackVideoLocalization,
    FeedbackVideoLocalizationDto,
    FeedbackVideoResponseDto,
    CreateMediaCoverageItemDto,
    MediaCoverageItemDto,
    MediaCoverageItemLocalization,
    MediaCoverageItemLocalizationDto,
    MediaCoverageItemResponseDto,
    UpdateMediaCoverageItemDto,
    MediaCoverageItemSaveData,
} from '@/types/admin/feedback';
import { Image, ImageValues } from '@/types/common/image';
import { TranslationStatusFilter } from '@/types/common/language';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { ImageApi } from '@/services/api/admin/image/image-api';
import { mapEntityWithLocalizations } from '@/utils/functions/mappers/common/localization/localization-mappers';

export interface FeedbackFetchParams {
    status?: VisibilityStatus;
    translationStatusFilter?: TranslationStatusFilter;
    skip?: number;
    take?: number;
    offset?: number;
    limit?: number;
    searchTerm?: string;
}

type SearchField = string | null | undefined;

const matchesPrefix = (text: SearchField, query: string): boolean => {
    const q = query.trim().toLowerCase();
    if (!q || !text) return false;
    return text.toLowerCase().startsWith(q);
};

const filterAndPaginate = <T extends { status: VisibilityStatus }>(
    items: T[],
    params: FeedbackFetchParams | undefined,
    getSearchFields: (item: T) => SearchField[],
): PaginationResult<T> => {
    const take = params?.take ?? params?.limit ?? 7;
    const skip = params?.skip ?? params?.offset ?? 0;

    let filteredItems = items;

    if (params?.status !== undefined) {
        filteredItems = filteredItems.filter((item) => item.status === params.status);
    }

    if (params?.searchTerm) {
        const searchTerm = params.searchTerm;
        filteredItems = filteredItems.filter((item) =>
            getSearchFields(item).some((field) => matchesPrefix(field, searchTerm)),
        );
    }

    const totalItemsCount = filteredItems.length;
    const data = filteredItems.slice(skip, skip + take);

    return { items: data, totalItemsCount };
};

const CATEGORY_ROUTES: Record<FeedbackCategory, string> = {
    [FeedbackCategory.HISTORY]: API_ROUTES.FEEDBACK_HISTORIES.BASE,
    [FeedbackCategory.REVIEWS]: API_ROUTES.FEEDBACK_REVIEWS.BASE,
    [FeedbackCategory.VIDEOS]: API_ROUTES.VIDEO_REVIEWS.BASE,
    [FeedbackCategory.MEDIA_COVERAGE]: API_ROUTES.MEDIA_COVERAGE_ITEMS.BASE,
};

const buildRequestParams = (params: FeedbackFetchParams | undefined): Record<string, unknown> => {
    const requestParams: Record<string, unknown> = {};
    if (params?.translationStatusFilter !== undefined && params.translationStatusFilter !== null) {
        requestParams.translationStatusFilter = params.translationStatusFilter;
    }
    return requestParams;
};

const mapHistory = (item: FeedbackHistoryResponseDto): FeedbackHistoryDto =>
    mapEntityWithLocalizations<FeedbackHistoryResponseDto, FeedbackHistoryLocalizationDto, FeedbackHistoryLocalization>(
        item,
    );

const mapReview = (item: FeedbackReviewResponseDto): FeedbackReviewDto =>
    mapEntityWithLocalizations<FeedbackReviewResponseDto, FeedbackReviewLocalizationDto, FeedbackReviewLocalization>(
        item,
    );

const mapVideo = (item: FeedbackVideoResponseDto): FeedbackVideoDto =>
    mapEntityWithLocalizations<FeedbackVideoResponseDto, FeedbackVideoLocalizationDto, FeedbackVideoLocalization>(item);

const mapMediaCoverageItem = (item: MediaCoverageItemResponseDto): MediaCoverageItemDto =>
    mapEntityWithLocalizations<
        MediaCoverageItemResponseDto,
        MediaCoverageItemLocalizationDto,
        MediaCoverageItemLocalization
    >(item);

const getStoredImageId = (image: Image | ImageValues | null | undefined): number | null =>
    image && 'id' in image ? image.id : null;

const createMediaCoverageItem = async (
    client: AxiosInstance,
    data: CreateMediaCoverageItemDto,
): Promise<MediaCoverageItemDto> => {
    const response = await client.post<MediaCoverageItemResponseDto>(API_ROUTES.MEDIA_COVERAGE_ITEMS.BASE, data);
    return mapMediaCoverageItem(response.data);
};

const updateMediaCoverageItem = async (
    client: AxiosInstance,
    id: number,
    data: UpdateMediaCoverageItemDto,
): Promise<MediaCoverageItemDto> => {
    const response = await client.put<MediaCoverageItemResponseDto>(
        `${API_ROUTES.MEDIA_COVERAGE_ITEMS.BASE}/${id}`,
        data,
    );
    return mapMediaCoverageItem(response.data);
};

export const FeedbackApi = {
    fetchHistory: async (
        client: AxiosInstance,
        params?: FeedbackFetchParams,
    ): Promise<PaginationResult<FeedbackHistoryDto>> => {
        const response = await client.get<FeedbackHistoryResponseDto[]>(API_ROUTES.FEEDBACK_HISTORIES.BASE, {
            params: buildRequestParams(params),
        });
        return filterAndPaginate(response.data.map(mapHistory), params, (item) => [item.title, item.story]);
    },
    deleteFeedback: async (client: AxiosInstance, category: FeedbackCategory, id: number): Promise<void> => {
        await client.delete(`${CATEGORY_ROUTES[category]}/${id}`);
    },
    createHistory: async (client: AxiosInstance, data: CreateFeedbackHistoryDto): Promise<FeedbackHistoryDto> => {
        const response = await client.post<FeedbackHistoryResponseDto>(API_ROUTES.FEEDBACK_HISTORIES.BASE, data);
        return mapHistory(response.data);
    },
    updateHistory: async (
        client: AxiosInstance,
        id: number,
        data: UpdateFeedbackHistoryDto,
    ): Promise<FeedbackHistoryDto> => {
        const response = await client.put<FeedbackHistoryResponseDto>(
            `${API_ROUTES.FEEDBACK_HISTORIES.BASE}/${id}`,
            data,
        );
        return mapHistory(response.data);
    },
    fetchReviews: async (
        client: AxiosInstance,
        params?: FeedbackFetchParams,
    ): Promise<PaginationResult<FeedbackReviewDto>> => {
        const response = await client.get<PaginationResult<FeedbackReviewResponseDto>>(
            API_ROUTES.FEEDBACK_REVIEWS.BASE,
            { params: buildRequestParams(params) },
        );
        return filterAndPaginate(response.data.items.map(mapReview), params, (item) => [item.authorName, item.text]);
    },
    createReview: async (
        client: AxiosInstance,
        review: { authorName: string; text: string; status: VisibilityStatus },
    ): Promise<FeedbackReviewDto> => {
        const response = await client.post<FeedbackReviewDto>(API_ROUTES.FEEDBACK_REVIEWS.BASE, review);
        return response.data;
    },
    updateReview: async (
        client: AxiosInstance,
        id: number,
        review: { authorName: string; text: string; status: VisibilityStatus },
    ): Promise<FeedbackReviewDto> => {
        const response = await client.put<FeedbackReviewResponseDto>(
            `${API_ROUTES.FEEDBACK_REVIEWS.BASE}/${id}`,
            review,
        );
        return mapReview(response.data);
    },
    createVideoReview: async (
        client: AxiosInstance,
        video: { title: string; link: string; status: VisibilityStatus },
    ): Promise<FeedbackVideoDto> => {
        const response = await client.post<FeedbackVideoDto>(API_ROUTES.VIDEO_REVIEWS.BASE, video);
        return response.data;
    },
    fetchVideos: async (
        client: AxiosInstance,
        params?: FeedbackFetchParams,
    ): Promise<PaginationResult<FeedbackVideoDto>> => {
        const response = await client.get<FeedbackVideoResponseDto[]>(API_ROUTES.VIDEO_REVIEWS.BASE, {
            params: buildRequestParams(params),
        });
        return filterAndPaginate(response.data.map(mapVideo), params, (item) => [item.title]);
    },
    updateVideo: async (
        client: AxiosInstance,
        id: number,
        data: { title: string; link: string; status: VisibilityStatus },
    ): Promise<FeedbackVideoDto> => {
        const response = await client.put<FeedbackVideoDto>(`${API_ROUTES.VIDEO_REVIEWS.BASE}/${id}`, data);
        return response.data;
    },
    fetchMediaCoverage: async (
        client: AxiosInstance,
        params?: FeedbackFetchParams,
    ): Promise<PaginationResult<MediaCoverageItemDto>> => {
        const response = await client.get<MediaCoverageItemResponseDto[]>(API_ROUTES.MEDIA_COVERAGE_ITEMS.BASE, {
            params: buildRequestParams(params),
        });
        return filterAndPaginate(response.data.map(mapMediaCoverageItem), params, (item) => [
            item.altText,
            item.externalUrl,
        ]);
    },
    createMediaCoverage: createMediaCoverageItem,
    updateMediaCoverage: updateMediaCoverageItem,
    // Upload as a new image instead of overwriting the current one, so a failed save leaves the item unchanged.
    saveMediaCoverage: async (
        client: AxiosInstance,
        data: MediaCoverageItemSaveData,
        itemToEdit?: MediaCoverageItemDto,
    ): Promise<MediaCoverageItemDto> => {
        const existingImageId = getStoredImageId(itemToEdit?.image);
        let createdImageId: number | null = null;

        try {
            if (data.image && 'base64' in data.image) {
                createdImageId = (await ImageApi.post(client, data.image)).id;
            }

            const request: CreateMediaCoverageItemDto = {
                imageId: createdImageId ?? (data.image ? existingImageId : null),
                externalUrl: data.externalUrl,
                altText: data.altText,
                status: data.status,
            };

            const savedItem = itemToEdit
                ? await updateMediaCoverageItem(client, itemToEdit.id, request)
                : await createMediaCoverageItem(client, request);

            if (createdImageId && existingImageId) {
                await Promise.allSettled([ImageApi.delete(client, existingImageId)]);
            }

            return savedItem;
        } catch (error) {
            if (createdImageId) {
                await Promise.allSettled([ImageApi.delete(client, createdImageId)]);
            }
            throw error;
        }
    },
    // The backend keeps the image record when an item is deleted and expects the client to remove it.
    deleteMediaCoverage: async (client: AxiosInstance, item: MediaCoverageItemDto): Promise<void> => {
        await client.delete(`${API_ROUTES.MEDIA_COVERAGE_ITEMS.BASE}/${item.id}`);

        const imageId = getStoredImageId(item.image);
        if (imageId) {
            await Promise.allSettled([ImageApi.delete(client, imageId)]);
        }
    },
    reorderFeedback: async (client: AxiosInstance, category: FeedbackCategory, orderedIds: number[]): Promise<void> => {
        await client.put(`${CATEGORY_ROUTES[category]}/reorder`, { orderedIds });
    },
};
