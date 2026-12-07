import { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import { ResearchSection } from './ResearchSection';

type ResearchSectionProps = ComponentProps<typeof ResearchSection>;

const mockProps: ResearchSectionProps = {
    title: 'Test Research Title',
    description: 'Test research description',
    researches: [
        { text: 'Research 1', url: 'http://example.com/research1' },
        { text: 'Research 2', url: 'http://example.com/research2' },
    ],
};

const renderResearchSection = (overrides: Partial<ResearchSectionProps> = {}) =>
    render(<ResearchSection {...mockProps} {...overrides} />);

const expectExternalLink = (name: string, href: string) => {
    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    return link;
};

describe('ResearchSection', () => {
    it('renders an entry with a url as a link that opens in a new tab', () => {
        renderResearchSection({
            researches: [{ text: 'Study', url: 'https://example.com/paper' }],
        });

        expectExternalLink('Study', 'https://example.com/paper');
    });

    it('renders an entry without a url as plain text, not as a link', () => {
        renderResearchSection({
            researches: [{ text: 'Study', url: undefined }],
        });

        expect(screen.getByText('Study')).toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('renders a mix of linked and plain entries in order', () => {
        renderResearchSection({
            researches: [
                { text: 'First', url: 'https://example.com' },
                { text: 'Second', url: undefined },
            ],
        });

        expect(screen.getAllByRole('listitem')).toHaveLength(2);
        expect(screen.getAllByRole('link')).toHaveLength(1);
    });

    it('should render title, description and research links', () => {
        renderResearchSection();

        expect(screen.getByText(mockProps.title)).toBeInTheDocument();
        expect(screen.getByText(mockProps.description)).toBeInTheDocument();

        mockProps.researches.forEach(({ text, url }) => {
            expect(screen.getByRole('link', { name: text })).toHaveAttribute('href', url);
        });
    });

    it('renders links in the title and description as safe links', () => {
        renderResearchSection({
            title: 'Title <a href="https://x.com/title">title link</a>',
            description: '<p>Description <a href="https://x.com/description">description link</a></p>',
        });

        expectExternalLink('title link', 'https://x.com/title');
        expectExternalLink('description link', 'https://x.com/description');
        expect(screen.getByRole('heading', { level: 2 })).toHaveClass('research-title');
    });

    it('unwraps a javascript: link in the description to plain text', () => {
        renderResearchSection({
            researches: [],
            description: 'Go <a href="javascript:alert(1)">here</a>',
        });

        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.getByText('Go here')).toBeInTheDocument();
    });

    it('renders reference names as plain text inside the reference link', () => {
        const nestedHtml = '<a href="https://x.com">nested</a>';
        const url = 'http://example.com/research1';

        renderResearchSection({
            researches: [{ text: nestedHtml, url }],
        });

        const link = screen.getByRole('link');
        expect(link).toHaveAttribute('href', url);
        expect(link).toHaveTextContent(nestedHtml);
        expect(link.querySelector('a')).toBeNull();
    });
});
