import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LocalizationModal } from '@/components/admin/localization-modal/LocalizationModal';
import { TranslationControls } from '@/components/admin/translation-controls/TranslationControls';
import { InputWithCharacterLimitGroup } from '@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup';
import { TextAreaWithCharacterLimitGroup } from '@/components/admin/input-groups/text-area-with-character-limit-group/TextAreaWithCharacterLimitGroup';
import { useFormManager } from '@/hooks/admin/use-form-manager/useFormManager';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { DEFAULT_LOCALE } from '@/const/common/locales';
import { SCIENTIFIC_RESEARCH_TEXT, SCIENTIFIC_RESEARCH_VALIDATION } from '@/const/admin/scientific-research';
import { SCIENTIFIC_RESEARCH_VALIDATION_FUNCTIONS as V } from '@/validation/admin/scientific-research-schema/scientific-research-schema';
import { LocalizationLanguage } from '@/types/common/language';
import { VisibilityStatus } from '@/types/admin/common';
import { ScientificPublication } from '@/types/admin/scientific-research';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';
import { mapScientificPublicationDtoToModel } from '@/utils/functions/mappers/admin/scientific-research/scientific-research-mappers';
import { ScientificPublicationLocalizationsApi } from '@/services/api/admin/scientific-research/scientific-research-localizations/scientific-research-localizations-api';

interface TranslateValues {
    title: string;
    description: string;
}
interface TranslateErrors {
    title?: string;
    description?: string;
    [key: string]: string | undefined;
}
interface TranslateFormRef {
    submit: (status?: VisibilityStatus) => Promise<void>;
    isValid: () => boolean;
    isDirty: () => boolean;
}

const DEFAULT_STATE: TranslateValues = { title: '', description: '' };

const TranslateForm = forwardRef<
    TranslateFormRef,
    {
        initialData: TranslateValues;
        onSubmit: (d: TranslateValues) => void | Promise<void>;
        onValidationChange: (v: boolean) => void;
        onDirtyChange: (v: boolean) => void;
    }
>(({ initialData, onSubmit, onValidationChange, onDirtyChange }, ref) => {
    const { formState, setFormState, errors, setErrors, isSubmitting } = useFormManager<
        TranslateValues,
        TranslateErrors
    >({
        defaultFormState: DEFAULT_STATE,
        initialData,
        validateForm: (s) => ({ title: V.validateTitle(s.title), description: V.validateDescription(s.description) }),
        onValidationChange,
        ref,
        onSubmit: (data) => onSubmit(data),
    });

    useEffect(() => {
        onDirtyChange(JSON.stringify(formState) !== JSON.stringify(initialData));
    }, [formState, initialData, onDirtyChange]);

    return (
        <form onSubmit={(e) => e.preventDefault()} noValidate data-testid="translate-scientific-research-form">
            <InputWithCharacterLimitGroup
                label={SCIENTIFIC_RESEARCH_TEXT.FORM.LABEL.TITLE}
                isRequired
                id="title"
                name="title"
                value={formState.title}
                onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                onBlur={() => setErrors((p) => ({ ...p, title: V.validateTitle(formState.title) }))}
                maxLength={SCIENTIFIC_RESEARCH_VALIDATION.title.max}
                disabled={isSubmitting}
                error={errors.title}
                showCounterBelow
            />
            <TextAreaWithCharacterLimitGroup
                label={SCIENTIFIC_RESEARCH_TEXT.FORM.LABEL.DESCRIPTION}
                id="description"
                name="description"
                isRequired
                value={formState.description}
                onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                onBlur={() => setErrors((p) => ({ ...p, description: V.validateDescription(formState.description) }))}
                rows={6}
                error={errors.description}
                maxLength={SCIENTIFIC_RESEARCH_VALIDATION.description.max}
                disabled={isSubmitting}
            />
        </form>
    );
});

interface Props {
    isOpen: boolean;
    onClose: () => void;
    publicationToTranslate: ScientificPublication | null;
    onTranslate: (item: ScientificPublication) => void;
    translatedLanguages: LocalizationLanguage[];
}

export const TranslateScientificPublicationModal = ({
    isOpen,
    onClose,
    publicationToTranslate,
    onTranslate,
    translatedLanguages,
}: Props) => {
    const client = useAdminClient();
    const formRef = useRef<TranslateFormRef>(null);
    const [isFormValid, setIsFormValid] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [language, setLanguage] = useState<LocalizationLanguage | null>(translatedLanguages?.[0] ?? null);

    useEffect(() => {
        if (translatedLanguages.length > 0 && !language) {
            setLanguage(translatedLanguages.find((l) => l.code !== DEFAULT_LOCALE) || translatedLanguages[0]);
        }
    }, [translatedLanguages, language]);

    const existing = useMemo(
        () => publicationToTranslate?.localizations.find((l) => l.language?.id === language?.id) ?? null,
        [publicationToTranslate, language],
    );
    const isEditMode = !!existing;

    const initialData = useMemo<TranslateValues>(
        () => ({ title: existing?.title ?? '', description: existing?.description ?? '' }),
        [existing],
    );

    const handleSubmit = useCallback(
        async (data: TranslateValues) => {
            if (!publicationToTranslate || !language || isSubmitting) return;
            setIsSubmitting(true);
            setError(null);
            try {
                const payload = { title: data.title.trim(), description: data.description.trim() };
                if (isEditMode) {
                    await ScientificPublicationLocalizationsApi.update(
                        client,
                        publicationToTranslate.id,
                        language.id,
                        payload,
                    );
                } else {
                    await ScientificPublicationLocalizationsApi.create(client, {
                        entityId: publicationToTranslate.id,
                        languageId: language.id,
                        ...payload,
                    });
                }
                const refreshed = await ScientificPublicationsApi.fetchById(publicationToTranslate.id, client);
                onTranslate(mapScientificPublicationDtoToModel(refreshed));
                onClose();
            } catch {
                setError(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_TRANSLATE);
            } finally {
                setIsSubmitting(false);
            }
        },
        [client, publicationToTranslate, language, isEditMode, isSubmitting, onTranslate, onClose],
    );

    if (!publicationToTranslate) return null;

    return (
        <LocalizationModal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.UPDATE_TRANSLATION
                    : COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION
            }
            onSave={() => formRef.current?.isValid() && formRef.current.submit()}
            isSubmitting={isSubmitting}
            isFormValid={isFormValid}
            checkIsDirty={() => formRef.current?.isDirty() ?? false}
            isDirty={isDirty}
        >
            <TranslationControls
                selectedLanguage={language}
                isSubmitting={isSubmitting}
                languages={translatedLanguages}
                onLanguageChange={setLanguage}
            />
            {error && (
                <div className="error-message" style={{ color: 'red', marginBottom: 10 }}>
                    {error}
                </div>
            )}
            <TranslateForm
                key={language?.id}
                ref={formRef}
                initialData={initialData}
                onSubmit={handleSubmit}
                onValidationChange={setIsFormValid}
                onDirtyChange={setIsDirty}
            />
        </LocalizationModal>
    );
};
