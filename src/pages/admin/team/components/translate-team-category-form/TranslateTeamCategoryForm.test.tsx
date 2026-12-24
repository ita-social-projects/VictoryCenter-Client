import React, { createRef } from 'react';
import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
    TranslateTeamCategoryForm,
    TranslateTeamCategoryFormRef,
    TranslateTeamCategoryFormValues,
} from './TranslateTeamCategoryForm';
import { TeamCategory } from '@/types/admin/team-category';
import { VisibilityStatus } from '@/types/admin/common';
import { TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS } from '@/validation/admin/team-category-schema/team-category-schema';

jest.mock('@/validation/admin/team-category-schema/team-category-schema', () => ({
    TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS: {
        validateName: jest.fn(() => undefined),
        validateDescription: jest.fn(() => undefined),
    },
}));

const mockRenderCharacterLimitField = (
    tag: 'input' | 'textarea',
    { value, onChange, onBlur, disabled, name, id, error }: any,
) => {
    const fieldId = name ?? id;

    return (
        <div>
            {React.createElement(tag, {
                'data-testid': `${tag}-${fieldId}`,
                value,
                onChange,
                onBlur,
                disabled,
            })}
            {error && <span data-testid={`error-${fieldId}`}>{error}</span>}
        </div>
    );
};

jest.mock('@/components/admin/input-groups/single-select-input-group/SingleSelectInputGroup', () => ({
    SingleSelectInputGroup: ({ options, value, onChange, disabled, getOptionId, getOptionName }: any) => (
        <select
            data-testid="category-select"
            value={value ? String(getOptionId(value)) : ''}
            onChange={(e) => {
                if (!e.target.value) {
                    onChange?.(null);
                    return;
                }
                const selectedOption = options.find((option: any) => String(getOptionId(option)) === e.target.value);
                onChange?.(selectedOption ?? null);
            }}
            disabled={disabled}
        >
            <option value="">Select category</option>
            {options.map((option: any) => (
                <option key={getOptionId(option)} value={String(getOptionId(option))}>
                    {getOptionName(option)}
                </option>
            ))}
        </select>
    ),
}));

jest.mock('@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup', () => ({
    InputWithCharacterLimitGroup: (props: any) => mockRenderCharacterLimitField('input', props),
}));

jest.mock(
    '@/components/admin/input-groups/text-area-with-character-limit-group/TextAreaWithCharacterLimitGroup',
    () => ({
        TextAreaWithCharacterLimitGroup: (props: any) => mockRenderCharacterLimitField('textarea', props),
    }),
);

const mockCategories: TeamCategory[] = [
    {
        id: 1,
        name: 'Category 1',
        description: 'Description 1',
        localizations: [],
        teamMembersCount: 2,
    },
    {
        id: 2,
        name: 'Category 2',
        description: 'Description 2',
        localizations: [],
        teamMembersCount: 1,
    },
];

const validationMock = jest.mocked(TEAM_CATEGORY_TRANSLATION_VALIDATION_FUNCTIONS);

const getCategorySelect = () => screen.getByTestId('category-select');
const getNameInput = () => screen.getByTestId('input-name');
const getDescriptionInput = () => screen.getByTestId('textarea-description');
const selectCategory = (id: string) => fireEvent.change(getCategorySelect(), { target: { value: id } });
const fillFormFields = (name: string, description: string) => {
    fireEvent.change(getNameInput(), { target: { value: name } });
    fireEvent.change(getDescriptionInput(), { target: { value: description } });
};

describe('TranslateTeamCategoryForm', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        validationMock.validateName.mockReturnValue(undefined);
        validationMock.validateDescription.mockReturnValue(undefined);
    });

    const renderForm = (props: Partial<React.ComponentProps<typeof TranslateTeamCategoryForm>> = {}) => {
        const ref = createRef<TranslateTeamCategoryFormRef>();
        const defaultProps: React.ComponentProps<typeof TranslateTeamCategoryForm> = {
            onSubmit: jest.fn(),
            categories: mockCategories,
        };

        const view = render(<TranslateTeamCategoryForm ref={ref} {...defaultProps} {...props} />);

        return {
            ref,
            onSubmit: props.onSubmit ?? defaultProps.onSubmit,
            ...view,
        };
    };

    it('renders category, name and description fields', () => {
        renderForm();

        expect(getCategorySelect()).toBeInTheDocument();
        expect(getNameInput()).toBeInTheDocument();
        expect(getDescriptionInput()).toBeInTheDocument();
    });

    it('fills fields from initialData', () => {
        const initialData: TranslateTeamCategoryFormValues = {
            name: 'Existing name',
            description: 'Existing description',
        };

        renderForm({ initialData });

        expect(getNameInput()).toHaveValue('Existing name');
        expect(getDescriptionInput()).toHaveValue('Existing description');
    });

    it('pre-selects the category when selectedCategory prop is provided', () => {
        renderForm({ selectedCategory: mockCategories[1] });

        expect(getCategorySelect()).toHaveValue('2');
        expect(getNameInput()).toBeEnabled();
        expect(getDescriptionInput()).toBeEnabled();
    });

    it('disables text inputs until category is selected', () => {
        renderForm();

        expect(getNameInput()).toBeDisabled();
        expect(getDescriptionInput()).toBeDisabled();

        selectCategory('1');

        expect(getNameInput()).toBeEnabled();
        expect(getDescriptionInput()).toBeEnabled();
    });

    it('calls onCategoryChange with selected category and null on clear', () => {
        const onCategoryChange = jest.fn();

        renderForm({ onCategoryChange });

        selectCategory('2');
        expect(onCategoryChange).toHaveBeenCalledWith(mockCategories[1]);

        selectCategory('');
        expect(onCategoryChange).toHaveBeenLastCalledWith(null);
    });

    it('updates name and description values on change', () => {
        renderForm();

        selectCategory('1');
        fillFormFields('Translated name', 'Translated description');

        expect(getNameInput()).toHaveValue('Translated name');
        expect(getDescriptionInput()).toHaveValue('Translated description');
    });

    it('validates name and description on blur using translation validators', () => {
        renderForm();

        fireEvent.blur(getNameInput());
        fireEvent.blur(getDescriptionInput());

        expect(validationMock.validateName).toHaveBeenCalled();
        expect(validationMock.validateDescription).toHaveBeenCalled();
    });

    it('shows validation errors returned by translation validation functions', async () => {
        validationMock.validateName.mockReturnValue('Name error');
        validationMock.validateDescription.mockReturnValue('Description error');

        renderForm();

        fireEvent.blur(getNameInput());
        fireEvent.blur(getDescriptionInput());

        await waitFor(() => {
            expect(screen.getByTestId('error-name')).toHaveTextContent('Name error');
            expect(screen.getByTestId('error-description')).toHaveTextContent('Description error');
        });
    });

    it('calls onValidationChange from form manager updates', async () => {
        const onValidationChange = jest.fn();

        renderForm({ onValidationChange });

        await waitFor(() => {
            expect(onValidationChange).toHaveBeenCalledWith(true);
        });
    });

    it('reports dirty state relative to initialData', async () => {
        const onDirtyChange = jest.fn();
        const initialData: TranslateTeamCategoryFormValues = {
            name: 'Base name',
            description: 'Base description',
        };

        renderForm({ initialData, onDirtyChange });

        await waitFor(() => {
            expect(onDirtyChange).toHaveBeenCalledWith(false);
        });

        fireEvent.change(getNameInput(), { target: { value: 'Changed name' } });

        await waitFor(() => {
            expect(onDirtyChange).toHaveBeenLastCalledWith(true);
        });
    });

    it('submits data via ref.submit and forwards only form data to onSubmit', async () => {
        const onSubmit = jest.fn();
        const { ref } = renderForm({ onSubmit });

        selectCategory('1');
        fillFormFields('Final name', 'Final description');

        await ref.current?.submit(VisibilityStatus.Draft);

        expect(onSubmit).toHaveBeenCalledWith({
            name: 'Final name',
            description: 'Final description',
        });
    });

    it('exposes isValid and isDirty through ref', () => {
        const { ref } = renderForm();

        expect(ref.current?.isValid()).toBe(true);
        expect(ref.current?.isDirty()).toBe(false);
    });

    it('disables category selector when formDisabled is true', () => {
        renderForm({ formDisabled: true });

        expect(getCategorySelect()).toBeDisabled();
    });

    it('prevents default form submission behavior', () => {
        const { container } = renderForm();
        const form = container.querySelector('#translate-category-form') as HTMLFormElement;

        const event = createEvent.submit(form);
        event.preventDefault = jest.fn();

        fireEvent(form, event);

        expect(event.preventDefault).toHaveBeenCalled();
    });
});
