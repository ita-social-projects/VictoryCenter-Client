import { forwardRef } from 'react';
import { VisibilityStatus } from '@/types/admin/common';
import { useFormManager } from '@/hooks/admin/use-form-manager/useFormManager';
import { useTranslationFormDirty } from '@/hooks/admin/use-translation-form-dirty/useTranslationFormDirty';
import { InputWithCharacterLimitGroup } from '@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup';
import { FEEDBACK_TEXT, MEDIA_COVERAGE_VALIDATION } from '@/const/admin/feedback';
import {
    MEDIA_COVERAGE_TRANSLATION_BLUR_VALIDATION_FUNCTIONS,
    MEDIA_COVERAGE_TRANSLATION_VALIDATION_FUNCTIONS,
} from '@/validation/admin/feedback-translation-schema/feedback-translation-schema';
import { getNormalizedInputTextWhileTyping } from '@/utils/functions/formatters/text-formatters';
import { createTranslationFieldHandlers } from '../translation-field-handlers/createTranslationFieldHandlers';
import styles from './TranslateMediaCoverageForm.module.scss';

export interface TranslateMediaCoverageFormValues {
    altText: string;
}

export interface TranslateMediaCoverageFormErrorState {
    altText?: string;
    [key: string]: string | undefined;
}

export interface TranslateMediaCoverageFormRef {
    submit: (status?: VisibilityStatus) => Promise<void>;
    isValid: () => boolean;
    isDirty: () => boolean;
}

export interface TranslateMediaCoverageFormProps {
    onSubmit: (data: TranslateMediaCoverageFormValues) => void | Promise<void>;
    initialData?: TranslateMediaCoverageFormValues | null;
    formDisabled?: boolean;
    onValidationChange?: (isValid: boolean) => void;
    onDirtyChange?: (isDirty: boolean) => void;
}

const DEFAULT_FORM_STATE: TranslateMediaCoverageFormValues = {
    altText: '',
};

const validateForm = (formState: TranslateMediaCoverageFormValues): TranslateMediaCoverageFormErrorState => ({
    altText: MEDIA_COVERAGE_TRANSLATION_BLUR_VALIDATION_FUNCTIONS.validateAltText(formState.altText),
});

export const TranslateMediaCoverageForm = forwardRef<TranslateMediaCoverageFormRef, TranslateMediaCoverageFormProps>(
    ({ initialData = null, onSubmit, formDisabled, onValidationChange, onDirtyChange }, ref) => {
        const { formState, setFormState, errors, setErrors, isSubmitting } = useFormManager<
            TranslateMediaCoverageFormValues,
            TranslateMediaCoverageFormErrorState
        >({
            defaultFormState: DEFAULT_FORM_STATE,
            initialData,
            validateForm: (state) => validateForm(state),
            onValidationChange,
            ref,
            onSubmit: (data) => onSubmit(data),
        });

        useTranslationFormDirty(formState, initialData, DEFAULT_FORM_STATE, onDirtyChange);

        const altTextField = createTranslationFieldHandlers(
            (altText) => setFormState((prev) => ({ ...prev, altText })),
            (error) => setErrors((prev) => ({ ...prev, altText: error })),
            MEDIA_COVERAGE_TRANSLATION_VALIDATION_FUNCTIONS.validateAltText,
            MEDIA_COVERAGE_TRANSLATION_BLUR_VALIDATION_FUNCTIONS.validateAltText,
        );

        return (
            <form
                onSubmit={(e) => e.preventDefault()}
                className={styles.form}
                data-testid="translate-media-coverage-form"
                noValidate
            >
                <div className={styles['form-group']}>
                    <InputWithCharacterLimitGroup
                        label={FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.LABEL.ALT_TEXT}
                        isRequired
                        value={formState.altText}
                        onChange={altTextField.handleChange}
                        onBlur={altTextField.handleBlur(formState.altText)}
                        id="media-coverage-translation-alt-text"
                        name="altText"
                        maxLength={MEDIA_COVERAGE_VALIDATION.altText.max}
                        disabled={isSubmitting || formDisabled}
                        error={errors.altText}
                        maxLimitWarning={MEDIA_COVERAGE_VALIDATION.altText.getMaxError()}
                        normalizeValue={getNormalizedInputTextWhileTyping}
                        showCounterBelow
                        rows={1}
                        autoGrow
                    />
                </div>
            </form>
        );
    },
);

TranslateMediaCoverageForm.displayName = 'TranslateMediaCoverageForm';
