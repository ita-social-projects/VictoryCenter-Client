import {
    ReportFundsExpendituresCategoryDto,
    ReportFundsExpendituresRecordDto,
    ReportFundsExpendituresSettingsDto,
    ReportFundsExpendituresSummaryDto,
    ReportsMediaSettingsCollectedFundsDto,
    ReportsMediaSettingsChangedLivesDto,
    ReportsMediaSettingsDto,
    ReportsProgramOutcomesDto,
    ReportProgramExpendituresRecordState,
    BatchSaveReportProgramExpendituresRecordsPayload,
    ReportFundsExpendituresRecordState,
    BatchSaveReportFundsExpendituresRecordsPayload,
} from '@/types/admin/reports';
import {
    mapFundsExpendituresTransactionTypeToTypeDto,
    mapFundsExpendituresTypeDtoToTransactionType,
    mapReportFundsExpendituresCategoryDtoToCategory,
    mapReportFundsExpendituresRecordToCreateDto,
    mapReportFundsExpendituresRecordToUpdateDto,
    mapBatchSaveReportFundsExpendituresRecordsToDto,
    mapReportFundsExpendituresRecordDtoToRecord,
    mapReportFundsExpendituresSettingsDtoToSettings,
    mapReportFundsExpendituresSummaryDtoToSummary,
    mapReportsMediaSettingsDtoToMediaSettings,
    mapReportsProgramOutcomesDtoToProgramOutcomes,
    EMPTY_REPORTS_PROGRAM_OUTCOMES,
    mapReportsMediaSettingsCollectedFundsDtoToCollectedFunds,
    mapReportsMediaSettingsChangedLivesDtoToChangedLives,
    mapReportProgramExpendituresRecordToCreateDto,
    mapReportProgramExpendituresRecordToUpdateDto,
    mapBatchSaveReportProgramExpendituresRecordsToDto,
} from './reports-mapper';

describe('reports-mapper', () => {
    describe('mapReportsMediaSettingsCollectedFundsDtoToCollectedFunds', () => {
        it('should map dto with image correctly (without collected amount from API)', () => {
            const dto: ReportsMediaSettingsCollectedFundsDto = {
                title: 'Зібрані кошти',
                titleEn: 'Зібрані кошти УК',
                image: { id: 10, url: 'https://img/cf.png', mimeType: 'image/png' },
                imageId: 10,
            };

            const result = mapReportsMediaSettingsCollectedFundsDtoToCollectedFunds(dto);

            expect(result).toEqual({
                title: 'Зібрані кошти',
                titleEn: 'Зібрані кошти УК',
                image: dto.image,
                imageId: 10,
            });
        });

        it('should ignore legacy collectedAmount when present', () => {
            const dto: ReportsMediaSettingsCollectedFundsDto = {
                title: 'Title',
                titleEn: 'Title UK',
                collectedAmount: 999,
                image: { id: 5, url: 'https://img/5.png', mimeType: 'image/jpeg' },
                imageId: 5,
            };

            const result = mapReportsMediaSettingsCollectedFundsDtoToCollectedFunds(dto);

            expect(result).toEqual({
                title: 'Title',
                titleEn: 'Title UK',
                image: dto.image,
                imageId: 5,
            });
        });

        it('should set imageId from image.id when image is present', () => {
            const dto: ReportsMediaSettingsCollectedFundsDto = {
                title: 'Title',
                titleEn: 'Title UK',
                image: { id: 42, url: 'https://img/42.png', mimeType: 'image/png' },
                imageId: 99,
            };

            const result = mapReportsMediaSettingsCollectedFundsDtoToCollectedFunds(dto);

            expect(result.imageId).toBe(42);
        });

        it('should set imageId to null when image is null', () => {
            const dto: ReportsMediaSettingsCollectedFundsDto = {
                title: 'Title',
                titleEn: 'Title UK',
                image: null,
                imageId: null,
            };

            const result = mapReportsMediaSettingsCollectedFundsDtoToCollectedFunds(dto);

            expect(result.imageId).toBeNull();
            expect(result.image).toBeNull();
        });
    });

    describe('mapReportsMediaSettingsChangedLivesDtoToChangedLives', () => {
        it('should map dto with image correctly', () => {
            const dto: ReportsMediaSettingsChangedLivesDto = {
                title: 'Змінені життя',
                titleEn: 'Змінені життя УК',
                changedLives: 56,
                image: { id: 20, url: 'https://img/cl.png', mimeType: 'image/png' },
                imageId: 20,
            };

            const result = mapReportsMediaSettingsChangedLivesDtoToChangedLives(dto);

            expect(result).toEqual({
                title: 'Змінені життя',
                titleEn: 'Змінені життя УК',
                changedLives: 56,
                image: dto.image,
                imageId: 20,
            });
        });

        it('should set imageId from image.id when image is present', () => {
            const dto: ReportsMediaSettingsChangedLivesDto = {
                title: 'Title',
                titleEn: 'Title UK',
                changedLives: 10,
                image: { id: 33, url: 'https://img/33.png', mimeType: 'image/jpeg' },
                imageId: 50,
            };

            const result = mapReportsMediaSettingsChangedLivesDtoToChangedLives(dto);

            expect(result.imageId).toBe(33);
        });

        it('should set imageId to null when image is null', () => {
            const dto: ReportsMediaSettingsChangedLivesDto = {
                title: 'Title',
                titleEn: 'Title UK',
                changedLives: 0,
                image: null,
                imageId: null,
            };

            const result = mapReportsMediaSettingsChangedLivesDtoToChangedLives(dto);

            expect(result.imageId).toBeNull();
            expect(result.image).toBeNull();
        });
    });

    describe('mapReportsMediaSettingsDtoToMediaSettings', () => {
        it('should map full dto with both blocks', () => {
            const dto: ReportsMediaSettingsDto = {
                collectedFundsBlock: {
                    title: 'CF Title',
                    titleEn: 'CF Title UK',
                    image: { id: 1, url: 'https://img/1.png', mimeType: 'image/png' },
                    imageId: 1,
                },
                changedLivesBlock: {
                    title: 'CL Title',
                    titleEn: 'CL Title UK',
                    changedLives: 100,
                    image: { id: 2, url: 'https://img/2.png', mimeType: 'image/jpeg' },
                    imageId: 2,
                },
            };

            const result = mapReportsMediaSettingsDtoToMediaSettings(dto);

            expect(result).toEqual({
                collectedFunds: {
                    title: 'CF Title',
                    titleEn: 'CF Title UK',
                    image: dto.collectedFundsBlock.image,
                    imageId: 1,
                },
                changedLives: {
                    title: 'CL Title',
                    titleEn: 'CL Title UK',
                    changedLives: 100,
                    image: dto.changedLivesBlock.image,
                    imageId: 2,
                },
                programOutcomes: EMPTY_REPORTS_PROGRAM_OUTCOMES,
            });
        });

        it('should handle null images in both blocks', () => {
            const dto: ReportsMediaSettingsDto = {
                collectedFundsBlock: {
                    title: 'Empty CF',
                    titleEn: 'Empty CF UK',
                    image: null,
                    imageId: null,
                },
                changedLivesBlock: {
                    title: 'Empty CL',
                    titleEn: 'Empty CL UK',
                    changedLives: 0,
                    image: null,
                    imageId: null,
                },
            };

            const result = mapReportsMediaSettingsDtoToMediaSettings(dto);

            expect(result.collectedFunds.imageId).toBeNull();
            expect(result.collectedFunds.image).toBeNull();
            expect(result.changedLives.imageId).toBeNull();
            expect(result.changedLives.image).toBeNull();
        });
    });

    describe('mapReportsProgramOutcomesDtoToProgramOutcomes', () => {
        it('should keep entered values as they are, including zero and negative values', () => {
            const dto: ReportsProgramOutcomesDto = {
                eventsConductedCount: 0,
                avgDistressBefore: 6.8,
                avgDistressAfter: 4.1,
                distressChangePercent: -39.7,
                npsPromotersPercent: 70,
                npsPassivesPercent: 20,
                npsDetractorsPercent: 5,
                npsScore: -15.5,
            };

            expect(mapReportsProgramOutcomesDtoToProgramOutcomes(dto)).toEqual(dto);
        });

        it('should keep null values as null', () => {
            const dto: ReportsProgramOutcomesDto = { ...EMPTY_REPORTS_PROGRAM_OUTCOMES, npsScore: 0 };

            const result = mapReportsProgramOutcomesDtoToProgramOutcomes(dto);

            expect(result.npsScore).toBe(0);
            expect(result.eventsConductedCount).toBeNull();
            expect(result.avgDistressBefore).toBeNull();
        });

        it.each([null, undefined])('should return all nulls when the dto is %s', (dto) => {
            expect(mapReportsProgramOutcomesDtoToProgramOutcomes(dto)).toEqual(EMPTY_REPORTS_PROGRAM_OUTCOMES);
        });

        it('should map programOutcomes from the media settings dto', () => {
            const dto: ReportsMediaSettingsDto = {
                collectedFundsBlock: { title: 'CF', titleEn: 'CF', image: null, imageId: null },
                changedLivesBlock: { title: 'CL', titleEn: 'CL', changedLives: 5, image: null, imageId: null },
                programOutcomes: { ...EMPTY_REPORTS_PROGRAM_OUTCOMES, eventsConductedCount: 34 },
            };

            const result = mapReportsMediaSettingsDtoToMediaSettings(dto);

            expect(result.programOutcomes.eventsConductedCount).toBe(34);
        });
    });

    describe('funds expenditures mappers', () => {
        it('should map type dto to transaction type', () => {
            expect(mapFundsExpendituresTypeDtoToTransactionType(1)).toBe('income');
            expect(mapFundsExpendituresTypeDtoToTransactionType(2)).toBe('expense');
            expect(mapFundsExpendituresTypeDtoToTransactionType('income')).toBe('income');
            expect(mapFundsExpendituresTypeDtoToTransactionType('expense')).toBe('expense');
        });

        it('should map transaction type to dto enum', () => {
            expect(mapFundsExpendituresTransactionTypeToTypeDto('income')).toBe(1);
            expect(mapFundsExpendituresTransactionTypeToTypeDto('expense')).toBe(2);
        });

        it('should map settings dto to settings', () => {
            const dto: ReportFundsExpendituresSettingsDto = {
                id: 1,
                disclaimerTitle: 'Disclaimer',
                exchangeRate: 42.18,
                programExpendituresReportingYear: 2025,
                hasUnpublishedChanges: true,
            };

            expect(mapReportFundsExpendituresSettingsDtoToSettings(dto)).toEqual({
                id: 1,
                disclaimerTitle: 'Disclaimer',
                exchangeRate: '42,18',
                programExpendituresReportingYear: 2025,
                hasUnpublishedChanges: true,
            });
        });

        it('should map category dto to category with empty localizations', () => {
            const dto: ReportFundsExpendituresCategoryDto = {
                id: 2,
                name: 'Category',
                type: 2,
                localizations: [],
            };

            expect(mapReportFundsExpendituresCategoryDtoToCategory(dto)).toEqual({
                id: 2,
                name: 'Category',
                type: 'expense',
                localizations: [],
            });
        });

        it('should map category dto to category with localizations', () => {
            const dto: ReportFundsExpendituresCategoryDto = {
                id: 2,
                name: 'Category',
                type: 2,
                localizations: [
                    {
                        entityId: 2,
                        localizationInfoDto: { id: 1, code: 'en' },
                        translationStatus: 1,
                        name: 'Category EN',
                    },
                ],
            };

            expect(mapReportFundsExpendituresCategoryDtoToCategory(dto)).toEqual({
                id: 2,
                name: 'Category',
                type: 'expense',
                localizations: [
                    {
                        entityId: 2,
                        language: { id: 1, code: 'en' },
                        translationStatus: 1,
                        name: 'Category EN',
                    },
                ],
            });
        });

        it('should map record dto to record', () => {
            const dto: ReportFundsExpendituresRecordDto = {
                id: 3,
                categoryId: 2,
                type: 1,
                reportingYear: 2026,
                amountUah: 125.5,
                amountUsd: 3.75,
            };

            expect(mapReportFundsExpendituresRecordDtoToRecord(dto)).toEqual({
                id: 3,
                categoryId: 2,
                type: 'income',
                reportingYear: '2026',
                amountUah: '125,5',
                amountUsd: '3,75',
            });
        });

        it('should map summary dto to summary', () => {
            const dto: ReportFundsExpendituresSummaryDto = {
                incomeUahTotal: 100,
                incomeUsdTotal: 10,
                expenditureUahTotal: 80,
                expenditureUsdTotal: 8,
                incomeCategoriesCount: 4,
                expenditureCategoriesCount: 3,
            };

            expect(mapReportFundsExpendituresSummaryDtoToSummary(dto)).toEqual({
                totalCollectedUah: 100,
                totalCollectedUsd: 10,
                totalSpentUah: 80,
                totalSpentUsd: 8,
                incomeCategories: 4,
                expenseCategories: 3,
            });
        });

        it('should preserve decimal amounts when mapping record to create dto with UAH as source', () => {
            const result = mapReportFundsExpendituresRecordToCreateDto({
                categoryId: 2,
                type: 'expense',
                reportingYear: '2026',
                amountUah: '1 249 854,99',
                amountUsd: '1234.56',
                lastEditedField: 'amountUah',
            });

            expect(result).toEqual({
                categoryId: 2,
                type: 2,
                reportingYear: 2026,
                amount: 1249854.99,
                currency: 1,
            });
        });

        it('should use the USD amount as the source when it was the last edited field', () => {
            const result = mapReportFundsExpendituresRecordToCreateDto({
                categoryId: 2,
                type: 'expense',
                reportingYear: '2026',
                amountUah: '1 249 854,99',
                amountUsd: '1234.56',
                lastEditedField: 'amountUsd',
            });

            expect(result).toEqual({
                categoryId: 2,
                type: 2,
                reportingYear: 2026,
                amount: 1234.56,
                currency: 2,
            });
        });

        it('should preserve decimal amounts when mapping record to update dto with UAH as source', () => {
            const result = mapReportFundsExpendituresRecordToUpdateDto({
                categoryId: 1,
                type: 'income',
                reportingYear: '2025',
                amountUah: '350.99',
                amountUsd: '9.5',
                lastEditedField: 'amountUah',
            });

            expect(result).toEqual({
                categoryId: 1,
                type: 1,
                reportingYear: 2025,
                amount: 350.99,
                currency: 1,
            });
        });

        it('should map record to update dto with USD as source', () => {
            const result = mapReportFundsExpendituresRecordToUpdateDto({
                categoryId: 1,
                type: 'income',
                reportingYear: '2025',
                amountUah: '350.99',
                amountUsd: '9.5',
                lastEditedField: 'amountUsd',
            });

            expect(result).toEqual({
                categoryId: 1,
                type: 1,
                reportingYear: 2025,
                amount: 9.5,
                currency: 2,
            });
        });

        it('should map batch save payload to dto', () => {
            const payload: BatchSaveReportFundsExpendituresRecordsPayload = {
                recordsToCreate: [
                    {
                        id: -1,
                        categoryId: 2,
                        type: 'expense',
                        reportingYear: '2026',
                        amountUah: '1 000,50',
                        amountUsd: '25,5',
                        lastEditedField: 'amountUah',
                    } satisfies ReportFundsExpendituresRecordState,
                ],
                recordsToUpdate: [
                    {
                        id: 15,
                        categoryId: 3,
                        type: 'income',
                        reportingYear: '2025',
                        amountUah: '2 000',
                        amountUsd: '50',
                        lastEditedField: 'amountUsd',
                    } satisfies ReportFundsExpendituresRecordState,
                ],
                recordIdsToDelete: [21, 22],
            };

            expect(mapBatchSaveReportFundsExpendituresRecordsToDto(payload)).toEqual({
                recordsToCreate: [
                    {
                        categoryId: 2,
                        type: 2,
                        reportingYear: 2026,
                        amount: 1000.5,
                        currency: 1,
                    },
                ],
                recordsToUpdate: [
                    {
                        id: 15,
                        categoryId: 3,
                        type: 1,
                        reportingYear: 2025,
                        amount: 50,
                        currency: 2,
                    },
                ],
                recordIdsToDelete: [21, 22],
            });
        });
    });

    describe('program expenditures mappers', () => {
        it('should map record state to create dto', () => {
            const record: ReportProgramExpendituresRecordState = {
                id: -1,
                hippotherapyProgramCategoryId: 5,
                reportingYear: '2026',
                amountUah: '1 000,50',
                amountUsd: '50.75',
            };

            expect(mapReportProgramExpendituresRecordToCreateDto(record)).toEqual({
                hippotherapyProgramCategoryId: 5,
                reportingYear: 2026,
                amountUah: 1000.5,
                amountUsd: 50.75,
            });
        });

        it('should map record state to update dto', () => {
            const record: ReportProgramExpendituresRecordState = {
                id: 42,
                hippotherapyProgramCategoryId: 7,
                reportingYear: '2026',
                amountUah: '1000',
                amountUsd: '25,5',
            };

            expect(mapReportProgramExpendituresRecordToUpdateDto(record)).toEqual({
                hippotherapyProgramCategoryId: 7,
                reportingYear: 2026,
                amountUah: 1000,
                amountUsd: 25.5,
            });
        });

        it('should map batch save payload to dto', () => {
            const payload: BatchSaveReportProgramExpendituresRecordsPayload = {
                recordsToCreate: [
                    {
                        id: -1,
                        hippotherapyProgramCategoryId: 3,
                        reportingYear: '2026',
                        amountUah: '500',
                        amountUsd: '12,50',
                    },
                ],
                recordsToUpdate: [
                    {
                        id: 15,
                        hippotherapyProgramCategoryId: 4,
                        reportingYear: '2025',
                        amountUah: '2 000',
                        amountUsd: '50',
                    },
                ],
                recordIdsToDelete: [21, 22],
            };

            expect(mapBatchSaveReportProgramExpendituresRecordsToDto(payload)).toEqual({
                recordsToCreate: [
                    {
                        hippotherapyProgramCategoryId: 3,
                        reportingYear: 2026,
                        amountUah: 500,
                        amountUsd: 12.5,
                    },
                ],
                recordsToUpdate: [
                    {
                        id: 15,
                        hippotherapyProgramCategoryId: 4,
                        reportingYear: 2025,
                        amountUah: 2000,
                        amountUsd: 50,
                    },
                ],
                recordIdsToDelete: [21, 22],
            });
        });
    });
});
