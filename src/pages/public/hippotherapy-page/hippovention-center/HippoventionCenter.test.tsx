import { render, screen } from '@testing-library/react';
import { HippoventionCenter } from './HippoventionCenter';
import { useMediaQuery } from '@/hooks/common/use-media-query/useMediaQuery';

jest.mock('@/hooks/common/use-media-query/useMediaQuery', () => ({
    useMediaQuery: jest.fn(),
}));

const mockedUseMediaQuery = useMediaQuery as jest.Mock;

describe('HippoventionCenter', () => {
    const title = 'Test Title';
    const imgURL = 'test-image.jpg';
    const imgAlternativeText = 'Test Image';
    const text = 'Test Text';
    const pros = ['Pro 1', 'Pro 2', 'Pro 3'];

    beforeEach(() => {
        mockedUseMediaQuery.mockReturnValue(false);
    });

    it('should render title, text and pros list', () => {
        render(<HippoventionCenter {...{ title, imgURL, imgAlternativeText, text, pros }} />);
        expect(screen.getByText(title)).toBeInTheDocument();
        expect(screen.getByAltText(imgAlternativeText)).toBeInTheDocument();
        expect(screen.getByText(text)).toBeInTheDocument();
        pros.forEach((pro) => {
            expect(screen.getByText(pro)).toBeInTheDocument();
        });
    });

    it('should not render image on desktop', () => {
        mockedUseMediaQuery.mockReturnValue(true);
        render(<HippoventionCenter {...{ title, imgURL, imgAlternativeText, text, pros }} />);
        expect(screen.queryByAltText(imgAlternativeText)).not.toBeInTheDocument();
        expect(screen.getByText(title)).toBeInTheDocument();
    });

    it('renders links in the title, pros and text as safe links', () => {
        render(
            <HippoventionCenter
                title='Title <a href="https://x.com/title">title link</a>'
                imgURL={imgURL}
                imgAlternativeText={imgAlternativeText}
                pros={['Pro <a href="https://x.com/pro">pro link</a>', 'Pro 2']}
                text='<p>Text <a href="https://x.com/text">text link</a></p>'
            />,
        );

        [
            ['title link', 'https://x.com/title'],
            ['pro link', 'https://x.com/pro'],
            ['text link', 'https://x.com/text'],
        ].forEach(([name, href]) => {
            const link = screen.getByRole('link', { name });
            expect(link).toHaveAttribute('href', href);
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        });
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Title title link');
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
        expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Pro pro link');
    });

    it('unwraps a javascript: link to plain text', () => {
        render(
            <HippoventionCenter
                title='Title <a href="javascript:alert(1)">bad</a>'
                imgURL={imgURL}
                imgAlternativeText={imgAlternativeText}
                pros={['Pro <a href="javascript:alert(1)">bad pro</a>']}
                text='Text <a href="javascript:alert(1)">bad text</a>'
            />,
        );

        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Title bad');
        expect(screen.getByRole('listitem')).toHaveTextContent('Pro bad pro');
        expect(screen.getByText('Text bad text')).toBeInTheDocument();
    });
});
