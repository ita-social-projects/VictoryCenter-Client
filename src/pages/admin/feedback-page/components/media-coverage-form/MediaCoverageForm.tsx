import { ChangeEvent, forwardRef } from 'react';
import { Controller, useForm, UseFormClearErrors } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { InputLabel } from '@/components/admin/input-label/InputLabel';
import { InputWithCharacterLimitGroup } from '@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup';
import { ImageInput } from '@/components/admin/image-input/ImageInput';
import { FEEDBACK_TEXT, MEDIA_COVERAGE_VALIDATION } from '@/const/admin/feedback';
import { IMAGE_VALIDATION } from '@/const/admin/image';
import { VisibilityStatus } from '@/types/admin/common';
import { useFeedbackForm } from '@/hooks/admin/use-feedback-form/useFeedbackForm';
import { GenericFormRef } from '@/hooks/admin/use-generic-modal/useGenericModal';
import {
    getNormalizedInputText,
    getNormalizedInputTextWhileTyping,
} from '@/utils/functions/formatters/text-formatters';
import {
    MediaCoverageFormValues,
    MediaCoverageValidationSchema,
} from '@/validation/admin/media-coverage-schema/media-coverage-schema';
import styles from './MediaCoverageForm.module.scss';

export interface MediaCoverageFormProps {
    initialData: MediaCoverageFormValues | null;
    formDisabled?: boolean;
    onSubmit: (data: MediaCoverageFormValues, status: VisibilityStatus) => void;
    onValidationChange?: (isValid: boolean) => void;
}

const DEFAULT_FORM_STATE: MediaCoverageFormValues = {
    image: null,
    externalUrl: '',
    altText: '',
};

const mapImageInputError = (error: string | null): string | undefined => {
    if (!error || error === IMAGE_VALIDATION.ImageDimensionsTooLargeError) {
        return undefined;
    }
    return error;
};

const createTextFieldChangeHandler =
    (
        fieldName: 'externalUrl' | 'altText',
        onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void,
        clearErrors: UseFormClearErrors<MediaCoverageFormValues>,
    ) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        onChange(event);
        if (event.target.value === '') {
            clearErrors(fieldName);
        }
    };

export const MediaCoverageForm = forwardRef<GenericFormRef, MediaCoverageFormProps>(
    ({ initialData, formDisabled, onSubmit, onValidationChange }, ref) => {
        const form = useForm<MediaCoverageFormValues>({
            resolver: yupResolver(MediaCoverageValidationSchema),
            defaultValues: initialData ?? DEFAULT_FORM_STATE,
            mode: 'onBlur',
            reValidateMode: 'onBlur',
        });
        const {
            control,
            setError,
            clearErrors,
            formState: { errors },
        } = form;

        useFeedbackForm({ form, ref, initialData, defaultValues: DEFAULT_FORM_STATE, onSubmit, onValidationChange });

        return (
            <form
                onSubmit={(e) => e.preventDefault()}
                className={styles['media-coverage-form']}
                data-testid="media-coverage-form"
                noValidate
            >
                <div className={styles['form-group']}>
                    <InputLabel
                        htmlFor="media-coverage-image"
                        text={FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.LABEL.IMAGE}
                        isRequired
                    />
                    <Controller
                        name="image"
                        control={control}
                        render={({ field }) => (
                            <ImageInput
                                id="media-coverage-image"
                                name={field.name}
                                value={field.value}
                                onChange={(img) => {
                                    field.onChange(img);
                                    clearErrors('image');
                                    field.onBlur();
                                }}
                                setError={(err) => {
                                    const mapped = mapImageInputError(err);
                                    if (mapped) {
                                        setError('image', { type: 'manual', message: mapped });
                                    } else {
                                        clearErrors('image');
                                    }
                                }}
                                label={FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.PLACEHOLDER.IMAGE_LABEL}
                                subText={FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.PLACEHOLDER.IMAGE_SUBTEXT}
                                minWidth={MEDIA_COVERAGE_VALIDATION.image.minWidth}
                                minHeight={MEDIA_COVERAGE_VALIDATION.image.minHeight}
                                enableCrop={false}
                                disabled={formDisabled}
                            />
                        )}
                    />
                    {errors.image?.message && <span className={styles.error}>{errors.image.message}</span>}
                </div>

                <div className={styles['form-group']}>
                    <Controller
                        name="externalUrl"
                        control={control}
                        render={({ field }) => (
                            <InputWithCharacterLimitGroup
                                id="media-coverage-external-url"
                                name={field.name}
                                label={FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.LABEL.EXTERNAL_URL}
                                value={field.value}
                                onChange={createTextFieldChangeHandler('externalUrl', field.onChange, clearErrors)}
                                onBlur={() => {
                                    field.onChange(getNormalizedInputText(field.value));
                                    field.onBlur();
                                }}
                                maxLength={MEDIA_COVERAGE_VALIDATION.externalUrl.max}
                                isRequired
                                showCounterBelow
                                maxLimitWarning={MEDIA_COVERAGE_VALIDATION.externalUrl.getMaxError()}
                                error={errors.externalUrl?.message}
                                disabled={formDisabled}
                                normalizeValue={getNormalizedInputTextWhileTyping}
                            />
                        )}
                    />
                </div>

                <div className={styles['form-group']}>
                    <Controller
                        name="altText"
                        control={control}
                        render={({ field }) => (
                            <InputWithCharacterLimitGroup
                                id="media-coverage-alt-text"
                                name={field.name}
                                label={FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.LABEL.ALT_TEXT}
                                value={field.value}
                                onChange={createTextFieldChangeHandler('altText', field.onChange, clearErrors)}
                                onBlur={field.onBlur}
                                maxLength={MEDIA_COVERAGE_VALIDATION.altText.max}
                                isRequired
                                showCounterBelow
                                maxLimitWarning={MEDIA_COVERAGE_VALIDATION.altText.getMaxError()}
                                error={errors.altText?.message}
                                disabled={formDisabled}
                                normalizeValue={getNormalizedInputTextWhileTyping}
                            />
                        )}
                    />
                </div>
            </form>
        );
    },
);

MediaCoverageForm.displayName = 'MediaCoverageForm';
