import { isSafeLinkUrl } from '@/utils/functions/link-url/link-url';
import { ScientificPublication, ScientificPublicationDto } from '@/types/admin/scientific-research';

export const mapScientificPublicationDtoToModel = (dto: ScientificPublicationDto): ScientificPublication => ({
    id: dto.id,
    title: dto.title,
    description: dto.description,
    pdf:
        dto.hasPdf && dto.pdfUrl
            ? { fileName: dto.pdfFileName ?? '', sizeBytes: dto.pdfFileSizeBytes ?? 0, url: dto.pdfUrl }
            : null,
    externalUrl: dto.externalUrl && isSafeLinkUrl(dto.externalUrl) ? dto.externalUrl : null,
    priority: dto.priority,
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    localizations: dto.localizations ?? [],
});

export const sortByPriority = (items: ScientificPublication[]): ScientificPublication[] =>
    [...items].sort((a, b) => a.priority - b.priority);
