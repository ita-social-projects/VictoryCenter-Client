import { ReportsApi } from './reports-api';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import {
    ReportsMediaSettings,
    ReportsMediaSettingsDto,
    ReportsMediaSettingsUpdateRequest,
} from '@/types/admin/reports';
import { ImageApi } from '../image/image-api';
import { Image } from '@/types/common/image';
import { EMPTY_REPORTS_PROGRAM_OUTCOMES } from '@/utils/functions/mappers/admin/reports-mapper/reports-mapper';

jest.mock('../image/image-api');

const createCollectedFundsBlockDto = (overrides: Partial<ReportsMediaSettingsDto['collectedFundsBlock']> = {}) => ({
    title: 'CF Title',
    titleEn: 'CF Title UK',
    image: { id: 10, url: 'https://img/cf.png', mimeType: 'image/png' } as Image,
    imageId: 10,
    ...overrides,
});

const createChangedLivesBlockDto = (overrides: Partial<ReportsMediaSettingsDto['changedLivesBlock']> = {}) => ({
    title: 'CL Title',
    titleEn: 'CL Title UK',
    changedLives: 56,
    image: { id: 20, url: 'https://img/cl.png', mimeType: 'image/png' } as Image,
    imageId: 20,
    ...overrides,
});

const createResponseDto = (
    cfOverrides: Partial<ReportsMediaSettingsDto['collectedFundsBlock']> = {},
    clOverrides: Partial<ReportsMediaSettingsDto['changedLivesBlock']> = {},
): ReportsMediaSettingsDto => ({
    collectedFundsBlock: createCollectedFundsBlockDto(cfOverrides),
    changedLivesBlock: createChangedLivesBlockDto(clOverrides),
});

describe('ReportsApi', () => {
    const mockClient = {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
    } as any;

    const mockedImageApi = ImageApi as jest.Mocked<typeof ImageApi>;

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('getMediaSettings', () => {
        it('should fetch and map media settings', async () => {
            const dto = createResponseDto();
            mockClient.get.mockResolvedValueOnce({ data: dto });

            const result = await ReportsApi.getMediaSettings(mockClient);

            expect(mockClient.get).toHaveBeenCalledWith(API_ROUTES.REPORTS.MEDIA_SETTINGS);

            const expected: ReportsMediaSettings = {
                collectedFunds: {
                    title: 'CF Title',
                    titleEn: 'CF Title UK',
                    image: dto.collectedFundsBlock.image,
                    imageId: 10,
                },
                changedLives: {
                    title: 'CL Title',
                    titleEn: 'CL Title UK',
                    changedLives: 56,
                    image: dto.changedLivesBlock.image,
                    imageId: 20,
                },
                programOutcomes: EMPTY_REPORTS_PROGRAM_OUTCOMES,
            };
            expect(result).toEqual(expected);
        });

        it('should handle null images in response', async () => {
            const dto = createResponseDto(
                { title: 'Title', titleEn: '', image: null, imageId: null },
                { title: 'Title 2', titleEn: '', changedLives: 0, image: null, imageId: null },
            );
            mockClient.get.mockResolvedValueOnce({ data: dto });

            const result = await ReportsApi.getMediaSettings(mockClient);

            expect(result).toEqual({
                collectedFunds: { title: 'Title', titleEn: '', image: null, imageId: null },
                changedLives: { title: 'Title 2', titleEn: '', changedLives: 0, image: null, imageId: null },
                programOutcomes: EMPTY_REPORTS_PROGRAM_OUTCOMES,
            });
        });

        it('should map saved program outcomes', async () => {
            const programOutcomes = { ...EMPTY_REPORTS_PROGRAM_OUTCOMES, distressChangePercent: -39.7, npsScore: 0 };
            mockClient.get.mockResolvedValueOnce({ data: { ...createResponseDto(), programOutcomes } });

            const result = await ReportsApi.getMediaSettings(mockClient);

            expect(result.programOutcomes).toEqual(programOutcomes);
        });
    });

    describe('updateMediaSettings', () => {
        it('should update media settings with new images and delete old ones', async () => {
            const request: ReportsMediaSettingsUpdateRequest = {
                collectedFunds: {
                    title: 'New CF Title',
                    titleEn: 'New CF Title UK',
                    image: { base64: 'cf-base64', mimeType: 'image/png' },
                    imageId: 10,
                },
                changedLives: {
                    title: 'New CL Title',
                    titleEn: 'New CL Title UK',
                    changedLives: 100,
                    image: { base64: 'cl-base64', mimeType: 'image/jpeg' },
                    imageId: 20,
                },
            };

            mockedImageApi.getUpdateImageId
                .mockResolvedValueOnce({ finalImageId: 11, imageIdToDelete: 10 })
                .mockResolvedValueOnce({ finalImageId: 21, imageIdToDelete: 20 });

            const responseDto = createResponseDto(
                {
                    title: 'New CF Title',
                    titleEn: 'New CF Title UK',
                    image: { id: 11, url: 'https://img/cf-new.png', mimeType: 'image/png' },
                    imageId: 11,
                },
                {
                    title: 'New CL Title',
                    titleEn: 'New CL Title UK',
                    changedLives: 100,
                    image: { id: 21, url: 'https://img/cl-new.png', mimeType: 'image/jpeg' },
                    imageId: 21,
                },
            );
            mockClient.put.mockResolvedValueOnce({ data: responseDto });

            const result = await ReportsApi.updateMediaSettings(mockClient, request);

            expect(mockedImageApi.getUpdateImageId).toHaveBeenCalledTimes(2);
            expect(mockedImageApi.getUpdateImageId).toHaveBeenCalledWith(
                mockClient,
                request.collectedFunds.image,
                request.collectedFunds.imageId,
            );
            expect(mockedImageApi.getUpdateImageId).toHaveBeenCalledWith(
                mockClient,
                request.changedLives.image,
                request.changedLives.imageId,
            );

            expect(mockClient.put).toHaveBeenCalledWith(API_ROUTES.REPORTS.MEDIA_SETTINGS, {
                collectedFundsBlock: { title: 'New CF Title', titleEn: 'New CF Title UK', imageId: 11 },
                changedLivesBlock: {
                    title: 'New CL Title',
                    titleEn: 'New CL Title UK',
                    changedLives: 100,
                    imageId: 21,
                },
            });

            expect(mockedImageApi.delete).toHaveBeenCalledWith(mockClient, 10);
            expect(mockedImageApi.delete).toHaveBeenCalledWith(mockClient, 20);

            expect(result).toEqual({
                collectedFunds: {
                    title: 'New CF Title',
                    titleEn: 'New CF Title UK',
                    image: responseDto.collectedFundsBlock.image,
                    imageId: 11,
                },
                changedLives: {
                    title: 'New CL Title',
                    titleEn: 'New CL Title UK',
                    changedLives: 100,
                    image: responseDto.changedLivesBlock.image,
                    imageId: 21,
                },
                programOutcomes: EMPTY_REPORTS_PROGRAM_OUTCOMES,
            });
        });

        it('should not delete images when there is nothing to remove', async () => {
            const request: ReportsMediaSettingsUpdateRequest = {
                collectedFunds: { title: 'Keep Title', titleEn: 'Keep Title UK', image: null, imageId: null },
                changedLives: { title: 'Keep CL', titleEn: 'Keep CL UK', changedLives: 10, image: null, imageId: null },
            };

            mockedImageApi.getUpdateImageId
                .mockResolvedValueOnce({ finalImageId: null, imageIdToDelete: null })
                .mockResolvedValueOnce({ finalImageId: null, imageIdToDelete: null });

            const responseDto = createResponseDto(
                { title: 'Keep Title', image: null, imageId: null },
                { title: 'Keep CL', changedLives: 10, image: null, imageId: null },
            );
            mockClient.put.mockResolvedValueOnce({ data: responseDto });

            await ReportsApi.updateMediaSettings(mockClient, request);

            expect(mockedImageApi.delete).not.toHaveBeenCalled();
        });

        it('should only delete the image that changed', async () => {
            const request: ReportsMediaSettingsUpdateRequest = {
                collectedFunds: {
                    title: 'CF Title',
                    titleEn: 'CF Title UK',
                    image: { base64: 'new-cf', mimeType: 'image/png' },
                    imageId: 5,
                },
                changedLives: {
                    title: 'CL Title',
                    titleEn: 'CL Title UK',
                    changedLives: 30,
                    image: { id: 20, url: 'https://img/cl.png', mimeType: 'image/png' },
                    imageId: 20,
                },
            };

            mockedImageApi.getUpdateImageId
                .mockResolvedValueOnce({ finalImageId: 6, imageIdToDelete: 5 })
                .mockResolvedValueOnce({ finalImageId: 20, imageIdToDelete: null });

            const responseDto = createResponseDto(
                {
                    title: 'CF Title',
                    image: { id: 6, url: 'https://img/cf-new.png', mimeType: 'image/png' },
                    imageId: 6,
                },
                { title: 'CL Title', changedLives: 30 },
            );
            mockClient.put.mockResolvedValueOnce({ data: responseDto });

            await ReportsApi.updateMediaSettings(mockClient, request);

            expect(mockedImageApi.delete).toHaveBeenCalledTimes(1);
            expect(mockedImageApi.delete).toHaveBeenCalledWith(mockClient, 5);
        });

        it('should send null imageId when finalImageId is null', async () => {
            const request: ReportsMediaSettingsUpdateRequest = {
                collectedFunds: { title: 'Title', titleEn: 'Title UK', image: null, imageId: 7 },
                changedLives: { title: 'Title 2', titleEn: 'Title 2 UK', changedLives: 0, image: null, imageId: 8 },
            };

            mockedImageApi.getUpdateImageId
                .mockResolvedValueOnce({ finalImageId: null, imageIdToDelete: 7 })
                .mockResolvedValueOnce({ finalImageId: null, imageIdToDelete: 8 });

            const responseDto = createResponseDto(
                { title: 'Title', image: null, imageId: null },
                { title: 'Title 2', changedLives: 0, image: null, imageId: null },
            );
            mockClient.put.mockResolvedValueOnce({ data: responseDto });

            await ReportsApi.updateMediaSettings(mockClient, request);

            expect(mockClient.put).toHaveBeenCalledWith(API_ROUTES.REPORTS.MEDIA_SETTINGS, {
                collectedFundsBlock: { title: 'Title', titleEn: 'Title UK', imageId: null },
                changedLivesBlock: { title: 'Title 2', titleEn: 'Title 2 UK', changedLives: 0, imageId: null },
            });
        });

        it('should send program outcomes as entered when they are in the request', async () => {
            const programOutcomes = {
                ...EMPTY_REPORTS_PROGRAM_OUTCOMES,
                eventsConductedCount: 0,
                distressChangePercent: -39.7,
                npsScore: -15.5,
            };
            const request: ReportsMediaSettingsUpdateRequest = {
                collectedFunds: { title: 'Title', titleEn: 'Title UK', image: null, imageId: null },
                changedLives: { title: 'Title 2', titleEn: 'Title 2 UK', changedLives: 0, image: null, imageId: null },
                programOutcomes,
            };

            mockedImageApi.getUpdateImageId
                .mockResolvedValueOnce({ finalImageId: null, imageIdToDelete: null })
                .mockResolvedValueOnce({ finalImageId: null, imageIdToDelete: null });
            mockClient.put.mockResolvedValueOnce({ data: { ...createResponseDto(), programOutcomes } });

            const result = await ReportsApi.updateMediaSettings(mockClient, request);

            expect(mockClient.put).toHaveBeenCalledWith(API_ROUTES.REPORTS.MEDIA_SETTINGS, {
                collectedFundsBlock: { title: 'Title', titleEn: 'Title UK', imageId: null },
                changedLivesBlock: { title: 'Title 2', titleEn: 'Title 2 UK', changedLives: 0, imageId: null },
                programOutcomes,
            });
            expect(result.programOutcomes).toEqual(programOutcomes);
        });
    });
});
