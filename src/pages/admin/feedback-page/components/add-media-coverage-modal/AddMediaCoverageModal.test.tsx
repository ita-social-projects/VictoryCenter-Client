import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { FEEDBACK_TEXT, MEDIA_COVERAGE_VALIDATION } from '@/const/admin/feedback';
import { ModalMode, PendingAction, VisibilityStatus } from '@/types/admin/common';
import { MediaCoverageItemDto } from '@/types/admin/feedback';
import {
    AddMediaCoverageModal,
    AddMediaCoverageModalProps,
    getMediaCoverageConfirmTitle,
} from './AddMediaCoverageModal';

jest.mock('@/validation/admin/image-schema/image-schema', () => ({
    IMAGE_VALIDATION_FUNCTIONS: {
        validateImage: jest.fn().mockResolvedValue(null),
    },
}));

const item = (status: VisibilityStatus): MediaCoverageItemDto => ({
    id: 1,
    image: null,
    externalUrl: 'https://news.example.com',
    altText: 'Логотип',
    status,
    priority: 1,
    localizations: [],
});

describe('getMediaCoverageConfirmTitle', () => {
    it.each([
        [PendingAction.Publish, FEEDBACK_TEXT.MEDIA_COVERAGE_CONFIRM.PUBLISH_NEW],
        [PendingAction.Draft, FEEDBACK_TEXT.MEDIA_COVERAGE_CONFIRM.DRAFT_NEW],
    ])('asks the right question when adding with %p', (action, expected) => {
        expect(getMediaCoverageConfirmTitle(ModalMode.Add, undefined, action)).toBe(expected);
    });

    it.each([
        [VisibilityStatus.Published, PendingAction.Draft, COMMON_TEXT_ADMIN.QUESTION.REMOVE_FROM_PUBLICATION],
        [VisibilityStatus.Published, PendingAction.Publish, COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES],
        [VisibilityStatus.Draft, PendingAction.Draft, COMMON_TEXT_ADMIN.QUESTION.SAVE_CHANGES],
        [VisibilityStatus.Draft, PendingAction.Publish, COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES],
    ])('asks the right question when editing a %p item with %p', (status, action, expected) => {
        expect(getMediaCoverageConfirmTitle(ModalMode.Edit, item(status), action)).toBe(expected);
    });
});

describe('AddMediaCoverageModal', () => {
    const onClose = jest.fn();
    const onSubmit = jest.fn();
    const onSuccess = jest.fn();
    const onError = jest.fn();

    const publishedItem: MediaCoverageItemDto = {
        ...item(VisibilityStatus.Published),
        image: { id: 20, url: 'https://example.com/logo.png', mimeType: 'image/png' },
    };

    const renderModal = (props: Partial<AddMediaCoverageModalProps> = {}) =>
        render(
            <AddMediaCoverageModal
                mode={ModalMode.Add}
                isOpen={true}
                onClose={onClose}
                onSubmit={onSubmit}
                onSuccess={onSuccess}
                onError={onError}
                {...props}
            />,
        );

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders the add title with the image, link and alt text fields and a draft button', () => {
        renderModal();

        expect(screen.getByText(FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.TITLE)).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /посилання на публікацію/i })).toHaveValue('');
        expect(screen.getByRole('textbox', { name: /опис зображення/i })).toHaveValue('');
        expect(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE_AS_DRAFT })).toBeInTheDocument();
    });

    it('shows the minimum image size instead of the 1920x1080 image input default', () => {
        renderModal();

        expect(screen.getByText(FEEDBACK_TEXT.ADD_MEDIA_COVERAGE_MODAL.PLACEHOLDER.IMAGE_SUBTEXT)).toBeInTheDocument();
    });

    it('shows a format error for an unsafe link after leaving the field', async () => {
        renderModal();

        const urlInput = screen.getByRole('textbox', { name: /посилання на публікацію/i });
        // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
        fireEvent.change(urlInput, { target: { value: 'javascript:alert(1)' } });
        fireEvent.blur(urlInput);

        expect(await screen.findByText(MEDIA_COVERAGE_VALIDATION.externalUrl.getFormatError())).toBeInTheDocument();
    });

    it('moves a published item back to draft with the chosen status', async () => {
        onSubmit.mockResolvedValueOnce({ ...publishedItem, status: VisibilityStatus.Draft });

        renderModal({ mode: ModalMode.Edit, itemToEdit: publishedItem });

        expect(screen.getByText(FEEDBACK_TEXT.EDIT_MEDIA_COVERAGE_MODAL.TITLE)).toBeInTheDocument();
        const altTextInput = await screen.findByRole('textbox', { name: /опис зображення/i });
        await waitFor(() => expect(altTextInput).toHaveValue('Логотип'));

        fireEvent.change(altTextInput, { target: { value: 'Новий логотип' } });
        fireEvent.blur(altTextInput);

        const draftBtn = screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE_AS_DRAFT });
        await waitFor(() => expect(draftBtn).not.toBeDisabled());
        fireEvent.click(draftBtn);

        expect(await screen.findByText(COMMON_TEXT_ADMIN.QUESTION.REMOVE_FROM_PUBLICATION)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith(
                {
                    image: publishedItem.image,
                    externalUrl: 'https://news.example.com',
                    altText: 'Новий логотип',
                    status: VisibilityStatus.Draft,
                },
                publishedItem,
            );
            expect(onSuccess).toHaveBeenCalledWith(
                expect.objectContaining({ status: VisibilityStatus.Draft }),
                ModalMode.Edit,
            );
        });
    });
});
