import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EventCategoryModal, EventCategoryModalProps } from './EventCategoryModal';
import { EventCategoriesApi } from '@/services/api/admin/events/event-categories-api';
import { executeCancelCofirmationFlow, executeConfirmCloseFlow } from '@/utils/test-mocks/events-modals-mocks';
import { ModalMode } from '@/types/admin/common';
import { EventCategoryDto } from '@/types/admin/event-category';
import { ToastType } from '@/types/admin/toast';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { EVENT_CATEGORY_TEXT } from '@/const/admin/events';

const mockValidateName = jest.fn();
const mockAddToast = jest.fn();

jest.mock('@/validation/admin/event-category-schema/event-category-schema', () => ({
    EVENT_CATEGORY_VALIDATION_FUNCTIONS: {
        validateName: (...args: unknown[]) => mockValidateName(...args),
    },
}));

jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider', () => ({
    useToast: () => ({ addToast: mockAddToast }),
}));

jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({
    useAdminClient: () => ({}),
}));

jest.mock('@/services/api/admin/events/event-categories-api', () => ({
    EventCategoriesApi: {
        create: jest.fn(),
        update: jest.fn(),
    },
}));

jest.mock('@/components/common/modal/Modal', () => ({
    Modal: require('@/utils/test-mocks/events-modals-mocks').MockModal,
}));

jest.mock('@/components/admin/input-groups/single-select-input-group/SingleSelectInputGroup', () => ({
    SingleSelectInputGroup: ({ options, onChange, value, placeholder, disabled }: any) => (
        <select
            data-testid="category-select"
            value={value?.id ?? ''}
            disabled={disabled}
            onChange={(e) => {
                const selected = options.find((category: EventCategoryDto) => category.id === Number(e.target.value));

                if (selected) {
                    onChange(selected);
                }
            }}
        >
            <option value="">{placeholder}</option>

            {options.map((category: EventCategoryDto) => (
                <option key={category.id} value={category.id}>
                    {category.name}
                </option>
            ))}
        </select>
    ),
}));

jest.mock('@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup', () => ({
    InputWithCharacterLimitGroup: ({
        value,
        onChange,
        onBlur,
        error,
        disabled,
        placeholder,
        name,
        showCounterBelow,
    }: any) => (
        <div data-testid="name-input-group" data-counter-below={String(!!showCounterBelow)}>
            <input
                name={name}
                value={value}
                disabled={disabled}
                placeholder={placeholder}
                onChange={onChange}
                onBlur={onBlur}
            />

            {error && <span data-testid="name-error">{error}</span>}
        </div>
    ),
}));

jest.mock('@/components/admin/button/Button', () => ({
    Button: require('@/utils/test-mocks/events-modals-mocks').MockButton,
}));

jest.mock('@/components/admin/confirmation-modal/ConfirmationModal', () => ({
    ConfirmationModal: require('@/utils/test-mocks/events-modals-mocks').MockConfirmationModal,
}));

const categories: EventCategoryDto[] = [
    { id: 1, name: 'Category 1', relatedEventNewsCount: 0 },
    { id: 2, name: 'Category 2', relatedEventNewsCount: 0 },
];

const mockOnAddCategory = jest.fn();
const mockOnUpdateCategory = jest.fn();

const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
    categories,
    onAddCategory: mockOnAddCategory,
    onUpdateCategory: mockOnUpdateCategory,
};

// ---------- helpers ----------

const renderModal = (mode: ModalMode, overrides: Partial<EventCategoryModalProps> = {}) => {
    const props = { ...defaultProps, mode, ...overrides } as EventCategoryModalProps;
    return render(<EventCategoryModal {...props} />);
};

const getNameInput = () => screen.getByRole('textbox');
const getSaveButton = () => screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE });

const changeName = (value: string) => fireEvent.change(getNameInput(), { target: { value } });
const selectCategory = (id: number) =>
    fireEvent.change(screen.getByTestId('category-select'), { target: { value: String(id) } });
const clickSave = () => fireEvent.click(getSaveButton());
const confirmSave = () => fireEvent.click(screen.getByTestId('confirmation-confirm'));

/** Fills the form with a valid name for the given mode (Edit also selects an existing category first). */
const fillForm = (mode: ModalMode, name: string) => {
    if (mode === ModalMode.Edit) {
        selectCategory(1);
    }
    changeName(name);
};

/** Fills the form and submits it (Edit goes through the save confirmation modal). */
const submitForm = (mode: ModalMode, name: string) => {
    fillForm(mode, name);
    clickSave();

    if (mode === ModalMode.Edit) {
        confirmSave();
    }
};

describe('EventCategoryModal', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockValidateName.mockReturnValue(undefined);
    });

    describe('Add mode', () => {
        it('renders add category title', () => {
            renderModal(ModalMode.Add);

            expect(screen.getByTestId('modal-title')).toHaveTextContent(
                COMMON_TEXT_ADMIN.CATEGORIES.FORM.TITLE.ADD_CATEGORY,
            );
        });

        it('renders name input and does not render category select', () => {
            renderModal(ModalMode.Add);

            expect(getNameInput()).toBeInTheDocument();
            expect(screen.queryByTestId('category-select')).not.toBeInTheDocument();
        });

        it('renders name placeholder and keeps counter inside the input', () => {
            render(<EventCategoryModal {...defaultProps} mode={ModalMode.Add} />);

            expect(screen.getByRole('textbox')).toHaveAttribute(
                'placeholder',
                EVENT_CATEGORY_TEXT.FORM.NAME_PLACEHOLDER,
            );
            expect(screen.getByTestId('name-input-group')).toHaveAttribute('data-counter-below', 'false');
        });

        it('disables save button when name is empty', () => {
            renderModal(ModalMode.Add);

            expect(getSaveButton()).toBeDisabled();
        });

        it('enables save button when valid name is entered', () => {
            renderModal(ModalMode.Add);

            changeName('New Category');

            expect(getSaveButton()).toBeEnabled();
        });

        it('disables save button when name validation fails', () => {
            mockValidateName.mockReturnValue('Name is invalid');
            renderModal(ModalMode.Add);

            changeName('Invalid name');

            expect(getSaveButton()).toBeDisabled();
        });

        it('disables save button when name duplicates an existing category', () => {
            renderModal(ModalMode.Add);

            changeName('  category 1 ');

            expect(getSaveButton()).toBeDisabled();
        });

        it('sets validation error on name blur', () => {
            mockValidateName.mockReturnValue('Invalid name');
            renderModal(ModalMode.Add);

            changeName('Invalid name');
            fireEvent.blur(getNameInput());

            expect(screen.getByTestId('name-error')).toHaveTextContent('Invalid name');
            expect(mockValidateName).toHaveBeenCalledWith('Invalid name');
        });

        it('collapses multiple spaces and trims the name on blur', () => {
            render(<EventCategoryModal {...defaultProps} mode={ModalMode.Add} />);

            const input = screen.getByRole('textbox');

            fireEvent.change(input, { target: { value: '  vvv   vvv  ' } });
            fireEvent.blur(input);

            expect(input).toHaveValue('vvv vvv');
            expect(mockValidateName).toHaveBeenCalledWith('vvv vvv');
        });

        it('shows duplicate error on blur when the normalized name matches an existing category', () => {
            render(<EventCategoryModal {...defaultProps} mode={ModalMode.Add} />);

            const input = screen.getByRole('textbox');

            fireEvent.change(input, { target: { value: '  category   1 ' } });
            fireEvent.blur(input);

            expect(screen.getByTestId('name-error')).toHaveTextContent(
                COMMON_TEXT_ADMIN.CATEGORIES.FORM.MESSAGE.ALREADY_CONTAIN_CATEGORY_WITH_NAME,
            );
            expect(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE })).toBeDisabled();
        });

        it('submits the normalized name when blur did not run', async () => {
            (EventCategoriesApi.create as jest.Mock).mockResolvedValue({
                id: 3,
                name: 'vvv vvv',
                relatedEventNewsCount: 0,
            });

            render(<EventCategoryModal {...defaultProps} mode={ModalMode.Add} />);

            fireEvent.change(screen.getByRole('textbox'), { target: { value: 'vvv   vvv' } });
            fireEvent.click(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE }));

            await waitFor(() => {
                expect(EventCategoriesApi.create).toHaveBeenCalledWith(expect.anything(), { name: 'vvv vvv' });
            });
        });

        it('submits form directly on Save click in Add mode', async () => {
            const newCategory: EventCategoryDto = { id: 3, name: 'New Category', relatedEventNewsCount: 0 };
            (EventCategoriesApi.create as jest.Mock).mockResolvedValue(newCategory);
            renderModal(ModalMode.Add);

            submitForm(ModalMode.Add, 'New Category');

            expect(screen.queryByTestId('confirmation-modal')).not.toBeInTheDocument();

            await waitFor(() => {
                expect(EventCategoriesApi.create).toHaveBeenCalledWith(expect.anything(), { name: 'New Category' });
                expect(mockOnAddCategory).toHaveBeenCalledWith(newCategory);
                expect(defaultProps.onClose).toHaveBeenCalled();
            });
            expect(mockAddToast).not.toHaveBeenCalled();
        });
    });

    describe('Edit mode', () => {
        it('renders edit category title', () => {
            renderModal(ModalMode.Edit);

            expect(screen.getByTestId('modal-title')).toHaveTextContent(
                COMMON_TEXT_ADMIN.CATEGORIES.FORM.TITLE.EDIT_CATEGORY,
            );
        });

        it('renders category select', () => {
            renderModal(ModalMode.Edit);

            expect(screen.getByTestId('category-select')).toBeInTheDocument();
        });

        it('renders name input without placeholder and with counter below', () => {
            render(<EventCategoryModal {...defaultProps} mode={ModalMode.Edit} />);

            expect(screen.getByRole('textbox')).not.toHaveAttribute('placeholder');
            expect(screen.getByTestId('name-input-group')).toHaveAttribute('data-counter-below', 'true');
        });

        it('disables save button when no category is selected', () => {
            renderModal(ModalMode.Edit);

            expect(getSaveButton()).toBeDisabled();
        });

        it('fills name input after selecting a category', () => {
            renderModal(ModalMode.Edit);

            selectCategory(1);

            expect(getNameInput()).toHaveValue('Category 1');
        });

        it('enables save button when selected category name is changed', () => {
            renderModal(ModalMode.Edit);

            fillForm(ModalMode.Edit, 'Updated Category');

            expect(getSaveButton()).toBeEnabled();
        });

        it.each([
            ['name was not changed', undefined],
            ['only leading and trailing spaces are changed', '  Category 1  '],
        ])('keeps save button disabled when %s', (_, newName) => {
            renderModal(ModalMode.Edit);

            selectCategory(1);
            if (newName !== undefined) {
                changeName(newName);
            }

            expect(getSaveButton()).toBeDisabled();
        });

        it('keeps save button disabled when only spaces between words are added', () => {
            render(<EventCategoryModal {...defaultProps} mode={ModalMode.Edit} />);

            fireEvent.change(screen.getByTestId('category-select'), { target: { value: '1' } });
            fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Category    1' } });

            expect(screen.getByRole('button', { name: COMMON_TEXT_ADMIN.BUTTON.SAVE })).toBeDisabled();
        });

        it('shows save confirmation modal and submits on confirm in Edit mode', async () => {
            const updatedCategory: EventCategoryDto = { id: 1, name: 'Updated Category', relatedEventNewsCount: 0 };
            (EventCategoriesApi.update as jest.Mock).mockResolvedValue(updatedCategory);
            renderModal(ModalMode.Edit);

            fillForm(ModalMode.Edit, 'Updated Category');
            clickSave();

            expect(screen.getByTestId('confirmation-modal')).toBeInTheDocument();
            expect(EventCategoriesApi.update).not.toHaveBeenCalled();

            confirmSave();

            await waitFor(() => {
                expect(EventCategoriesApi.update).toHaveBeenCalledWith(expect.anything(), {
                    id: 1,
                    name: 'Updated Category',
                });
                expect(mockOnUpdateCategory).toHaveBeenCalledWith(updatedCategory);
                expect(defaultProps.onClose).toHaveBeenCalled();
            });
            expect(mockAddToast).not.toHaveBeenCalled();
        });
    });

    describe('submit failure', () => {
        it.each([
            [ModalMode.Add, 'create', 'New Category', mockOnAddCategory],
            [ModalMode.Edit, 'update', 'Updated Category', mockOnUpdateCategory],
        ] as const)(
            'shows the try again error toast and keeps the modal open when saving fails in %s mode',
            async (mode, apiMethod, name, successCallback) => {
                (EventCategoriesApi[apiMethod] as jest.Mock).mockRejectedValue(new Error('Network Error'));
                renderModal(mode);

                submitForm(mode, name);

                await waitFor(() => {
                    expect(mockAddToast).toHaveBeenCalledTimes(1);
                });
                expect(mockAddToast).toHaveBeenCalledWith(COMMON_TEXT_ADMIN.MESSAGE.ERROR_TRY_AGAIN, ToastType.Error);

                expect(screen.queryByRole('alert')).not.toBeInTheDocument();
                expect(screen.queryByTestId('name-error')).not.toBeInTheDocument();
                expect(successCallback).not.toHaveBeenCalled();
                expect(defaultProps.onClose).not.toHaveBeenCalled();
            },
        );

        it('re-enables the save button after a failed request so the user can retry', async () => {
            (EventCategoriesApi.create as jest.Mock).mockRejectedValue(new Error('Network Error'));
            renderModal(ModalMode.Add);

            submitForm(ModalMode.Add, 'New Category');

            await waitFor(() => expect(mockAddToast).toHaveBeenCalled());
            expect(getSaveButton()).toBeEnabled();
        });
    });

    describe('close behavior', () => {
        it('calls onClose immediately when form is not dirty', () => {
            const onClose = jest.fn();
            renderModal(ModalMode.Add, { onClose });

            fireEvent.click(screen.getByTestId('modal-close'));

            expect(onClose).toHaveBeenCalledTimes(1);
            expect(screen.queryByTestId('confirmation-modal')).not.toBeInTheDocument();
        });

        it('shows confirmation modal when form has unsaved changes', () => {
            renderModal(ModalMode.Add);

            changeName('New Category');
            fireEvent.click(screen.getByTestId('modal-close'));

            expect(screen.getByTestId('confirmation-modal')).toBeInTheDocument();
        });

        it('does not close the modal when confirmation is cancelled', () => {
            const onClose = jest.fn();
            renderModal(ModalMode.Add, { onClose });

            changeName('New Category');

            executeCancelCofirmationFlow(onClose);
        });

        it('closes the modal when unsaved changes are confirmed', () => {
            const onClose = jest.fn();
            renderModal(ModalMode.Add, { onClose });

            changeName('New Category');

            executeConfirmCloseFlow(onClose);
        });
    });

    describe('modal opening', () => {
        it('resets form when modal is opened', () => {
            const { rerender } = renderModal(ModalMode.Add, { isOpen: false });

            rerender(<EventCategoryModal {...defaultProps} isOpen mode={ModalMode.Add} />);

            expect(getNameInput()).toHaveValue('');
        });
    });
});
