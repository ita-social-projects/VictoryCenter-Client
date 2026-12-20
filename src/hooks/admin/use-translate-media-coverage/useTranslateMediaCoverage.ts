import { useState } from 'react';
import { FEEDBACK_TEXT } from '@/const/admin/feedback';
import { TranslateMediaCoverageFormValues } from '@/pages/admin/feedback-page/components/translate-media-coverage-form/TranslateMediaCoverageForm';
import { MediaCoverageItemLocalizationsApi } from '@/services/api/admin/feedback/media-coverage-item-localizations/media-coverage-item-localizations-api';
import { MediaCoverageItemDto, MediaCoverageItemLocalization } from '@/types/admin/feedback';
import { LocalizationLanguage } from '@/types/common/language';
import { mapLocalizationDtoToModel } from '@/utils/functions/mappers/common/localization/localization-mappers';
import { useAdminClient } from '../use-admin-client/useAdminClient';
import { ModalMode } from '@/types/admin/common';

interface UseTranslateMediaCoverageParams {
    item: MediaCoverageItemDto | null;
    language: LocalizationLanguage | null;
    onSuccess: (updatedItem: MediaCoverageItemDto) => void;
    mode: ModalMode;
}

export const useTranslateMediaCoverage = ({ item, language, onSuccess, mode }: UseTranslateMediaCoverageParams) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string>('');

    const client = useAdminClient();
    const isEditMode = mode === ModalMode.Edit;

    const translateItem = async (data: TranslateMediaCoverageFormValues) => {
        if (!item || !language) return;

        try {
            setIsSubmitting(true);
            setError('');

            const localizationDto = isEditMode
                ? await MediaCoverageItemLocalizationsApi.update(client, item.id, language.id, {
                      altText: data.altText,
                  })
                : await MediaCoverageItemLocalizationsApi.create(client, {
                      entityId: item.id,
                      languageId: language.id,
                      altText: data.altText,
                  });

            const localization = mapLocalizationDtoToModel<typeof localizationDto, MediaCoverageItemLocalization>(
                localizationDto,
            );

            const otherLocalizations = (item.localizations || []).filter((loc) => loc.language.id !== language.id);

            onSuccess({ ...item, localizations: [...otherLocalizations, localization] });
        } catch (err) {
            setError(FEEDBACK_TEXT.MESSAGE.FAIL_TO_TRANSLATE);
            throw err;
        } finally {
            setIsSubmitting(false);
        }
    };

    const clearError = () => setError('');

    return {
        translateItem,
        isSubmitting,
        error,
        clearError,
    };
};
