import { ChangeEvent, forwardRef } from 'react';
import { InputWithCharacterLimitGroup } from '@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup';
import { useFormManager } from '@/hooks/admin/use-form-manager/useFormManager';
import { useTranslationFormDirty } from '@/hooks/admin/use-translation-form-dirty/useTranslationFormDirty';
import { BLOCK_TITLE_MAX_LENGTH, BLOCK_TITLE_TEXT } from '@/const/admin/block-titles';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { VisibilityStatus } from '@/types/admin/common';
import { validateCharacterLimitOnBlur } from '@/utils/functions/character-limit-field-validation/character-limit-field-validation';
import {
    getNormalizedInputText,
    getNormalizedInputTextWhileTyping,
} from '@/utils/functions/formatters/text-formatters';

export interface BlockTitleFormValues {
    title: string;
}

export interface BlockTitleFormRef {
    submit: (status?: VisibilityStatus) => Promise<void>;
    isValid: () => boolean;
    isDirty: () => boolean;
}

type BlockTitleFormErrors = {
    title?: string;
};

interface BlockTitleFormProps {
    initialData: BlockTitleFormValues | null;
    placeholder?: string;
    onSubmit: (title: string) => Promise<void>;
    onValidationChange: (isValid: boolean) => void;
    onDirtyChange: (isDirty: boolean) => void;
}

const EMPTY_FORM: BlockTitleFormValues = { title: '' };

const MAX_LENGTH_ERROR = COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.getMaxError(BLOCK_TITLE_MAX_LENGTH);

const validateForm = ({ title }: BlockTitleFormValues): BlockTitleFormErrors => ({
    title: validateCharacterLimitOnBlur(
        title,
        1,
        BLOCK_TITLE_MAX_LENGTH,
        COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED,
        COMMON_TEXT_ADMIN.VALIDATION_MESSAGE.FIELD_REQUIRED,
        MAX_LENGTH_ERROR,
    ),
});

export const BlockTitleForm = forwardRef<BlockTitleFormRef, BlockTitleFormProps>(
    ({ initialData, placeholder, onSubmit, onValidationChange, onDirtyChange }, ref) => {
        const { formState, setFormState, errors, setErrors, isSubmitting } = useFormManager<
            BlockTitleFormValues,
            BlockTitleFormErrors
        >({
            defaultFormState: EMPTY_FORM,
            initialData,
            validateForm,
            onSubmit: ({ title }) => onSubmit(getNormalizedInputText(title)),
            onValidationChange,
            ref,
        });

        useTranslationFormDirty(formState, initialData, EMPTY_FORM, onDirtyChange);

        const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
            const values = { title: event.target.value };
            setFormState(values);
            setErrors(validateForm(values));
        };

        return (
            <form onSubmit={(event) => event.preventDefault()} noValidate>
                <InputWithCharacterLimitGroup
                    id="block-title"
                    name="title"
                    label={BLOCK_TITLE_TEXT.LABEL}
                    isRequired
                    value={formState.title}
                    onChange={handleChange}
                    maxLength={BLOCK_TITLE_MAX_LENGTH}
                    maxLimitWarning={MAX_LENGTH_ERROR}
                    normalizeValue={getNormalizedInputTextWhileTyping}
                    placeholder={placeholder}
                    disabled={isSubmitting}
                    error={errors.title}
                    showCounterBelow
                />
            </form>
        );
    },
);

BlockTitleForm.displayName = 'BlockTitleForm';
