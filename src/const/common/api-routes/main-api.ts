import { getEnvVariable } from '@/utils/functions/get-env-variable/get-env-variable';

export const API_ROUTES = {
    BASE: getEnvVariable('REACT_APP_BACKEND_URL'),
    AUTH: {
        LOGIN: 'auth/login',
        LOGOUT: 'auth/logout',
        REFRESH_TOKEN: 'auth/refresh-token',
    },
    MAIN_PAGE: {
        BASE: 'MainPage',
        ADMIN: 'MainPage/admin',
        PUBLIC: 'MainPage',
    },
    MAIN_PAGE_LOCALIZATIONS: {
        BASE: 'MainPageLocalizations',
    },
    COMPANY_PROFILE: {
        BASE: 'CompanyProfile',
        ADMIN: 'CompanyProfile/admin',
        PUBLIC: 'CompanyProfile',
    },
    TEAM: {
        BASE: 'TeamMembers',
        SEARCH: 'TeamMembers/search',
        REORDER: 'TeamMembers/reorder',
        PUBLISHED: 'team/published',
    },
    TEAM_CATEGORIES: {
        BASE: 'TeamCategories',
    },
    PROGRAMS: {
        BASE: 'HippotherapyPrograms',
        SEARCH: 'HippotherapyPrograms/search',
        PUBLISHED: 'HippotherapyPrograms/published',
        BY_SLUG: 'HippotherapyPrograms/slug',
    },
    PROGRAMCATEGORY: {
        BASE: 'HippotherapyProgramCategories',
    },
    PROGRAM_CATEGORY_LOCALIZATIONS: {
        BASE: 'HippotherapyProgramCategoryLocalizations',
    },
    PAYMENTS: {
        DONATE: 'payments/donate',
    },
    IMAGE: {
        BASE: 'Image',
    },
    FAQ: {
        BASE: 'faq',
        SEARCH: 'faq/search',
        PUBLISHED_BY_SLUG: 'faq/published',
        REORDER: 'faq/reorder',
        PAGES: 'faq/pages',
    },
    DONATE: {
        SUPPORT_OPTIONS: 'SupportOptions',
        BANK_DETAILS_UAH: 'UahBankDetails',
        BANK_DETAILS_FOREIGN: 'ForeignBankDetails',
        CORRESPONDENT_BANK_DETAILS: 'CorrespondentBankDetails',

        PUBLIC: {
            BANK_DETAILS_UAH: 'UahBankDetails/published',
            BANK_DETAILS_FOREIGN: 'ForeignBankDetails/published',
            SUPPORT_OPTIONS: 'SupportOptions/published',
        },
    },
    WHO_WE_ARE: {
        BASE: 'WhoWeAre',
        PREVIEWS: 'WhoWeAre/previews',
        PUBLIC: 'WhoWeArePage',
    },
    EVENTS: {
        BASE: 'EventNews',
        PUBLISHED: 'EventNews/published',
        REORDER: 'EventNews/reorder',
    },
    EVENTS_PAGE: {
        BASE: 'EventsPage',
        PUBLIC: 'EventsPage/public',
        DESCRIPTION: 'EventsPage/description',
        EVENTS_BLOCK_TITLE: 'EventsPage/events-block-title',
        TOGGLE_EVENTS_BLOCK_TITLE_VISIBILITY: 'EventsPage/events-block-title/toggle-visibility',
        TOGGLE_DESCRIPTION_VISIBILITY: 'EventsPage/description/toggle-visibility',
    },
    EVENTS_INTRO_SECTION_LOCALIZATIONS: {
        BASE: 'EventsIntroSectionLocalizations',
    },
    WHO_WE_ARE_CONTENT_LOCALIZATIONS: {
        BASE: 'WhoWeAreContentLocalizations',
    },
    HIPPOTHERAPY_PAGE: {
        BASE: 'HippotherapyPage',
        PUBLIC: 'HippotherapyPage/public',
    },
    FEEDBACK_PAGE: {
        BASE: 'FeedbackPage',
        PUBLIC: 'FeedbackPage',
    },
    BLOCK_TITLES: {
        BASE: 'BlockTitles',
        PUBLIC: 'BlockTitles/public',
    },
    FEEDBACK_HISTORIES: {
        BASE: 'FeedbackHistories',
        PUBLISHED: 'FeedbackHistories/published',
        LATEST_PUBLISHED: 'FeedbackHistories/published/latest',
    },
    FEEDBACK_REVIEWS: {
        BASE: 'FeedbackReviews',
        PUBLISHED: 'FeedbackReviews/published',
    },
    VIDEO_REVIEWS: {
        BASE: 'VideoReviews',
        PUBLISHED: 'VideoReviews/published',
    },
    FEEDBACK_HISTORY_LOCALIZATIONS: {
        BASE: 'FeedbackHistoryLocalizations',
    },
    FEEDBACK_REVIEW_LOCALIZATIONS: {
        BASE: 'FeedbackReviewLocalizations',
    },
    VIDEO_REVIEW_LOCALIZATIONS: {
        BASE: 'VideoReviewLocalizations',
    },
    MEDIA_COVERAGE_ITEMS: {
        BASE: 'MediaCoverageItems',
        PUBLISHED: 'MediaCoverageItems/published',
    },
    MEDIA_COVERAGE_ITEM_LOCALIZATIONS: {
        BASE: 'MediaCoverageItemLocalizations',
    },
    LOCALIZATION_LANGUAGE: {
        BASE: 'LocalizationLanguage',
    },
    TEAM_MEMBER_LOCALIZATIONS: {
        BASE: 'TeamMemberLocalizations',
        PUBLIC: {
            TEAM_MEMBER_ID: 'TeamMemberLocalizations/entityId',
            LANGUAGE_ID: 'TeamMemberLocalizations/languageId',
        },
    },
    TEAM_CATEGORY_LOCALIZATIONS: {
        BASE: 'TeamCategoryLocalizations',
    },
    PROGRAM_LOCALIZATIONS: {
        BASE: 'HippotherapyProgramLocalizations',
        PUBLIC: {
            PROGRAM_ID: 'HippotherapyProgramLocalizations/entityId',
            LANGUAGE_ID: 'HippotherapyProgramLocalizations/languageId',
        },
    },
    PARTNERS: {
        BASE: 'Partners',
        BANNER: 'Partners/banner',
        SECTIONS: 'Partners/sections',
        PAGE: 'Partners/page',
    },
    PARTNERS_PAGE_BANNER_LOCALIZATIONS: {
        BASE: 'PartnersPageBannerLocalizations',
    },
    PARTNER_SECTION_LOCALIZATIONS: {
        BASE: 'PartnerSectionLocalizations',
    },
    REPORTS: {
        MEDIA_SETTINGS: 'Report/report',
        BASE: 'Report',
        FUNDS_EXPENDITURES: {
            SETTINGS: 'ReportFundsExpendituresSettings',
            RECORDS: 'ReportFundsExpendituresRecords',
            SUMMARY: 'ReportFundsExpendituresRecords/summary',
            CATEGORIES: 'ReportFundsExpendituresCategories',
            PUBLISH: 'admin/report-funds-expenditures/publish',
            CANCEL: 'admin/report-funds-expenditures/cancel',
            PUBLIC: 'ReportFundsExpenditures',
        },
        PROGRAM_EXPENDITURES_RECORDS: 'ReportProgramExpendituresRecords',
    },
    PDF_SECTION: {
        BASE: 'PdfSection',
        CONTENT: 'PdfSection/pdf-section',
        PUBLIC: 'PdfSection/public',
    },
    PDF_SECTION_LOCALIZATIONS: {
        BASE: 'PdfSectionLocalizations',
    },
    PDF_REPORTS: {
        BASE: 'PdfReports',
        BY_LANGUAGE_ID: 'PdfReports/languageId',
    },
    FAQ_LOCALIZATIONS: {
        BASE: 'FaqQuestionLocalizations',
    },
    REPORT_FUNDS_EXPENDITURES_CATEGORY_LOCALIZATIONS: {
        BASE: 'ReportFundsExpendituresCategoryLocalizations',
    },
    REPORT_FUNDS_EXPENDITURES_SETTINGS_LOCALIZATIONS: {
        BASE: 'ReportFundsExpendituresSettingsLocalizations',
    },
    HISTORY: {
        BASE: 'History',
        ADMIN: 'History/admin',
        PUBLIC: 'History',
    },
    SECTION_VISIBILITY: {
        BASE: 'SectionVisibility',
    },
    CONTACT_US: 'ContactUs',
    SUPPORT_US: 'SupportUs',

    HISTORY_LOCALIZATIONS: {
        BASE: 'HistoryLocalizations',
    },
    EVENT_CATEGORIES: {
        BASE: 'EventNewsCategories',
    },
    EVENT_CATEGORIES_LOCALIZATIONS: {
        BASE: 'EventNewsCategoryLocalizations',
    },
    EVENT_LOCALIZATIONS: {
        BASE: 'EventNewsLocalizations',
    },
    HIPPOTHERAPY_PAGE_LOCALIZATIONS: {
        ADVANTAGES_SECTION: {
            BASE: 'HippotherapyLandingPageAdvantagesSectionLocalizations',
        },
        ANALYSIS_SECTION: {
            BASE: 'HippotherapyLandingPageAnalysisSectionLocalizations',
        },
        ANOTHER_QUOTE_SECTION: {
            BASE: 'HippotherapyLandingPageAnotherQuoteSectionLocalizations',
        },
        DESCRIPTION_SECTION: {
            BASE: 'HippotherapyLandingPageDescriptionSectionLocalizations',
        },
        ETHICS_SECTION: {
            BASE: 'HippotherapyLandingPageEthicsSectionLocalizations',
        },
        HIPPOVENTION_CENTER_SECTION: {
            BASE: 'HippotherapyLandingPageHippoventionCenterSectionLocalizations',
        },
        HIPPOVENTION_SECTION: {
            BASE: 'HippotherapyLandingPageHippoventionSectionLocalizations',
        },
        INTRO_SECTION: {
            BASE: 'HippotherapyLandingPageIntroSectionLocalizations',
        },
        PARTICIPANTS_SECTION: {
            BASE: 'HippotherapyLandingPageParticipantsSectionLocalizations',
        },
        QUOTE_SECTION: {
            BASE: 'HippotherapyLandingPageQuoteSectionLocalizations',
        },
        SCIENTIFIC_REFERENCES_SECTION: {
            BASE: 'HippotherapyLandingPageScientificReferencesSectionLocalizations',
        },
    },
    SCIENTIFIC_PUBLICATIONS: { BASE: 'ScientificPublications' },
    SCIENTIFIC_PUBLICATION_LOCALIZATIONS: { BASE: 'ScientificPublicationLocalizations' },
};
