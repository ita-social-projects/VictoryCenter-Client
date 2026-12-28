import { VisibilityStatus } from '@/types/admin/common';
import { LocalizationLanguage, TranslationStatus } from '@/types/common/language';
import {
    ScientificPublication,
    ScientificPublicationDto,
    ScientificPublicationLocalization,
} from '@/types/admin/scientific-research';
import { UseModalsStateResult } from '@/hooks/admin/use-modals-state/useModalsState';

export const UK_LANGUAGE: LocalizationLanguage = { id: 1, code: 'uk', name: 'Ukrainian' };
export const EN_LANGUAGE: LocalizationLanguage = { id: 2, code: 'en', name: 'English' };

const DATE = '2026-12-09T20:59:00.896Z';

export const createLocalization = (
    overrides: Partial<ScientificPublicationLocalization> = {},
): ScientificPublicationLocalization => ({
    entityId: 1,
    language: { id: EN_LANGUAGE.id, code: EN_LANGUAGE.code },
    title: 'English title',
    description: 'English description',
    translationStatus: TranslationStatus.Relevant,
    ...overrides,
});

export const createPublicationDto = (overrides: Partial<ScientificPublicationDto> = {}): ScientificPublicationDto => ({
    id: 1,
    title: 'Title',
    description: 'Description',
    hasPdf: true,
    pdfFileName: 'paper.pdf',
    pdfFileSizeBytes: 1048576,
    pdfUrl: '/files/paper.pdf',
    externalUrl: 'https://example.com',
    priority: 1,
    status: VisibilityStatus.Published,
    createdAt: DATE,
    updatedAt: DATE,
    localizations: [],
    ...overrides,
});

export const createPublication = (overrides: Partial<ScientificPublication> = {}): ScientificPublication => ({
    id: 1,
    title: 'Title',
    description: 'Description',
    pdf: { fileName: 'paper.pdf', sizeBytes: 1048576, url: '/files/paper.pdf' },
    externalUrl: 'https://example.com',
    priority: 1,
    status: VisibilityStatus.Published,
    createdAt: DATE,
    updatedAt: DATE,
    localizations: [],
    ...overrides,
});

export const createDeferred = <T>() => {
    let resolve!: (value: T) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
};

export const createAxiosClientMock = () => ({ get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() });

export const createModalsStateControl = (
    modalState: Partial<{
        isAddModalOpen: boolean;
        itemToEdit: ScientificPublication | null;
        itemToDelete: ScientificPublication | null;
        itemToTranslate: ScientificPublication | null;
    }> = {},
) =>
    ({
        modalState: {
            isAddModalOpen: false,
            itemToEdit: null,
            itemToDelete: null,
            itemToTranslate: null,
            ...modalState,
        },
        openModalActions: {
            openAddItemModal: jest.fn(),
            openEditItemModal: jest.fn(),
            openDeleteItemModal: jest.fn(),
            openTranslateItemModal: jest.fn(),
        },
        closeModalActions: {
            closeAddItemModal: jest.fn(),
            closeEditItemModal: jest.fn(),
            closeDeleteItemModal: jest.fn(),
            closeTranslateItemModal: jest.fn(),
        },
        isAnyModalOpened: false,
    }) as unknown as UseModalsStateResult<ScientificPublication>;

export const createPdfFile = (name = 'paper.pdf', type = 'application/pdf', size?: number) => {
    const file = new File(['%PDF-1.4'], name, { type });
    if (size !== undefined) Object.defineProperty(file, 'size', { value: size });
    return file;
};
