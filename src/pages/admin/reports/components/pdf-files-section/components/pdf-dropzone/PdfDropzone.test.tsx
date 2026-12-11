import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PdfDropzone } from './PdfDropzone';
import { PdfReportsApi } from '@/services/api/admin/reports/pdf-reports/pdf-reports-api';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { AxiosError } from 'axios';
import { PDF_FILES_SECTION_TEXT, PDF_FILES_SECTION_VALIDATION } from '@/const/admin/reports';

jest.mock('@/hooks/admin/use-admin-client/useAdminClient');
jest.mock('@/services/api/admin/reports/pdf-reports/pdf-reports-api');
jest.mock('@/assets/icons/sticky_note.svg', () => ({
    ReactComponent: () => <svg data-testid="file-icon" />,
}));
jest.mock('@/assets/icons/add.svg', () => ({
    ReactComponent: () => <svg data-testid="add-icon" />,
}));

const { DROPZONE } = PDF_FILES_SECTION_TEXT;

const createFile = (name: string, type: string, size?: number) => {
    const file = new File(['content'], name, { type });
    if (size !== undefined) Object.defineProperty(file, 'size', { value: size });
    return file;
};

describe('PdfDropzone', () => {
    const mockClient = { get: jest.fn() };
    const mockFile = createFile('test.pdf', 'application/pdf');
    const mockResult = { id: 1, name: 'test.pdf' };

    let mockOnUploaded: jest.Mock;
    let mockOnFileSelect: jest.Mock;

    const withInput = (utils: ReturnType<typeof render>) => ({
        ...utils,
        input: utils.container.querySelector('input[type="file"]') as HTMLInputElement,
    });

    const setupUpload = () => withInput(render(<PdfDropzone onUploaded={mockOnUploaded} languageId={1} />));
    const setupSelect = () => withInput(render(<PdfDropzone onFileSelect={mockOnFileSelect} />));

    const uploadFile = (input: HTMLInputElement, file: File) => {
        fireEvent.change(input, { target: { files: [file] } });
    };

    const getLabel = () => screen.getByText(DROPZONE.TITLE).closest('label')!;

    const dropFile = (file: File) => {
        fireEvent.drop(getLabel(), {
            dataTransfer: { files: [file] },
        });
    };

    const mockBackendError = (errors: unknown): AxiosError =>
        ({
            response: {
                data: { errors },
            },
        }) as unknown as AxiosError;

    beforeEach(() => {
        jest.clearAllMocks();
        mockOnUploaded = jest.fn();
        mockOnFileSelect = jest.fn();
        (useAdminClient as jest.Mock).mockReturnValue(mockClient);
    });

    // Behaviour shared by both modes: rendering, client side validation and drag state
    describe.each([
        ['upload', setupUpload],
        ['select', setupSelect],
    ])('common behaviour (%s mode)', (_mode, setup) => {
        const expectNothingReported = () => {
            expect(PdfReportsApi.create).not.toHaveBeenCalled();
            expect(mockOnUploaded).not.toHaveBeenCalled();
            expect(mockOnFileSelect).not.toHaveBeenCalled();
        };

        it('renders dropzone with title and subtitle', () => {
            setup();

            expect(screen.getByText(DROPZONE.TITLE)).toBeInTheDocument();
            expect(screen.getByText(DROPZONE.SUBTITLE)).toBeInTheDocument();
        });

        it('accepts only pdf files in the file input', () => {
            const { input } = setup();

            expect(input).toHaveAttribute('accept', 'application/pdf');
        });

        it('shows error for non-pdf file', async () => {
            const { input } = setup();

            uploadFile(input, createFile('test.txt', 'text/plain'));

            expect(await screen.findByText(DROPZONE.ERROR_INVALID_FORMAT)).toBeInTheDocument();
            expectNothingReported();
        });

        it('shows error for large file', async () => {
            const { input } = setup();

            uploadFile(
                input,
                createFile('large.pdf', 'application/pdf', PDF_FILES_SECTION_VALIDATION.max_file_size_bytes + 1),
            );

            expect(await screen.findByText(DROPZONE.ERROR_FILE_TOO_LARGE)).toBeInTheDocument();
            expectNothingReported();
        });

        it('validates dropped files too', async () => {
            setup();

            dropFile(createFile('test.txt', 'text/plain'));

            expect(await screen.findByText(DROPZONE.ERROR_INVALID_FORMAT)).toBeInTheDocument();
            expectNothingReported();
        });

        it('hides the validation error after 5 seconds', () => {
            jest.useFakeTimers();
            const { input } = setup();

            uploadFile(input, createFile('test.txt', 'text/plain'));
            expect(screen.getByText(DROPZONE.ERROR_INVALID_FORMAT)).toBeInTheDocument();

            act(() => {
                jest.advanceTimersByTime(5000);
            });

            expect(screen.queryByText(DROPZONE.ERROR_INVALID_FORMAT)).not.toBeInTheDocument();
            jest.useRealTimers();
        });

        it('should set dragging state on dragOver and remove on dragLeave', () => {
            setup();
            const label = getLabel();

            fireEvent.dragOver(label);
            expect(label.className).toContain('dragging');

            fireEvent.dragLeave(label);
            expect(label.className).not.toContain('dragging');
        });

        it('should not handle drop when no file is present', async () => {
            setup();

            fireEvent.drop(getLabel(), { dataTransfer: { files: [] } });

            await waitFor(() => {
                expectNothingReported();
            });
        });

        it('clears the dragging state after a drop', async () => {
            (PdfReportsApi.create as jest.Mock).mockResolvedValueOnce(mockResult);
            setup();
            const label = getLabel();

            fireEvent.dragOver(label);
            dropFile(mockFile);

            expect(label.className).not.toContain('dragging');
            await waitFor(() => {
                expect(screen.queryByText(DROPZONE.UPLOADING)).not.toBeInTheDocument();
            });
        });
    });

    describe('upload mode', () => {
        it('shows uploading text while uploading', async () => {
            (PdfReportsApi.create as jest.Mock).mockImplementation(
                () => new Promise((resolve) => setTimeout(() => resolve(mockResult), 100)),
            );

            const { input } = setupUpload();
            uploadFile(input, mockFile);

            expect(await screen.findByText(DROPZONE.UPLOADING)).toBeInTheDocument();
            await waitFor(() => expect(screen.queryByText(DROPZONE.UPLOADING)).not.toBeInTheDocument());
        });

        it('disables the file input while uploading', async () => {
            (PdfReportsApi.create as jest.Mock).mockImplementation(
                () => new Promise((resolve) => setTimeout(() => resolve(mockResult), 100)),
            );

            const { input } = setupUpload();
            uploadFile(input, mockFile);

            await screen.findByText(DROPZONE.UPLOADING);
            expect(input).toBeDisabled();

            await waitFor(() => expect(input).not.toBeDisabled());
        });

        it('calls onUploaded after successful upload', async () => {
            (PdfReportsApi.create as jest.Mock).mockResolvedValueOnce(mockResult);

            const { input } = setupUpload();
            uploadFile(input, mockFile);

            await waitFor(() => {
                expect(mockOnUploaded).toHaveBeenCalledWith(mockResult);
            });
        });

        it('calls API with correct arguments', async () => {
            (PdfReportsApi.create as jest.Mock).mockResolvedValueOnce(mockResult);

            const { input } = setupUpload();
            uploadFile(input, mockFile);

            await waitFor(() => {
                expect(PdfReportsApi.create).toHaveBeenCalledWith(mockClient, mockFile, 1);
            });
        });

        it('handles file drop', async () => {
            (PdfReportsApi.create as jest.Mock).mockResolvedValueOnce(mockResult);

            setupUpload();
            dropFile(mockFile);

            await waitFor(() => {
                expect(PdfReportsApi.create).toHaveBeenCalledWith(mockClient, mockFile, 1);
            });
        });

        it('restores title after upload', async () => {
            (PdfReportsApi.create as jest.Mock).mockImplementation(
                () => new Promise((resolve) => setTimeout(() => resolve(mockResult), 100)),
            );

            const { input } = setupUpload();
            uploadFile(input, mockFile);

            expect(await screen.findByText(DROPZONE.UPLOADING)).toBeInTheDocument();

            await waitFor(() => {
                expect(screen.queryByText(DROPZONE.UPLOADING)).not.toBeInTheDocument();
                expect(screen.getByText(DROPZONE.TITLE)).toBeInTheDocument();
            });
        });

        it('shows error when upload fails', async () => {
            (PdfReportsApi.create as jest.Mock).mockRejectedValueOnce(new Error());

            const { input } = setupUpload();
            uploadFile(input, mockFile);

            expect(await screen.findByText(DROPZONE.ERROR_UPLOAD_FAILED)).toBeInTheDocument();
            expect(mockOnUploaded).not.toHaveBeenCalled();
        });

        it.each([[['File size cannot exceed 10 MB']], ['File size cannot exceed 10 MB']])(
            'extracts backend error message: %p',
            async (errors) => {
                (PdfReportsApi.create as jest.Mock).mockRejectedValueOnce(mockBackendError(errors));

                const { input } = setupUpload();
                uploadFile(input, mockFile);

                expect(await screen.findByText('File size cannot exceed 10 MB')).toBeInTheDocument();
                expect(mockOnUploaded).not.toHaveBeenCalled();
            },
        );

        it('falls back to generic error if backend error is invalid', async () => {
            (PdfReportsApi.create as jest.Mock).mockRejectedValueOnce(mockBackendError(undefined));

            const { input } = setupUpload();
            uploadFile(input, mockFile);

            expect(await screen.findByText(DROPZONE.ERROR_UPLOAD_FAILED)).toBeInTheDocument();
            expect(mockOnUploaded).not.toHaveBeenCalled();
        });
    });

    describe('select mode', () => {
        it('passes a valid pdf to the parent', () => {
            const { input } = setupSelect();

            uploadFile(input, mockFile);

            expect(mockOnFileSelect).toHaveBeenCalledTimes(1);
            expect(mockOnFileSelect).toHaveBeenCalledWith(mockFile);
        });

        it('passes a dropped pdf to the parent', () => {
            setupSelect();

            dropFile(mockFile);

            expect(mockOnFileSelect).toHaveBeenCalledWith(mockFile);
        });

        it('does not upload the file or show the uploading state', () => {
            const { input } = setupSelect();

            uploadFile(input, mockFile);

            expect(PdfReportsApi.create).not.toHaveBeenCalled();
            expect(screen.queryByText(DROPZONE.UPLOADING)).not.toBeInTheDocument();
            expect(screen.getByText(DROPZONE.TITLE)).toBeInTheDocument();
            expect(input).not.toBeDisabled();
        });

        it('clears a previous validation error when a valid file is picked', async () => {
            const { input } = setupSelect();

            uploadFile(input, createFile('test.txt', 'text/plain'));
            expect(await screen.findByText(DROPZONE.ERROR_INVALID_FORMAT)).toBeInTheDocument();

            uploadFile(input, mockFile);

            expect(screen.queryByText(DROPZONE.ERROR_INVALID_FORMAT)).not.toBeInTheDocument();
            expect(mockOnFileSelect).toHaveBeenCalledWith(mockFile);
        });

        it('resets the input so the same file can be picked again', () => {
            const { input } = setupSelect();

            uploadFile(input, mockFile);
            expect(input.value).toBe('');

            uploadFile(input, mockFile);
            expect(mockOnFileSelect).toHaveBeenCalledTimes(2);
        });
    });
});
