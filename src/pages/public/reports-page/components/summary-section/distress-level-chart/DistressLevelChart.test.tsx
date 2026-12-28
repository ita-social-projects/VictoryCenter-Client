import React from 'react';
import { render, screen } from '@testing-library/react';
import i18n from '@/locales/i18n';
import { DistressLevelChart } from './DistressLevelChart';

const renderChart = (props: Partial<React.ComponentProps<typeof DistressLevelChart>> = {}) =>
    render(<DistressLevelChart before={6.8} after={4.1} changePercent={-39.7} scaleMin={0} scaleMax={10} {...props} />);

describe('DistressLevelChart', () => {
    beforeEach(async () => {
        await i18n.changeLanguage('uk');
    });

    afterAll(async () => {
        await i18n.changeLanguage('uk');
    });

    it('renders Ukrainian texts and values', () => {
        renderChart();

        expect(
            screen.getByRole('heading', { name: 'Середній рівень дистресу учасників ДО та ПІСЛЯ програми' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Зниження середнього рівня дистресу')).toBeInTheDocument();
        expect(screen.getByText('Середній рівень до проходження програми')).toBeInTheDocument();
        expect(screen.getByText('Середній рівень після проходження програми')).toBeInTheDocument();
        expect(screen.getByText('*оцінка за шкалою суб’єктивних одиниць дистресу (SUDS)')).toBeInTheDocument();
        expect(screen.getByText('6,8')).toBeInTheDocument();
        expect(screen.getByText('4,1')).toBeInTheDocument();
        expect(screen.getByText('-39,7%')).toBeInTheDocument();
    });

    it('renders English texts and values', async () => {
        await i18n.changeLanguage('en');
        renderChart({ numberFormat: 'en-US' });

        expect(
            screen.getByRole('heading', {
                name: 'Average distress level of participants BEFORE and AFTER the program',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('Reduction in the average distress level')).toBeInTheDocument();
        expect(screen.getByText('Average level before the program')).toBeInTheDocument();
        expect(screen.getByText('Average level after the program')).toBeInTheDocument();
        expect(screen.getByText('*measured on the Subjective Units of Distress Scale (SUDS)')).toBeInTheDocument();
        expect(screen.getByText('6.8')).toBeInTheDocument();
        expect(screen.getByText('-39.7%')).toBeInTheDocument();
    });

    it.each([
        [12.5, '+12,5%'],
        [0, '0%'],
        [null, '—'],
    ])('shows the change %s as %s', (changePercent, expected) => {
        renderChart({ changePercent });

        expect(screen.getByText(expected)).toBeInTheDocument();
    });

    it('shows the provided change even when it does not match the averages', () => {
        renderChart({ before: 5, after: 5, changePercent: -80 });

        expect(screen.getByText('-80%')).toBeInTheDocument();
    });

    it('describes the values for screen readers', () => {
        renderChart();

        expect(
            screen.getByRole('img', { name: 'Рівень дистресу до програми: 6,8. Після програми: 4,1.' }),
        ).toBeInTheDocument();
    });

    it('describes missing values for screen readers', () => {
        renderChart({ before: null, after: 0 });

        expect(
            screen.getByRole('img', { name: 'Рівень дистресу до програми: немає даних. Після програми: 0.' }),
        ).toBeInTheDocument();
    });

    it('shows placeholders without arcs when nothing has been entered', () => {
        renderChart({
            before: undefined,
            after: undefined,
            changePercent: undefined,
            scaleMin: undefined,
            scaleMax: undefined,
        });

        expect(screen.getAllByText('—')).toHaveLength(3);
        expect(screen.queryByTestId('distress-arc-before')).not.toBeInTheDocument();
        expect(screen.queryByTestId('distress-arc-after')).not.toBeInTheDocument();
    });
});
