import { useMemo, useRef, useState } from 'react';
import { LocalizationModal } from '@/components/admin/localization-modal/LocalizationModal';
import { BlockTitleForm, BlockTitleFormRef } from '../block-title-form/BlockTitleForm';
import { BLOCK_TITLE_TEXT } from '@/const/admin/block-titles';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';

interface EditBlockTitleModalProps {
    title: string;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (title: string) => Promise<void>;
}

export const EditBlockTitleModal = ({ title, isSubmitting, onClose, onSubmit }: EditBlockTitleModalProps) => {
    const formRef = useRef<BlockTitleFormRef>(null);
    const [isFormValid, setIsFormValid] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const initialData = useMemo(() => ({ title }), [title]);

    return (
        <LocalizationModal
            isOpen
            onClose={onClose}
            title={BLOCK_TITLE_TEXT.EDIT}
            onSave={() => formRef.current?.submit()}
            saveButtonText={COMMON_TEXT_ADMIN.BUTTON.SAVE}
            isSubmitting={isSubmitting}
            isFormValid={isFormValid}
            checkIsDirty={() => isDirty}
            isDirty={isDirty}
        >
            <BlockTitleForm
                ref={formRef}
                initialData={initialData}
                onSubmit={onSubmit}
                onValidationChange={setIsFormValid}
                onDirtyChange={setIsDirty}
            />
        </LocalizationModal>
    );
};
