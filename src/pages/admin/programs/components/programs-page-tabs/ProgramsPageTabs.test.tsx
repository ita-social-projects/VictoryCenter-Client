import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { PROGRAMS_PAGE_TABS, ProgramsPageTabs } from './ProgramsPageTabs';

jest.mock('@/components/admin/category-bar/CategoryBar', () => ({
    CategoryBar: require('@/utils/mock-data/admin/component-mocks').CategoryBarMock,
}));

describe('ProgramsPageTabs', () => {
    const onTabSelect = jest.fn();
    const [programsTab, scientificTab] = PROGRAMS_PAGE_TABS;

    const renderTabs = (selectedTab = programsTab) =>
        render(<ProgramsPageTabs selectedTab={selectedTab} onTabSelect={onTabSelect} />);
    const getTab = (tab: typeof programsTab) => screen.getByRole('button', { name: tab.label });

    beforeEach(() => jest.clearAllMocks());

    it('defines the programs and scientific research tabs', () => {
        expect(PROGRAMS_PAGE_TABS.map((t) => t.id)).toEqual(['programs', 'scientific-research']);
    });

    it('renders every tab label', () => {
        renderTabs();
        PROGRAMS_PAGE_TABS.forEach((tab) => expect(getTab(tab)).toBeInTheDocument());
    });

    it('marks only the selected tab as pressed', () => {
        renderTabs(scientificTab);
        expect(getTab(scientificTab)).toHaveAttribute('aria-pressed', 'true');
        expect(getTab(programsTab)).toHaveAttribute('aria-pressed', 'false');
    });

    it('reports the clicked tab', () => {
        renderTabs();
        fireEvent.click(getTab(scientificTab));
        expect(onTabSelect).toHaveBeenCalledWith(scientificTab);
    });
});
