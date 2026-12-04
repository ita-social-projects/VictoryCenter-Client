import { render, screen } from '@testing-library/react';
import { ResearchSection } from './ResearchSection';

describe('ResearchSection', () => {
    const props = {
        title: 'Test Research Title',
        description: 'Test research description',
        researches: [
            { text: 'Research 1', url: 'http://example.com/research1' },
            { text: 'Research 2', url: 'http://example.com/research2' },
        ],
    };
    it('should render title, description and research links', () => {
        render(<ResearchSection {...props} />);
        expect(screen.getByText('Test Research Title')).toBeInTheDocument();
        expect(screen.getByText('Test research description')).toBeInTheDocument();
        expect(screen.getByText('Research 1')).toBeInTheDocument();
        expect(screen.getByText('Research 2')).toBeInTheDocument();
        expect(screen.getByText('Research 1').closest('a')).toHaveAttribute('href', 'http://example.com/research1');
        expect(screen.getByText('Research 2').closest('a')).toHaveAttribute('href', 'http://example.com/research2');
    });

    it('renders links in the title and description as safe links', () => {
        render(
            <ResearchSection
                {...props}
                title='Title <a href="https://x.com/title">title link</a>'
                description='<p>Description <a href="https://x.com/description">description link</a></p>'
            />,
        );

        [
            ['title link', 'https://x.com/title'],
            ['description link', 'https://x.com/description'],
        ].forEach(([name, href]) => {
            const link = screen.getByRole('link', { name });
            expect(link).toHaveAttribute('href', href);
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        });
        expect(screen.getByRole('heading', { level: 2 })).toHaveClass('research-title');
    });

    it('unwraps a javascript: link in the description to plain text', () => {
        render(<ResearchSection {...props} researches={[]} description='Go <a href="javascript:alert(1)">here</a>' />);

        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.getByText('Go here')).toBeInTheDocument();
    });

    it('renders reference names as plain text inside the reference link', () => {
        render(
            <ResearchSection
                {...props}
                researches={[{ text: '<a href="https://x.com">nested</a>', url: 'http://example.com/research1' }]}
            />,
        );

        const link = screen.getByRole('link');
        expect(link).toHaveAttribute('href', 'http://example.com/research1');
        expect(link).toHaveTextContent('<a href="https://x.com">nested</a>');
        expect(link.querySelector('a')).toBeNull();
    });
});
