import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HistoryPageContent } from './HistoryPageContent';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SECTIONS_TEXT } from '@/const/admin/sections';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { useDataFetch } from '@/hooks/common/use-data-fetch/useDataFetch';
import { HistoryApi } from '@/services/api/admin/history/history-api';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { SectionTemplate } from '@/types/common/sections';
import { ContentType } from '@/types/common/section-contents';
import { ToastType } from '@/types/admin/toast';
import type { HistorySectionDto } from '@/types/common/history-sections';
import { useLocalizationToolkit } from '@/hooks/admin/use-localization-toolkit/useLocalizationToolkit';
import { mapHistorySectionDtoToModel } from '@/utils/functions/mappers/admin/history/history-mappers';

jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({
    useAdminClient: jest.fn(),
}));

jest.mock('@/hooks/common/use-data-fetch/useDataFetch', () => ({
    useDataFetch: jest.fn(),
}));

jest.mock('@/services/api/admin/history/history-api', () => ({
    HistoryApi: {
        fetchSections: jest.fn(),
        syncSections: jest.fn(),
    },
}));

jest.mock('@/services/api/admin/history/history-localizations-api', () => ({
    HistoryLocalizationsApi: {
        create: jest.fn(),
        update: jest.fn(),
    },
}));

jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider');

jest.mock('@/hooks/admin/use-localization-toolkit/useLocalizationToolkit', () => ({
    useLocalizationToolkit: jest.fn(),
}));
const mockedUseLocalizationToolkit = useLocalizationToolkit as jest.Mock;

jest.mock('@/utils/functions/mappers/admin/history/history-mappers', () => ({
    mapHistorySectionDtoToModel: jest.fn(),
}));
const mockedMapHistorySectionDtoToModel = mapHistorySectionDtoToModel as jest.Mock;

const mockedUseToast = useToast as jest.Mock;

const mockHistoryFormProps = jest.fn();
const mockToolbarProps = jest.fn();
const mockSaveConfirmAction = jest.fn();
const mockDeleteDiscardAction = jest.fn();
const mockRevertDiscardAction = jest.fn();
const mockAddSection = jest.fn();
const mockReplaceSection = jest.fn();
const mockGetSections = jest.fn();
const mockUpdateSectionSilently = jest.fn();

let mockHistoryFormSections: HistorySectionDto[] = [];

jest.mock('../history-form/HistoryForm', () => {
    const React = require('react');

    const HistoryForm = React.forwardRef(function MockHistoryForm(props: any, ref: any) {
        const {
            sections,
            onRequestCancelSection,
            onRequestSaveSection,
            onSectionSaved,
            onSectionDeleted,
            onReplaceSection,
            onSectionsChange,
            onValidationChange,
            language,
        } = props;

        mockHistoryFormSections = sections;

        React.useEffect(() => {
            onValidationChange?.(true);
        }, [onValidationChange]);
        mockHistoryFormProps({
            sections,
            onRequestCancelSection,
            onRequestSaveSection,
            onSectionSaved,
            onSectionDeleted,
            onReplaceSection,
            onSectionsChange,
            language,
        });

        React.useImperativeHandle(ref, () => ({
            addSection: (section: HistorySectionDto) => {
                mockHistoryFormSections = [...mockHistoryFormSections, section];
                onSectionsChange?.(mockHistoryFormSections);
                mockAddSection(section);
            },
            replaceSection: (sectionIndex: number, newSection: HistorySectionDto) => {
                mockHistoryFormSections = mockHistoryFormSections.map((section, index) =>
                    index === sectionIndex ? newSection : section,
                );
                mockReplaceSection(sectionIndex, newSection);
            },
            updateSectionSilently: mockUpdateSectionSilently,
            getSections: () => {
                mockGetSections();
                return mockHistoryFormSections;
            },
        }));

        return (
            <div data-testid="history-form">
                <button
                    type="button"
                    data-testid="request-save-confirmation"
                    onClick={() =>
                        onRequestSaveSection?.({
                            onConfirm: mockSaveConfirmAction,
                        })
                    }
                >
                    Request save confirmation
                </button>
                <button
                    type="button"
                    data-testid="request-delete-confirmation"
                    onClick={() =>
                        onRequestCancelSection?.({
                            type: 0,
                            onDiscard: mockDeleteDiscardAction,
                        })
                    }
                >
                    Request delete confirmation
                </button>
                <button
                    type="button"
                    data-testid="request-revert-confirmation"
                    onClick={() =>
                        onRequestCancelSection?.({
                            type: 1,
                            onDiscard: mockRevertDiscardAction,
                        })
                    }
                >
                    Request revert confirmation
                </button>
                <button
                    type="button"
                    data-testid="request-replace-confirmation"
                    onClick={() =>
                        onRequestCancelSection?.({
                            type: 2,
                            onDiscard: mockRevertDiscardAction,
                        })
                    }
                >
                    Request replace confirmation
                </button>
                <button
                    type="button"
                    data-testid="request-discard-new-confirmation"
                    onClick={() =>
                        onRequestCancelSection?.({
                            type: 3,
                            onDiscard: mockRevertDiscardAction,
                        })
                    }
                >
                    Request discard new confirmation
                </button>
                <button type="button" data-testid="request-replace-template" onClick={() => onReplaceSection?.(0)}>
                    Request replace template
                </button>
                <button type="button" data-testid="request-replace-template-oob" onClick={() => onReplaceSection?.(99)}>
                    Request replace template out of bounds
                </button>
                <button type="button" data-testid="mark-saved" onClick={() => onSectionSaved?.()}>
                    Mark saved
                </button>
                <button
                    type="button"
                    data-testid="trigger-section-delete"
                    onClick={() => onSectionDeleted?.(mockHistoryFormSections.slice(0, 1))}
                >
                    Trigger section deleted
                </button>
                <button
                    type="button"
                    data-testid="trigger-sections-change"
                    onClick={() => onSectionsChange?.([...mockHistoryFormSections])}
                >
                    Trigger sections change
                </button>
            </div>
        );
    });

    return { HistoryForm };
});

jest.mock('@/pages/admin/programs/components/programs-page-modals/add-section-modal/AddSectionModal', () => ({
    AddSectionModal: ({ isOpen, onClose, onSelectTemplate, templates }: any) => {
        if (!isOpen) {
            return null;
        }

        return (
            <div data-testid="add-section-modal">
                <button
                    type="button"
                    data-testid="select-first-template"
                    onClick={() => onSelectTemplate(templates[0])}
                >
                    Select first template
                </button>
                <button type="button" data-testid="close-add-section-modal" onClick={onClose}>
                    Close add section modal
                </button>
            </div>
        );
    },
}));

jest.mock('../translate-history-modal/TranslateHistoryModal', () => ({
    TranslateHistoryModal: ({ isOpen, onClose, onSaved }: any) => {
        if (!isOpen) return null;
        return (
            <div data-testid="translate-history-modal">
                <button data-testid="close-translate-modal" onClick={onClose}>
                    Close Translate
                </button>
                <button
                    data-testid="save-translate-modal"
                    onClick={() => {
                        onSaved([{ id: 1, template: 1, order: 0, contents: [] }]);
                        onClose();
                    }}
                >
                    Save Translate
                </button>
            </div>
        );
    },
}));

jest.mock('@/components/admin/toast/toast-container/ToastContainer', () => ({
    ToastContainer: () => <div data-testid="toast-container" />,
}));

jest.mock('@/components/admin/section-visibility-toggle/SectionVisibilityToggle', () => ({
    SectionVisibilityToggle: ({ section }: { section: string }) => (
        <div data-testid="section-visibility-toggle" data-section={section} />
    ),
}));

jest.mock('@/components/admin/confirmation-modal/ConfirmationModal', () => ({
    ConfirmationModal: ({
        isOpen,
        title,
        onConfirm,
        onCancel,
    }: {
        isOpen: boolean;
        title: string;
        onConfirm: () => void;
        onCancel: () => void;
    }) => {
        if (!isOpen) {
            return null;
        }

        return (
            <div data-testid="question-modal">
                <div data-testid="question-title">{title}</div>
                <button type="button" data-testid="question-confirm" onClick={onConfirm}>
                    Confirm
                </button>
                <button type="button" data-testid="question-cancel" onClick={onCancel}>
                    Cancel
                </button>
            </div>
        );
    },
}));

const mockedUseAdminClient = useAdminClient as jest.MockedFunction<typeof useAdminClient>;
const mockedUseDataFetch = useDataFetch as jest.Mock;
const mockedHistoryApi = HistoryApi as jest.Mocked<typeof HistoryApi>;
const mockAddToast = jest.fn();
const mockClient = {
    get: jest.fn(),
};

const mockToolbarOnAddSection = jest.fn();
const refetchSectionsMock = jest.fn();

jest.mock('@/const/admin/history', () => ({
    HISTORY_TEXT: {
        BUTTON: {
            ADD_SECTION: 'Add History Section',
            PUBLISH: 'Publish',
        },
        MESSAGE: {
            NO_SECTIONS_YET: 'No sections yet',
            FAIL_TO_FETCH_SECTIONS: 'Failed to fetch sections',
            PUBLISH_SUCCESS: 'Publish success',
            PUBLISH_ERROR: 'Publish error',
            TRANSLATE_SUCCESS: 'Translate success',
        },
    },
}));

jest.mock('@/components/common/inline-loader/InlineLoader', () => ({
    InlineLoader: () => <div data-testid="inline-loader" />,
}));

jest.mock('@/assets/icons/plus.svg', () => ({
    ReactComponent: () => <svg data-testid="plus-icon" />,
}));

jest.mock('@/assets/icons/not-found.svg', () => 'not-found.svg');

jest.mock('../history-page-toolbar/HistoryPageToolbar', () => ({
    HistoryPageToolbar: (props: any) => {
        mockToolbarOnAddSection(props.onAddSection);
        mockToolbarProps(props);

        return (
            <div>
                <button type="button" data-testid="toolbar-add-section-button" onClick={props.onAddSection}>
                    Add History Section
                </button>
                <button type="button" data-testid="toolbar-translate-button" onClick={props.onTranslate}>
                    Translate History
                </button>
            </div>
        );
    },
}));

const createSection = (id: number, template: SectionTemplate, order: number): HistorySectionDto => ({
    id,
    template,
    order,
    contents: [
        {
            id,
            sectionId: id,
            contentType: ContentType.Title,
            order: 0,
            title: `Title ${id}`,
            localizations: [],
        },
    ],
});

const mockSingleSectionData = () => {
    const sections = [createSection(1, SectionTemplate.SingleImageTop, 0)];

    mockHistoryFormSections = sections;

    mockedUseDataFetch.mockReturnValue({
        data: sections,
        error: null,
        isLoading: false,
        refetch: refetchSectionsMock,
        setData: jest.fn(),
    });

    return sections;
};

describe('HistoryPageContent', () => {
    const user = userEvent.setup();

    beforeEach(() => {
        jest.clearAllMocks();
        mockDeleteDiscardAction.mockClear();
        mockRevertDiscardAction.mockClear();
        mockSaveConfirmAction.mockClear();
        mockAddSection.mockClear();
        mockReplaceSection.mockClear();
        mockGetSections.mockClear();
        mockUpdateSectionSilently.mockClear();
        mockAddToast.mockClear();
        mockHistoryFormSections = [];
        mockedUseAdminClient.mockReturnValue(mockClient as any);
        mockClient.get.mockResolvedValue({ data: [] });
        mockedHistoryApi.fetchSections.mockResolvedValue([]);
        mockedHistoryApi.syncSections.mockResolvedValue([] as never);
        refetchSectionsMock.mockResolvedValue(undefined);
        mockedUseToast.mockReturnValue({ addToast: mockAddToast });
        mockedMapHistorySectionDtoToModel.mockReturnValue({ contents: [] });
        mockedUseDataFetch.mockReturnValue({
            data: null,
            error: null,
            isLoading: false,
            refetch: refetchSectionsMock,
            setData: jest.fn(),
        });
        mockedUseLocalizationToolkit.mockReturnValue({
            allLanguages: [{ id: 'en', code: 'en' }],
            translationLanguages: [{ id: 'uk', code: 'uk' }],
            selectedLanguage: { id: 'en', code: 'en' },
            onLanguageChange: jest.fn(),
            translationStatusFilter: undefined,
            onTranslationStatusFilterChange: jest.fn(),
        });
    });
    it('renders the section visibility toggle for the History section', () => {
        render(<HistoryPageContent />);

        expect(screen.getByTestId('section-visibility-toggle')).toHaveAttribute('data-section', 'History');
    });

    it('passes correct localization props to HistoryPageToolbar', () => {
        render(<HistoryPageContent />);

        expect(mockToolbarProps).toHaveBeenCalledWith(
            expect.objectContaining({
                languages: [{ id: 'en', code: 'en' }],
                translationLanguages: [{ id: 'uk', code: 'uk' }],
                onLanguageChange: expect.any(Function),
                onTranslationStatusFilterChange: expect.any(Function),
            }),
        );
    });

    it('calculates localizedEntity correctly by aggregating translation statuses', () => {
        const sections = mockSingleSectionData();

        const mappedModel = {
            contents: [
                { id: 'content-1', contentType: ContentType.Image },
                {
                    id: 'content-2',
                    contentType: ContentType.Title,
                    localizations: [{ language: { id: 'uk', code: 'uk' }, translationStatus: 1 }],
                },
                {
                    id: 'content-3',
                    contentType: ContentType.Description,
                    localizations: [{ language: { id: 'uk', code: 'uk' }, translationStatus: 1 }],
                },
            ],
        };
        mockedMapHistorySectionDtoToModel.mockReturnValue(mappedModel);

        render(<HistoryPageContent />);

        expect(mockedMapHistorySectionDtoToModel).toHaveBeenCalledWith(sections[0]);

        expect(mockToolbarProps).toHaveBeenCalledWith(
            expect.objectContaining({
                localizedEntity: { translationStatuses: [{ languageId: 'uk', translationStatus: 1 }] },
            }),
        );
    });

    it('passes selectedLanguage to HistoryForm', () => {
        mockSingleSectionData();

        render(<HistoryPageContent />);

        expect(mockHistoryFormProps).toHaveBeenCalledWith(
            expect.objectContaining({
                language: { id: 'en', code: 'en' },
            }),
        );
    });

    it('uses history API in fetch handler passed to useDataFetch', async () => {
        render(<HistoryPageContent />);

        const [{ fetchHandler, initialData, autoFetchDisabled }] = mockedUseDataFetch.mock.calls[0] as [
            {
                fetchHandler: (options: any) => Promise<unknown>;
                initialData: unknown;
                autoFetchDisabled: boolean;
            },
        ];

        await fetchHandler({});

        expect(initialData).toBeNull();
        expect(autoFetchDisabled).toBe(false);
        expect(mockedHistoryApi.fetchSections).toHaveBeenCalledWith(mockClient);
    });

    it('renders loader while sections are loading', () => {
        mockedUseDataFetch.mockReturnValue({
            data: null,
            error: null,
            isLoading: true,
            refetch: refetchSectionsMock,
            setData: jest.fn(),
        });

        render(<HistoryPageContent />);

        expect(screen.getByTestId('history-sections-loader')).toBeInTheDocument();
        expect(screen.getByTestId('inline-loader')).toBeInTheDocument();
        expect(screen.queryByText('No sections yet')).not.toBeInTheDocument();
        expect(screen.queryByTestId('history-form')).not.toBeInTheDocument();
    });

    it('renders error state and retries fetching sections', async () => {
        mockedUseDataFetch.mockReturnValue({
            data: null,
            error: new Error('Request failed'),
            isLoading: false,
            refetch: refetchSectionsMock,
            setData: jest.fn(),
        });

        render(<HistoryPageContent />);

        expect(screen.getByTestId('history-sections-error')).toBeInTheDocument();
        expect(screen.getByText('Failed to fetch sections')).toBeInTheDocument();

        await user.click(screen.getByTestId('history-sections-retry-button'));

        expect(refetchSectionsMock).toHaveBeenCalledTimes(1);
    });

    it('renders empty state when there are no sections', () => {
        render(<HistoryPageContent />);

        const emptyState = screen.getByText('No sections yet').parentElement;

        expect(screen.getByAltText('No sections')).toBeInTheDocument();
        expect(emptyState).not.toBeNull();
        expect(
            within(emptyState as HTMLElement).getByRole('button', {
                name: /add history section/i,
            }),
        ).toBeInTheDocument();
        expect(screen.queryByTestId('history-form')).not.toBeInTheDocument();
    });

    it('passes add-section handler to toolbar', () => {
        render(<HistoryPageContent />);

        expect(mockToolbarOnAddSection).toHaveBeenCalledWith(expect.any(Function));
    });

    it('renders HistoryForm when sections are fetched', () => {
        const sections = [
            createSection(1, SectionTemplate.SingleImageTop, 0),
            createSection(2, SectionTemplate.TextOnly, 1),
        ];

        mockHistoryFormSections = sections;

        mockedUseDataFetch.mockReturnValue({
            data: sections,
            error: null,
            isLoading: false,
            refetch: refetchSectionsMock,
            setData: jest.fn(),
        });

        render(<HistoryPageContent />);

        expect(screen.getByTestId('history-form')).toBeInTheDocument();
        expect(mockHistoryFormProps).toHaveBeenCalledWith(
            expect.objectContaining({
                sections,
                onRequestCancelSection: expect.any(Function),
            }),
        );
    });

    it('shows delete section confirmation modal and executes discard on confirm', async () => {
        mockSingleSectionData();

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('request-delete-confirmation'));

        expect(screen.getByTestId('question-title')).toHaveTextContent(
            SECTIONS_TEXT.SECTION.MODAL.DELETE_SECTION_TITLE,
        );
        expect(mockDeleteDiscardAction).not.toHaveBeenCalled();

        await user.click(screen.getByTestId('question-confirm'));

        expect(mockDeleteDiscardAction).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('question-modal')).not.toBeInTheDocument();
    });

    it('shows unsaved changes confirmation and does not discard on cancel', async () => {
        mockSingleSectionData();

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('request-revert-confirmation'));

        expect(screen.getByTestId('question-title')).toHaveTextContent(
            COMMON_TEXT_ADMIN.QUESTION.CHANGES_WILL_BE_LOST_WISH_TO_CONTINUE,
            { normalizeWhitespace: false },
        );

        await user.click(screen.getByTestId('question-cancel'));

        expect(mockRevertDiscardAction).not.toHaveBeenCalled();
        expect(screen.queryByTestId('question-modal')).not.toBeInTheDocument();
    });

    it('renders replace-template confirmation title for replace cancel action', async () => {
        mockSingleSectionData();

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('request-replace-confirmation'));

        expect(screen.getByTestId('question-title')).toHaveTextContent(
            SECTIONS_TEXT.SECTION.MODAL.REPLACE_TEMPLATE_TITLE,
        );
    });

    it('renders unsaved-changes confirmation title for discard-new action', async () => {
        mockSingleSectionData();

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('request-discard-new-confirmation'));

        expect(screen.getByTestId('question-title')).toHaveTextContent(
            SECTIONS_TEXT.SECTION.MODAL.UNSAVED_CHANGES_TITLE,
        );
    });

    it('opens add-section modal and adds first section from empty state', async () => {
        render(<HistoryPageContent />);

        const emptyState = screen.getByText('No sections yet').parentElement as HTMLElement;
        await user.click(
            within(emptyState).getByRole('button', {
                name: /add history section/i,
            }),
        );
        expect(screen.getByTestId('add-section-modal')).toBeInTheDocument();

        await user.click(screen.getByTestId('select-first-template'));

        await waitFor(() => {
            expect(mockAddSection).toHaveBeenCalledTimes(1);
        });
    });

    it('replaces section after selecting template from modal', async () => {
        mockSingleSectionData();

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('request-replace-template'));
        await user.click(screen.getByTestId('select-first-template'));

        expect(mockReplaceSection).toHaveBeenCalledWith(
            0,
            expect.objectContaining({
                template: expect.any(Number),
                order: 0,
                contents: expect.any(Array),
            }),
        );
    });

    it('adds section from toolbar when sections already exist', async () => {
        const sections = [createSection(1, SectionTemplate.SingleImageTop, 0)];
        mockHistoryFormSections = sections;

        mockedUseDataFetch.mockReturnValue({
            data: sections,
            error: null,
            isLoading: false,
            refetch: refetchSectionsMock,
            setData: jest.fn(),
        });

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('toolbar-add-section-button'));
        await user.click(screen.getByTestId('select-first-template'));

        expect(mockAddSection).toHaveBeenCalledWith(
            expect.objectContaining({
                order: 1,
            }),
        );
    });

    it('falls back to sectionToReplace index when replacing out-of-bounds section', async () => {
        mockSingleSectionData();

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('request-replace-template-oob'));
        await user.click(screen.getByTestId('select-first-template'));

        expect(mockReplaceSection).toHaveBeenCalledWith(
            99,
            expect.objectContaining({
                order: 99,
            }),
        );
    });

    it('publishes sections and refetches on success', async () => {
        const sections = mockSingleSectionData();
        mockHistoryFormSections = sections;

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('mark-saved'));
        await user.click(screen.getByRole('button', { name: 'Publish' }));
        await user.click(screen.getByTestId('question-confirm'));

        await waitFor(() => {
            expect(mockedHistoryApi.syncSections).toHaveBeenCalledWith(
                mockClient,
                expect.arrayContaining([
                    expect.objectContaining({
                        template: sections[0].template,
                        order: sections[0].order,
                        contents: expect.any(Array),
                    }),
                ]),
            );
        });

        expect(mockAddToast).toHaveBeenCalledWith('Publish success', ToastType.Success);
        expect(refetchSectionsMock).toHaveBeenCalledTimes(1);
        expect(mockGetSections).toHaveBeenCalled();
    });

    it('shows error toast when publish fails', async () => {
        const sections = mockSingleSectionData();
        mockHistoryFormSections = sections;
        mockedHistoryApi.syncSections.mockRejectedValueOnce(new Error('sync failed'));

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('mark-saved'));
        await user.click(screen.getByRole('button', { name: 'Publish' }));
        await user.click(screen.getByTestId('question-confirm'));

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith('Publish error', ToastType.Error);
        });
    });

    it('enables publish button when sections are reordered/changed', async () => {
        const sections = mockSingleSectionData();

        render(<HistoryPageContent />);

        const publishButton = screen.getByRole('button', { name: 'Publish' });
        expect(publishButton).toBeDisabled();

        mockHistoryFormSections = [{ ...sections[0], order: 1 }];

        await user.click(screen.getByTestId('trigger-sections-change'));

        expect(publishButton).toBeEnabled();
    });

    it('syncs remaining sections and shows success toast after delete', async () => {
        const sections = [
            createSection(1, SectionTemplate.SingleImageTop, 0),
            createSection(2, SectionTemplate.TextOnly, 1),
        ];
        mockHistoryFormSections = sections;

        mockedUseDataFetch.mockReturnValue({
            data: sections,
            error: null,
            isLoading: false,
            refetch: refetchSectionsMock,
            setData: jest.fn(),
        });

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('trigger-section-delete'));

        await waitFor(() => {
            expect(mockedHistoryApi.syncSections).toHaveBeenCalledWith(
                mockClient,
                expect.arrayContaining([
                    expect.objectContaining({
                        template: sections[0].template,
                        order: sections[0].order,
                    }),
                ]),
            );
        });
    });

    it('shows error toast when delete sync fails', async () => {
        const sections = mockSingleSectionData();
        mockHistoryFormSections = sections;
        mockedHistoryApi.syncSections.mockRejectedValueOnce(new Error('delete sync failed'));

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('trigger-section-delete'));

        await waitFor(() => {
            expect(mockAddToast).toHaveBeenCalledWith('Publish error', ToastType.Error);
        });
    });

    describe('Save section confirmation', () => {
        it('passes onRequestSaveSection handler to HistoryForm', () => {
            mockSingleSectionData();

            render(<HistoryPageContent />);

            expect(mockHistoryFormProps).toHaveBeenCalledWith(
                expect.objectContaining({
                    onRequestSaveSection: expect.any(Function),
                }),
            );
        });

        it('shows save confirmation modal when a section requests save', async () => {
            mockSingleSectionData();

            render(<HistoryPageContent />);

            expect(screen.queryByTestId('question-modal')).not.toBeInTheDocument();

            await user.click(screen.getByTestId('request-save-confirmation'));

            expect(screen.getByTestId('question-modal')).toBeInTheDocument();
            expect(screen.getByTestId('question-title')).toHaveTextContent(COMMON_TEXT_ADMIN.QUESTION.SAVE_CHANGES);
            expect(mockSaveConfirmAction).not.toHaveBeenCalled();
        });

        it('calls the pending onConfirm and closes modal when save is confirmed', async () => {
            mockSingleSectionData();

            render(<HistoryPageContent />);

            await user.click(screen.getByTestId('request-save-confirmation'));
            expect(screen.getByTestId('question-modal')).toBeInTheDocument();

            await user.click(screen.getByTestId('question-confirm'));

            expect(mockSaveConfirmAction).toHaveBeenCalledTimes(1);
            expect(screen.queryByTestId('question-modal')).not.toBeInTheDocument();
        });

        it('does not call onConfirm and closes modal when save confirmation is cancelled', async () => {
            mockSingleSectionData();

            render(<HistoryPageContent />);

            await user.click(screen.getByTestId('request-save-confirmation'));
            expect(screen.getByTestId('question-modal')).toBeInTheDocument();

            await user.click(screen.getByTestId('question-cancel'));

            expect(mockSaveConfirmAction).not.toHaveBeenCalled();
            expect(screen.queryByTestId('question-modal')).not.toBeInTheDocument();
        });

        it('does not leak onConfirm from a previous save request after cancel', async () => {
            mockSingleSectionData();

            render(<HistoryPageContent />);

            await user.click(screen.getByTestId('request-save-confirmation'));
            await user.click(screen.getByTestId('question-cancel'));

            await user.click(screen.getByTestId('request-save-confirmation'));
            await user.click(screen.getByTestId('question-confirm'));

            expect(mockSaveConfirmAction).toHaveBeenCalledTimes(1);
        });
    });

    describe('Modal opening and closing', () => {
        const modalTestCases = [
            {
                name: 'closes add-section modal when onClose is called',
                openAction: async () => await user.click(screen.getByTestId('toolbar-add-section-button')),
                modalId: 'add-section-modal',
                closeAction: async () => await user.click(screen.getByTestId('close-add-section-modal')),
            },
            {
                name: 'closes publish confirmation modal when cancel is clicked',
                openAction: async () => {
                    await user.click(screen.getByTestId('mark-saved'));
                    await user.click(screen.getByRole('button', { name: 'Publish' }));
                },
                modalId: 'question-modal',
                closeAction: async () => await user.click(screen.getByTestId('question-cancel')),
            },
            {
                name: 'closes save-section confirmation modal when cancel is clicked',
                openAction: async () => await user.click(screen.getByTestId('request-save-confirmation')),
                modalId: 'question-modal',
                closeAction: async () => await user.click(screen.getByTestId('question-cancel')),
            },
            {
                name: 'opens and closes translation modal',
                openAction: async () => await user.click(screen.getByTestId('toolbar-translate-button')),
                modalId: 'translate-history-modal',
                closeAction: async () => await user.click(screen.getByTestId('close-translate-modal')),
            },
        ];

        it.each(modalTestCases)('$name', async ({ openAction, modalId, closeAction }) => {
            mockSingleSectionData();
            render(<HistoryPageContent />);

            await openAction();
            expect(screen.getByTestId(modalId)).toBeInTheDocument();

            await closeAction();
            expect(screen.queryByTestId(modalId)).not.toBeInTheDocument();
        });
    });

    it('handles translation save by refetching and updating matched sections silently', async () => {
        mockSingleSectionData();
        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('toolbar-translate-button'));
        await user.click(screen.getByTestId('save-translate-modal'));

        expect(mockUpdateSectionSilently).toHaveBeenCalledWith(0, expect.objectContaining({ id: 1 }));
        expect(mockAddToast).toHaveBeenCalledWith('Translate success', ToastType.Success);
        expect(refetchSectionsMock).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('translate-history-modal')).not.toBeInTheDocument();
    });

    it('does not update silently if translated section does not match form sections', async () => {
        const sections = [createSection(10, SectionTemplate.SingleImageTop, 0)];
        mockHistoryFormSections = sections;
        mockedUseDataFetch.mockReturnValue({
            data: sections,
            error: null,
            isLoading: false,
            refetch: refetchSectionsMock,
            setData: jest.fn(),
        });

        render(<HistoryPageContent />);

        await user.click(screen.getByTestId('toolbar-translate-button'));
        await user.click(screen.getByTestId('save-translate-modal'));

        expect(mockUpdateSectionSilently).not.toHaveBeenCalled();
        expect(mockAddToast).toHaveBeenCalledWith('Translate success', ToastType.Success);
    });
});
