import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { ModalMode } from '@/types/admin/common';
import { TeamCategory } from '@/types/admin/team-category';
import { TranslationStatus, LocalizationLanguage } from '@/types/common/language';
import { useTranslateTeamCategory } from '@/hooks/admin/use-translate-team-category/useTranslateTeamCategory';
import { TranslateTeamCategoryModal } from './TranslateTeamCategoryModal';

let mockFormIsValid = true;
let mockFormIsDirty = true;
let mockAutoSelectCategoryIndex = 0;

const mockTranslateTeamCategory = jest.fn();
const mockFormReset = jest.fn();
const mockFormValues = {
    name: 'Translated category name',
    description: 'Translated category description',
};

jest.mock('@/components/admin/localization-modal/LocalizationModal', () => ({
    LocalizationModal: (props: unknown) => require('@/utils/test-mocks/test-mocks').MockLocalizationModal(props),
}));

jest.mock('@/components/admin/translation-controls/TranslationControls', () => ({
    TranslationControls: ({ selectedLanguage, languages, onLanguageChange, isSubmitting }: any) => (
        <div>
            <span data-testid="selected-language">{selectedLanguage?.code ?? 'none'}</span>
            <span data-testid="is-submitting">{String(isSubmitting)}</span>
            <button data-testid="choose-last-language" onClick={() => onLanguageChange(languages.at(-1))}>
                choose last language
            </button>
        </div>
    ),
}));

jest.mock('../translate-team-category-form/TranslateTeamCategoryForm', () => {
    const React = require('react');

    return {
        TranslateTeamCategoryForm: React.forwardRef((props: any, ref: React.Ref<any>) => {
            const { onSubmit, onValidationChange, onDirtyChange, onCategoryChange, categories } = props;

            React.useImperativeHandle(ref, () => ({
                submit: () => onSubmit(mockFormValues),
                isValid: () => mockFormIsValid,
                isDirty: () => mockFormIsDirty,
                reset: mockFormReset,
            }));

            React.useEffect(() => {
                onValidationChange(true);
                onDirtyChange(mockFormIsDirty);
                onCategoryChange(categories[mockAutoSelectCategoryIndex] ?? null);
            }, [onValidationChange, onDirtyChange, onCategoryChange, categories]);

            return (
                <div
                    data-testid="translate-team-category-form"
                    data-initial={JSON.stringify(props.initialData)}
                    data-disabled={String(Boolean(props.formDisabled))}
                    data-selected={String(props.selectedCategory?.id ?? 'none')}
                />
            );
        }),
    };
});

jest.mock('@/hooks/admin/use-translate-team-category/useTranslateTeamCategory', () => ({
    useTranslateTeamCategory: jest.fn(),
}));

const mockUseTranslateTeamCategory = jest.mocked(useTranslateTeamCategory);

const UK_LANGUAGE: LocalizationLanguage = { id: 1, code: 'uk', name: 'Ukrainian' };
const EN_LANGUAGE: LocalizationLanguage = { id: 2, code: 'en', name: 'English' };
const PL_LANGUAGE: LocalizationLanguage = { id: 3, code: 'pl', name: 'Polish' };

const CATEGORY_WITHOUT_LOCALIZATION: TeamCategory = {
    id: 10,
    name: 'Category 1',
    description: 'Description 1',
    teamMembersCount: 2,
    localizations: [],
};

const CATEGORY_WITH_EN_LOCALIZATION: TeamCategory = {
    id: 20,
    name: 'Category 2',
    description: 'Description 2',
    teamMembersCount: 4,
    localizations: [
        {
            name: 'Category EN',
            description: 'Description EN',
            language: { id: EN_LANGUAGE.id, code: EN_LANGUAGE.code },
            translationStatus: TranslationStatus.Relevant,
        },
    ],
};

const CATEGORY_LIST = [CATEGORY_WITHOUT_LOCALIZATION, CATEGORY_WITH_EN_LOCALIZATION];

type ModalProps = React.ComponentProps<typeof TranslateTeamCategoryModal>;

const mockHookState = (overrides: Partial<ReturnType<typeof useTranslateTeamCategory>> = {}) =>
    mockUseTranslateTeamCategory.mockReturnValue({
        translateTeamCategory: mockTranslateTeamCategory,
        isSubmitting: false,
        error: '',
        clearError: jest.fn(),
        ...overrides,
    });

const renderModal = (overrides: Partial<ModalProps> = {}) => {
    const props: ModalProps = {
        isOpen: true,
        onClose: jest.fn(),
        categoryToTranslate: CATEGORY_WITHOUT_LOCALIZATION,
        onTranslateCategory: jest.fn(),
        translatedLanguages: [UK_LANGUAGE, EN_LANGUAGE],
        categories: CATEGORY_LIST,
        ...overrides,
    };
    const view = render(<TranslateTeamCategoryModal {...props} />);

    return { props, rerenderModal: () => view.rerender(<TranslateTeamCategoryModal {...props} />) };
};

const getForm = () => screen.getByTestId('translate-team-category-form');
const getSaveButton = () => screen.getByTestId('save-localization-btn');
const clickSave = () => fireEvent.click(getSaveButton());
const clickModal = () => fireEvent.click(screen.getByTestId('modal'));
const expectLanguage = (code: string) => expect(screen.getByTestId('selected-language')).toHaveTextContent(code);

describe('TranslateTeamCategoryModal', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockFormIsValid = true;
        mockFormIsDirty = true;
        mockAutoSelectCategoryIndex = 0;
        mockTranslateTeamCategory.mockResolvedValue(undefined);
        mockHookState();
    });

    it('returns null when categoryToTranslate is null', () => {
        renderModal({ categoryToTranslate: null });

        expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
    });

    it.each([
        ['the first non-default language', [UK_LANGUAGE, EN_LANGUAGE, PL_LANGUAGE], 'en'],
        ['the default language if it is the only one', [UK_LANGUAGE], 'uk'],
        ['nothing when there are no languages', [], 'none'],
    ])('selects %s', (_title, translatedLanguages, expected) => {
        renderModal({ translatedLanguages });

        expectLanguage(expected);
    });

    it('switches to edit mode and fills initial data for a translated category', async () => {
        mockAutoSelectCategoryIndex = 1;
        renderModal();

        await waitFor(() => {
            expect(mockUseTranslateTeamCategory).toHaveBeenLastCalledWith(
                expect.objectContaining({ mode: ModalMode.Edit }),
            );
        });
        expect(screen.getByTestId('modal-title')).toHaveTextContent(
            COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.UPDATE_TRANSLATION,
        );
        expect(getForm()).toHaveAttribute(
            'data-initial',
            JSON.stringify({ name: 'Category EN', description: 'Description EN' }),
        );
    });

    it.each([
        ['add', 0],
        ['edit', 1],
    ])('clears the form and stays open after a successful save in %s mode', async (_mode, categoryIndex) => {
        mockAutoSelectCategoryIndex = categoryIndex;
        mockTranslateTeamCategory.mockImplementation(async () => {
            mockUseTranslateTeamCategory.mock.lastCall![0].onSuccess(CATEGORY_WITH_EN_LOCALIZATION);
        });
        const { props } = renderModal();

        clickSave();

        await waitFor(() => expect(mockFormReset).toHaveBeenCalledTimes(1));
        expect(mockTranslateTeamCategory).toHaveBeenCalledWith(mockFormValues);
        expect(props.onTranslateCategory).toHaveBeenCalledWith(CATEGORY_WITH_EN_LOCALIZATION);
        expect(getForm()).toHaveAttribute('data-selected', 'none');
        expect(getSaveButton()).toBeDisabled();
        expect(props.onClose).not.toHaveBeenCalled();
    });

    it('keeps the form when saving fails', async () => {
        mockTranslateTeamCategory.mockRejectedValue(new Error('Request failed'));
        const { props } = renderModal();

        clickSave();

        await waitFor(() => {
            expect(mockTranslateTeamCategory).toHaveBeenCalled();
        });
        expect(mockFormReset).not.toHaveBeenCalled();
        expect(getForm()).toHaveAttribute('data-selected', String(CATEGORY_WITHOUT_LOCALIZATION.id));
        expect(props.onClose).not.toHaveBeenCalled();
    });

    it('disables save and does not submit when no category is selected', () => {
        mockAutoSelectCategoryIndex = -1;
        renderModal();

        expect(getForm()).toHaveAttribute('data-selected', 'none');
        expect(getSaveButton()).toBeDisabled();

        clickSave();

        expect(mockTranslateTeamCategory).not.toHaveBeenCalled();
    });

    it('does not submit when the form is invalid', () => {
        mockFormIsValid = false;
        renderModal();

        clickSave();

        expect(mockTranslateTeamCategory).not.toHaveBeenCalled();
    });

    it('asks for confirmation only when the form is dirty', () => {
        const { props, rerenderModal } = renderModal();

        clickModal();
        expect(screen.getByTestId('confirmation-modal')).toBeInTheDocument();
        expect(props.onClose).not.toHaveBeenCalled();

        mockFormIsDirty = false;
        rerenderModal();
        clickModal();
        expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('shows the error and passes the submitting state down', () => {
        mockHookState({ isSubmitting: true, error: 'Translation failed' });
        renderModal();

        expect(screen.getByText('Translation failed')).toBeInTheDocument();
        expect(screen.getByTestId('is-submitting')).toHaveTextContent('true');
        expect(getForm()).toHaveAttribute('data-disabled', 'true');
        expect(getSaveButton()).toBeDisabled();
    });

    it('changes language and stays in add mode without a localization', async () => {
        renderModal({ translatedLanguages: [UK_LANGUAGE, EN_LANGUAGE, PL_LANGUAGE] });

        fireEvent.click(screen.getByTestId('choose-last-language'));

        await waitFor(() => expectLanguage('pl'));
        expect(screen.getByTestId('modal-title')).toHaveTextContent(
            COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION,
        );
    });
});
