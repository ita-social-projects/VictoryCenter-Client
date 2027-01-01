import React from 'react';
import { render, screen } from '@testing-library/react';
import i18n from '@/locales/i18n';
import { NpsChart } from './NpsChart';

const renderChart = (props: Partial<React.ComponentProps<typeof NpsChart>> = {}) =>
    render(<NpsChart promotersPercent={70} passivesPercent={20} detractorsPercent={10} score={60} {...props} />);

describe('NpsChart', () => {
    beforeEach(async () => {
        await i18n.changeLanguage('uk');
    });

    it.each([
        [
            'uk',
            'uk-UA',
            'Готовність рекомендувати участь у програмах',
            ['Промоутери', 'Нейтральні', 'Критики', 'NPS', '66,7%'],
        ],
        [
            'en',
            'en-US',
            'Willingness to recommend the programs',
            ['Promoters', 'Passives', 'Detractors', 'NPS', '66.7%'],
        ],
    ])('renders texts and number format in %s', async (language, numberFormat, title, texts) => {
        await i18n.changeLanguage(language);
        renderChart({ promotersPercent: 66.7, numberFormat });

        expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
        texts.forEach((text) => expect(screen.getByText(text)).toBeInTheDocument());
    });

    it('maps each percentage to its own bar', () => {
        renderChart();

        expect(screen.getByTestId('nps-bar-promoters')).toHaveStyle({ width: '70%' });
        expect(screen.getByTestId('nps-bar-passives')).toHaveStyle({ width: '20%' });
        expect(screen.getByTestId('nps-bar-detractors')).toHaveStyle({ width: '10%' });
    });

    it('keeps the provided values when they do not add up or match the score', () => {
        renderChart({ promotersPercent: 80, passivesPercent: 60, detractorsPercent: 40, score: 5 });

        expect(screen.getByTestId('nps-bar-promoters')).toHaveStyle({ width: '80%' });
        expect(screen.getByTestId('nps-bar-passives')).toHaveStyle({ width: '60%' });
        expect(screen.getByTestId('nps-bar-detractors')).toHaveStyle({ width: '40%' });
        expect(screen.getByText('+5')).toBeInTheDocument();
    });

    it.each([
        [100, '+100'],
        [-15.5, '-15,5'],
        [0, '0'],
        [null, '—'],
    ])('shows the score %s as %s without a percent symbol', (score, expected) => {
        renderChart({ score });

        expect(screen.getByText(expected)).toBeInTheDocument();
    });

    it('shows placeholders without bars when nothing has been entered', () => {
        renderChart({
            promotersPercent: undefined,
            passivesPercent: undefined,
            detractorsPercent: undefined,
            score: undefined,
        });

        expect(screen.getAllByText('—')).toHaveLength(4);
        expect(screen.queryByTestId(/^nps-bar-/)).not.toBeInTheDocument();
    });
});
