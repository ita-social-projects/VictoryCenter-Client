export interface PublishedReportSettingsDto {
    disclaimerTitle: string;
    exchangeRate: number;
    programExpendituresReportingYear: number;
    publishedAt: string;
}

export interface PublishedFundsExpendituresItemDto {
    label: string;
    amountUah: number;
    amountUsd: number;
}

export interface PublishedFundsExpendituresGroupDto {
    totalUah: number;
    totalUsd: number;
    items: PublishedFundsExpendituresItemDto[];
}

export interface PublishedProgramExpendituresItemDto {
    label: string;
    reportingYear: number;
    amountUah: number;
    amountUsd: number;
}

export interface PublishedProgramExpendituresGroupDto {
    totalUah: number;
    totalUsd: number;
    items: PublishedProgramExpendituresItemDto[];
}

export interface PublishedMediaBlockDto {
    title: string;
    imageUrl: string | null;
    value?: number | null;
}

export interface PublishedReportMediaSettingsDto {
    collectedFunds: PublishedMediaBlockDto;
    changedLives: PublishedMediaBlockDto;
}

export interface PublishedDistressDto {
    before: number | null;
    after: number | null;
    changePercent: number | null;
    scaleMin: number;
    scaleMax: number;
}

export interface PublishedNpsDto {
    promotersPercent: number | null;
    passivesPercent: number | null;
    detractorsPercent: number | null;
    score: number | null;
}

export interface PublishedReportOutcomesDto {
    eventsConducted: number | null;
    distress: PublishedDistressDto;
    nps: PublishedNpsDto;
}

export interface PublishedReportFundsExpendituresDto {
    settings: PublishedReportSettingsDto;
    funding: PublishedFundsExpendituresGroupDto;
    expenses: PublishedFundsExpendituresGroupDto;
    programs: PublishedProgramExpendituresGroupDto;
    mediaSettings: PublishedReportMediaSettingsDto;
    outcomes?: PublishedReportOutcomesDto;
}
