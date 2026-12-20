import { MediaCoverageItemLocalizationsApi } from './media-coverage-item-localizations-api';
import { API_ROUTES } from '@/const/common/api-routes/main-api';
import { MediaCoverageItemLocalizationDto } from '@/types/admin/feedback';
import { LocalizationInfo, TranslationStatus } from '@/types/common/language';

const mockResponseData: MediaCoverageItemLocalizationDto = {
    entityId: 1,
    altText: 'Outlet logo',
    localizationInfoDto: { id: 2, code: 'en', name: 'English' } as LocalizationInfo,
    translationStatus: TranslationStatus.Relevant,
};

describe('MediaCoverageItemLocalizationsApi', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('create posts the payload to the localizations route and returns the response data', async () => {
        const mockClient = { post: jest.fn().mockResolvedValue({ data: mockResponseData }) };
        const payload = { entityId: 1, languageId: 2, altText: 'Outlet logo' };

        const result = await MediaCoverageItemLocalizationsApi.create(mockClient as any, payload);

        expect(mockClient.post).toHaveBeenCalledWith(API_ROUTES.MEDIA_COVERAGE_ITEM_LOCALIZATIONS.BASE, payload);
        expect(result).toEqual(mockResponseData);
    });

    it('update puts the payload to the entity and language route and returns the response data', async () => {
        const mockClient = { put: jest.fn().mockResolvedValue({ data: mockResponseData }) };

        const result = await MediaCoverageItemLocalizationsApi.update(mockClient as any, 1, 2, {
            altText: 'Outlet logo',
        });

        expect(mockClient.put).toHaveBeenCalledWith(`${API_ROUTES.MEDIA_COVERAGE_ITEM_LOCALIZATIONS.BASE}/1/2`, {
            altText: 'Outlet logo',
        });
        expect(result).toEqual(mockResponseData);
    });

    it('propagates request errors', async () => {
        const error = new Error('Network error');
        const mockClient = { post: jest.fn().mockRejectedValue(error) };

        await expect(
            MediaCoverageItemLocalizationsApi.create(mockClient as any, { entityId: 1, languageId: 2, altText: 'a' }),
        ).rejects.toThrow('Network error');
    });
});
