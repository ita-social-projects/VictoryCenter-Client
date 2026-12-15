import { PublicBlockTitle } from '@/types/common/block-titles';

export interface BlockTitle extends PublicBlockTitle {
    id: number;
}

export interface UpdateBlockTitleLocalization {
    languageId: number;
    title: string;
}

export interface UpdateBlockTitle {
    title: string;
    localizations: UpdateBlockTitleLocalization[];
}
