import { renderHook, act } from '@testing-library/react';
import { useTranslateMediaCoverage } from './useTranslateMediaCoverage';
import { MediaCoverageItemLocalizationsApi } from '@/services/api/admin/feedback/media-coverage-item-localizations/media-coverage-item-localizations-api';
import { FEEDBACK_TEXT } from '@/const/admin/feedback';
import { LocalizationLanguage, TranslationStatus } from '@/types/common/language';
import { MediaCoverageItemDto } from '@/types/admin/feedback';
import { ModalMode, VisibilityStatus } from '@/types/admin/common';

jest.mock('@/services/api/admin/feedback/media-coverage-item-localizations/media-coverage-item-localizations-api');
jest.mock('../use-admin-client/useAdminClient', () => ({
    useAdminClient: () => ({ post: jest.fn() }),
}));

const mockedCreate = MediaCoverageItemLocalizationsApi.create as jest.MockedFunction<
    typeof MediaCoverageItemLocalizationsApi.create
>;
const mockedUpdate = MediaCoverageItemLocalizationsApi.update as jest.MockedFunction<
    typeof MediaCoverageItemLocalizationsApi.update
>;

const english: LocalizationLanguage = { id: 2, code: 'en', name: 'English' };

const otherLocalization = {
    altText: 'Logo de média',
    language: { id: 3, code: 'fr' },
    translationStatus: TranslationStatus.Relevant,
};

const itemMock: MediaCoverageItemDto = {
    id: 1,
    image: null,
    externalUrl: 'https://news.example.com',
    altText: 'Логотип',
    status: VisibilityStatus.Published,
    priority: 1,
    localizations: [
        { altText: 'Old logo', language: { id: 2, code: 'en' }, translationStatus: TranslationStatus.Outdated },
        otherLocalization,
    ],
};

const localizationDto = {
    entityId: 1,
    language: { id: 2, code: 'en' },
    altText: 'Outlet logo',
    translationStatus: TranslationStatus.Relevant,
} as any;

describe('useTranslateMediaCoverage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('creates a translation in add mode and appends it to the item', async () => {
        const onSuccess = jest.fn();
        mockedCreate.mockResolvedValue(localizationDto);
        const item = { ...itemMock, localizations: [otherLocalization] };

        const { result } = renderHook(() =>
            useTranslateMediaCoverage({ item, language: english, onSuccess, mode: ModalMode.Add }),
        );

        await act(async () => {
            await result.current.translateItem({ altText: 'Outlet logo' });
        });

        expect(mockedCreate).toHaveBeenCalledWith(expect.anything(), {
            entityId: 1,
            languageId: 2,
            altText: 'Outlet logo',
        });
        expect(onSuccess).toHaveBeenCalledWith({
            ...item,
            localizations: [
                otherLocalization,
                expect.objectContaining({ altText: 'Outlet logo', language: { id: 2, code: 'en' } }),
            ],
        });
    });

    it('updates a translation in edit mode, replacing only that language', async () => {
        const onSuccess = jest.fn();
        mockedUpdate.mockResolvedValue(localizationDto);

        const { result } = renderHook(() =>
            useTranslateMediaCoverage({ item: itemMock, language: english, onSuccess, mode: ModalMode.Edit }),
        );

        await act(async () => {
            await result.current.translateItem({ altText: 'Outlet logo' });
        });

        expect(mockedUpdate).toHaveBeenCalledWith(expect.anything(), 1, 2, { altText: 'Outlet logo' });
        const updated = onSuccess.mock.calls[0][0] as MediaCoverageItemDto;
        expect(updated.localizations).toHaveLength(2);
        expect(updated.localizations).toContainEqual(otherLocalization);
        expect(updated.localizations).toContainEqual(
            expect.objectContaining({ altText: 'Outlet logo', translationStatus: TranslationStatus.Relevant }),
        );
    });

    it('sets an error and rethrows when the request fails', async () => {
        const onSuccess = jest.fn();
        mockedCreate.mockRejectedValue(new Error('fail'));

        const { result } = renderHook(() =>
            useTranslateMediaCoverage({ item: itemMock, language: english, onSuccess, mode: ModalMode.Add }),
        );

        await act(async () => {
            await expect(result.current.translateItem({ altText: 'Outlet logo' })).rejects.toThrow('fail');
        });

        expect(result.current.error).toBe(FEEDBACK_TEXT.MESSAGE.FAIL_TO_TRANSLATE);
        expect(result.current.isSubmitting).toBe(false);
        expect(onSuccess).not.toHaveBeenCalled();

        act(() => result.current.clearError());
        expect(result.current.error).toBe('');
    });

    it('does nothing without an item or language', async () => {
        const { result } = renderHook(() =>
            useTranslateMediaCoverage({ item: null, language: english, onSuccess: jest.fn(), mode: ModalMode.Add }),
        );

        await act(async () => {
            await result.current.translateItem({ altText: 'Outlet logo' });
        });

        expect(mockedCreate).not.toHaveBeenCalled();
    });
});
