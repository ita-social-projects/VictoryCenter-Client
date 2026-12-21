import { useMemo, useState } from 'react';
import { ConfirmationModal } from '@/components/admin/confirmation-modal/ConfirmationModal';
import { LocalizationModal } from '@/components/admin/localization-modal/LocalizationModal';
import { TranslationControls } from '@/components/admin/translation-controls/TranslationControls';
import { BlockTitleForm, BlockTitleFormRef } from '../block-title-form/BlockTitleForm';
import { useTranslationModal } from '@/hooks/admin/use-translation-modal/useTranslationModal';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { BlockTitleKey } from '@/const/common/block-titles';
import { BlockTitleLocalization } from '@/types/common/block-titles';
import { LocalizationLanguage } from '@/types/common/language';
import { getDefaultBlockTitle } from '@/utils/functions/block-titles/block-titles';

const DEFAULT_TRANSLATION_LOCALE = 'en';

interface TranslateBlockTitleModalProps {
    blockKey: BlockTitleKey;
    localizations: BlockTitleLocalization[];
    translationLanguages: LocalizationLanguage[];
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (title: string, language: LocalizationLanguage) => Promise<void>;
}

export const TranslateBlockTitleModal = ({
    blockKey,
    localizations,
    translationLanguages,
    isSubmitting,
    onClose,
    onSubmit,
}: TranslateBlockTitleModalProps) => {
    const [pendingLanguage, setPendingLanguage] = useState<LocalizationLanguage | null>(null);

    const languages = useMemo(
        () => [
            ...translationLanguages.filter(({ code }) => code === DEFAULT_TRANSLATION_LOCALE),
            ...translationLanguages.filter(({ code }) => code !== DEFAULT_TRANSLATION_LOCALE),
        ],
        [translationLanguages],
    );

    const {
        formRef,
        isFormValid,
        setIsFormValid,
        isDirty,
        setIsDirty,
        language,
        setLanguage,
        existingLocalization,
        modalTitle,
        handleSaveClick,
    } = useTranslationModal<BlockTitleLocalization, BlockTitleFormRef>({
        localizations,
        translatedLanguages: languages,
    });

    const initialData = useMemo(
        () => (existingLocalization ? { title: existingLocalization.title } : null),
        [existingLocalization],
    );

    if (!language) return null;

    const handleLanguageChange = (nextLanguage: LocalizationLanguage) => {
        if (isSubmitting || nextLanguage.id === language.id) return;

        if (isDirty) {
            setPendingLanguage(nextLanguage);
        } else {
            setLanguage(nextLanguage);
        }
    };

    const handleLanguageChangeConfirm = () => {
        if (pendingLanguage) setLanguage(pendingLanguage);
        setPendingLanguage(null);
    };

    const handleLanguageChangeCancel = () => setPendingLanguage(null);

    return (
        <>
            <LocalizationModal
                isOpen
                onClose={onClose}
                title={modalTitle}
                onSave={handleSaveClick}
                isSubmitting={isSubmitting}
                isFormValid={isFormValid}
                checkIsDirty={() => isDirty}
                isDirty={isDirty}
            >
                <TranslationControls
                    selectedLanguage={language}
                    isSubmitting={isSubmitting}
                    languages={languages}
                    onLanguageChange={handleLanguageChange}
                />
                <BlockTitleForm
                    key={language.id}
                    ref={formRef}
                    initialData={initialData}
                    placeholder={getDefaultBlockTitle(blockKey, language.code)}
                    onSubmit={(title) => onSubmit(title, language)}
                    onValidationChange={setIsFormValid}
                    onDirtyChange={setIsDirty}
                />
            </LocalizationModal>
            <ConfirmationModal
                isOpen={Boolean(pendingLanguage)}
                title={COMMON_TEXT_ADMIN.QUESTION.CHANGE_LANGUAGE_UNSAVED_CHANGES}
                onConfirm={handleLanguageChangeConfirm}
                onCancel={handleLanguageChangeCancel}
                onClose={handleLanguageChangeCancel}
            />
        </>
    );
};
