import { useMemo } from 'react';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { FEEDBACK_TEXT } from '@/const/admin/feedback';
import { ModalMode, PendingAction, VisibilityStatus } from '@/types/admin/common';
import { MediaCoverageItemDto } from '@/types/admin/feedback';
import { MediaCoverageFormValues } from '@/validation/admin/media-coverage-schema/media-coverage-schema';
import { getNormalizedInputText } from '@/utils/functions/formatters/text-formatters';
import { MediaCoverageForm } from '../media-coverage-form/MediaCoverageForm';
import { FeedbackFormModal, FeedbackModalProps } from '../feedback-form-modal/FeedbackFormModal';
import styles from './AddMediaCoverageModal.module.scss';

export interface MediaCoveragePayload {
    image: MediaCoverageFormValues['image'];
    externalUrl: string;
    altText: string;
    status: VisibilityStatus;
}

export interface AddMediaCoverageModalProps extends FeedbackModalProps<MediaCoverageItemDto, MediaCoveragePayload> {
    itemToEdit?: MediaCoverageItemDto;
}

const toMediaCoveragePayload = (formData: MediaCoverageFormValues, status: VisibilityStatus): MediaCoveragePayload => ({
    image: formData.image,
    externalUrl: formData.externalUrl.trim(),
    altText: getNormalizedInputText(formData.altText),
    status,
});

export const getMediaCoverageConfirmTitle = (
    mode: ModalMode,
    item: MediaCoverageItemDto | undefined,
    pendingAction: PendingAction | null,
): string => {
    const isDraft = pendingAction === PendingAction.Draft;

    if (mode === ModalMode.Edit && item) {
        if (item.status === VisibilityStatus.Published) {
            return isDraft
                ? COMMON_TEXT_ADMIN.QUESTION.REMOVE_FROM_PUBLICATION
                : COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES;
        }
        return isDraft ? COMMON_TEXT_ADMIN.QUESTION.SAVE_CHANGES : COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES;
    }

    return isDraft ? FEEDBACK_TEXT.MEDIA_COVERAGE_CONFIRM.DRAFT_NEW : FEEDBACK_TEXT.MEDIA_COVERAGE_CONFIRM.PUBLISH_NEW;
};

export const AddMediaCoverageModal = ({ itemToEdit, ...modalProps }: AddMediaCoverageModalProps) => {
    const isEditMode = modalProps.mode === ModalMode.Edit;

    const initialData = useMemo<MediaCoverageFormValues | null>(
        () =>
            isEditMode && itemToEdit
                ? { image: itemToEdit.image, externalUrl: itemToEdit.externalUrl, altText: itemToEdit.altText }
                : null,
        [isEditMode, itemToEdit],
    );

    return (
        <FeedbackFormModal
            {...modalProps}
            entity={itemToEdit}
            title={
                isEditMode
                    ? FEEDBACK_TEXT.EDIT_MEDIA_COVERAGE_MODAL.TITLE
                    : FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.TITLE
            }
            className={styles['add-media-coverage-modal']}
            initialData={initialData}
            transformFormData={toMediaCoveragePayload}
            renderForm={({ key, ...formProps }) => <MediaCoverageForm key={key} {...formProps} />}
            allowDraft
            getConfirmTitle={getMediaCoverageConfirmTitle}
        />
    );
};
