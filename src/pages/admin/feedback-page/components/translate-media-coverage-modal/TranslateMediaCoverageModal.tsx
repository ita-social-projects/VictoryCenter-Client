import { useMemo } from 'react';
import {
    TranslateMediaCoverageForm,
    TranslateMediaCoverageFormRef,
    TranslateMediaCoverageFormValues,
} from '../translate-media-coverage-form/TranslateMediaCoverageForm';
import { LocalizationModal } from '@/components/admin/localization-modal/LocalizationModal';
import { useTranslateMediaCoverage } from '@/hooks/admin/use-translate-media-coverage/useTranslateMediaCoverage';
import { useTranslationModal } from '@/hooks/admin/use-translation-modal/useTranslationModal';
import { MediaCoverageItemDto, MediaCoverageItemLocalization } from '@/types/admin/feedback';
import { LocalizationLanguage } from '@/types/common/language';
import { TranslationControls } from '@/components/admin/translation-controls/TranslationControls';

interface TranslateMediaCoverageModalProps {
    isOpen: boolean;
    onClose: () => void;
    itemToTranslate: MediaCoverageItemDto | null;
    onTranslateItem: (item: MediaCoverageItemDto) => void;
    translatedLanguages: LocalizationLanguage[];
}

export const TranslateMediaCoverageModal = ({
    isOpen,
    onClose,
    itemToTranslate,
    onTranslateItem,
    translatedLanguages,
}: TranslateMediaCoverageModalProps) => {
    const {
        formRef,
        isFormValid,
        setIsFormValid,
        isDirty,
        setIsDirty,
        language,
        setLanguage,
        existingLocalization,
        mode,
        isEditMode,
        modalTitle,
        handleSaveClick,
        checkIsDirty,
    } = useTranslationModal<MediaCoverageItemLocalization, TranslateMediaCoverageFormRef>({
        localizations: itemToTranslate?.localizations,
        translatedLanguages,
    });

    const initialData = useMemo<TranslateMediaCoverageFormValues | null>(() => {
        if (!isEditMode || !existingLocalization) return null;

        return {
            altText: existingLocalization.altText,
        };
    }, [existingLocalization, isEditMode]);

    const { translateItem, isSubmitting, error } = useTranslateMediaCoverage({
        item: itemToTranslate,
        language,
        onSuccess: (updatedItem) => {
            onTranslateItem(updatedItem);
            onClose();
        },
        mode,
    });

    const handleFormSubmit = async (data: TranslateMediaCoverageFormValues) => {
        await translateItem(data);
    };

    if (!itemToTranslate) return null;

    return (
        <LocalizationModal
            isOpen={isOpen}
            onClose={onClose}
            title={modalTitle}
            onSave={handleSaveClick}
            isSubmitting={isSubmitting}
            isFormValid={isFormValid}
            checkIsDirty={checkIsDirty}
            isDirty={isDirty}
        >
            <TranslationControls
                selectedLanguage={language}
                isSubmitting={isSubmitting}
                languages={translatedLanguages}
                onLanguageChange={setLanguage}
            />
            {error && <div className="translate-media-coverage-error">{error}</div>}

            <TranslateMediaCoverageForm
                key={language?.id}
                ref={formRef}
                onSubmit={handleFormSubmit}
                initialData={initialData}
                onValidationChange={setIsFormValid}
                onDirtyChange={setIsDirty}
            />
        </LocalizationModal>
    );
};
