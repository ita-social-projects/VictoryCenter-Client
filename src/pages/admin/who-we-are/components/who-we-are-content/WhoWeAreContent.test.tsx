import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { WhoWeAreContent } from './WhoWeAreContent';
import { WhoWeAreApi } from '@/services/api/admin/who-we-are/who-we-are-api';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { Content, WhoWeAreCategory, WhoWeAreSection } from '@/types/admin/who-we-are';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { ToastType } from '@/types/admin/toast';
import { ContentType, SectionType } from '@/types/common/about-us';
import { WHO_WE_ARE_TEXT } from '@/const/admin/who-we-are';

const mockUseLocalizationToolkit = jest.fn();
const mockUseModalsState = jest.fn();
let mockTranslatedSection: WhoWeAreSection;

jest.mock('@/services/api/admin/who-we-are/who-we-are-api');
jest.mock('@/hooks/admin/use-admin-client/useAdminClient');
jest.mock('@/contexts/admin/toast-context-provider/ToastContextProvider');

jest.mock('@/hooks/admin/use-localization-toolkit/useLocalizationToolkit', () => ({
    useLocalizationToolkit: (...args: unknown[]) => mockUseLocalizationToolkit(...args),
}));

jest.mock('@/hooks/admin/use-modals-state/useModalsState', () => ({
    useModalsState: (...args: unknown[]) => mockUseModalsState(...args),
}));

jest.mock('@/components/common/inline-loader/InlineLoader', () => ({
    InlineLoader: () => <div data-testid="inline-loader" />,
}));

jest.mock('../who-we-are-page-toolbar/WhoWeArePageToolbar', () => ({
    WhoWeArePageToolbar: () => <div />,
}));

jest.mock('@/components/admin/localization-statuses/LocalizationStatuses', () => ({
    LocalizationStatuses: () => <div />,
}));

jest.mock('@/components/admin/toast/toast-container/ToastContainer', () => ({
    ToastContainer: () => <div />,
}));

jest.mock('@/pages/admin/who-we-are/components/modals/WhoWeAreModals', () => ({
    WhoWeAreModals: ({ onTranslateWhoWeAreSection }: any) => (
        <button onClick={() => onTranslateWhoWeAreSection(mockTranslatedSection)}>Save translation</button>
    ),
}));

jest.mock('@/components/admin/category-bar/CategoryBar', () => ({
    CategoryBar: ({
        categories,
        onCategorySelect,
        getCategoryDisplayName,
        getCategoryKey,
        renderCategoryExtra,
    }: any) => (
        <div>
            {categories.map((category: any) => (
                <div key={getCategoryKey(category)}>
                    <button onClick={() => onCategorySelect(category)}>{getCategoryDisplayName(category)}</button>
                    {renderCategoryExtra(category)}
                </div>
            ))}
        </div>
    ),
}));

jest.mock('../sections-wrapper/SectionsWrapper', () => ({
    SectionsWrapper: ({ section, onChange, onPublish, isPublishButtonActive, handleOnTranslateContent }: any) => (
        <div>
            <h2>{section?.title}</h2>
            {section?.contents.map((content: Content) => (
                <input
                    key={content.id}
                    data-testid={`input-${content.id}`}
                    onChange={(e) => onChange({ ...content, description: e.target.value })}
                />
            ))}
            <button onClick={onPublish} disabled={!isPublishButtonActive}>
                Publish
            </button>
            <button onClick={() => handleOnTranslateContent(section)}>Open translate</button>
        </div>
    ),
}));

jest.mock('@/components/admin/confirmation-modal/ConfirmationModal', () => ({
    ConfirmationModal: ({ isOpen, onConfirm, onCancel, title }: any) =>
        isOpen ? (
            <div>
                <h3>{title}</h3>
                <button onClick={onConfirm}>Confirm</button>
                <button onClick={onCancel}>Cancel</button>
            </div>
        ) : null,
}));

const mockedApi = WhoWeAreApi as jest.Mocked<typeof WhoWeAreApi>;
const mockedUseAdminClient = useAdminClient as jest.Mock;
const mockedUseToast = useToast as jest.Mock;

const client = { client: 'mocked-client' };

const categories: WhoWeAreCategory[] = [
    { id: 1, title: 'Main', sectionType: SectionType.Main, translationStatuses: [] },
    { id: 2, title: 'People', sectionType: SectionType.People, translationStatuses: [] },
];

const englishLocalization = (title: string) =>
    ({ language: { id: 2, code: 'en' }, translationStatus: 1, title }) as unknown as Content['localizations'][number];

const buildContent = (overrides: Partial<Content> = {}): Content => ({
    id: 1,
    contentType: ContentType.Image,
    description: 'Initial Description',
    title: null,
    image: { id: 1, url: 'url1.jpg', mimeType: 'image/png' },
    imageId: 1,
    localizations: [],
    ...overrides,
});

const buildSection = (
    contentOverrides: Partial<Content> = {},
    sectionOverrides: Partial<WhoWeAreSection> = {},
): WhoWeAreSection => ({
    id: 1,
    title: 'What we do',
    sectionType: SectionType.Main,
    contents: [buildContent(contentOverrides)],
    ...sectionOverrides,
});

const addToast = jest.fn();
const retryFetchLanguages = jest.fn();
const openEditTranslationModal = jest.fn();
const openTranslateItemModal = jest.fn();

const languages = [
    { id: 1, code: 'uk', name: 'Ukrainian' },
    { id: 2, code: 'en', name: 'English' },
];

const toolkitValue = {
    allLanguages: languages,
    translationLanguages: languages,
    selectedLanguage: languages[0],
    onLanguageChange: jest.fn(),
    retryFetchLanguages,
};

const mockModalsState = (isAnyModalOpened = false) =>
    mockUseModalsState.mockReturnValue({
        isAnyModalOpened,
        openModalActions: { openEditTranslationModal, openTranslateItemModal },
    });

const renderPage = async (section: WhoWeAreSection = buildSection()) => {
    mockedApi.getByType.mockResolvedValue(section);
    render(<WhoWeAreContent />);
    await screen.findByText(section.title);
};

const renderAndSettle = () =>
    // eslint-disable-next-line testing-library/no-unnecessary-act
    act(async () => {
        render(<WhoWeAreContent />);
    });

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

const publishButton = () => screen.getByRole('button', { name: 'Publish' });

const editDescription = (value: string) => fireEvent.change(screen.getByTestId('input-1'), { target: { value } });

const publishAndConfirm = () => {
    click('Publish');
    expect(screen.getByText(COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES)).toBeInTheDocument();
    click('Confirm');
};

const expectToast = (message: string, type: ToastType) =>
    waitFor(() => expect(addToast).toHaveBeenCalledWith(message, type));

const waitForCategoriesRefetch = async () => {
    await waitFor(() => expect(mockedApi.getPreviews).toHaveBeenCalledTimes(2));
    await screen.findByRole('button', { name: 'Publish' });
};

const saveTranslation = async (translatedSection: WhoWeAreSection) => {
    mockTranslatedSection = translatedSection;
    click('Save translation');
    await waitForCategoriesRefetch();
};

describe('WhoWeAreContent', () => {
    beforeEach(() => {
        jest.resetAllMocks();
        mockedUseAdminClient.mockReturnValue(client);
        mockedUseToast.mockReturnValue({ addToast });
        mockUseLocalizationToolkit.mockReturnValue(toolkitValue);
        mockModalsState();
        mockedApi.getPreviews.mockResolvedValue(categories);
    });

    describe('loading', () => {
        it('fetches categories and the first section on initial render', async () => {
            await renderPage();

            expect(screen.getByRole('button', { name: 'Main' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'People' })).toBeInTheDocument();
            expect(mockedApi.getPreviews).toHaveBeenCalledTimes(1);
            expect(mockedApi.getByType).toHaveBeenCalledTimes(1);
            expect(mockedApi.getByType).toHaveBeenCalledWith(client, SectionType.Main);
        });

        it('fetches the section of a newly selected category', async () => {
            await renderPage();
            mockedApi.getByType.mockResolvedValue(
                buildSection({ id: 2 }, { id: 2, title: 'Mission Section', sectionType: SectionType.People }),
            );

            click('People');

            expect(await screen.findByText('Mission Section')).toBeInTheDocument();
            expect(screen.queryByText('What we do')).not.toBeInTheDocument();
            expect(mockedApi.getByType).toHaveBeenLastCalledWith(client, SectionType.People);
        });

        it('shows the loader while categories are loading', async () => {
            mockedApi.getPreviews.mockReturnValue(new Promise(() => {}));

            await renderAndSettle();

            expect(screen.getByTestId('inline-loader')).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Main' })).not.toBeInTheDocument();
        });

        it('shows the loader while the section is loading', async () => {
            mockedApi.getByType.mockReturnValue(new Promise(() => {}));

            await renderAndSettle();

            expect(screen.getByRole('button', { name: 'Main' })).toBeInTheDocument();
            expect(mockedApi.getByType).toHaveBeenCalledWith(client, SectionType.Main);
            expect(screen.getByTestId('inline-loader')).toBeInTheDocument();
        });

        it('does not fetch a section when there are no categories', async () => {
            mockedApi.getPreviews.mockResolvedValue([]);

            await renderAndSettle();

            expect(mockedApi.getPreviews).toHaveBeenCalledTimes(1);
            expect(mockedApi.getByType).not.toHaveBeenCalled();
        });

        it('handles a section without contents', async () => {
            await renderPage(buildSection({}, { contents: [] }));

            expect(screen.queryByTestId('input-1')).not.toBeInTheDocument();
        });
    });

    describe('errors', () => {
        it('shows an error when fetching categories fails', async () => {
            mockedApi.getPreviews.mockRejectedValue(new Error('API Error'));

            render(<WhoWeAreContent />);

            expect(await screen.findByText(WHO_WE_ARE_TEXT.FAIL_TO_FETCH_PREVIEWS)).toBeInTheDocument();
            expect(mockedApi.getByType).not.toHaveBeenCalled();
        });

        it('retries after fetching a section fails', async () => {
            mockedApi.getByType.mockRejectedValueOnce(new Error('API Error')).mockResolvedValue(buildSection());

            render(<WhoWeAreContent />);
            expect(await screen.findByText(WHO_WE_ARE_TEXT.FAIL_TO_FETCH_SECTION)).toBeInTheDocument();
            click(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN);

            expect(await screen.findByText('What we do')).toBeInTheDocument();
            expect(mockedApi.getByType).toHaveBeenCalledTimes(2);
        });

        it('shows a languages error and retries', async () => {
            await renderPage();
            const [{ setErrorState }] = mockUseLocalizationToolkit.mock.calls[0];

            act(() => setErrorState('Languages failed to load', 'languages'));
            expect(screen.getByText('Languages failed to load')).toBeInTheDocument();
            click(COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN);

            expect(retryFetchLanguages).toHaveBeenCalled();
        });
    });

    describe('publishing', () => {
        it('publishes the changes after confirmation and disables the button', async () => {
            const updated = buildSection({ description: 'A new beginning.' });
            mockedApi.updateContent.mockResolvedValue(updated);
            await renderPage();
            expect(publishButton()).toBeDisabled();

            editDescription('A new beginning.');
            expect(publishButton()).toBeEnabled();
            publishAndConfirm();

            await expectToast(WHO_WE_ARE_TEXT.PUBLISH_SUCCESS, ToastType.Info);
            await waitForCategoriesRefetch();
            expect(mockedApi.updateContent).toHaveBeenCalledWith(client, updated.contents, SectionType.Main);
            expect(publishButton()).toBeDisabled();
        });

        it('shows an error toast when publishing fails', async () => {
            mockedApi.updateContent.mockRejectedValue(new Error('Update failed'));
            await renderPage();

            editDescription('Updated');
            publishAndConfirm();

            await expectToast(COMMON_TEXT_ADMIN.MESSAGE.FAIL_TO_PUBLISH_CHANGES, ToastType.Error);
        });

        it('closes the confirmation modal on cancel', async () => {
            await renderPage();

            editDescription('Updated');
            click('Publish');
            click('Cancel');

            expect(screen.queryByText(COMMON_TEXT_ADMIN.QUESTION.PUBLISH_CHANGES)).not.toBeInTheDocument();
            expect(mockedApi.updateContent).not.toHaveBeenCalled();
        });

        it('stays disabled when the editor only rewrites nbsp', async () => {
            await renderPage(buildSection({ description: '<p>&nbsp;Учасники/ці,&nbsp;які вірять</p>' }));

            editDescription('<p>Учасники/ці, які вірять!</p>');
            expect(publishButton()).toBeEnabled();

            editDescription('<p>Учасники/ці, які вірять</p>');
            expect(publishButton()).toBeDisabled();
        });
    });

    describe('translations', () => {
        const translated = () => buildSection({ localizations: [englishLocalization('New title')] });

        it.each([
            ['edit', [englishLocalization('Title')], openEditTranslationModal, openTranslateItemModal],
            ['add', [], openTranslateItemModal, openEditTranslationModal],
        ])('opens the %s translation modal', async (_, localizations, expectedModal, otherModal) => {
            await renderPage(buildSection({ localizations }));

            click('Open translate');

            expect(expectedModal).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
            expect(otherModal).not.toHaveBeenCalled();
        });

        it('does not open a translation modal when another modal is open', async () => {
            mockModalsState(true);
            await renderPage();

            click('Open translate');

            expect(openEditTranslationModal).not.toHaveBeenCalled();
            expect(openTranslateItemModal).not.toHaveBeenCalled();
        });

        it.each([
            ['an edited', [englishLocalization('Old title')]],
            ['a new', []],
        ])(
            'keeps Publish disabled and uses the latest values after saving %s translation',
            async (_, localizations) => {
                await renderPage(buildSection({ localizations }));

                await saveTranslation(translated());

                expect(addToast).toHaveBeenCalledWith(
                    COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_PUBLISHED_SUCCESS,
                    ToastType.Success,
                );
                expect(publishButton()).toBeDisabled();

                click('Open translate');
                expect(openEditTranslationModal).toHaveBeenCalledWith(translated());
            },
        );

        it('keeps unpublished edits after saving a translation', async () => {
            const expected = translated();
            expected.contents[0].description = 'Unpublished edit';
            mockedApi.updateContent.mockResolvedValue(expected);
            await renderPage();

            editDescription('Unpublished edit');
            await saveTranslation(translated());
            expect(publishButton()).toBeEnabled();
            publishAndConfirm();

            await waitFor(() =>
                expect(mockedApi.updateContent).toHaveBeenCalledWith(client, expected.contents, SectionType.Main),
            );
        });
    });
});
