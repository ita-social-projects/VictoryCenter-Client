import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { VisibilityStatus } from '@/types/admin/common';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';
import { createDeferred, createPublication } from '@/utils/mock-data/admin/scientific-research';
import { DeleteScientificPublicationModal } from './DeleteScientificPublicationModal';

jest.mock('@/components/common/modal/Modal', () => ({
    Modal: require('@/utils/mock-data/admin/component-mocks').ModalMock,
}));
jest.mock('@/components/admin/button/Button', () => ({
    Button: require('@/utils/mock-data/admin/component-mocks').ButtonMock,
}));
const mockClient = {};
jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({ useAdminClient: () => mockClient }));
jest.mock('@/services/api/admin/scientific-research/scientific-research-api', () => ({
    ScientificPublicationsApi: { delete: jest.fn() },
}));

describe('DeleteScientificPublicationModal', () => {
    const onClose = jest.fn();
    const onDelete = jest.fn();
    const publication = createPublication({ id: 4 });
    const deleteMock = ScientificPublicationsApi.delete as jest.Mock;

    const renderModal = (props: Partial<React.ComponentProps<typeof DeleteScientificPublicationModal>> = {}) =>
        render(
            <DeleteScientificPublicationModal
                isOpen
                onClose={onClose}
                onDelete={onDelete}
                publicationToDelete={publication}
                {...props}
            />,
        );

    const getYes = () => screen.getByText(COMMON_TEXT_ADMIN.BUTTON.YES);
    const getNo = () => screen.getByText(COMMON_TEXT_ADMIN.BUTTON.NO);

    beforeEach(() => {
        jest.clearAllMocks();
        deleteMock.mockResolvedValue(undefined);
    });

    it('renders nothing when closed', () => {
        renderModal({ isOpen: false });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows the title and yes/no buttons', () => {
        renderModal();
        expect(screen.getByText(SCIENTIFIC_RESEARCH_TEXT.FORM.TITLE.DELETE)).toBeInTheDocument();
        expect(getYes()).toBeInTheDocument();
        expect(getNo()).toBeInTheDocument();
    });

    it.each([
        [VisibilityStatus.Published, true],
        [VisibilityStatus.Draft, false],
    ])('shows the published warning only for published items (status %s)', (status, visible) => {
        renderModal({ publicationToDelete: createPublication({ status }) });
        const warning = screen.queryByText(SCIENTIFIC_RESEARCH_TEXT.QUESTION.DELETE_PUBLISHED);
        expect(!!warning).toBe(visible);
    });

    it('deletes the publication, notifies the parent and closes', async () => {
        renderModal();
        fireEvent.click(getYes());

        await waitFor(() => expect(onDelete).toHaveBeenCalledWith(publication));
        expect(deleteMock).toHaveBeenCalledWith(4, mockClient);
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('does nothing when there is no publication', () => {
        renderModal({ publicationToDelete: null });
        fireEvent.click(getYes());

        expect(deleteMock).not.toHaveBeenCalled();
    });

    it('shows an error and keeps the modal open when deleting fails', async () => {
        deleteMock.mockRejectedValue(new Error('boom'));
        renderModal();
        fireEvent.click(getYes());

        expect(await screen.findByText(SCIENTIFIC_RESEARCH_TEXT.FORM.MESSAGE.FAIL_TO_DELETE)).toBeInTheDocument();
        expect(onDelete).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
    });

    it('prevents duplicate submissions and blocks closing while the request is pending', async () => {
        const deferred = createDeferred<void>();
        deleteMock.mockReturnValue(deferred.promise);
        renderModal();

        fireEvent.click(getYes());
        fireEvent.click(getYes());
        fireEvent.click(getNo());

        expect(deleteMock).toHaveBeenCalledTimes(1);
        expect(getYes()).toBeDisabled();
        expect(getNo()).toBeDisabled();
        expect(onClose).not.toHaveBeenCalled();

        deferred.resolve();
        await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
    });

    it('closes without deleting when "no" is clicked', () => {
        renderModal();
        fireEvent.click(getNo());

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(deleteMock).not.toHaveBeenCalled();
    });
});
