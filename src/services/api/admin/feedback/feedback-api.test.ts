import { FeedbackApi } from './feedback-api';
import { ImageApi } from '@/services/api/admin/image/image-api';
import { VisibilityStatus } from '@/types/admin/common';
import { FeedbackCategory } from '@/types/admin/feedback';
import { TranslationStatus, TranslationStatusFilter } from '@/types/common/language';

describe('FeedbackApi', () => {
    const mockHistoryList = Array.from({ length: 21 }).map((_, i) => ({
        id: i + 1,
        title: `Історія ${i + 1}`,
        story: `Текст історії ${i + 1}`,
        image: null,
        status: VisibilityStatus.Published,
        priority: i,
    }));

    const mockReviewsList = Array.from({ length: 21 }).map((_, i) => ({
        id: i + 1,
        authorName: `Учасник ${i + 1}`,
        text: `Текст відгуку ${i + 1}`,
        status: VisibilityStatus.Published,
        priority: i,
    }));

    const mockVideosList = Array.from({ length: 21 }).map((_, i) => ({
        id: i + 1,
        title: `Відео ${i + 1}`,
        link: `https://www.youtube.com/watch?v=video-${i + 1}`,
        status: VisibilityStatus.Published,
        priority: i,
    }));

    const mockClient = {
        get: jest.fn(),
        delete: jest.fn(),
        put: jest.fn(),
        post: jest.fn(),
    } as any;

    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        mockClient.get.mockResolvedValue({ data: mockHistoryList });
        mockClient.delete.mockResolvedValue({ data: undefined });
        mockClient.put.mockResolvedValue({ data: undefined });
        mockClient.post.mockResolvedValue({ data: undefined });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('fetchHistory', () => {
        it('should fetch history with default pagination when no params provided', async () => {
            const result = await FeedbackApi.fetchHistory(mockClient);

            expect(mockClient.get).toHaveBeenCalledWith('FeedbackHistories', { params: {} });
            expect(result.items).toHaveLength(7);
            expect(result.totalItemsCount).toBe(21);
            expect(result.items[0].id).toBe(1);
            expect(result.items[0].title).toBe('Історія 1');
        });

        it('should send translationStatusFilter as a query param when set', async () => {
            await FeedbackApi.fetchHistory(mockClient, { translationStatusFilter: TranslationStatusFilter.Missing });

            expect(mockClient.get).toHaveBeenCalledWith('FeedbackHistories', {
                params: { translationStatusFilter: TranslationStatusFilter.Missing },
            });
        });

        it('should map localizationInfoDto to language on fetched items', async () => {
            const localizationInfoDto = { id: 2, code: 'en' };
            mockClient.get.mockResolvedValue({
                data: [
                    {
                        ...mockHistoryList[0],
                        localizations: [
                            {
                                localizationInfoDto,
                                translationStatus: TranslationStatus.Relevant,
                                title: 'Story',
                                story: 'Text',
                            },
                        ],
                    },
                ],
            });

            const result = await FeedbackApi.fetchHistory(mockClient);

            expect(result.items[0].localizations[0].language).toEqual(localizationInfoDto);
        });

        it('should fetch history with custom take and skip', async () => {
            const result = await FeedbackApi.fetchHistory(mockClient, {
                take: 5,
                skip: 10,
                status: VisibilityStatus.Published,
            });

            expect(result.items).toHaveLength(5);
            expect(result.items[0].id).toBe(11);
        });

        it('should fetch history with offset and limit', async () => {
            const result = await FeedbackApi.fetchHistory(mockClient, {
                limit: 5,
                offset: 10,
            });

            expect(result.items).toHaveLength(5);
            expect(result.items[0].id).toBe(11);
        });

        it('should filter history by searchTerm', async () => {
            const result = await FeedbackApi.fetchHistory(mockClient, {
                searchTerm: 'Історія 1',
                offset: 7,
                limit: 7,
            });

            expect(result.totalItemsCount).toBe(11);
            expect(result.items.length).toBe(4);
            expect(result.items[0].title).toBe('Історія 16');
        });

        it('should return empty items when skip is greater than total items', async () => {
            const result = await FeedbackApi.fetchHistory(mockClient, {
                skip: 25,
            });

            expect(result.items).toHaveLength(0);
        });
    });

    describe('deleteFeedback', () => {
        it('should send delete request for histories', async () => {
            await FeedbackApi.deleteFeedback(mockClient, FeedbackCategory.HISTORY, 42);

            expect(mockClient.delete).toHaveBeenCalledWith('FeedbackHistories/42');
        });

        it('should send delete request for reviews', async () => {
            await FeedbackApi.deleteFeedback(mockClient, FeedbackCategory.REVIEWS, 7);

            expect(mockClient.delete).toHaveBeenCalledWith('FeedbackReviews/7');
        });

        it('should send delete request for videos', async () => {
            await FeedbackApi.deleteFeedback(mockClient, FeedbackCategory.VIDEOS, 9);

            expect(mockClient.delete).toHaveBeenCalledWith('VideoReviews/9');
        });
    });
    describe('createHistory', () => {
        it('should post new history and return response data', async () => {
            const newHistoryPayload = {
                title: 'Нова історія',
                story: 'Текст нової історії',
                imageId: 5,
                status: VisibilityStatus.Published,
            };
            const mockResponse = { id: 99, ...newHistoryPayload, image: null, priority: 0 };
            mockClient.post = jest.fn().mockResolvedValue({ data: mockResponse });

            const result = await FeedbackApi.createHistory(mockClient, newHistoryPayload);

            expect(mockClient.post).toHaveBeenCalledWith('FeedbackHistories', newHistoryPayload);
            expect(result).toEqual({ ...mockResponse, localizations: [] });
        });
    });

    describe('updateHistory', () => {
        it('should put updated history and return response data', async () => {
            const updateHistoryPayload = {
                title: 'Оновлена історія',
                story: 'Текст оновленої історії',
                imageId: 10,
                status: VisibilityStatus.Published,
            };
            const mockResponse = { id: 42, ...updateHistoryPayload, image: null, priority: 1 };
            mockClient.put = jest.fn().mockResolvedValue({ data: mockResponse });

            const result = await FeedbackApi.updateHistory(mockClient, 42, updateHistoryPayload);

            expect(mockClient.put).toHaveBeenCalledWith('FeedbackHistories/42', updateHistoryPayload);
            expect(result).toEqual({ ...mockResponse, localizations: [] });
        });

        it('should map localizations in the update response so outdated statuses keep their language', async () => {
            const localizationInfoDto = { id: 2, code: 'en' };
            mockClient.put = jest.fn().mockResolvedValue({
                data: {
                    id: 42,
                    title: 'T',
                    story: 'S',
                    image: null,
                    priority: 1,
                    status: VisibilityStatus.Published,
                    localizations: [
                        { localizationInfoDto, translationStatus: TranslationStatus.Outdated, title: 'T', story: 'S' },
                    ],
                },
            });

            const result = await FeedbackApi.updateHistory(mockClient, 42, {
                title: 'T',
                story: 'S',
                imageId: 1,
                status: VisibilityStatus.Published,
            });

            expect(result.localizations[0]).toEqual({
                language: localizationInfoDto,
                translationStatus: TranslationStatus.Outdated,
                title: 'T',
                story: 'S',
            });
        });
    });

    describe('fetchReviews', () => {
        beforeEach(() => {
            mockClient.get.mockResolvedValue({
                data: { items: mockReviewsList, totalItemsCount: mockReviewsList.length },
            });
        });

        it('should fetch reviews with default pagination when no params provided', async () => {
            const result = await FeedbackApi.fetchReviews(mockClient);

            expect(mockClient.get).toHaveBeenCalledWith('FeedbackReviews', { params: {} });
            expect(result.items).toHaveLength(7);
            expect(result.totalItemsCount).toBe(21);
            expect(result.items[0].authorName).toBe('Учасник 1');
        });

        it('should send translationStatusFilter as a query param when set', async () => {
            await FeedbackApi.fetchReviews(mockClient, { translationStatusFilter: TranslationStatusFilter.Outdated });

            expect(mockClient.get).toHaveBeenCalledWith('FeedbackReviews', {
                params: { translationStatusFilter: TranslationStatusFilter.Outdated },
            });
        });

        it('should fetch reviews with custom take and skip', async () => {
            const result = await FeedbackApi.fetchReviews(mockClient, {
                take: 3,
                skip: 5,
            });

            expect(result.items).toHaveLength(3);
            expect(result.items[0].id).toBe(6);
        });

        it('should fetch reviews with offset and limit and filter by searchTerm', async () => {
            const result = await FeedbackApi.fetchReviews(mockClient, {
                searchTerm: 'Учасник 1',
                offset: 7,
                limit: 7,
            });

            expect(result.totalItemsCount).toBe(11);
            expect(result.items.length).toBe(4);
        });

        it('should return empty items when skip is greater than total items', async () => {
            const result = await FeedbackApi.fetchReviews(mockClient, {
                skip: 25,
            });

            expect(result.items).toHaveLength(0);
        });
    });

    describe('fetchVideos', () => {
        beforeEach(() => {
            mockClient.get.mockResolvedValue({ data: mockVideosList });
        });

        it('should fetch videos with default pagination when no params provided', async () => {
            const result = await FeedbackApi.fetchVideos(mockClient);

            expect(mockClient.get).toHaveBeenCalledWith('VideoReviews', { params: {} });
            expect(result.items).toHaveLength(7);
            expect(result.totalItemsCount).toBe(21);
            expect(result.items[0].title).toBe('Відео 1');
            expect(result.items[0].link).toBe('https://www.youtube.com/watch?v=video-1');
        });

        it('should send translationStatusFilter as a query param when set', async () => {
            await FeedbackApi.fetchVideos(mockClient, { translationStatusFilter: TranslationStatusFilter.All });

            expect(mockClient.get).toHaveBeenCalledWith('VideoReviews', {
                params: { translationStatusFilter: TranslationStatusFilter.All },
            });
        });

        it('should fetch videos with custom take and skip', async () => {
            const result = await FeedbackApi.fetchVideos(mockClient, {
                take: 4,
                skip: 2,
            });

            expect(result.items).toHaveLength(4);
            expect(result.items[0].id).toBe(3);
        });

        it('should fetch videos with offset and limit and filter by searchTerm', async () => {
            const result = await FeedbackApi.fetchVideos(mockClient, {
                searchTerm: 'Відео 1',
                offset: 7,
                limit: 7,
            });

            expect(result.totalItemsCount).toBe(11);
            expect(result.items.length).toBe(4);
        });

        it('should return empty items when skip is greater than total items', async () => {
            const result = await FeedbackApi.fetchVideos(mockClient, {
                skip: 25,
            });

            expect(result.items).toHaveLength(0);
        });
    });

    describe('updateVideo', () => {
        it('should put updated video review and return response data', async () => {
            const updateVideoPayload = {
                title: 'Оновлене відео',
                link: 'https://www.youtube.com/watch?v=updated',
                status: VisibilityStatus.Published,
            };
            const mockResponse = { id: 7, ...updateVideoPayload, priority: 2 };
            mockClient.put = jest.fn().mockResolvedValue({ data: mockResponse });

            const result = await FeedbackApi.updateVideo(mockClient, 7, updateVideoPayload);

            expect(mockClient.put).toHaveBeenCalledWith('VideoReviews/7', updateVideoPayload);
            expect(result).toEqual(mockResponse);
        });
    });

    describe('reorderFeedback', () => {
        it('should send reorder request for histories', async () => {
            await FeedbackApi.reorderFeedback(mockClient, FeedbackCategory.HISTORY, [1, 2, 3]);

            expect(mockClient.put).toHaveBeenCalledWith('FeedbackHistories/reorder', { orderedIds: [1, 2, 3] });
        });

        it('should send reorder request for reviews', async () => {
            await FeedbackApi.reorderFeedback(mockClient, FeedbackCategory.REVIEWS, [1, 2, 3]);

            expect(mockClient.put).toHaveBeenCalledWith('FeedbackReviews/reorder', { orderedIds: [1, 2, 3] });
        });

        it('should send reorder request for videos', async () => {
            await FeedbackApi.reorderFeedback(mockClient, FeedbackCategory.VIDEOS, [1, 2, 3]);

            expect(mockClient.put).toHaveBeenCalledWith('VideoReviews/reorder', { orderedIds: [1, 2, 3] });
        });
    });

    describe('updateReview', () => {
        it('should send put request with review id and data', async () => {
            const updatedReview = {
                id: 5,
                authorName: 'Олена',
                text: 'Дуже вдячна центру за підтримку',
                status: VisibilityStatus.Published,
                priority: 1,
            };
            mockClient.put.mockResolvedValue({ data: updatedReview });

            const result = await FeedbackApi.updateReview(mockClient, 5, {
                authorName: 'Олена',
                text: 'Дуже вдячна центру за підтримку',
                status: VisibilityStatus.Published,
            });

            expect(mockClient.put).toHaveBeenCalledWith('FeedbackReviews/5', {
                authorName: 'Олена',
                text: 'Дуже вдячна центру за підтримку',
                status: VisibilityStatus.Published,
            });
            expect(result).toEqual({ ...updatedReview, localizations: [] });
        });
    });

    describe('createReview', () => {
        it('should send post request with review data', async () => {
            const newReview = {
                id: 7,
                authorName: 'Олена',
                text: 'Дуже вдячна центру за підтримку',
                status: VisibilityStatus.Published,
                priority: 1,
            };
            mockClient.post.mockResolvedValue({ data: newReview });

            const result = await FeedbackApi.createReview(mockClient, {
                authorName: 'Олена',
                text: 'Дуже вдячна центру за підтримку',
                status: VisibilityStatus.Published,
            });

            expect(mockClient.post).toHaveBeenCalledWith('FeedbackReviews', {
                authorName: 'Олена',
                text: 'Дуже вдячна центру за підтримку',
                status: VisibilityStatus.Published,
            });
            expect(result).toEqual(newReview);
        });
    });

    describe('createVideoReview', () => {
        it('should send post request with video data', async () => {
            const newVideo = {
                id: 9,
                title: 'Test video review',
                link: 'https://www.youtube.com/watch?v=test',
                status: VisibilityStatus.Published,
                priority: 1,
            };
            mockClient.post.mockResolvedValue({ data: newVideo });

            const result = await FeedbackApi.createVideoReview(mockClient, {
                title: 'Test video review',
                link: 'https://www.youtube.com/watch?v=test',
                status: VisibilityStatus.Published,
            });

            expect(mockClient.post).toHaveBeenCalledWith('VideoReviews', {
                title: 'Test video review',
                link: 'https://www.youtube.com/watch?v=test',
                status: VisibilityStatus.Published,
            });
            expect(result).toEqual(newVideo);
        });
    });

    describe('media coverage', () => {
        const mockMediaCoverageList = Array.from({ length: 9 }).map((_, i) => ({
            id: i + 1,
            image: { id: 100 + i, url: `https://cdn.example.com/${i + 1}.png`, mimeType: 'image/png' },
            externalUrl: `https://news${i + 1}.example.com/article`,
            altText: `Видання ${i + 1}`,
            status: VisibilityStatus.Published,
            priority: i + 1,
            localizations: [
                {
                    entityId: i + 1,
                    language: { id: 2, code: 'en' },
                    altText: `Outlet ${i + 1}`,
                    translationStatus: TranslationStatus.Relevant,
                },
            ],
        }));

        beforeEach(() => {
            mockClient.get.mockResolvedValue({ data: mockMediaCoverageList });
        });

        it('should fetch media coverage items and paginate them on the client', async () => {
            const result = await FeedbackApi.fetchMediaCoverage(mockClient);

            expect(mockClient.get).toHaveBeenCalledWith('MediaCoverageItems', { params: {} });
            expect(result.items).toHaveLength(7);
            expect(result.totalItemsCount).toBe(9);
            expect(result.items[0].localizations[0].language).toEqual({ id: 2, code: 'en' });
        });

        it('should send translationStatusFilter as a query param when set', async () => {
            await FeedbackApi.fetchMediaCoverage(mockClient, {
                translationStatusFilter: TranslationStatusFilter.Missing,
            });

            expect(mockClient.get).toHaveBeenCalledWith('MediaCoverageItems', {
                params: { translationStatusFilter: TranslationStatusFilter.Missing },
            });
        });

        it('should search by alt text and by external url', async () => {
            const byAltText = await FeedbackApi.fetchMediaCoverage(mockClient, { searchTerm: 'Видання 3' });
            const byUrl = await FeedbackApi.fetchMediaCoverage(mockClient, { searchTerm: 'https://news4' });

            expect(byAltText.items.map((item) => item.id)).toEqual([3]);
            expect(byUrl.items.map((item) => item.id)).toEqual([4]);
        });

        it('should post a new media coverage item and map the response', async () => {
            const request = {
                imageId: 101,
                externalUrl: 'https://news.example.com/a',
                altText: 'Alt',
                status: VisibilityStatus.Draft,
            };
            mockClient.post.mockResolvedValue({ data: mockMediaCoverageList[0] });

            const result = await FeedbackApi.createMediaCoverage(mockClient, request);

            expect(mockClient.post).toHaveBeenCalledWith('MediaCoverageItems', request);
            expect(result.id).toBe(1);
            expect(result.localizations[0].language).toEqual({ id: 2, code: 'en' });
        });

        it('should put an updated media coverage item and map the response', async () => {
            const request = {
                imageId: 101,
                externalUrl: 'https://news.example.com/b',
                altText: 'Alt',
                status: VisibilityStatus.Published,
            };
            mockClient.put.mockResolvedValue({ data: mockMediaCoverageList[1] });

            const result = await FeedbackApi.updateMediaCoverage(mockClient, 2, request);

            expect(mockClient.put).toHaveBeenCalledWith('MediaCoverageItems/2', request);
            expect(result.id).toBe(2);
        });

        it('should delete and reorder through the media coverage route', async () => {
            await FeedbackApi.deleteFeedback(mockClient, FeedbackCategory.MEDIA_COVERAGE, 5);
            await FeedbackApi.reorderFeedback(mockClient, FeedbackCategory.MEDIA_COVERAGE, [3, 1, 2]);

            expect(mockClient.delete).toHaveBeenCalledWith('MediaCoverageItems/5');
            expect(mockClient.put).toHaveBeenCalledWith('MediaCoverageItems/reorder', { orderedIds: [3, 1, 2] });
        });

        describe('saveMediaCoverage', () => {
            const newImage = { base64: 'abc', mimeType: 'image/png' };
            const existingItem = mockMediaCoverageList[0] as any;
            const existingImageId = existingItem.image.id;
            const saveData = (image: any = newImage) => ({
                image,
                externalUrl: 'https://news.example.com/a',
                altText: 'Alt',
                status: VisibilityStatus.Published,
            });

            let postImageSpy: jest.SpyInstance;
            let deleteImageSpy: jest.SpyInstance;

            beforeEach(() => {
                postImageSpy = jest.spyOn(ImageApi, 'post').mockResolvedValue({ id: 500 } as any);
                deleteImageSpy = jest.spyOn(ImageApi, 'delete').mockResolvedValue(undefined);
                mockClient.post.mockResolvedValue({ data: mockMediaCoverageList[0] });
                mockClient.put.mockResolvedValue({ data: mockMediaCoverageList[0] });
            });

            afterEach(() => {
                postImageSpy.mockRestore();
                deleteImageSpy.mockRestore();
            });

            it('uploads the image and creates the item with the new image id', async () => {
                const result = await FeedbackApi.saveMediaCoverage(mockClient, saveData());

                expect(postImageSpy).toHaveBeenCalledWith(mockClient, newImage);
                expect(mockClient.post).toHaveBeenCalledWith('MediaCoverageItems', {
                    imageId: 500,
                    externalUrl: 'https://news.example.com/a',
                    altText: 'Alt',
                    status: VisibilityStatus.Published,
                });
                expect(deleteImageSpy).not.toHaveBeenCalled();
                expect(result.id).toBe(1);
            });

            it('deletes the uploaded image when creating the item fails', async () => {
                const error = new Error('create failed');
                mockClient.post.mockRejectedValue(error);

                await expect(FeedbackApi.saveMediaCoverage(mockClient, saveData())).rejects.toBe(error);

                expect(deleteImageSpy).toHaveBeenCalledTimes(1);
                expect(deleteImageSpy).toHaveBeenCalledWith(mockClient, 500);
            });

            it('uploads a replacement as a new image and deletes the old one after the update succeeds', async () => {
                await FeedbackApi.saveMediaCoverage(mockClient, saveData(), existingItem);

                expect(mockClient.put).toHaveBeenCalledWith(
                    'MediaCoverageItems/1',
                    expect.objectContaining({ imageId: 500 }),
                );
                expect(deleteImageSpy).toHaveBeenCalledTimes(1);
                expect(deleteImageSpy).toHaveBeenCalledWith(mockClient, existingImageId);
                expect(postImageSpy.mock.invocationCallOrder[0]).toBeLessThan(
                    mockClient.put.mock.invocationCallOrder[0],
                );
                expect(mockClient.put.mock.invocationCallOrder[0]).toBeLessThan(
                    deleteImageSpy.mock.invocationCallOrder[0],
                );
            });

            it('keeps the old image and deletes the new one when the update fails', async () => {
                const error = new Error('update failed');
                mockClient.put.mockRejectedValue(error);

                await expect(FeedbackApi.saveMediaCoverage(mockClient, saveData(), existingItem)).rejects.toBe(error);

                expect(deleteImageSpy).toHaveBeenCalledTimes(1);
                expect(deleteImageSpy).toHaveBeenCalledWith(mockClient, 500);
            });

            it('keeps the current image id without uploading when the image is unchanged', async () => {
                await FeedbackApi.saveMediaCoverage(mockClient, saveData(existingItem.image), existingItem);

                expect(postImageSpy).not.toHaveBeenCalled();
                expect(mockClient.put).toHaveBeenCalledWith(
                    'MediaCoverageItems/1',
                    expect.objectContaining({ imageId: existingImageId }),
                );
                expect(deleteImageSpy).not.toHaveBeenCalled();
            });

            it('does not save the item or delete anything when the image upload fails', async () => {
                const error = new Error('upload failed');
                postImageSpy.mockRejectedValue(error);

                await expect(FeedbackApi.saveMediaCoverage(mockClient, saveData(), existingItem)).rejects.toBe(error);

                expect(mockClient.put).not.toHaveBeenCalled();
                expect(deleteImageSpy).not.toHaveBeenCalled();
            });

            it('still resolves with the saved item when deleting the old image fails', async () => {
                deleteImageSpy.mockRejectedValue(new Error('delete failed'));

                const result = await FeedbackApi.saveMediaCoverage(mockClient, saveData(), existingItem);

                expect(result.id).toBe(1);
            });
        });

        describe('deleteMediaCoverage', () => {
            const item = mockMediaCoverageList[2] as any;
            let deleteImageSpy: jest.SpyInstance;

            beforeEach(() => {
                deleteImageSpy = jest.spyOn(ImageApi, 'delete').mockResolvedValue(undefined);
            });

            afterEach(() => {
                deleteImageSpy.mockRestore();
            });

            it('deletes the item and then its image', async () => {
                await FeedbackApi.deleteMediaCoverage(mockClient, item);

                expect(mockClient.delete).toHaveBeenCalledWith('MediaCoverageItems/3');
                expect(deleteImageSpy).toHaveBeenCalledWith(mockClient, item.image.id);
                expect(mockClient.delete.mock.invocationCallOrder[0]).toBeLessThan(
                    deleteImageSpy.mock.invocationCallOrder[0],
                );
            });

            it('keeps the image when deleting the item fails', async () => {
                const error = new Error('delete item failed');
                mockClient.delete.mockRejectedValue(error);

                await expect(FeedbackApi.deleteMediaCoverage(mockClient, item)).rejects.toBe(error);
                expect(deleteImageSpy).not.toHaveBeenCalled();
            });

            it('resolves when the item is deleted but deleting its image fails', async () => {
                deleteImageSpy.mockRejectedValue(new Error('delete image failed'));

                await expect(FeedbackApi.deleteMediaCoverage(mockClient, item)).resolves.toBeUndefined();
            });

            it('skips image deletion when the item has no stored image', async () => {
                await FeedbackApi.deleteMediaCoverage(mockClient, { ...item, image: null });

                expect(deleteImageSpy).not.toHaveBeenCalled();
            });
        });
    });
});
