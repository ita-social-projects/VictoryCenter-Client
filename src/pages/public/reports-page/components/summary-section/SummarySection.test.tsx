import React from 'react';
import { AxiosError } from 'axios';
import { render, screen, waitFor, within } from '@testing-library/react';
import { SummarySection } from './SummarySection';
import { useLocale } from '@/hooks/common/use-locale/useLocale';

jest.mock('@/hooks/common/use-locale/useLocale', () => ({
    useLocale: jest.fn(),
}));

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
        i18n: { language: 'uk' },
    }),
}));

jest.mock('@/services/api/public/localization/languages/languages-api', () => ({
    localizationLanguagesDataFetch: jest.fn(),
}));

jest.mock('@/services/api/public/reports/reports-api', () => ({
    ReportsPublicApi: {
        getPublishedReports: jest.fn(),
    },
}));

const mockLocalizationLanguagesDataFetch =
    require('@/services/api/public/localization/languages/languages-api').localizationLanguagesDataFetch;
const mockGetPublishedReports = require('@/services/api/public/reports/reports-api').ReportsPublicApi
    .getPublishedReports;

const MOCK_DATA = {
    funding: { totalUah: 100000, totalUsd: 2352.94, items: [{ label: 'Funding 1', amountUah: 20, amountUsd: 0.47 }] },
    expenses: { totalUah: 10, totalUsd: 0.24, items: [{ label: 'Expense 1', amountUah: 10, amountUsd: 0.24 }] },
    programs: { items: [{ label: 'Program 1', amountUah: 30, amountUsd: 0.71 }] },
    settings: { disclaimerTitle: 'Test currency disclaimer text' },
    mediaSettings: {
        collectedFunds: { title: 'Зібрано', imageUrl: null },
        changedLives: { title: 'Учасників програм', imageUrl: null, value: 205 },
    },
    outcomes: {
        eventsConducted: 34,
        distress: { before: 6.8, after: 4.1, changePercent: -39.7, scaleMin: 0, scaleMax: 10 },
        nps: { promotersPercent: 70, passivesPercent: 20, detractorsPercent: 10, score: 60 },
    },
};

const getCard = (container: HTMLElement, area: string) => container.querySelector(`.${area}`) as HTMLElement;

const renderLoaded = async () => {
    const view = render(<SummarySection />);
    await screen.findByText('summary.events');
    return view;
};

const mockUseLocale = useLocale as jest.Mock;

const MISSING_OUTCOMES_MESSAGE = 'Published report response is missing "outcomes"';

describe('SummarySection', () => {
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        mockUseLocale.mockReturnValue({ isEn: false, currentLanguage: 'uk' });
        mockLocalizationLanguagesDataFetch.mockResolvedValue([
            { id: 1, code: 'uk' },
            { id: 2, code: 'en' },
        ]);
        mockGetPublishedReports.mockResolvedValue(MOCK_DATA);
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
        jest.clearAllMocks();
    });

    it('renders the five infographic areas in logical order', async () => {
        const { container } = await renderLoaded();

        const areas = Array.from(container.querySelector('section')!.children).map((child) => child.classList);
        const expectedAreas = ['participants', 'events', 'distress', 'nps', 'funds'];

        expect(areas).toHaveLength(expectedAreas.length);
        expectedAreas.forEach((area, index) => expect(areas[index]).toContain(area));
    });

    it('does not render the obsolete financial charts', async () => {
        await renderLoaded();

        expect(screen.queryByText('summary.expenses')).not.toBeInTheDocument();
        expect(screen.queryByText('summary.income')).not.toBeInTheDocument();
        expect(screen.queryByText('summary.programs')).not.toBeInTheDocument();
    });

    it('maps participants and events counts to the corresponding cards', async () => {
        const { container } = await renderLoaded();

        expect(within(getCard(container, 'participants')).getByText('205')).toBeInTheDocument();
        expect(within(getCard(container, 'participants')).getByText('Учасників програм')).toBeInTheDocument();
        expect(within(getCard(container, 'events')).getByText('34')).toBeInTheDocument();
    });

    it('passes the distress values to the distress chart', async () => {
        const { container } = await renderLoaded();
        const distressArea = within(getCard(container, 'distress'));

        expect(distressArea.getByText('6,8')).toBeInTheDocument();
        expect(distressArea.getByText('4,1')).toBeInTheDocument();
        expect(distressArea.getByText('-39,7%')).toBeInTheDocument();
        expect(distressArea.getByTestId('distress-arc-before')).toHaveAttribute('stroke-dasharray', '68 100');
    });

    it('passes the NPS values to the NPS chart', async () => {
        const { container } = await renderLoaded();
        const npsArea = within(getCard(container, 'nps'));

        expect(npsArea.getByTestId('nps-bar-promoters')).toHaveStyle({ width: '70%' });
        expect(npsArea.getByTestId('nps-bar-passives')).toHaveStyle({ width: '20%' });
        expect(npsArea.getByTestId('nps-bar-detractors')).toHaveStyle({ width: '10%' });
        expect(npsArea.getByText('+60')).toBeInTheDocument();
    });

    it('formats chart values for English', async () => {
        mockUseLocale.mockReturnValue({ isEn: true, currentLanguage: 'en' });
        mockGetPublishedReports.mockResolvedValue({
            ...MOCK_DATA,
            outcomes: {
                ...MOCK_DATA.outcomes,
                nps: { ...MOCK_DATA.outcomes.nps, promotersPercent: 66.7, score: -15.5 },
            },
        });

        const { container } = await renderLoaded();
        const distressArea = within(getCard(container, 'distress'));
        const npsArea = within(getCard(container, 'nps'));

        expect(distressArea.getByText('6.8')).toBeInTheDocument();
        expect(distressArea.getByText('4.1')).toBeInTheDocument();
        expect(distressArea.getByText('-39.7%')).toBeInTheDocument();
        expect(npsArea.getByText('66.7%')).toBeInTheDocument();
        expect(npsArea.getByText('-15.5')).toBeInTheDocument();
    });

    it('renders zero chart values without arcs and bars', async () => {
        mockGetPublishedReports.mockResolvedValue({
            ...MOCK_DATA,
            outcomes: {
                eventsConducted: 0,
                distress: { before: 0, after: 0, changePercent: 0, scaleMin: 0, scaleMax: 10 },
                nps: { promotersPercent: 0, passivesPercent: 0, detractorsPercent: 0, score: 0 },
            },
        });

        const { container } = await renderLoaded();
        const distressArea = within(getCard(container, 'distress'));
        const npsArea = within(getCard(container, 'nps'));

        expect(distressArea.getAllByText('0')).toHaveLength(2);
        expect(distressArea.getByText('0%')).toBeInTheDocument();
        expect(distressArea.queryByTestId(/^distress-arc-/)).not.toBeInTheDocument();
        expect(npsArea.getAllByText('0%')).toHaveLength(3);
        expect(npsArea.getByText('0')).toBeInTheDocument();
        expect(npsArea.queryByTestId(/^nps-bar-/)).not.toBeInTheDocument();
    });

    it.each([
        [
            'values are null',
            {
                eventsConducted: null,
                distress: { before: null, after: null, changePercent: null, scaleMin: 0, scaleMax: 10 },
                nps: { promotersPercent: null, passivesPercent: null, detractorsPercent: null, score: null },
            },
        ],
        ['outcomes are absent', undefined],
    ])('renders chart placeholders without arcs and bars when %s', async (_, outcomes) => {
        mockGetPublishedReports.mockResolvedValue({ ...MOCK_DATA, outcomes });

        const { container } = await renderLoaded();
        const distressArea = within(getCard(container, 'distress'));
        const npsArea = within(getCard(container, 'nps'));

        expect(distressArea.getAllByText('—')).toHaveLength(3);
        expect(distressArea.queryByTestId(/^distress-arc-/)).not.toBeInTheDocument();
        expect(npsArea.getAllByText('—')).toHaveLength(4);
        expect(npsArea.queryByTestId(/^nps-bar-/)).not.toBeInTheDocument();
    });

    it('renders collected funds in UAH by default', async () => {
        const { container } = await renderLoaded();

        expect(getCard(container, 'funds')).toHaveTextContent('100 000 грн');
        expect(within(getCard(container, 'funds')).getByText('Зібрано')).toBeInTheDocument();
    });

    it('renders collected funds in USD when English is active', async () => {
        mockUseLocale.mockReturnValue({ isEn: true, currentLanguage: 'en' });

        const { container } = await renderLoaded();

        expect(getCard(container, 'funds')).toHaveTextContent('2,352 USD');
        expect(mockGetPublishedReports).toHaveBeenCalledWith(2);
    });

    it('applies configured background images only to the matching cards', async () => {
        mockGetPublishedReports.mockResolvedValue({
            ...MOCK_DATA,
            mediaSettings: {
                collectedFunds: { ...MOCK_DATA.mediaSettings.collectedFunds, imageUrl: 'https://cdn.test/funds.webp' },
                changedLives: { ...MOCK_DATA.mediaSettings.changedLives, imageUrl: 'https://cdn.test/people.webp' },
            },
        });

        const { container } = await renderLoaded();
        const getImage = (area: string) => getCard(container, area).style.getPropertyValue('--dynamic-bg-image');

        expect(getImage('participants')).toBe("url('https://cdn.test/people.webp')");
        expect(getImage('funds')).toBe("url('https://cdn.test/funds.webp')");
        expect(getImage('events')).toBe('');
    });

    it('renders explicitly entered zero values', async () => {
        mockGetPublishedReports.mockResolvedValue({
            ...MOCK_DATA,
            mediaSettings: {
                ...MOCK_DATA.mediaSettings,
                changedLives: { ...MOCK_DATA.mediaSettings.changedLives, value: 0 },
            },
            outcomes: { ...MOCK_DATA.outcomes, eventsConducted: 0 },
        });

        const { container } = await renderLoaded();

        expect(within(getCard(container, 'participants')).getByText('0')).toBeInTheDocument();
        expect(within(getCard(container, 'events')).getByText('0')).toBeInTheDocument();
    });

    it.each([
        ['values are null', { ...MOCK_DATA.outcomes, eventsConducted: null }],
        ['outcomes are absent', undefined],
    ])('renders placeholders when %s', async (_, outcomes) => {
        mockGetPublishedReports.mockResolvedValue({
            ...MOCK_DATA,
            mediaSettings: {
                ...MOCK_DATA.mediaSettings,
                changedLives: { ...MOCK_DATA.mediaSettings.changedLives, value: null },
            },
            outcomes,
        });

        const { container } = await renderLoaded();

        expect(within(getCard(container, 'participants')).getByText('—')).toBeInTheDocument();
        expect(within(getCard(container, 'events')).getByText('—')).toBeInTheDocument();
    });

    it('logs an error when outcomes are absent from the response', async () => {
        mockGetPublishedReports.mockResolvedValue({ ...MOCK_DATA, outcomes: undefined });

        await renderLoaded();

        expect(consoleErrorSpy).toHaveBeenCalledWith(MISSING_OUTCOMES_MESSAGE);
    });

    it('does not log an error when outcomes are present but not entered', async () => {
        mockGetPublishedReports.mockResolvedValue({
            ...MOCK_DATA,
            outcomes: { ...MOCK_DATA.outcomes, eventsConducted: null },
        });

        await renderLoaded();

        expect(consoleErrorSpy).not.toHaveBeenCalledWith(MISSING_OUTCOMES_MESSAGE);
    });

    it('shows only the loader while data is loading', () => {
        mockGetPublishedReports.mockReturnValue(new Promise(() => {}));

        render(<SummarySection />);

        expect(screen.queryByText('summary.events')).not.toBeInTheDocument();
        expect(screen.queryByText('summary.error')).not.toBeInTheDocument();
    });

    it('renders nothing when API returns 404', async () => {
        mockGetPublishedReports.mockRejectedValue(new AxiosError('', '', undefined, null, { status: 404 } as any));

        const { container } = render(<SummarySection />);

        await waitFor(() => expect(container).toBeEmptyDOMElement());
    });

    it('does not render disclaimer when UAH is active', async () => {
        mockUseLocale.mockReturnValue({ isEn: false, currentLanguage: 'uk' });

        render(<SummarySection />);

        await screen.findByText('summary.events');
        expect(screen.queryByText('Test currency disclaimer text')).not.toBeInTheDocument();
    });

    it('renders disclaimer for the report summary', async () => {
        mockUseLocale.mockReturnValue({ isEn: true, currentLanguage: 'en' });

        render(<SummarySection />);

        expect(await screen.findByText('Test currency disclaimer text')).toBeInTheDocument();
    });

    it('does not render disclaimer when English is active but disclaimer text is missing', async () => {
        mockUseLocale.mockReturnValue({ isEn: true, currentLanguage: 'en' });
        mockGetPublishedReports.mockResolvedValue({ ...MOCK_DATA, settings: { disclaimerTitle: null } });

        render(<SummarySection />);

        await screen.findByText('summary.events');
        expect(screen.queryByText('Test currency disclaimer text')).not.toBeInTheDocument();
    });

    it('renders error message when API returns non-404 error', async () => {
        mockGetPublishedReports.mockRejectedValue(new Error('Network error'));
        render(<SummarySection />);
        expect(await screen.findByText('summary.error')).toBeInTheDocument();
    });

    it('uses fallback captions when titles are missing', async () => {
        mockGetPublishedReports.mockResolvedValue({
            ...MOCK_DATA,
            mediaSettings: {
                collectedFunds: { title: '', imageUrl: null },
                changedLives: { title: '', imageUrl: null, value: 205 },
            },
        });

        const { container } = await renderLoaded();

        expect(within(getCard(container, 'participants')).getByText('summary.participants')).toBeInTheDocument();
        expect(within(getCard(container, 'funds')).getByText('summary.collected')).toBeInTheDocument();
    });

    it('handles when language is not found gracefully', async () => {
        mockLocalizationLanguagesDataFetch.mockResolvedValue([{ id: 1, code: 'fr' }]); // No en or uk
        render(<SummarySection />);
        expect(screen.queryByText('summary.error')).not.toBeInTheDocument();
    });
});
