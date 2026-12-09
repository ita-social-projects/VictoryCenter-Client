import React from 'react';
import { render, screen } from '@testing-library/react';
import { SafeHtml } from './SafeHtml';

describe('SafeHtml', () => {
    it('renders default div tag with provided content', () => {
        const { container } = render(<SafeHtml html="<span>Hello</span>" />);
        const element = container.firstChild as HTMLElement;

        expect(element.tagName).toBe('DIV');
        expect(element).toHaveTextContent('Hello');
    });

    it('renders specified semantic tag via "as" prop', () => {
        const { container } = render(<SafeHtml as="h2" html="Title" />);
        const element = container.firstChild as HTMLElement;

        expect(element.tagName).toBe('H2');
    });

    it('keeps allowed formatting and removes scripts and disallowed tags', () => {
        const { container } = render(
            <SafeHtml html='<strong>Safe</strong><script>alert(1)</script><span class="x" id="y">A</span><u>B</u>' />,
        );

        expect((container.firstChild as HTMLElement).innerHTML).toBe('<strong>Safe</strong><span class="x">A</span>B');
    });

    it('passes through standard HTML attributes', () => {
        render(<SafeHtml html="Content" className="test-class" id="test-id" data-testid="safe-html-root" />);
        const element = screen.getByTestId('safe-html-root');

        expect(element).toHaveClass('safe-html', 'test-class');
        expect(element).toHaveAttribute('id', 'test-id');
    });

    it('always applies the safe-html class used for link styling', () => {
        const { container } = render(<SafeHtml html="Content" />);

        expect(container.firstChild).toHaveAttribute('class', 'safe-html');
    });

    it('handles empty html string gracefully', () => {
        const { container } = render(<SafeHtml html="" />);

        expect(container.firstChild).toBeEmptyDOMElement();
    });

    describe('links', () => {
        it('renders safe links that open in a new tab', () => {
            render(<SafeHtml html='Visit <a href="https://example.com">our site</a>' />);
            const link = screen.getByRole('link', { name: 'our site' });

            expect(link).toHaveAttribute('href', 'https://example.com');
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        });

        it('renders mailto and tel links', () => {
            render(<SafeHtml html='<a href="mailto:a@b.com">Mail</a> <a href="tel:+380671234567">Call</a>' />);

            expect(screen.getByRole('link', { name: 'Mail' })).toHaveAttribute('href', 'mailto:a@b.com');
            expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+380671234567');
        });

        it.each([
            // eslint-disable-next-line no-script-url -- verifies script URLs are rejected
            ['javascript:', 'javascript:alert(1)'],
            ['data:', 'data:text/html,<script>alert(1)</script>'],
            ['relative', '/programs'],
        ])('strips a %s link and keeps its text', (_, href) => {
            const { container } = render(<SafeHtml html={`Go <a href="${href}">here</a>`} />);

            expect(screen.queryByRole('link')).not.toBeInTheDocument();
            expect(container.firstChild).toHaveTextContent('Go here');
        });

        it('strips event handlers and other attributes from links', () => {
            render(
                <SafeHtml html='<a href="https://example.com" onclick="alert(1)" style="color:red" class="x" target="_self">Link</a>' />,
            );
            const link = screen.getByRole('link', { name: 'Link' });

            expect(link).not.toHaveAttribute('onclick');
            expect(link).not.toHaveAttribute('style');
            expect(link).not.toHaveAttribute('class');
            expect(link).toHaveAttribute('target', '_blank');
        });
    });
});
