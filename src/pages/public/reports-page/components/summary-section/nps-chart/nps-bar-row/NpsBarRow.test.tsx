import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { NpsBarRow } from './NpsBarRow';

const renderRow = (props: Partial<React.ComponentProps<typeof NpsBarRow>> = {}) =>
    render(<NpsBarRow label="Promoters" percent={70} variant="promoters" {...props} />);

describe('NpsBarRow', () => {
    it('renders the label and percentage', () => {
        renderRow();

        expect(screen.getByText('Promoters')).toBeInTheDocument();
        expect(screen.getByText('70%')).toBeInTheDocument();
    });

    it.each([0.1, 33.3, 100])('sets the bar width to %s%%', (percent) => {
        renderRow({ percent });

        expect(screen.getByTestId('nps-bar-promoters')).toHaveStyle({ width: `${percent}%` });
    });

    it('limits the bar to the full scale but shows the provided value', () => {
        renderRow({ percent: 120 });

        expect(screen.getByTestId('nps-bar-promoters')).toHaveStyle({ width: '100%' });
        expect(screen.getByText('120%')).toBeInTheDocument();
    });

    it.each([50, 100])('places the label inside the bar for %s%%', (percent) => {
        renderRow({ percent });

        expect(within(screen.getByTestId('nps-bar-promoters')).getByText('Promoters')).toBeInTheDocument();
    });

    it.each([0.1, 49.9])('places the label beside the bar for %s%%', (percent) => {
        renderRow({ percent });

        expect(screen.getByTestId('nps-bar-promoters')).toBeEmptyDOMElement();
        expect(screen.getByText('Promoters')).toBeInTheDocument();
    });

    it('shows zero without drawing a bar', () => {
        renderRow({ percent: 0 });

        expect(screen.getByText('0%')).toBeInTheDocument();
        expect(screen.queryByTestId('nps-bar-promoters')).not.toBeInTheDocument();
    });

    it.each([null, undefined])('shows a placeholder without drawing a bar for %s', (percent) => {
        renderRow({ percent });

        expect(screen.getByText('—')).toBeInTheDocument();
        expect(screen.queryByTestId('nps-bar-promoters')).not.toBeInTheDocument();
    });

    it.each(['promoters', 'passives', 'detractors'] as const)('applies the %s style', (variant) => {
        renderRow({ variant });

        expect(screen.getByTestId(`nps-bar-${variant}`)).toHaveClass('bar', variant);
    });

    it('uses the Ukrainian number format by default', () => {
        renderRow({ percent: 33.3 });

        expect(screen.getByText('33,3%')).toBeInTheDocument();
    });

    it('formats the percentage with the provided number format', () => {
        renderRow({ percent: 33.3, numberFormat: 'en-US' });

        expect(screen.getByText('33.3%')).toBeInTheDocument();
    });
});
