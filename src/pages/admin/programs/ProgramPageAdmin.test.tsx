import { fireEvent, render, screen } from '@testing-library/react';
import { ProgramsPageAdmin } from './ProgramsPageAdmin';
import { PROGRAMS_PAGE_TABS } from './components/programs-page-tabs/ProgramsPageTabs';

jest.mock('./components/programs-page-content/ProgramsPageContent', () => ({
    ProgramsPageContent: () => <div data-testid="programs-page-content">Programs Content</div>,
}));
jest.mock('../scientific-research/scientific-research-page-content/ScientificResearchPageContent', () => ({
    ScientificResearchPageContent: () => (
        <div data-testid="scientific-research-page-content">Scientific Research Content</div>
    ),
}));
jest.mock('@/components/admin/category-bar/CategoryBar', () => ({
    CategoryBar: require('@/utils/mock-data/admin/component-mocks').CategoryBarMock,
}));

describe('ProgramsPageAdmin', () => {
    const [programsTab, scientificResearchTab] = PROGRAMS_PAGE_TABS;

    const getTab = (label: string) => screen.getByRole('button', { name: label });
    const getProgramsContent = () => screen.queryByTestId('programs-page-content');
    const getScientificResearchContent = () => screen.queryByTestId('scientific-research-page-content');

    it('should render ProgramsPageContent', () => {
        render(<ProgramsPageAdmin />);
        expect(screen.getByTestId('programs-page-content')).toBeInTheDocument();
        expect(screen.getByText('Programs Content')).toBeInTheDocument();
    });

    it('wraps the tabs and the content in one page container', () => {
        const { container } = render(<ProgramsPageAdmin />);
        const page = container.firstElementChild as HTMLElement;

        expect(page).toHaveClass('page');
        expect(page).toContainElement(getTab(programsTab.label));
        expect(page).toContainElement(screen.getByTestId('programs-page-content'));
    });

    it('renders the tabs with the programs tab selected by default', () => {
        render(<ProgramsPageAdmin />);

        PROGRAMS_PAGE_TABS.forEach((tab) => expect(getTab(tab.label)).toBeInTheDocument());
        expect(getTab(programsTab.label)).toHaveAttribute('aria-pressed', 'true');
        expect(getTab(scientificResearchTab.label)).toHaveAttribute('aria-pressed', 'false');
    });

    it('does not render ScientificResearchPageContent by default', () => {
        render(<ProgramsPageAdmin />);

        expect(getScientificResearchContent()).not.toBeInTheDocument();
    });

    it('switches to ScientificResearchPageContent when the scientific research tab is selected', () => {
        render(<ProgramsPageAdmin />);

        fireEvent.click(getTab(scientificResearchTab.label));

        expect(getScientificResearchContent()).toBeInTheDocument();
        expect(screen.getByText('Scientific Research Content')).toBeInTheDocument();
        expect(getProgramsContent()).not.toBeInTheDocument();
        expect(getTab(scientificResearchTab.label)).toHaveAttribute('aria-pressed', 'true');
        expect(getTab(programsTab.label)).toHaveAttribute('aria-pressed', 'false');
    });

    it('switches back to ProgramsPageContent when the programs tab is selected again', () => {
        render(<ProgramsPageAdmin />);

        fireEvent.click(getTab(scientificResearchTab.label));
        fireEvent.click(getTab(programsTab.label));

        expect(getProgramsContent()).toBeInTheDocument();
        expect(getScientificResearchContent()).not.toBeInTheDocument();
    });
});
