import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';
import { ScientificPublicationLocalizationsApi } from '@/services/api/admin/scientific-research/scientific-research-localizations/scientific-research-localizations-api';
import {
    createDeferred,
    createLocalization,
    createPublication,
    createPublicationDto,
    EN_LANGUAGE,
} from '@/utils/mock-data/admin/scientific-research';
import { TranslateScientificPublicationModal } from './TranslateScientificPublicationModal';

jest.mock('@/components/admin/localization-modal/LocalizationModal', () => ({
    LocalizationModal: ({ isOpen, title, onSave, isSubmitting, children }: any) =>
        isOpen ? (
            <dialog open>
                <h2>{title}</h2>
                {children}
                <button onClick={onSave} disabled={isSubmitting}>
                    save
                </button>
            </dialog>
        ) : null,
}));
jest.mock('@/components/admin/translation-controls/TranslationControls', () => ({
    TranslationControls: ({ selectedLanguage }: any) => <div data-testid="language">{selectedLanguage?.code}</div>,
}));
jest.mock('@/components/admin/input-groups/input-with-character-limit-group/InputWithCharacterLimitGroup', () => ({
    InputWithCharacterLimitGroup: require('@/utils/mock-data/admin/component-mocks').InputGroupMock,
}));
jest.mock(
    '@/components/admin/input-groups/text-area-with-character-limit-group/TextAreaWithCharacterLimitGroup',
    () => ({
        TextAreaWithCharacterLimitGroup: require('@/utils/mock-data/admin/component-mocks').TextAreaGroupMock,
    }),
);
const mockClient = {};
jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({ useAdminClient: () => mockClient }));
jest.mock('@/services/api/admin/scientific-research/scientific-research-api', () => ({
    ScientificPublicationsApi: { fetchById: jest.fn() },
}));
jest.mock(
    '@/services/api/admin/scientific-research/scientific-research-localizations/scientific-research-localizations-api',
    () => ({
        ScientificPublicationLocalizationsApi: { create: jest.fn(), update: jest.fn() },
    }),
);

const { LABEL } = SCIENTIFIC_RESEARCH_TEXT.FORM;
const { TITLE } = COMMON_TEXT_ADMIN.LOCALIZATION.FORM;

describe('TranslateScientificPublicationModal', () => {
    const onClose = jest.fn();
    const onTranslate = jest.fn();
    const createMock = ScientificPublicationLocalizationsApi.create as jest.Mock;
    const updateMock = ScientificPublicationLocalizationsApi.update as jest.Mock;
    const fetchByIdMock = ScientificPublicationsApi.fetchById as jest.Mock;

    const withoutTranslation = createPublication({ id: 1 });
    const withTranslation = createPublication({ id: 1, localizations: [createLocalization()] });

    const renderModal = (publication: typeof withoutTranslation | null = withoutTranslation) =>
        render(
            <TranslateScientificPublicationModal
                isOpen
                onClose={onClose}
                publicationToTranslate={publication}
                onTranslate={onTranslate}
                translatedLanguages={[EN_LANGUAGE]}
            />,
        );

    const type = (label: string, value: string) =>
        fireEvent.change(screen.getByLabelText(label), { target: { value } });
    const save = () => fireEvent.click(screen.getByText('save'));

    beforeEach(() => {
        jest.clearAllMocks();
        createMock.mockResolvedValue(createLocalization());
        updateMock.mockResolvedValue(createLocalization());
        fetchByIdMock.mockResolvedValue(createPublicationDto({ id: 1, title: 'Refreshed' }));
    });

    it('renders nothing without a publication', () => {
        renderModal(null);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('opens in "add translation" mode with empty fields for the first language', () => {
        renderModal();

        expect(screen.getByText(TITLE.ADD_TRANSLATION)).toBeInTheDocument();
        expect(screen.getByTestId('language')).toHaveTextContent('en');
        expect(screen.getByLabelText(LABEL.TITLE)).toHaveValue('');
    });

    it('opens in "update translation" mode prefilled from the existing localization', () => {
        renderModal(withTranslation);

        expect(screen.getByText(TITLE.UPDATE_TRANSLATION)).toBeInTheDocument();
        expect(screen.getByLabelText(LABEL.TITLE)).toHaveValue('English title');
        expect(screen.getByLabelText(LABEL.DESCRIPTION)).toHaveValue('English description');
    });

    it('creates a new translation, refetches the publication and reports it', async () => {
        renderModal();
        type(LABEL.TITLE, '  New title  ');
        type(LABEL.DESCRIPTION, ' New description ');
        save();

        await waitFor(() => expect(onTranslate).toHaveBeenCalledTimes(1));
        expect(createMock).toHaveBeenCalledWith(mockClient, {
            entityId: 1,
            languageId: EN_LANGUAGE.id,
            title: 'New title',
            description: 'New description',
        });
        expect(updateMock).not.toHaveBeenCalled();
        expect(fetchByIdMock).toHaveBeenCalledWith(1, mockClient);
        expect(onTranslate).toHaveBeenCalledWith(expect.objectContaining({ id: 1, title: 'Refreshed' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('updates an existing translation', async () => {
        renderModal(withTranslation);
        type(LABEL.TITLE, 'Changed');
        save();

        await waitFor(() => expect(onTranslate).toHaveBeenCalledTimes(1));
        expect(updateMock).toHaveBeenCalledWith(mockClient, 1, EN_LANGUAGE.id, {
            title: 'Changed',
            description: 'English description',
        });
        expect(createMock).not.toHaveBeenCalled();
    });

    it('does not call the api while the title is empty', () => {
        renderModal();
        save();

        expect(createMock).not.toHaveBeenCalled();
        expect(onTranslate).not.toHaveBeenCalled();
    });

    it('does not call the api while the description is empty', () => {
        renderModal();
        type(LABEL.TITLE, 'Title');
        save();

        expect(createMock).not.toHaveBeenCalled();
        expect(onTranslate).not.toHaveBeenCalled();
    });

    it('shows the description error under the description field, not under the title', () => {
        renderModal();
        fireEvent.blur(screen.getByLabelText(LABEL.DESCRIPTION));

        const message = SCIENTIFIC_RESEARCH_TEXT.VALIDATION.DESCRIPTION_REQUIRED;
        expect(screen.getByLabelText(LABEL.DESCRIPTION).parentElement).toHaveTextContent(message);
        expect(screen.getByLabelText(LABEL.TITLE).parentElement).not.toHaveTextContent(message);
    });

    it('shows an error and keeps the modal open when saving fails', async () => {
        createMock.mockRejectedValue(new Error('boom'));
        renderModal();
        type(LABEL.TITLE, 'Title');
        type(LABEL.DESCRIPTION, 'Description');
        save();

        expect(await screen.findByText(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_TRANSLATE)).toBeInTheDocument();
        expect(onTranslate).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
    });

    it('disables saving while the request is pending', async () => {
        const deferred = createDeferred<ReturnType<typeof createLocalization>>();
        createMock.mockReturnValue(deferred.promise);
        renderModal();
        type(LABEL.TITLE, 'Title');
        type(LABEL.DESCRIPTION, 'Description');
        save();

        await waitFor(() => expect(screen.getByText('save')).toBeDisabled());
        save();
        expect(createMock).toHaveBeenCalledTimes(1);

        deferred.resolve(createLocalization());
        await waitFor(() => expect(onTranslate).toHaveBeenCalledTimes(1));
    });
});
