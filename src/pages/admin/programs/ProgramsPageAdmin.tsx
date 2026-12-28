import { useState } from 'react';
import { ProgramsPageContent } from './components/programs-page-content/ProgramsPageContent';
import {
    ProgramsPageTab,
    PROGRAMS_PAGE_TABS,
    ProgramsPageTabs,
} from './components/programs-page-tabs/ProgramsPageTabs';
import { ScientificResearchPageContent } from '../scientific-research/scientific-research-page-content/ScientificResearchPageContent';
import styles from './ProgramsPageAdmin.module.scss';

export const ProgramsPageAdmin = () => {
    const [selectedTab, setSelectedTab] = useState<ProgramsPageTab>(PROGRAMS_PAGE_TABS[0]);

    return (
        <div className={styles.page}>
            <ProgramsPageTabs selectedTab={selectedTab} onTabSelect={setSelectedTab} />
            <div className={styles.content}>
                {selectedTab.id === 'programs' ? <ProgramsPageContent /> : <ScientificResearchPageContent />}
            </div>
        </div>
    );
};
