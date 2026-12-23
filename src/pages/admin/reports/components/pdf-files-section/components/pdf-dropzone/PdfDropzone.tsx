import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { PdfReportsApi } from '@/services/api/admin/reports/pdf-reports/pdf-reports-api';
import { PdfReportDto } from '@/types/admin/pdf-section';
import { useState, useCallback } from 'react';
import styles from './PdfDropzone.module.scss';
import { ReactComponent as FileIcon } from '@/assets/icons/sticky_note.svg';
import { ReactComponent as AddIcon } from '@/assets/icons/add.svg';
import { PDF_FILES_SECTION_TEXT, PDF_FILES_SECTION_VALIDATION } from '@/const/admin/reports';

// Two modes:
//  - upload mode (Reports): validates and uploads immediately
//  - select mode (forms):   validates and hands the File to the parent, which uploads it later
export type PdfDropzoneProps =
    | { onUploaded: (file: PdfReportDto) => void; languageId: number; onFileSelect?: undefined }
    | { onFileSelect: (file: File) => void; onUploaded?: undefined; languageId?: undefined };

const extractErrorMessage = (error: unknown): string => {
    const errorData = (error as any)?.response?.data;

    if (errorData) {
        if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
            return errorData.errors[0];
        }

        if (typeof errorData.errors === 'string') {
            return errorData.errors;
        }
    }

    return PDF_FILES_SECTION_TEXT.DROPZONE.ERROR_UPLOAD_FAILED;
};

export const PdfDropzone = (props: PdfDropzoneProps) => {
    const { onUploaded, languageId, onFileSelect } = props;
    const client = useAdminClient();
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const showError = useCallback((message: string) => {
        setError(message);
        setTimeout(() => setError(null), 5000);
    }, []);

    const handleFile = useCallback(
        async (file: File) => {
            if (file.type !== 'application/pdf') {
                showError(PDF_FILES_SECTION_TEXT.DROPZONE.ERROR_INVALID_FORMAT);
                return;
            }

            if (file.size > PDF_FILES_SECTION_VALIDATION.max_file_size_bytes) {
                showError(PDF_FILES_SECTION_TEXT.DROPZONE.ERROR_FILE_TOO_LARGE);
                return;
            }

            setError(null);

            if (onFileSelect) {
                onFileSelect(file);
                return;
            }

            setIsUploading(true);
            try {
                const result = await PdfReportsApi.create(client, file, languageId as number);
                onUploaded?.(result);
            } catch (err) {
                showError(extractErrorMessage(err));
            } finally {
                setIsUploading(false);
            }
        },
        [client, onUploaded, onFileSelect, languageId, showError],
    );

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
        },
        [handleFile],
    );

    const handleInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
        },
        [handleFile],
    );

    return (
        <div className={styles.root}>
            <label
                className={`${styles.dropzone} ${isDragging ? styles.dragging : ''} ${isUploading ? styles.uploading : ''} ${onFileSelect ? styles.modal : ''}`}
                onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
            >
                <input
                    type="file"
                    accept="application/pdf"
                    className={styles.input}
                    onChange={handleInputChange}
                    disabled={isUploading}
                />
                <div className={styles.content}>
                    <div className={styles.icons}>
                        <FileIcon className={styles['file-icon']} fill="#FFFFFF" />
                        <AddIcon className={styles['plus-icon']} />
                    </div>
                    <p className={styles.title}>
                        {isUploading
                            ? PDF_FILES_SECTION_TEXT.DROPZONE.UPLOADING
                            : PDF_FILES_SECTION_TEXT.DROPZONE.TITLE}
                    </p>
                    <p className={styles.subtitle}>{PDF_FILES_SECTION_TEXT.DROPZONE.SUBTITLE}</p>
                </div>
            </label>
            <div className={styles['error-container']}>{error && <p className={styles.error}>{error}</p>}</div>
        </div>
    );
};
