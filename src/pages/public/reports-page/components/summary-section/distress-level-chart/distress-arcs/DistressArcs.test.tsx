import React from 'react';
import { render, screen } from '@testing-library/react';
import { DistressArcs } from './DistressArcs';

const DEFAULT_PROPS = {
    before: 6.8,
    after: 4.1,
    scaleMin: 0,
    scaleMax: 10,
    ariaLabel: 'Distress level',
};

const renderArcs = (props: Partial<React.ComponentProps<typeof DistressArcs>> = {}) =>
    render(<DistressArcs {...DEFAULT_PROPS} {...props} />);

const getFill = (key: 'before' | 'after') =>
    Number(screen.getByTestId(`distress-arc-${key}`).getAttribute('stroke-dasharray')?.split(' ')[0]);

describe('DistressArcs', () => {
    it('fills both arcs in proportion to the scale', () => {
        renderArcs();

        expect(getFill('before')).toBeCloseTo(68);
        expect(getFill('after')).toBeCloseTo(41);
    });

    it('takes the scale minimum into account', () => {
        renderArcs({ before: 6, after: 3.5, scaleMin: 1, scaleMax: 11 });

        expect(getFill('before')).toBeCloseTo(50);
        expect(getFill('after')).toBeCloseTo(25);
    });

    it('fills the whole arc for the maximum value', () => {
        renderArcs({ before: 10 });

        expect(getFill('before')).toBe(100);
    });

    it('limits the arc to the scale but shows the provided value', () => {
        renderArcs({ before: 12 });

        expect(getFill('before')).toBe(100);
        expect(screen.getByText('12')).toBeInTheDocument();
    });

    it('shows zero without drawing an arc', () => {
        renderArcs({ after: 0 });

        expect(screen.queryByTestId('distress-arc-after')).not.toBeInTheDocument();
        expect(screen.getByText('0')).toBeInTheDocument();
    });

    it.each([null, undefined])('shows a placeholder without drawing an arc for %s', (value) => {
        renderArcs({ before: value });

        expect(screen.queryByTestId('distress-arc-before')).not.toBeInTheDocument();
        expect(screen.getByText('—')).toBeInTheDocument();
        expect(getFill('after')).toBeCloseTo(41);
    });

    it('does not draw arcs for an invalid scale', () => {
        renderArcs({ scaleMax: 0 });

        expect(screen.queryByTestId('distress-arc-before')).not.toBeInTheDocument();
        expect(screen.queryByTestId('distress-arc-after')).not.toBeInTheDocument();
    });

    it('uses the Ukrainian number format by default', () => {
        renderArcs();

        expect(screen.getByText('6,8')).toBeInTheDocument();
        expect(screen.getByText('4,1')).toBeInTheDocument();
    });

    it('formats values with the provided number format', () => {
        renderArcs({ numberFormat: 'en-US' });

        expect(screen.getByText('6.8')).toBeInTheDocument();
        expect(screen.getByText('4.1')).toBeInTheDocument();
    });

    it('exposes the accessible label', () => {
        renderArcs();

        expect(screen.getByRole('img', { name: 'Distress level' })).toBeInTheDocument();
    });
});
