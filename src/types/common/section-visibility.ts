// Must match the backend PublicSection enum names.
export type PublicSection = 'EventsAndNews' | 'History';

export const PUBLIC_SECTIONS: readonly PublicSection[] = ['EventsAndNews', 'History'];

export interface SectionVisibilityDto {
    section: PublicSection;
    isHidden: boolean;
}

export interface UpdateSectionVisibilityDto {
    isHidden: boolean;
}
