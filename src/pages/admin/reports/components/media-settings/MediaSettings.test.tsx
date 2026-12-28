import React, { createRef } from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MediaSettings, MediaSettingsRef } from './MediaSettings';
import { useDataFetch } from '@/hooks/common/use-data-fetch/useDataFetch';
import { ReportsApi } from '@/services/api/admin/reports/reports-api';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { REPORTS_PROGRAM_OUTCOMES_TEXT as REPORTS_TEXT_OUTCOMES, REPORTS_TEXT } from '@/const/admin/reports';
import { ToastType } from '@/types/admin/toast';
import { ReportsMediaBlockProps } from '../block-component/ReportsMediaBlock';
import { formatCollectedAmount } from '@/utils/functions/formatters/report-amount-formatters';
import { ReportsMetricsBlockProps } from '../metrics-block/ReportsMetricsBlock';
import { EMPTY_REPORTS_PROGRAM_OUTCOMES } from '@/utils/functions/mappers/admin/reports-mapper/reports-mapper';

jest.mock('@/components/common/inline-loader/InlineLoader', () => ({
    InlineLoader: ({ size }: { size: number }) => <div data-testid="inline-loader">Loader size {size}</div>,
}));

jest.mock('@/components/admin/button/Button', () => ({
    Button: ({ children, onClick, className, disabled }: any) => (
        <button onClick={onClick} className={className} disabled={disabled}>
            {children}
        </button>
    ),
}));

let collectedFundsBlockProps: ReportsMediaBlockProps | null = null;
let changedLivesBlockProps: ReportsMediaBlockProps | null = null;

jest.mock('../block-component/ReportsMediaBlock', () => ({
    ReportsMediaBlock: (props: any) => {
        if (
            props.windowTitle ===
            jest.requireActual('@/const/admin/reports').REPORTS_TEXT.FORM.LABEL.COLLECTED_FUNDS_WINDOW
        ) {
            collectedFundsBlockProps = props;
        } else {
            changedLivesBlockProps = props;
        }

        return (
            <div data-testid={`media-block-${props.windowTitle}`}>
                <span data-testid={`title-${props.windowTitle}`}>{props.values.title}</span>
                <span data-testid={`amount-${props.windowTitle}`}>{props.values.totalAmount}</span>
            </div>
        );
    },
}));

const metricsBlockProps: Record<string, ReportsMetricsBlockProps> = {};

jest.mock('../metrics-block/ReportsMetricsBlock', () => ({
    ReportsMetricsBlock: (props: any) => {
        metricsBlockProps[props.windowTitle] = props;
        return <div data-testid={`metrics-block-${props.windowTitle}`} />;
    },
}));

jest.mock('@/hooks/common/use-data-fetch/useDataFetch');
jest.mock('@/services/api/admin/reports/reports-api');
jest.mock('@/services/api/public/reports/reports-api');
jest.mock('@/hooks/admin/use-admin-client/useAdminClient');
jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider');
jest.mock('@/validation/admin/reports-schema/reports-media-settings/reports-media-settings-schema', () => ({
    REPORTS_COLLECTED_FUNDS_VALIDATION_FUNCTIONS: {
        validateTitle: jest.fn(),
        validateTitleEn: jest.fn(),
    },
    REPORTS_CHANGED_LIVES_VALIDATION_FUNCTIONS: {
        validateTitle: jest.fn(),
        validateTitleEn: jest.fn(),
        validateTotalAmount: jest.fn(),
    },
}));

jest.mock('./MediaSettings.module.scss', () => ({
    blocks: 'blocks',
    loader: 'loader',
    error: 'error',
    'error-button': 'error-button',
}));

jest.mock('@/assets/images/collected.webp', () => 'collected.webp');
jest.mock('@/assets/images/man-facing-horse-forehead.webp', () => 'man-facing-horse-forehead.webp');

const mockedUseDataFetch = useDataFetch as jest.Mock;
const mockedReportsApi = ReportsApi as jest.Mocked<typeof ReportsApi>;
const mockedUseAdminClient = useAdminClient as jest.Mock;
const mockedUseToast = useToast as jest.Mock;

const MOCK_PUBLIC_COLLECTED_TOTAL_UAH = 668999.78;

describe('MediaSettings', () => {
    const mockRefetch = jest.fn();
    const mockSetData = jest.fn();
    const mockAddToast = jest.fn();
    const mockOnDirtyChange = jest.fn();

    const defaultMediaSettingsData = {
        collectedFunds: {
            title: 'Зібрано коштів',
            titleEn: 'Зібрано коштів УК',
            image: { id: 1, url: 'collected-image.jpg', mimeType: 'image/jpeg' },
            imageId: 1,
        },
        changedLives: {
            title: 'Змінено життів',
            titleEn: 'Змінено життів УК',
            changedLives: 56,
            image: { id: 2, url: 'changed-lives-image.jpg', mimeType: 'image/jpeg' },
            imageId: 2,
        },
        programOutcomes: {
            eventsConductedCount: 0,
            avgDistressBefore: 6.8,
            avgDistressAfter: 3.4,
            distressChangePercent: -50,
            npsPromotersPercent: 70,
            npsPassivesPercent: 20.5,
            npsDetractorsPercent: 9.5,
            npsScore: -12.5,
        },
    };

    const { EVENTS_WINDOW, DISTRESS_WINDOW, NPS_WINDOW } = REPORTS_TEXT.FORM.LABEL;

    const getMetricField = (windowTitle: string, id: string) =>
        metricsBlockProps[windowTitle].fields.find((field) => field.id === id)!;

    const getPublishButton = () => screen.getByRole('button', { name: REPORTS_TEXT.BUTTON.PUBLISH });

    const defaultProps = {
        resetCounter: 0,
        onDirtyChange: mockOnDirtyChange,
        onCancel: jest.fn(),
        onPublish: jest.fn(),
        isPublishDisabled: false,
        isCancelDisabled: false,
        isActive: true,
    };

    const renderComponent = (overrideProps: Partial<typeof defaultProps> = {}) => {
        const ref = createRef<MediaSettingsRef>();
        const view = render(<MediaSettings ref={ref} {...defaultProps} {...overrideProps} />);
        return { ...view, ref };
    };

    const mockDataFetch = (
        mediaOverrides: Record<string, unknown> = {},
        collectedTotalOverrides: Record<string, unknown> = {},
    ) => {
        mockedUseDataFetch.mockImplementation((params: any) => {
            const isCollectedTotalFetch = typeof params?.initialData === 'number';
            const base = { isLoading: false, error: null, refetch: mockRefetch, setData: mockSetData };

            return isCollectedTotalFetch
                ? { ...base, data: MOCK_PUBLIC_COLLECTED_TOTAL_UAH, ...collectedTotalOverrides }
                : { ...base, data: defaultMediaSettingsData, ...mediaOverrides };
        });
    };

    beforeEach(() => {
        jest.clearAllMocks();
        collectedFundsBlockProps = null;
        changedLivesBlockProps = null;
        Object.keys(metricsBlockProps).forEach((key) => delete metricsBlockProps[key]);

        mockedUseAdminClient.mockReturnValue('mock-client');
        mockedUseToast.mockReturnValue({ addToast: mockAddToast });
        mockDataFetch();
    });

    describe('Loading and Edge states', () => {
        it('should render loader when data is loading', () => {
            mockDataFetch({ data: null, isLoading: true });

            renderComponent();

            expect(screen.getByTestId('inline-loader')).toBeInTheDocument();
        });

        it('should handle null data gracefully', () => {
            mockDataFetch({ data: null });

            renderComponent();
            expect(screen.queryByTestId('inline-loader')).not.toBeInTheDocument();
        });
    });

    describe('Error state', () => {
        it('should render error message and retry button when fetch fails', () => {
            mockDataFetch({ data: null, error: new Error('Failed to load') });

            renderComponent();

            expect(screen.getByText(REPORTS_TEXT.MESSAGE.FAIL_TO_FETCH_REPORTS)).toBeInTheDocument();
        });

        it('should show the error screen instead of a "0" total when the public collected total fetch fails', () => {
            mockDataFetch({}, { data: 0, error: new Error('Server error') });

            renderComponent();

            expect(screen.getByText(REPORTS_TEXT.MESSAGE.FAIL_TO_FETCH_REPORTS)).toBeInTheDocument();
            expect(collectedFundsBlockProps).toBeNull();
            expect(mockAddToast).toHaveBeenCalledWith(REPORTS_TEXT.MESSAGE.FAIL_TO_FETCH_REPORTS, ToastType.Error);
        });

        it('should retry the failed public collected total fetch when the retry button is clicked', () => {
            mockDataFetch({}, { data: 0, error: new Error('Server error') });

            renderComponent();

            act(() => {
                screen.getByText(REPORTS_TEXT.BUTTON.TRY_AGAIN).click();
            });

            expect(mockRefetch).toHaveBeenCalled();
        });

        it('should keep showing the last successful total when a later public collected total fetch fails', () => {
            mockDataFetch();
            const { rerender, ref } = renderComponent();

            expect(collectedFundsBlockProps!.values.totalAmount).toBe(
                formatCollectedAmount(MOCK_PUBLIC_COLLECTED_TOTAL_UAH),
            );

            mockDataFetch({}, { data: MOCK_PUBLIC_COLLECTED_TOTAL_UAH, error: new Error('Server error') });
            rerender(<MediaSettings ref={ref} {...defaultProps} />);

            expect(screen.queryByText(REPORTS_TEXT.MESSAGE.FAIL_TO_FETCH_REPORTS)).not.toBeInTheDocument();
            expect(collectedFundsBlockProps!.values.totalAmount).toBe(
                formatCollectedAmount(MOCK_PUBLIC_COLLECTED_TOTAL_UAH),
            );
            expect(mockAddToast).toHaveBeenCalledWith(REPORTS_TEXT.MESSAGE.FAIL_TO_FETCH_REPORTS, ToastType.Error);
        });
    });

    describe('Success state', () => {
        it('should render both media blocks with fetched data', () => {
            renderComponent();

            expect(collectedFundsBlockProps).not.toBeNull();
            expect(collectedFundsBlockProps!.values.title).toBe('Зібрано коштів');
            expect(collectedFundsBlockProps!.values.totalAmount).toBe(
                formatCollectedAmount(MOCK_PUBLIC_COLLECTED_TOTAL_UAH),
            );

            expect(changedLivesBlockProps).not.toBeNull();
            expect(changedLivesBlockProps!.values.title).toBe('Змінено життів');
            expect(changedLivesBlockProps!.values.totalAmount).toBe(56);
        });

        it('should render the participants block first and the collected funds block last', () => {
            renderComponent();

            const blocks = screen.getAllByTestId(/^media-block-/);

            expect(blocks[0]).toHaveAttribute(
                'data-testid',
                `media-block-${REPORTS_TEXT.FORM.LABEL.PARTICIPANTS_WINDOW}`,
            );
            expect(blocks[blocks.length - 1]).toHaveAttribute(
                'data-testid',
                `media-block-${REPORTS_TEXT.FORM.LABEL.COLLECTED_FUNDS_WINDOW}`,
            );
        });

        it('should use the new infographic card sizes for the images', () => {
            renderComponent();

            expect(changedLivesBlockProps!.imageWidth).toBe(600);
            expect(changedLivesBlockProps!.imageHeight).toBe(500);
            expect(collectedFundsBlockProps!.imageWidth).toBe(280);
            expect(collectedFundsBlockProps!.imageHeight).toBe(890);
        });

        it('should display the collected funds total exactly as the public reports page does', () => {
            renderComponent();

            expect(collectedFundsBlockProps!.isValueEditable).toBe(false);
            expect(collectedFundsBlockProps!.values.totalAmount).toBe(formatCollectedAmount(668999.78));
        });

        it('should show 0 for collected funds when nothing is published yet', () => {
            mockDataFetch({}, { data: 0 });

            renderComponent();

            expect(collectedFundsBlockProps!.values.totalAmount).toBe(formatCollectedAmount(0));
        });
    });

    describe('Change handlers & Dirty state', () => {
        it('should call onDirtyChange(true) when values change via callbacks', () => {
            renderComponent();

            act(() => {
                collectedFundsBlockProps!.onTitleChange('New Title');
                collectedFundsBlockProps!.onTitleBlur('New Title');
                collectedFundsBlockProps!.onTitleEnChange('New EN Title');
                collectedFundsBlockProps!.onTitleEnBlur('New EN Title');
                collectedFundsBlockProps!.onTotalAmountChange('100');
                collectedFundsBlockProps!.onImageChange({ base64: 'base64str', mimeType: 'image/jpeg' });
                collectedFundsBlockProps!.onImageError('Error CF');

                changedLivesBlockProps!.onTitleChange('New CL Title');
                changedLivesBlockProps!.onTitleBlur('New CL Title');
                changedLivesBlockProps!.onTitleEnChange('New CL EN');
                changedLivesBlockProps!.onTitleEnBlur('New CL EN');
                changedLivesBlockProps!.onTotalAmountChange('99');
                changedLivesBlockProps!.onImageChange(null);
                changedLivesBlockProps!.onImageError(null);
            });

            expect(mockOnDirtyChange).toHaveBeenCalledWith(true);
        });

        it('should call onDirtyChange(false) when value reverts to original', () => {
            renderComponent();

            act(() => {
                collectedFundsBlockProps!.onTitleChange('New Title');
            });
            expect(mockOnDirtyChange).toHaveBeenCalledWith(true);

            act(() => {
                collectedFundsBlockProps!.onTitleChange('Зібрано коштів');
            });
            // JSON.stringify equality in useFormManager will mark it clean
            expect(mockOnDirtyChange).toHaveBeenCalledWith(false);
        });
    });

    describe('Submit via ref (publish)', () => {
        it('should call ReportsApi.updateMediaSettings on submit', async () => {
            mockedReportsApi.updateMediaSettings.mockResolvedValue(defaultMediaSettingsData as any);

            const { ref } = renderComponent();

            let result: boolean | undefined;
            await act(async () => {
                result = await ref.current?.submit();
            });

            expect(mockedReportsApi.updateMediaSettings).toHaveBeenCalledTimes(1);
            expect(result).toBe(true);
        });

        it('should keep image values empty and not upload a default image when none is provided', async () => {
            mockedReportsApi.updateMediaSettings.mockResolvedValue(defaultMediaSettingsData as any);
            mockDataFetch({
                data: {
                    collectedFunds: { title: '1', titleEn: '2', image: null, imageId: null },
                    changedLives: { title: '3', titleEn: '4', changedLives: 5, image: null, imageId: null },
                    programOutcomes: EMPTY_REPORTS_PROGRAM_OUTCOMES,
                },
            });

            const { ref } = renderComponent();

            await act(async () => {
                await ref.current?.submit();
            });

            expect(mockedReportsApi.updateMediaSettings).toHaveBeenCalledWith(
                'mock-client',
                expect.objectContaining({
                    collectedFunds: expect.objectContaining({ image: null, imageId: null }),
                    changedLives: expect.objectContaining({ image: null, imageId: null }),
                }),
            );
        });

        it('should return false without hitting API if validation fails', async () => {
            jest.spyOn(
                require('@/validation/admin/reports-schema/reports-media-settings/reports-media-settings-schema')
                    .REPORTS_COLLECTED_FUNDS_VALIDATION_FUNCTIONS,
                'validateTitle',
            ).mockReturnValue('Error');

            const { ref } = renderComponent();

            let result: boolean | undefined;
            await act(async () => {
                result = await ref.current?.submit();
            });

            expect(result).toBe(false);
            expect(mockedReportsApi.updateMediaSettings).not.toHaveBeenCalled();
        });

        it('should handle cancellation errors quietly', async () => {
            const cancelError = new Error('Canceled');
            cancelError.name = 'CanceledError';
            mockedReportsApi.updateMediaSettings.mockRejectedValue(cancelError);

            const { ref } = renderComponent();

            let result: boolean | undefined;
            await act(async () => {
                result = await ref.current?.submit();
            });

            expect(result).toBe(false);
            expect(mockAddToast).not.toHaveBeenCalled();
        });

        it('should show error toast when publish fails', async () => {
            mockedReportsApi.updateMediaSettings.mockRejectedValue(new Error('Update failed'));

            const { ref } = renderComponent();

            let result: boolean | undefined;
            await act(async () => {
                result = await ref.current?.submit();
            });

            expect(result).toBe(false);
            expect(mockAddToast).toHaveBeenCalledWith(REPORTS_TEXT.MESSAGE.FAIL_TO_UPDATE_REPORT, ToastType.Error);
        });
    });

    describe('Programme outcomes', () => {
        it('should render the events, distress and NPS blocks between the participants and funds blocks', () => {
            renderComponent();

            const blocks = screen.getAllByTestId(/^(media|metrics)-block-/).map((el) => el.dataset.testid);

            expect(blocks).toEqual([
                `media-block-${REPORTS_TEXT.FORM.LABEL.PARTICIPANTS_WINDOW}`,
                `metrics-block-${EVENTS_WINDOW}`,
                `metrics-block-${DISTRESS_WINDOW}`,
                `metrics-block-${NPS_WINDOW}`,
                `media-block-${REPORTS_TEXT.FORM.LABEL.COLLECTED_FUNDS_WINDOW}`,
            ]);
            expect(metricsBlockProps[DISTRESS_WINDOW].fields.map((field) => field.id)).toEqual([
                'avgDistressBefore',
                'avgDistressAfter',
                'distressChangePercent',
            ]);
            expect(metricsBlockProps[NPS_WINDOW].fields.map((field) => field.id)).toEqual([
                'npsPromotersPercent',
                'npsPassivesPercent',
                'npsDetractorsPercent',
                'npsScore',
            ]);
        });

        it('should show saved values as entered, keeping 0 and negative values', () => {
            renderComponent();

            expect(getMetricField(EVENTS_WINDOW, 'eventsConductedCount').value).toBe('0');
            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').value).toBe('6,8');
            expect(getMetricField(DISTRESS_WINDOW, 'distressChangePercent').value).toBe('-50');
            expect(getMetricField(NPS_WINDOW, 'npsPassivesPercent').value).toBe('20,5');
            expect(getMetricField(NPS_WINDOW, 'npsScore').value).toBe('-12,5');
        });

        it('should show empty fields when no outcomes are saved', () => {
            mockDataFetch({
                data: { ...defaultMediaSettingsData, programOutcomes: EMPTY_REPORTS_PROGRAM_OUTCOMES },
            });

            renderComponent();

            const values = Object.values(metricsBlockProps).flatMap((block) => block.fields.map((f) => f.value));
            expect(values).toHaveLength(8);
            expect(values.every((value) => value === '')).toBe(true);
        });

        it('should submit the values as entered and send null for cleared fields', async () => {
            mockedReportsApi.updateMediaSettings.mockResolvedValue(defaultMediaSettingsData as any);
            const { ref } = renderComponent();

            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onChange('avgDistressAfter', '2,1');
                metricsBlockProps[NPS_WINDOW].onChange('npsScore', ' ');
            });
            await act(async () => {
                await ref.current?.submit();
            });

            expect(mockedReportsApi.updateMediaSettings).toHaveBeenCalledWith(
                'mock-client',
                expect.objectContaining({
                    programOutcomes: {
                        ...defaultMediaSettingsData.programOutcomes,
                        avgDistressAfter: 2.1,
                        npsScore: null,
                    },
                }),
            );
        });

        it('should mark the form dirty when an outcome changes', () => {
            renderComponent();

            act(() => {
                metricsBlockProps[EVENTS_WINDOW].onChange('eventsConductedCount', '12');
            });

            expect(mockOnDirtyChange).toHaveBeenCalledWith(true);
        });

        it('should show an error on blur and block publishing for an out-of-range value', () => {
            renderComponent();

            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onBlur('avgDistressBefore', '11');
            });

            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').error).toBeDefined();
            expect(getPublishButton()).toBeDisabled();

            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onBlur('avgDistressBefore', '9,9');
            });

            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').error).toBeUndefined();
            expect(getPublishButton()).toBeEnabled();
        });

        it('should clear a field error while typing once the value becomes valid', () => {
            renderComponent();

            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onBlur('avgDistressBefore', '11');
            });
            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onChange('avgDistressBefore', '12');
            });

            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').error).toBeDefined();

            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onChange('avgDistressBefore', '1');
            });

            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').error).toBeUndefined();
            expect(getPublishButton()).toBeEnabled();
        });

        it('should not show an error while typing in a field that has none', () => {
            renderComponent();

            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onChange('avgDistressBefore', '11');
            });

            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').error).toBeUndefined();
        });

        it('should not call the API when an outcome is not a number', async () => {
            const { ref } = renderComponent();

            act(() => {
                metricsBlockProps[EVENTS_WINDOW].onChange('eventsConductedCount', 'abc');
            });

            let result: boolean | undefined;
            await act(async () => {
                result = await ref.current?.submit();
            });

            expect(result).toBe(false);
            expect(mockedReportsApi.updateMediaSettings).not.toHaveBeenCalled();
            expect(getMetricField(EVENTS_WINDOW, 'eventsConductedCount').error).toBe(
                REPORTS_TEXT_OUTCOMES.VALIDATION.INVALID_INTEGER,
            );
        });

        it('should restore the saved outcomes when the form is reset', () => {
            const { rerender, ref } = renderComponent();

            act(() => {
                metricsBlockProps[DISTRESS_WINDOW].onChange('avgDistressBefore', '1');
            });
            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').value).toBe('1');

            rerender(<MediaSettings ref={ref} {...defaultProps} resetCounter={1} />);

            expect(getMetricField(DISTRESS_WINDOW, 'avgDistressBefore').value).toBe('6,8');
        });
    });
});
