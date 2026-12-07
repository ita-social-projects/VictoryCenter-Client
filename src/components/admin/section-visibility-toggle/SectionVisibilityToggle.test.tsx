import { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SECTION_VISIBILITY_TEXT } from '@/const/admin/section-visibility';
import { SectionVisibilityAdminApi } from '@/services/api/admin/section-visibility/section-visibility-api';
import { SectionVisibilityApi } from '@/services/api/public/section-visibility/section-visibility-api';
import { ToastType } from '@/types/admin/toast';
import { SectionVisibilityDto } from '@/types/common/section-visibility';
import { SectionVisibilityToggle } from './SectionVisibilityToggle';

const mockClient = {};
const mockAddToast = jest.fn();

jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({
    useAdminClient: () => mockClient,
}));

jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({ toasts: [], addToast: mockAddToast }),
}));

jest.mock('@/services/api/public/section-visibility/section-visibility-api', () => ({
    SectionVisibilityApi: { getAll: jest.fn() },
}));

jest.mock('@/services/api/admin/section-visibility/section-visibility-api', () => ({
    SectionVisibilityAdminApi: { update: jest.fn() },
}));

jest.mock('@/components/admin/confirmation-modal/ConfirmationModal', () => ({
    ConfirmationModal: ({
        isOpen,
        title,
        onConfirm,
        onCancel,
        isButtonsDisabled,
        confirmText,
        cancelText,
    }: {
        isOpen: boolean;
        title: string;
        onConfirm: () => void;
        onCancel: () => void;
        isButtonsDisabled?: boolean;
        confirmText: string;
        cancelText: string;
    }) =>
        isOpen ? (
            <div role="dialog">
                <span>{title}</span>
                <button type="button" onClick={onCancel} disabled={isButtonsDisabled}>
                    {cancelText}
                </button>
                <button type="button" onClick={onConfirm} disabled={isButtonsDisabled}>
                    {confirmText}
                </button>
            </div>
        ) : null,
}));

const mockedGetAll = SectionVisibilityApi.getAll as jest.Mock;
const mockedUpdate = SectionVisibilityAdminApi.update as jest.Mock;

const HIDDEN_CLASS = 'section-visibility-toggle-button--hidden';

const findToggle = async (label: string) => {
    const button = await screen.findByRole('button', { name: label });
    await waitFor(() => expect(button).toBeEnabled());
    return button;
};

const confirm = () => userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.YES }));

describe('SectionVisibilityToggle', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedGetAll.mockResolvedValue([
            { section: 'EventsAndNews', isHidden: true },
            { section: 'History', isHidden: false },
        ]);
    });

    it('is disabled until the current visibility is loaded', () => {
        mockedGetAll.mockReturnValue(new Promise(() => {}));

        render(<SectionVisibilityToggle section="History" />);

        expect(screen.getByRole('button', { name: SECTION_VISIBILITY_TEXT.LABEL.VISIBLE })).toBeDisabled();
    });

    it('shows the state of its own section', async () => {
        render(<SectionVisibilityToggle section="EventsAndNews" />);

        expect(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.HIDDEN)).toHaveClass(HIDDEN_CLASS);
    });

    it('treats a section missing from the response as visible', async () => {
        mockedGetAll.mockResolvedValue([]);

        render(<SectionVisibilityToggle section="History" />);

        expect(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.VISIBLE)).not.toHaveClass(HIDDEN_CLASS);
    });

    it('hides a visible section after confirmation and shows a success toast', async () => {
        mockedUpdate.mockResolvedValue({ section: 'History', isHidden: true });

        render(<SectionVisibilityToggle section="History" />);

        await userEvent.click(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.VISIBLE));

        expect(screen.getByText(SECTION_VISIBILITY_TEXT.QUESTION.HIDE('History'))).toBeInTheDocument();

        await confirm();

        expect(mockedUpdate).toHaveBeenCalledWith(mockClient, 'History', true);
        expect(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.HIDDEN)).toHaveClass(HIDDEN_CLASS);
        expect(mockAddToast).toHaveBeenCalledWith(
            SECTION_VISIBILITY_TEXT.MESSAGE.HIDDEN_SUCCESS('History'),
            ToastType.Success,
        );
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows a hidden section after confirmation', async () => {
        mockedUpdate.mockResolvedValue({ section: 'EventsAndNews', isHidden: false });

        render(<SectionVisibilityToggle section="EventsAndNews" />);

        await userEvent.click(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.HIDDEN));

        expect(screen.getByText(SECTION_VISIBILITY_TEXT.QUESTION.SHOW('EventsAndNews'))).toBeInTheDocument();

        await confirm();

        expect(mockedUpdate).toHaveBeenCalledWith(mockClient, 'EventsAndNews', false);
        expect(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.VISIBLE)).not.toHaveClass(HIDDEN_CLASS);
        expect(mockAddToast).toHaveBeenCalledWith(
            SECTION_VISIBILITY_TEXT.MESSAGE.SHOWN_SUCCESS('EventsAndNews'),
            ToastType.Success,
        );
    });

    it('shows an error toast and keeps the current state when the update fails', async () => {
        mockedUpdate.mockRejectedValue(new Error('Update failed'));

        render(<SectionVisibilityToggle section="History" />);

        await userEvent.click(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.VISIBLE));
        await confirm();

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith(
                SECTION_VISIBILITY_TEXT.MESSAGE.FAIL_TO_UPDATE('History'),
                ToastType.Error,
            );
        });
        expect(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.VISIBLE)).not.toHaveClass(HIDDEN_CLASS);
    });

    it('closes the confirmation without calling the API when declined', async () => {
        render(<SectionVisibilityToggle section="History" />);

        await userEvent.click(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.VISIBLE));
        await userEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.NO }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(mockedUpdate).not.toHaveBeenCalled();
    });

    it('stays disabled and shows an error toast when the current visibility cannot be loaded', async () => {
        mockedGetAll.mockRejectedValue(new Error('Network error'));

        render(<SectionVisibilityToggle section="History" />);

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith(SECTION_VISIBILITY_TEXT.MESSAGE.FAIL_TO_FETCH, ToastType.Error);
        });
        expect(screen.getByRole('button', { name: SECTION_VISIBILITY_TEXT.LABEL.VISIBLE })).toBeDisabled();
    });

    it('disables the toggle while the request is pending and prevents a second request', async () => {
        let resolveUpdate: (value: SectionVisibilityDto) => void = () => {};
        mockedUpdate.mockReturnValue(
            new Promise<SectionVisibilityDto>((resolve) => {
                resolveUpdate = resolve;
            }),
        );

        render(<SectionVisibilityToggle section="History" />);

        const toggle = await findToggle(SECTION_VISIBILITY_TEXT.LABEL.VISIBLE);
        await userEvent.click(toggle);
        await confirm();

        await waitFor(() => expect(toggle).toBeDisabled());
        await userEvent.click(toggle);

        expect(mockedUpdate).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolveUpdate({ section: 'History', isHidden: true });
        });

        expect(await findToggle(SECTION_VISIBILITY_TEXT.LABEL.HIDDEN)).toBeInTheDocument();
    });
});
