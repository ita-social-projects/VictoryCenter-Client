import { useState } from 'react';
import { Modal } from '@/components/common/modal/Modal';
import { Button } from '@/components/admin/button/Button';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { VisibilityStatus } from '@/types/admin/common';
import { ScientificPublication } from '@/types/admin/scientific-research';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';

export interface DeleteScientificPublicationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onDelete: (item: ScientificPublication) => void;
    publicationToDelete: ScientificPublication | null;
}

export const DeleteScientificPublicationModal = ({
    isOpen,
    onClose,
    onDelete,
    publicationToDelete,
}: DeleteScientificPublicationModalProps) => {
    const client = useAdminClient();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleConfirmDelete = async () => {
        if (!publicationToDelete || isSubmitting) return;
        try {
            setIsSubmitting(true);
            setError('');
            await ScientificPublicationsApi.delete(publicationToDelete.id, client);
            onDelete(publicationToDelete);
            onClose();
        } catch {
            setError(SCIENTIFIC_RESEARCH_TEXT.FORM.MESSAGE.FAIL_TO_DELETE);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        if (isSubmitting) return;
        setError('');
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose}>
            <Modal.Title>{SCIENTIFIC_RESEARCH_TEXT.FORM.TITLE.DELETE}</Modal.Title>
            <Modal.Content>
                {publicationToDelete?.status === VisibilityStatus.Published && (
                    <p className="delete-published-text">{SCIENTIFIC_RESEARCH_TEXT.QUESTION.DELETE_PUBLISHED}</p>
                )}
                {error && <div className="delete-faq-error-container">{error}</div>}
            </Modal.Content>
            <Modal.Actions>
                <Button onClick={handleClose} buttonStyle="secondary" disabled={isSubmitting}>
                    {COMMON_TEXT_ADMIN.BUTTON.NO}
                </Button>
                <Button onClick={handleConfirmDelete} buttonStyle="primary" disabled={isSubmitting}>
                    {COMMON_TEXT_ADMIN.BUTTON.YES}
                </Button>
            </Modal.Actions>
        </Modal>
    );
};
