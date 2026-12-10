import { useState } from 'react';
import { ProgramsPageContent } from './components/programs-page-content/ProgramsPageContent';
import {
    ProgramsPageTab,
    PROGRAMS_PAGE_TABS,
    ProgramsPageTabs,
} from './components/programs-page-tabs/ProgramsPageTabs';
import { ScientificResearchPageContent } from '../scientific-research/scientific-research-page-content/ScientificResearchPageContent';

export const ProgramsPageAdmin = () => {
    const [selectedTab, setSelectedTab] = useState<ProgramsPageTab>(PROGRAMS_PAGE_TABS[0]);

    return (
        <>
            <ProgramsPageTabs selectedTab={selectedTab} onTabSelect={setSelectedTab} />
            {selectedTab.id === 'programs' ? <ProgramsPageContent /> : <ScientificResearchPageContent />}
        </>
    );
};
