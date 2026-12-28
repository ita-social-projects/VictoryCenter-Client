import React, { createRef } from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { VisibilityStatus } from '@/types/admin/common';
import { createPublication } from '@/utils/mock-data/admin/scientific-research';
import {
    ScientificResearchForm,
    ScientificResearchFormProps,
    ScientificResearchFormRef,
    ScientificResearchFormValues,
} from './ScientificResearchForm';

jest.mock('@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup', () => ({
    InputWithCharacterLimitGroup: require('@/utils/mock-data/admin/component-mocks').InputGroupMock,
}));
jest.mock(
    '@/components/admin/input-groups/text-area-with-character-limit-group/TextAreaWithCharacterLimitGroup',
    () => ({
        TextAreaWithCharacterLimitGroup: require('@/utils/mock-data/admin/component-mocks').TextAreaGroupMock,
    }),
);
jest.mock('@/components/admin/button/Button', () => ({
    Button: require('@/utils/mock-data/admin/component-mocks').ButtonMock,
}));
jest.mock('@/pages/admin/reports/components/pdf-files-section/components/pdf-dropzone/PdfDropzone', () => ({
    PdfDropzone: ({ onFileSelect }: { onFileSelect: (file: File) => void }) => (
        <button
            data-testid="dropzone"
            onClick={() => onFileSelect(new File(['x'], 'new.pdf', { type: 'application/pdf' }))}
        >
            dropzone
        </button>
    ),
}));

const { LABEL } = SCIENTIFIC_RESEARCH_TEXT.FORM;

const existingPublication = createPublication();
const initialData: ScientificResearchFormValues = {
    title: existingPublication.title,
    description: existingPublication.description,
    externalUrl: 'https://example.com',
    pdfFile: null,
    existingPdf: existingPublication.pdf,
    removePdf: false,
};

describe('ScientificResearchForm', () => {
    const onSubmit = jest.fn();
    let ref: React.RefObject<ScientificResearchFormRef | null>;

    const renderForm = (props: Partial<ScientificResearchFormProps> = {}) => {
        ref = createRef<ScientificResearchFormRef>();
        return render(<ScientificResearchForm ref={ref} onSubmit={onSubmit} {...props} />);
    };

    const type = (label: string, value: string) =>
        fireEvent.change(screen.getByLabelText(label), { target: { value } });
    const blur = (label: string) => fireEvent.blur(screen.getByLabelText(label));
    const isValid = (publishing: boolean) => {
        let result = false;
        act(() => {
            result = ref.current!.isValid(publishing);
        });
        return result;
    };
    const submit = (status: VisibilityStatus) =>
        act(async () => {
            await ref.current!.submit(status);
        });

    const getDropzone = () => screen.queryByTestId('dropzone');
    const getRemoveButton = () => screen.queryByText(SCIENTIFIC_RESEARCH_TEXT.BUTTON.REMOVE_PDF);

    beforeEach(() => jest.clearAllMocks());

    it('renders the fields and the dropzone for a new publication', () => {
        renderForm();

        expect(screen.getByLabelText(LABEL.TITLE)).toHaveValue('');
        expect(screen.getByLabelText(LABEL.DESCRIPTION)).toHaveValue('');
        expect(screen.getByLabelText(LABEL.EXTERNAL_URL)).toHaveValue('');
        expect(getDropzone()).toBeInTheDocument();
        expect(getRemoveButton()).not.toBeInTheDocument();
    });

    it('prefills the fields and shows the stored pdf instead of the dropzone when editing', () => {
        renderForm({ initialData });

        expect(screen.getByLabelText(LABEL.TITLE)).toHaveValue('Title');
        expect(screen.getByText(/paper\.pdf \(1\.0 MB\)/)).toBeInTheDocument();
        expect(getDropzone()).not.toBeInTheDocument();
    });

    it('shows the dropzone again after removing the stored pdf and submits removePdf', async () => {
        renderForm({ initialData });
        fireEvent.click(getRemoveButton()!);

        expect(getDropzone()).toBeInTheDocument();

        await submit(VisibilityStatus.Draft);
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ removePdf: true, pdfFile: null }),
            VisibilityStatus.Draft,
        );
    });

    it('shows a picked file and submits it without removePdf', async () => {
        renderForm({ initialData: { ...initialData, existingPdf: null } });
        fireEvent.click(getDropzone()!);

        expect(screen.getByText(/new\.pdf/)).toBeInTheDocument();
        expect(getDropzone()).not.toBeInTheDocument();

        await submit(VisibilityStatus.Published);
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ pdfFile: expect.any(File), removePdf: false }),
            VisibilityStatus.Published,
        );
    });

    it('does not mark removePdf when a pdf that was never stored is removed', () => {
        renderForm();
        fireEvent.click(getDropzone()!);
        fireEvent.click(getRemoveButton()!);

        expect(getDropzone()).toBeInTheDocument();
    });

    describe('removing a pdf', () => {
        const newPdf = () => new File(['x'], 'new.pdf', { type: 'application/pdf' });

        it('removing a replacement file discards only the replacement and keeps the stored pdf', async () => {
            renderForm({ initialData: { ...initialData, pdfFile: newPdf() } });
            expect(screen.getByText(/new\.pdf/)).toBeInTheDocument();

            fireEvent.click(getRemoveButton()!);

            expect(screen.getByText(/paper\.pdf/)).toBeInTheDocument();
            expect(getDropzone()).not.toBeInTheDocument();

            await submit(VisibilityStatus.Draft);
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ pdfFile: null, removePdf: false }),
                VisibilityStatus.Draft,
            );
        });

        it('picking a file keeps an earlier removal of the stored pdf', async () => {
            renderForm({ initialData });
            fireEvent.click(getRemoveButton()!);
            fireEvent.click(getDropzone()!);

            await submit(VisibilityStatus.Draft);
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ pdfFile: expect.any(File), removePdf: true }),
                VisibilityStatus.Draft,
            );
        });

        it('removing a replacement never changes the removal flag of the stored pdf', async () => {
            renderForm({ initialData });
            fireEvent.click(getRemoveButton()!);
            fireEvent.click(getDropzone()!);
            fireEvent.click(getRemoveButton()!);

            expect(getDropzone()).toBeInTheDocument();

            await submit(VisibilityStatus.Draft);
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ pdfFile: null, removePdf: true }),
                VisibilityStatus.Draft,
            );
        });
    });

    describe('validation', () => {
        const fillTitleAndDescription = () => {
            type(LABEL.TITLE, 'Some title');
            type(LABEL.DESCRIPTION, 'Some description');
        };
        const withoutUrl = { ...initialData, externalUrl: '' };

        it.each([false, true])('is valid with title, description and a url (publishing: %s)', (publishing) => {
            renderForm();
            fillTitleAndDescription();
            type(LABEL.EXTERNAL_URL, 'https://example.com');

            expect(isValid(publishing)).toBe(true);
        });

        it('is valid with a stored pdf and no url', () => {
            renderForm({ initialData: withoutUrl });

            expect(isValid(false)).toBe(true);
            expect(isValid(true)).toBe(true);
        });

        it('is valid with a picked pdf and no url', () => {
            renderForm();
            fillTitleAndDescription();
            fireEvent.click(getDropzone()!);

            expect(isValid(true)).toBe(true);
        });

        it('requires a pdf or a url', () => {
            renderForm();
            fillTitleAndDescription();

            expect(isValid(false)).toBe(false);
            expect(isValid(true)).toBe(false);
        });

        it('is not valid after the stored pdf is removed and there is no url', () => {
            renderForm({ initialData: withoutUrl });
            fireEvent.click(getRemoveButton()!);

            expect(isValid(true)).toBe(false);
        });

        it.each([
            ['title', LABEL.TITLE],
            ['description', LABEL.DESCRIPTION],
        ])('requires the %s even when a pdf and a url are present', (_name, label) => {
            renderForm({ initialData });
            type(label, '');

            expect(isValid(false)).toBe(false);
            expect(isValid(true)).toBe(false);
        });

        it.each([
            [LABEL.TITLE, SCIENTIFIC_RESEARCH_TEXT.VALIDATION.TITLE_REQUIRED],
            [LABEL.DESCRIPTION, SCIENTIFIC_RESEARCH_TEXT.VALIDATION.DESCRIPTION_REQUIRED],
        ])('shows a required error on blur for an empty "%s"', (label, message) => {
            renderForm();
            blur(label);

            expect(screen.getByRole('alert')).toHaveTextContent(message);
        });

        describe('"pdf or url" error under the url field', () => {
            it('is shown on url blur when there is neither a pdf nor a url', () => {
                renderForm();
                blur(LABEL.EXTERNAL_URL);

                expect(screen.getByRole('alert')).toHaveTextContent(
                    SCIENTIFIC_RESEARCH_TEXT.VALIDATION.RESOURCE_REQUIRED,
                );
            });

            it('is not shown when a pdf is attached', () => {
                renderForm({ initialData: withoutUrl });
                blur(LABEL.EXTERNAL_URL);

                expect(screen.queryByRole('alert')).not.toBeInTheDocument();
            });

            it('disappears once a url is typed', () => {
                renderForm();
                blur(LABEL.EXTERNAL_URL);
                type(LABEL.EXTERNAL_URL, 'https://example.com');

                expect(screen.queryByRole('alert')).not.toBeInTheDocument();
            });

            it('disappears once a pdf is picked', () => {
                renderForm();
                blur(LABEL.EXTERNAL_URL);
                fireEvent.click(getDropzone()!);

                expect(screen.queryByRole('alert')).not.toBeInTheDocument();
            });
        });

        it('shows an error on blur for an invalid url and blocks the form', () => {
            renderForm();
            type(LABEL.TITLE, 'Some title');
            // eslint-disable-next-line no-script-url
            type(LABEL.EXTERNAL_URL, 'javascript:alert(1)');
            blur(LABEL.EXTERNAL_URL);

            expect(screen.getByRole('alert')).toHaveTextContent(SCIENTIFIC_RESEARCH_TEXT.VALIDATION.INVALID_URL);
            expect(isValid(false)).toBe(false);
        });

        it('adds https:// to a bare domain on blur', () => {
            renderForm();
            type(LABEL.EXTERNAL_URL, 'example.com');
            blur(LABEL.EXTERNAL_URL);

            expect(screen.getByLabelText(LABEL.EXTERNAL_URL)).toHaveValue('https://example.com');
            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        });
    });

    it('disables the fields and the remove button when the form is disabled', () => {
        renderForm({ initialData, isFormDisabled: true });

        expect(screen.getByLabelText(LABEL.TITLE)).toBeDisabled();
        expect(screen.getByLabelText(LABEL.EXTERNAL_URL)).toBeDisabled();
        expect(getRemoveButton()).toBeDisabled();
    });
});
