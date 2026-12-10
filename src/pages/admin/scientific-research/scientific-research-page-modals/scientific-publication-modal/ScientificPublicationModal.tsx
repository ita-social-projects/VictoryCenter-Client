import { useMemo } from 'react';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { useGenericModal } from '@/hooks/admin/use-generic-modal/useGenericModal';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { GenericModalWrapper } from '@/components/admin/generic-modal-wrapper/GenericModalWrapper';
import { ModalMode, PendingAction, VisibilityStatus } from '@/types/admin/common';
import { ScientificPublication, UpdateScientificPublicationDto } from '@/types/admin/scientific-research';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';
import { mapScientificPublicationDtoToModel } from '@/utils/functions/mappers/admin/scientific-research/scientific-research-mappers';
import { normalizeExternalUrl } from '@/validation/admin/scientific-research-schema/scientific-research-schema';
import {
    ScientificResearchForm,
    ScientificResearchFormRef,
    ScientificResearchFormValues,
} from '../../scientific-research-form/ScientificResearchForm';

interface BaseProps {
    isOpen: boolean;
    onClose: () => void;
}
interface AddProps extends BaseProps {
    mode: ModalMode.Add;
    onAdd: (item: ScientificPublication) => void;
}
interface EditProps extends BaseProps {
    mode: ModalMode.Edit;
    publicationToEdit: ScientificPublication;
    onEdit: (item: ScientificPublication) => void;
}
export type ScientificPublicationModalProps = AddProps | EditProps;

export const ScientificPublicationModal = (props: ScientificPublicationModalProps) => {
    const client = useAdminClient();
    const { isOpen, onClose, mode } = props;
    const isEditMode = mode === ModalMode.Edit;
    const publication = isEditMode ? props.publicationToEdit : undefined;
    const onSuccess = isEditMode ? props.onEdit : props.onAdd;

    const modalConfig = useMemo(
        () => ({
            mode: isEditMode ? ModalMode.Edit : ModalMode.Add,
            isOpen,
            onClose,
            entity: publication,
            closeOnDraftCancel: !isEditMode || publication?.status === VisibilityStatus.Draft,
            onSuccess: onSuccess || (() => {}),
            apiCall: async (data: UpdateScientificPublicationDto) => {
                const dto = isEditMode
                    ? await ScientificPublicationsApi.update(client, data)
                    : await ScientificPublicationsApi.create(client, data);
                return mapScientificPublicationDtoToModel(dto);
            },
            getConfirmTitle: (m: ModalMode, item: ScientificPublication | undefined, pending: PendingAction | null) => {
                if (m === ModalMode.Edit && item) {
                    if (item.status === VisibilityStatus.Published)
                        return pending === PendingAction.Draft
                            ? COMMON_TEXT_ADMIN.QUESTION.REMOVE_FROM_PUBLICATION
                            : COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES;
                    return pending === PendingAction.Draft
                        ? COMMON_TEXT_ADMIN.QUESTION.SAVE_CHANGES
                        : SCIENTIFIC_RESEARCH_TEXT.QUESTION.PUBLISH;
                }
                return pending === PendingAction.Draft
                    ? SCIENTIFIC_RESEARCH_TEXT.QUESTION.DRAFT
                    : SCIENTIFIC_RESEARCH_TEXT.QUESTION.PUBLISH;
            },
            getErrorMessage: (m: ModalMode) =>
                m === ModalMode.Edit
                    ? SCIENTIFIC_RESEARCH_TEXT.FORM.MESSAGE.FAIL_TO_UPDATE
                    : SCIENTIFIC_RESEARCH_TEXT.FORM.MESSAGE.FAIL_TO_CREATE,
            getFormKey: (m: ModalMode, item?: ScientificPublication) =>
                m === ModalMode.Edit && item?.id ? item.id : 'add',
            transformFormData: (
                form: ScientificResearchFormValues,
                status: VisibilityStatus,
                item?: ScientificPublication,
            ): UpdateScientificPublicationDto => ({
                id: isEditMode && item ? item.id : 0,
                title: form.title.trim(),
                description: form.description.trim(),
                externalUrl: normalizeExternalUrl(form.externalUrl) || null,
                status,
                file: form.pdfFile,
                removePdf: form.removePdf && !form.pdfFile,
            }),
        }),
        [isEditMode, isOpen, onClose, onSuccess, publication, client],
    );

    const modalHookData = useGenericModal<
        ScientificResearchFormValues,
        ScientificPublication,
        ScientificResearchFormRef
    >(modalConfig);

    const initialData = useMemo<ScientificResearchFormValues | null>(() => {
        if (!isEditMode || !publication) return null;
        return {
            title: publication.title,
            description: publication.description,
            externalUrl: publication.externalUrl ?? '',
            pdfFile: null,
            existingPdf: publication.pdf,
            removePdf: false,
        };
    }, [isEditMode, publication]);

    return (
        <GenericModalWrapper
            isOpen={isOpen}
            title={isEditMode ? SCIENTIFIC_RESEARCH_TEXT.FORM.TITLE.EDIT : SCIENTIFIC_RESEARCH_TEXT.FORM.TITLE.ADD}
            onClose={modalHookData.handleClose}
            onFormValidationChange={modalHookData.handleFormValidationChange}
            onFormSubmit={modalHookData.handleFormSubmit}
            onDraftSubmit={modalHookData.handleDraftSubmit}
            onPublishSubmit={modalHookData.handlePublishSubmit}
            onActionConfirm={modalHookData.handleConfirmAction}
            onActionCancel={modalHookData.handleCancelConfirmation}
            onActionDismiss={modalHookData.handleDismissConfirmation}
            onExitConfirm={modalHookData.handleConfirmClose}
            onExitCancel={modalHookData.handleCancelClose}
            buttonStates={modalHookData.buttonStates}
            formRef={modalHookData.formRef}
            isSubmitting={modalHookData.isSubmitting}
            error={modalHookData.error}
            isActionConfirmationOpen={modalHookData.showFormConfirmModal}
            isExitConfirmationOpen={modalHookData.showCloseConfirmModal}
            formKey={modalHookData.formKey}
            actionConfirmationTitle={modalHookData.formConfirmTitle}
            categories={[]}
            initialData={initialData}
            renderForm={(p) => (
                <ScientificResearchForm
                    ref={modalHookData.formRef}
                    key={p.key}
                    initialData={initialData}
                    isFormDisabled={p.formDisabled}
                    onSubmit={p.onSubmit}
                    onValidationChange={p.onValidationChange}
                />
            )}
        />
    );
};
