import { createRef } from 'react';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { TranslateMediaCoverageForm, TranslateMediaCoverageFormRef } from './TranslateMediaCoverageForm';
import {
    expectFormPreventsDefaultSubmit,
    expectFormRefExposesDirtyState,
    expectFieldsDisabledWhenFormDisabled,
    expectFieldGrowsToFitContent,
    mockTextareaScrollHeight,
} from '@/utils/test-mocks/test-mocks';
import { MEDIA_COVERAGE_VALIDATION } from '@/const/admin/feedback';

const ALT_TEXT_LABEL = /Опис зображення/;

const renderForm = (props: any = {}) => {
    const ref = createRef<TranslateMediaCoverageFormRef>();
    const defaultProps = { onSubmit: jest.fn() };

    render(<TranslateMediaCoverageForm ref={ref} {...defaultProps} {...props} />);
    return { ref, ...defaultProps, ...props };
};

describe('TranslateMediaCoverageForm', () => {
    it('renders form and field empty by default', () => {
        renderForm();

        expect(screen.getByTestId('translate-media-coverage-form')).toBeInTheDocument();
        expect(screen.getByLabelText(ALT_TEXT_LABEL)).toHaveValue('');
    });

    it('fills field with initialData', () => {
        renderForm({ initialData: { altText: 'Outlet logo' } });

        expect(screen.getByLabelText(ALT_TEXT_LABEL)).toHaveValue('Outlet logo');
    });

    it('updates field on change', () => {
        renderForm();

        fireEvent.change(screen.getByLabelText(ALT_TEXT_LABEL), { target: { value: 'New alt text' } });

        expect(screen.getByLabelText(ALT_TEXT_LABEL)).toHaveValue('New alt text');
    });

    it('shows required error on blur when alt text is empty', () => {
        renderForm();

        fireEvent.blur(screen.getByLabelText(ALT_TEXT_LABEL));

        expect(screen.getByLabelText(ALT_TEXT_LABEL)).toBeInvalid();
    });

    it('submits form via ref with value', async () => {
        const onSubmit = jest.fn();
        const { ref } = renderForm({ onSubmit });

        fireEvent.change(screen.getByLabelText(ALT_TEXT_LABEL), { target: { value: 'Outlet logo' } });

        await act(async () => {
            await ref.current?.submit();
        });

        expect(onSubmit).toHaveBeenCalledWith({ altText: 'Outlet logo' });
    });

    it('accepts a one-character alt text', async () => {
        const onSubmit = jest.fn();
        const { ref } = renderForm({ onSubmit });

        fireEvent.change(screen.getByLabelText(ALT_TEXT_LABEL), { target: { value: 'X' } });

        await act(async () => {
            await ref.current?.submit();
        });

        expect(onSubmit).toHaveBeenCalledWith({ altText: 'X' });
    });

    it('exposes isDirty via ref', () => {
        const { ref } = renderForm();

        expectFormRefExposesDirtyState(ref, () =>
            fireEvent.change(screen.getByLabelText(ALT_TEXT_LABEL), { target: { value: 'Outlet logo' } }),
        );
    });

    it('disables field when formDisabled is true', () => {
        renderForm({ formDisabled: true });

        expectFieldsDisabledWhenFormDisabled([ALT_TEXT_LABEL]);
    });

    it('truncates typed input at the character limit', () => {
        renderForm();

        const max = MEDIA_COVERAGE_VALIDATION.altText.max;
        fireEvent.change(screen.getByLabelText(ALT_TEXT_LABEL), { target: { value: 'a'.repeat(max + 1) } });

        expect(screen.getByLabelText(ALT_TEXT_LABEL)).toHaveValue('a'.repeat(max));
    });

    it('does not submit when initialData exceeds max length', async () => {
        const onSubmit = jest.fn();
        const { ref } = renderForm({
            onSubmit,
            initialData: { altText: 'a'.repeat(MEDIA_COVERAGE_VALIDATION.altText.max + 1) },
        });

        await act(async () => {
            await ref.current?.submit();
        });

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('prevents default behavior on native form submit', () => {
        renderForm();

        expectFormPreventsDefaultSubmit('translate-media-coverage-form');
    });

    describe('field sizing', () => {
        const CONTENT_HEIGHT = 5000;
        mockTextareaScrollHeight(CONTENT_HEIGHT);

        it('grows the alt text field to show a maximum-length value without scrolling', async () => {
            renderForm();

            fireEvent.change(screen.getByLabelText(ALT_TEXT_LABEL), {
                target: { value: 'a '.repeat(MEDIA_COVERAGE_VALIDATION.altText.max / 2).trim() },
            });

            await waitFor(() => {
                expectFieldGrowsToFitContent(screen.getByLabelText(ALT_TEXT_LABEL), CONTENT_HEIGHT);
            });
        });
    });
});
