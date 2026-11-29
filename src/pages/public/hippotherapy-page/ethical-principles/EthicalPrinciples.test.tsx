import { render, screen } from '@testing-library/react';
import { EthicalPrinciples } from './EthicalPrinciples';
import { useMediaQuery } from '@/hooks/common/use-media-query/useMediaQuery';

jest.mock('@/hooks/common/use-media-query/useMediaQuery', () => ({
    useMediaQuery: jest.fn(),
}));

const mockedUseMediaQuery = useMediaQuery as jest.Mock;

describe('EthicalPrinciples', () => {
    const props = {
        title: 'Test Title',
        imgURL: 'test-image.jpg',
        imgAlternativeText: 'Test Image',
        text: 'Test text content',
        principles: [
            { id: 1, text: 'Principle 1' },
            { id: 2, text: 'Principle 2' },
            { id: 3, text: 'Principle 3' },
        ],
    };

    beforeEach(() => {
        mockedUseMediaQuery.mockReturnValue(false);
    });

    it('should render title, text and principles list', () => {
        render(<EthicalPrinciples {...props} />);
        expect(screen.getByText('Test Title')).toBeInTheDocument();
        expect(screen.getByText('Test text content')).toBeInTheDocument();
        expect(screen.getByText('Principle 1')).toBeInTheDocument();
        expect(screen.getByText('Principle 2')).toBeInTheDocument();
        expect(screen.getByText('Principle 3')).toBeInTheDocument();
        expect(screen.getByAltText('Test Image')).toBeInTheDocument();
    });

    it('should not render image on desktop', () => {
        mockedUseMediaQuery.mockReturnValue(true);
        render(<EthicalPrinciples {...props} />);
        expect(screen.queryByAltText('Test Image')).not.toBeInTheDocument();
        expect(screen.getByText('Test Title')).toBeInTheDocument();
    });

    it('renders links in the title, text and principles as safe links', () => {
        render(
            <EthicalPrinciples
                {...props}
                title='Title <a href="https://x.com/title">title link</a>'
                text='<p>Text <a href="https://x.com/text">text link</a></p>'
                principles={[{ id: 1, text: '<p>Principle <a href="https://x.com/principle">principle link</a></p>' }]}
            />,
        );

        [
            ['title link', 'https://x.com/title'],
            ['text link', 'https://x.com/text'],
            ['principle link', 'https://x.com/principle'],
        ].forEach(([name, href]) => {
            const link = screen.getByRole('link', { name });
            expect(link).toHaveAttribute('href', href);
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        });
    });

    it('keeps a single child inside the h3 and p grid containers and the list items', () => {
        render(
            <EthicalPrinciples
                {...props}
                title='<strong>Bold</strong> title <a href="https://x.com">link</a>'
                text='Text <a href="https://x.com">link</a> and more'
                principles={[{ id: 1, text: 'Principle <a href="https://x.com">link</a>' }]}
            />,
        );

        const heading = screen.getByRole('heading', { level: 3 });
        const paragraph = screen.getByText('and more', { exact: false }).closest('p') as HTMLElement;
        const principle = screen.getByRole('listitem');

        [heading, paragraph, principle].forEach((container) => {
            expect(container.childNodes).toHaveLength(1);
            expect((container.firstChild as HTMLElement).tagName).toBe('SPAN');
            expect(container.firstChild).toHaveClass('safe-html');
        });
        expect(heading).toHaveTextContent('Bold title link');
        expect(paragraph).toHaveTextContent('Text link and more');
    });

    it('unwraps a javascript: link to plain text', () => {
        render(
            <EthicalPrinciples
                {...props}
                text='Text <a href="javascript:alert(1)">bad</a>'
                principles={[{ id: 1, text: 'Principle <a href="javascript:alert(1)">bad principle</a>' }]}
            />,
        );

        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.getByText('Text bad')).toBeInTheDocument();
        expect(screen.getByRole('listitem')).toHaveTextContent('Principle bad principle');
    });
});
