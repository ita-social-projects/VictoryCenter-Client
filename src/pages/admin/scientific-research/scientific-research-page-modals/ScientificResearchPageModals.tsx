import { UseModalsStateResult } from '@/hooks/admin/use-modals-state/useModalsState';
import { LocalizationLanguage } from '@/types/common/language';
import { ModalMode } from '@/types/admin/common';
import { ScientificPublication } from '@/types/admin/scientific-research';
import { ScientificPublicationModal } from './scientific-publication-modal/ScientificPublicationModal';
import { DeleteScientificPublicationModal } from './scientific-delete-modal/DeleteScientificPublicationModal';
import { TranslateScientificPublicationModal } from './scientific-translate-modal/TranslateScientificPublicationModal';

export interface ScientificResearchPageModalsProps {
    modalsStateControl: UseModalsStateResult<ScientificPublication>;
    translatedLanguages: LocalizationLanguage[];
    onAdd: (item: ScientificPublication) => void;
    onEdit: (item: ScientificPublication) => void;
    onDelete: (item: ScientificPublication) => void;
    onTranslate: (item: ScientificPublication) => void;
}

export const ScientificResearchPageModals = ({
    modalsStateControl,
    translatedLanguages,
    onAdd,
    onEdit,
    onDelete,
    onTranslate,
}: ScientificResearchPageModalsProps) => {
    const { modalState, closeModalActions } = modalsStateControl;
    return (
        <>
            <ScientificPublicationModal
                mode={ModalMode.Add}
                isOpen={modalState.isAddModalOpen}
                onClose={closeModalActions.closeAddItemModal}
                onAdd={onAdd}
            />
            <ScientificPublicationModal
                mode={ModalMode.Edit}
                isOpen={!!modalState.itemToEdit}
                onClose={closeModalActions.closeEditItemModal}
                publicationToEdit={modalState.itemToEdit!}
                onEdit={onEdit}
            />
            <DeleteScientificPublicationModal
                isOpen={!!modalState.itemToDelete}
                onClose={closeModalActions.closeDeleteItemModal}
                publicationToDelete={modalState.itemToDelete ?? null}
                onDelete={onDelete}
            />
            <TranslateScientificPublicationModal
                isOpen={!!modalState.itemToTranslate}
                onClose={closeModalActions.closeTranslateItemModal}
                publicationToTranslate={modalState.itemToTranslate ?? null}
                onTranslate={onTranslate}
                translatedLanguages={translatedLanguages}
            />
        </>
    );
};
