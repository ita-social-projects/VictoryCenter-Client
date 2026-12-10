import { CategoryBar } from '@/components/admin/category-bar/CategoryBar';
import styles from './ProgramsPageTabs.module.scss';

export interface ProgramsPageTab {
    id: 'programs' | 'scientific-research';
    label: string; // TODO: take from i18n (uk: Програми / Наукові дослідження)
}

export const PROGRAMS_PAGE_TABS: ProgramsPageTab[] = [
    { id: 'programs', label: 'Програми' },
    { id: 'scientific-research', label: 'Наукові дослідження' },
];

interface ProgramsPageTabsProps {
    selectedTab: ProgramsPageTab;
    onTabSelect: (tab: ProgramsPageTab) => void;
}

export const ProgramsPageTabs = ({ selectedTab, onTabSelect }: ProgramsPageTabsProps) => (
    <div className={styles.toolbar}>
        <CategoryBar<ProgramsPageTab>
            categories={PROGRAMS_PAGE_TABS}
            selectedCategory={selectedTab}
            getCategoryDisplayName={(tab) => tab.label}
            getCategoryKey={(tab) => tab.id}
            onCategorySelect={onTabSelect}
        />
    </div>
);
