import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { ModalMode } from '@/types/admin/common';
import { createModalsStateControl, createPublication, EN_LANGUAGE } from '@/utils/mock-data/admin/scientific-research';
import { ScientificResearchPageModals } from './ScientificResearchPageModals';

jest.mock('./scientific-publication-modal/ScientificPublicationModal', () => {
    const { ModalMode } = require('@/types/admin/common');
    return {
        ScientificPublicationModal: (p: any) => (
            <div
                data-testid={`publication-modal-${p.mode === ModalMode.Add ? 'add' : 'edit'}`}
                data-open={String(p.isOpen)}
            >
                <button onClick={p.onClose}>close</button>
                <button onClick={() => (p.mode === ModalMode.Add ? p.onAdd : p.onEdit)({ id: 5 })}>success</button>
                <span>{p.publicationToEdit?.id}</span>
            </div>
        ),
    };
});
jest.mock('./scientific-delete-modal/DeleteScientificPublicationModal', () => ({
    DeleteScientificPublicationModal: (p: any) => (
        <div data-testid="delete-modal" data-open={String(p.isOpen)}>
            <button onClick={p.onClose}>close</button>
            <button onClick={() => p.onDelete({ id: 6 })}>success</button>
            <span>{p.publicationToDelete?.id}</span>
        </div>
    ),
}));
jest.mock('./scientific-translate-modal/TranslateScientificPublicationModal', () => ({
    TranslateScientificPublicationModal: (p: any) => (
        <div data-testid="translate-modal" data-open={String(p.isOpen)} data-languages={p.translatedLanguages.length}>
            <button onClick={p.onClose}>close</button>
            <button onClick={() => p.onTranslate({ id: 7 })}>success</button>
            <span>{p.publicationToTranslate?.id}</span>
        </div>
    ),
}));

describe('ScientificResearchPageModals', () => {
    const callbacks = { onAdd: jest.fn(), onEdit: jest.fn(), onDelete: jest.fn(), onTranslate: jest.fn() };
    const publication = createPublication({ id: 3 });

    const renderModals = (state: Parameters<typeof createModalsStateControl>[0] = {}) => {
        const control = createModalsStateControl(state);
        render(
            <ScientificResearchPageModals
                modalsStateControl={control}
                translatedLanguages={[EN_LANGUAGE]}
                {...callbacks}
            />,
        );
        return control;
    };
    const isOpen = (testId: string) => screen.getByTestId(testId).getAttribute('data-open');

    beforeEach(() => jest.clearAllMocks());

    it('keeps every modal closed by default', () => {
        renderModals();
        expect(isOpen('publication-modal-add')).toBe('false');
        expect(isOpen('publication-modal-edit')).toBe('false');
        expect(isOpen('delete-modal')).toBe('false');
        expect(isOpen('translate-modal')).toBe('false');
    });

    it.each([
        ['add', { isAddModalOpen: true }, 'publication-modal-add'],
        ['edit', { itemToEdit: publication }, 'publication-modal-edit'],
        ['delete', { itemToDelete: publication }, 'delete-modal'],
        ['translate', { itemToTranslate: publication }, 'translate-modal'],
    ])('opens only the %s modal from the modal state', (_name, state, openTestId) => {
        renderModals(state);

        ['publication-modal-add', 'publication-modal-edit', 'delete-modal', 'translate-modal'].forEach((id) => {
            expect(isOpen(id)).toBe(id === openTestId ? 'true' : 'false');
        });
    });

    it('passes the selected publication and languages down', () => {
        renderModals({ itemToEdit: publication, itemToDelete: publication, itemToTranslate: publication });

        expect(screen.getByTestId('translate-modal')).toHaveAttribute('data-languages', '1');
        expect(screen.getAllByText('3')).toHaveLength(3);
    });

    it('wires every close handler to its modal action', () => {
        const view = renderModals();
        const closeButtons = screen.getAllByText('close');
        closeButtons.forEach((button) => fireEvent.click(button));

        expect(view.closeModalActions.closeAddItemModal).toHaveBeenCalledTimes(1);
        expect(view.closeModalActions.closeEditItemModal).toHaveBeenCalledTimes(1);
        expect(view.closeModalActions.closeDeleteItemModal).toHaveBeenCalledTimes(1);
        expect(view.closeModalActions.closeTranslateItemModal).toHaveBeenCalledTimes(1);
    });

    it('forwards the success callbacks', () => {
        renderModals();
        screen.getAllByText('success').forEach((button) => fireEvent.click(button));

        expect(callbacks.onAdd).toHaveBeenCalledWith({ id: 5 });
        expect(callbacks.onEdit).toHaveBeenCalledWith({ id: 5 });
        expect(callbacks.onDelete).toHaveBeenCalledWith({ id: 6 });
        expect(callbacks.onTranslate).toHaveBeenCalledWith({ id: 7 });
    });

    it('uses the add and edit modes for the two publication modals', () => {
        renderModals();
        expect(ModalMode.Add).not.toBe(ModalMode.Edit);
        expect(screen.getByTestId('publication-modal-add')).toBeInTheDocument();
        expect(screen.getByTestId('publication-modal-edit')).toBeInTheDocument();
    });
});
