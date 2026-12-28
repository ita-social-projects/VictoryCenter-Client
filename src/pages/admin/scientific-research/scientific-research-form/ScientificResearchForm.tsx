import { forwardRef, useCallback, useMemo } from 'react';
import { VisibilityStatus } from '@/types/admin/common';
import { ScientificPublicationPdf } from '@/types/admin/scientific-research';
import { useFormManager } from '@/hooks/admin/use-form-manager/useFormManager';
import { InputWithCharacterLimitGroup } from '@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup';
import { TextAreaWithCharacterLimitGroup } from '@/components/admin/input-groups/text-area-with-character-limit-group/TextAreaWithCharacterLimitGroup';
import { Button } from '@/components/admin/button/Button';
import { SCIENTIFIC_RESEARCH_TEXT, SCIENTIFIC_RESEARCH_VALIDATION } from '@/const/admin/scientific-research';
import {
    normalizeExternalUrl,
    SCIENTIFIC_RESEARCH_VALIDATION_FUNCTIONS as V,
} from '@/validation/admin/scientific-research-schema/scientific-research-schema';
import styles from './ScientificResearchForm.module.scss';
import { PdfDropzone } from '@/pages/admin/reports/components/pdf-files-section/components/pdf-dropzone/PdfDropzone';

export interface ScientificResearchFormValues {
    title: string;
    description: string;
    externalUrl: string;
    pdfFile: File | null;
    existingPdf: ScientificPublicationPdf | null;
    removePdf: boolean;
}

interface ScientificResearchFormErrors {
    title?: string;
    externalUrl?: string;
    resource?: string;
    description?: string;
    [key: string]: string | undefined;
}

export interface ScientificResearchFormRef {
    submit: (status: VisibilityStatus) => Promise<void>;
    isValid: (isPublishing?: boolean) => boolean;
    isDirty: () => boolean;
}

export interface ScientificResearchFormProps {
    onSubmit: (data: ScientificResearchFormValues, status: VisibilityStatus) => void;
    initialData?: ScientificResearchFormValues | null;
    isFormDisabled?: boolean;
    onValidationChange?: (isValid: boolean) => void;
}

const hasPdf = (s: ScientificResearchFormValues) => !!s.pdfFile || (!!s.existingPdf && !s.removePdf);

const validateForm = (s: ScientificResearchFormValues): ScientificResearchFormErrors => ({
    title: V.validateTitle(s.title),
    description: V.validateDescription(s.description),
    externalUrl: V.validateUrl(s.externalUrl),
    resource: V.validateResource(hasPdf(s), s.externalUrl),
});

const formatSize = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const ScientificResearchForm = forwardRef<ScientificResearchFormRef, ScientificResearchFormProps>(
    ({ initialData = null, onSubmit, isFormDisabled, onValidationChange }, ref) => {
        const defaultFormState = useMemo<ScientificResearchFormValues>(
            () => ({ title: '', description: '', externalUrl: '', pdfFile: null, existingPdf: null, removePdf: false }),
            [],
        );

        const { formState, setFormState, errors, setErrors, isSubmitting } = useFormManager<
            ScientificResearchFormValues,
            ScientificResearchFormErrors
        >({ defaultFormState, initialData, validateForm, onSubmit, onValidationChange, ref });

        const disabled = isSubmitting || isFormDisabled;

        const handleFileSelect = useCallback(
            (file: File) => {
                setFormState((prev) => ({ ...prev, pdfFile: file }));
                setErrors((prev) => ({ ...prev, resource: undefined }));
            },
            [setFormState, setErrors],
        );

        const handleRemovePdf = useCallback(
            () =>
                setFormState((prev) =>
                    prev.pdfFile ? { ...prev, pdfFile: null } : { ...prev, removePdf: !!prev.existingPdf },
                ),
            [setFormState],
        );

        const currentPdfName =
            formState.pdfFile?.name ?? (formState.removePdf ? null : formState.existingPdf?.fileName);
        const currentPdfSize = formState.pdfFile?.size ?? formState.existingPdf?.sizeBytes;

        return (
            <form
                className={styles['scientific-research-form']}
                data-testid="scientific-research-form"
                noValidate
                autoComplete="off"
            >
                <InputWithCharacterLimitGroup
                    label={SCIENTIFIC_RESEARCH_TEXT.FORM.LABEL.TITLE}
                    isRequired
                    id="title"
                    name="title"
                    value={formState.title}
                    onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                    onBlur={() => setErrors((p) => ({ ...p, title: V.validateTitle(formState.title) }))}
                    maxLength={SCIENTIFIC_RESEARCH_VALIDATION.title.max}
                    disabled={disabled}
                    error={errors.title}
                    showCounterBelow
                />

                <TextAreaWithCharacterLimitGroup
                    label={SCIENTIFIC_RESEARCH_TEXT.FORM.LABEL.DESCRIPTION}
                    id="description"
                    name="description"
                    value={formState.description}
                    isRequired
                    onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                    onBlur={() =>
                        setErrors((p) => ({ ...p, description: V.validateDescription(formState.description) }))
                    }
                    rows={6}
                    maxLength={SCIENTIFIC_RESEARCH_VALIDATION.description.max}
                    disabled={disabled}
                    error={errors.description}
                />

                <InputWithCharacterLimitGroup
                    label={SCIENTIFIC_RESEARCH_TEXT.FORM.LABEL.EXTERNAL_URL}
                    id="externalUrl"
                    name="externalUrl"
                    value={formState.externalUrl}
                    onChange={(e) => {
                        const value = e.target.value;
                        setFormState((p) => ({ ...p, externalUrl: value }));
                        setErrors((p) => ({
                            ...p,
                            externalUrl: V.validateUrl(value) ? p.externalUrl : undefined,
                            resource: value.trim() ? undefined : p.resource,
                        }));
                    }}
                    onBlur={() => {
                        const normalized = normalizeExternalUrl(formState.externalUrl);
                        setFormState((p) => ({ ...p, externalUrl: normalized }));
                        setErrors((p) => ({
                            ...p,
                            externalUrl: V.validateUrl(normalized),
                            resource: V.validateResource(hasPdf(formState), normalized),
                        }));
                    }}
                    maxLength={SCIENTIFIC_RESEARCH_VALIDATION.externalUrl.max}
                    disabled={disabled}
                    error={errors.externalUrl ?? errors.resource}
                    showCounterBelow
                />

                <div className={styles['scientific-research-form-pdf']}>
                    <label className={styles['input-label']}>{SCIENTIFIC_RESEARCH_TEXT.FORM.LABEL.PDF}</label>
                    {currentPdfName ? (
                        <div className={styles['scientific-research-form-pdf-current']}>
                            <span>
                                {currentPdfName}
                                {currentPdfSize ? ` (${formatSize(currentPdfSize)})` : ''}
                            </span>
                            <Button type="button" buttonStyle="secondary" onClick={handleRemovePdf} disabled={disabled}>
                                {SCIENTIFIC_RESEARCH_TEXT.BUTTON.REMOVE_PDF}
                            </Button>
                        </div>
                    ) : (
                        <PdfDropzone onFileSelect={handleFileSelect} />
                    )}
                </div>
            </form>
        );
    },
);
