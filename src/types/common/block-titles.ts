import { EntityLocalization } from '@/types/common/language';

export interface BlockTitleLocalization extends EntityLocalization {
    title: string;
}

export interface PublicBlockTitle {
    key: string;
    title: string;
    localizations: BlockTitleLocalization[];
}
