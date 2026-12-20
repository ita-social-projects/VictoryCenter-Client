import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { TranslateMediaCoverageModal } from './TranslateMediaCoverageModal';
import { MediaCoverageItemDto } from '@/types/admin/feedback';
import { useTranslateMediaCoverage } from '@/hooks/admin/use-translate-media-coverage/useTranslateMediaCoverage';
import { VisibilityStatus } from '@/types/admin/common';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { TranslationStatus } from '@/types/common/language';

jest.mock('@/components/admin/localization-modal/LocalizationModal', () => ({
    LocalizationModal: (props: unknown) => require('@/utils/test-mocks/test-mocks').MockLocalizationModal(props),
}));

let mockFormInitialData: unknown = null;

jest.mock('../translate-media-coverage-form/TranslateMediaCoverageForm', () => {
    const React = require('react');
    return {
        TranslateMediaCoverageForm: React.forwardRef(
            ({ onSubmit, onValidationChange, onDirtyChange, initialData }: any, ref: React.Ref<any>) => {
                mockFormInitialData = initialData;
                React.useImperativeHandle(ref, () => ({
                    submit: () => onSubmit({ altText: 'Outlet logo' }),
                    isValid: () => true,
                    isDirty: () => true,
                }));

                React.useEffect(() => {
                    onValidationChange?.(true);
                    onDirtyChange?.(true);
                }, [onValidationChange, onDirtyChange]);

                return <div data-testid="translate-form" />;
            },
        ),
    };
});

const mockTranslateItem = jest.fn();
jest.mock('@/hooks/admin/use-translate-media-coverage/useTranslateMediaCoverage', () => ({
    useTranslateMediaCoverage: jest.fn(),
}));

const mockUseTranslateMediaCoverage = jest.mocked(useTranslateMediaCoverage);

const english = { id: 2, code: 'en', name: 'English' };

const item: MediaCoverageItemDto = {
    id: 1,
    image: null,
    externalUrl: 'https://news.example.com',
    altText: 'Логотип видання',
    status: VisibilityStatus.Published,
    priority: 1,
    localizations: [],
};

const itemWithTranslation: MediaCoverageItemDto = {
    ...item,
    localizations: [{ altText: 'Existing alt', language: english, translationStatus: TranslationStatus.Outdated }],
};

describe('TranslateMediaCoverageModal', () => {
    const renderModal = (props: Partial<React.ComponentProps<typeof TranslateMediaCoverageModal>> = {}) => {
        const defaultProps = {
            isOpen: true,
            onClose: jest.fn(),
            itemToTranslate: item,
            onTranslateItem: jest.fn(),
            translatedLanguages: [english],
        };

        return render(<TranslateMediaCoverageModal {...defaultProps} {...props} />);
    };

    const mockHook = (overrides: Partial<ReturnType<typeof useTranslateMediaCoverage>> = {}) =>
        mockUseTranslateMediaCoverage.mockReturnValue({
            translateItem: mockTranslateItem,
            isSubmitting: false,
            error: '',
            clearError: jest.fn(),
            ...overrides,
        });

    beforeEach(() => {
        jest.clearAllMocks();
        mockFormInitialData = null;
        mockTranslateItem.mockResolvedValue(undefined);
        mockHook();
    });

    it('renders the modal and form when an item is given', () => {
        renderModal();

        expect(screen.getByTestId('modal')).toBeInTheDocument();
        expect(screen.getByTestId('translate-form')).toBeInTheDocument();
    });

    it('does not render without an item', () => {
        renderModal({ itemToTranslate: null });

        expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
    });

    it('shows the add-translation title and an empty form for an untranslated item', () => {
        renderModal();

        expect(screen.getByTestId('modal-title')).toHaveTextContent(
            COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.ADD_TRANSLATION,
        );
        expect(mockFormInitialData).toBeNull();
        expect(mockUseTranslateMediaCoverage).toHaveBeenLastCalledWith(
            expect.objectContaining({ item, language: english }),
        );
    });

    it('shows the update-translation title and prefills the existing translation', () => {
        renderModal({ itemToTranslate: itemWithTranslation });

        expect(screen.getByTestId('modal-title')).toHaveTextContent(
            COMMON_TEXT_ADMIN.LOCALIZATION.FORM.TITLE.UPDATE_TRANSLATION,
        );
        expect(mockFormInitialData).toEqual({ altText: 'Existing alt' });
    });

    it('submits the translation, passes the updated item on and closes', async () => {
        const onTranslateItem = jest.fn();
        const onClose = jest.fn();
        const updatedItem = { ...itemWithTranslation };

        mockTranslateItem.mockImplementation(async () => {
            mockUseTranslateMediaCoverage.mock.calls[0][0].onSuccess(updatedItem);
        });

        renderModal({ onTranslateItem, onClose });

        fireEvent.click(screen.getByTestId('save-localization-btn'));

        await waitFor(() => {
            expect(mockTranslateItem).toHaveBeenCalledWith({ altText: 'Outlet logo' });
        });
        expect(onTranslateItem).toHaveBeenCalledWith(updatedItem);
        expect(onClose).toHaveBeenCalled();
    });

    it('asks for confirmation before closing a dirty form', () => {
        const onClose = jest.fn();
        renderModal({ onClose });

        fireEvent.click(screen.getByTestId('modal'));

        expect(screen.getByTestId('confirmation-modal')).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
    });

    it('disables the save button while submitting', () => {
        mockHook({ isSubmitting: true });

        renderModal();

        expect(screen.getByTestId('save-localization-btn')).toBeDisabled();
    });

    it('shows the error message when the translation fails', () => {
        mockHook({ error: 'Translation failed' });

        renderModal();

        expect(screen.getByText('Translation failed')).toBeInTheDocument();
    });
});
