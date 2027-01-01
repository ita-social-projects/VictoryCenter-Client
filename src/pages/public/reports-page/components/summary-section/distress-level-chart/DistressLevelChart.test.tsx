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

    it.each([
        {
            language: 'uk',
            numberFormat: 'uk-UA',
            title: 'Середній рівень дистресу учасників ДО та ПІСЛЯ програми',
            texts: [
                'Зниження середнього рівня дистресу',
                'Середній рівень до проходження програми',
                'Середній рівень після проходження програми',
                '*оцінка за шкалою суб’єктивних одиниць дистресу (SUDS)',
                '6,8',
                '4,1',
                '-39,7%',
            ],
        },
        {
            language: 'en',
            numberFormat: 'en-US',
            title: 'Average distress level of participants BEFORE and AFTER the program',
            texts: [
                'Reduction in the average distress level',
                'Average level before the program',
                'Average level after the program',
                '*measured on the Subjective Units of Distress Scale (SUDS)',
                '6.8',
                '4.1',
                '-39.7%',
            ],
        },
    ])('renders texts and values in $language', async ({ language, numberFormat, title, texts }) => {
        await i18n.changeLanguage(language);
        renderChart({ numberFormat });

        expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
        texts.forEach((text) => expect(screen.getByText(text)).toBeInTheDocument());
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
