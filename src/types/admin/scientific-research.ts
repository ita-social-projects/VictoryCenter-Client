import { VisibilityStatus } from '@/types/admin/common';
import { EntityLocalization, EntityWithLocalizations } from '@/types/common/language';

export interface ScientificPublicationLocalizableFields {
    title: string;
    description: string;
}

export interface ScientificPublicationLocalization extends EntityLocalization, ScientificPublicationLocalizableFields {
    entityId: number;
}

export type ScientificPublicationLocalizationDto = ScientificPublicationLocalization;

export interface ScientificPublicationDto
    extends EntityWithLocalizations<ScientificPublicationLocalization>,
        ScientificPublicationLocalizableFields {
    id: number;
    hasPdf: boolean;
    pdfFileName: string | null;
    pdfFileSizeBytes: number | null;
    pdfUrl: string | null;
    externalUrl: string | null;
    priority: number;
    status: VisibilityStatus;
    createdAt: string;
    updatedAt: string;
}

export interface ScientificPublicationPdf {
    fileName: string;
    sizeBytes: number;
    url: string;
}

export interface ScientificPublication
    extends EntityWithLocalizations<ScientificPublicationLocalization>,
        ScientificPublicationLocalizableFields {
    id: number;
    pdf: ScientificPublicationPdf | null;
    externalUrl: string | null;
    priority: number;
    status: VisibilityStatus;
    createdAt: string;
    updatedAt: string;
}

// multipart/form-data payloads (POST / PUT /api/ScientificPublications)
export interface CreateScientificPublicationDto extends ScientificPublicationLocalizableFields {
    externalUrl: string | null;
    status: VisibilityStatus;
    file: File | null;
}

export interface UpdateScientificPublicationDto extends CreateScientificPublicationDto {
    id: number;
    removePdf: boolean;
}

export interface ReorderScientificPublicationsDto {
    orderedIds: number[];
}

// POST /api/ScientificPublicationLocalizations
export interface CreateScientificPublicationLocalizationDto extends ScientificPublicationLocalizableFields {
    entityId: number;
    languageId: number;
}
