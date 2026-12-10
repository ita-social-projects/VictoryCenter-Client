import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { useGenericModal } from '@/hooks/admin/use-generic-modal/useGenericModal';
import { ModalMode, PendingAction, VisibilityStatus } from '@/types/admin/common';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';
import { createPdfFile, createPublication, createPublicationDto } from '@/utils/mock-data/admin/scientific-research';
import { ScientificPublicationModal } from './ScientificPublicationModal';

let mockWrapperProps: any;

const createDefaultHookReturn = () => ({
    formRef: { current: null },
    buttonStates: {},
    isSubmitting: false,
    error: null,
    showFormConfirmModal: false,
    showCloseConfirmModal: false,
    formKey: 'form-key',
    formConfirmTitle: 'confirm',
    handleClose: jest.fn(),
    handleFormValidationChange: jest.fn(),
    handleFormSubmit: jest.fn(),
    handleDraftSubmit: jest.fn(),
    handlePublishSubmit: jest.fn(),
    handleConfirmAction: jest.fn(),
    handleCancelConfirmation: jest.fn(),
    handleDismissConfirmation: jest.fn(),
    handleConfirmClose: jest.fn(),
    handleCancelClose: jest.fn(),
});

jest.mock('@/hooks/admin/use-generic-modal/useGenericModal', () => ({
    useGenericModal: jest.fn(),
}));
jest.mock('@/components/admin/generic-modal-wrapper/GenericModalWrapper', () => ({
    GenericModalWrapper: (props: any) => {
        mockWrapperProps = props;
        return <div data-testid="wrapper">{props.title}</div>;
    },
}));
const mockClient = {};
jest.mock('@/hooks/admin/use-admin-client/useAdminClient', () => ({ useAdminClient: () => mockClient }));
jest.mock('@/services/api/admin/scientific-research/scientific-research-api', () => ({
    ScientificPublicationsApi: { create: jest.fn(), update: jest.fn() },
}));
jest.mock('@/pages/admin/scientific-research/scientific-research-form/ScientificResearchForm', () => ({
    ScientificResearchForm: () => null,
}));

describe('ScientificPublicationModal', () => {
    const onClose = jest.fn();
    const onAdd = jest.fn();
    const onEdit = jest.fn();
    const publication = createPublication({ id: 12, status: VisibilityStatus.Published });

    const renderAdd = () =>
        render(<ScientificPublicationModal mode={ModalMode.Add} isOpen onClose={onClose} onAdd={onAdd} />);
    const renderEdit = (item = publication) =>
        render(
            <ScientificPublicationModal
                mode={ModalMode.Edit}
                isOpen
                onClose={onClose}
                publicationToEdit={item}
                onEdit={onEdit}
            />,
        );
    const getConfig = () => {
        const calls = (useGenericModal as jest.Mock).mock.calls;
        return calls[calls.length - 1][0];
    };

    const formValues = {
        title: '  Title  ',
        description: '  Description  ',
        externalUrl: 'example.com',
        pdfFile: null,
        existingPdf: null,
        removePdf: false,
    };

    beforeEach(() => {
        jest.clearAllMocks();
        (useGenericModal as jest.Mock).mockReturnValue(createDefaultHookReturn());
    });

    describe('wrapper', () => {
        it('uses the add title and no initial data in add mode', () => {
            renderAdd();
            expect(screen.getByTestId('wrapper')).toHaveTextContent(SCIENTIFIC_RESEARCH_TEXT.FORM.TITLE.ADD);
            expect(mockWrapperProps.initialData).toBeNull();
        });

        it('uses the edit title and prefilled data in edit mode', () => {
            renderEdit();
            expect(screen.getByTestId('wrapper')).toHaveTextContent(SCIENTIFIC_RESEARCH_TEXT.FORM.TITLE.EDIT);
            expect(mockWrapperProps.initialData).toEqual({
                title: 'Title',
                description: 'Description',
                externalUrl: 'https://example.com',
                pdfFile: null,
                existingPdf: publication.pdf,
                removePdf: false,
            });
        });

        it('prefills an empty url when the publication has none', () => {
            renderEdit(createPublication({ externalUrl: null }));
            expect(mockWrapperProps.initialData.externalUrl).toBe('');
        });
    });

    describe('generic modal config', () => {
        it('passes mode, entity and success callback', () => {
            renderEdit();
            expect(getConfig()).toMatchObject({
                mode: ModalMode.Edit,
                isOpen: true,
                entity: publication,
                onSuccess: onEdit,
            });
        });

        it.each([
            ['add mode', () => renderAdd(), true],
            ['editing a draft', () => renderEdit(createPublication({ status: VisibilityStatus.Draft })), true],
            ['editing a published item', () => renderEdit(), false],
        ])('closeOnDraftCancel for %s is %s', (_label, renderFn, expected) => {
            renderFn();
            expect(getConfig().closeOnDraftCancel).toBe(expected);
        });

        it('builds form keys', () => {
            renderAdd();
            expect(getConfig().getFormKey(ModalMode.Add)).toBe('add');
            expect(getConfig().getFormKey(ModalMode.Edit, publication)).toBe(12);
        });

        it('returns the matching error message per mode', () => {
            renderAdd();
            expect(getConfig().getErrorMessage(ModalMode.Add)).toBe(
                SCIENTIFIC_RESEARCH_TEXT.FORM.MESSAGE.FAIL_TO_CREATE,
            );
            expect(getConfig().getErrorMessage(ModalMode.Edit)).toBe(
                SCIENTIFIC_RESEARCH_TEXT.FORM.MESSAGE.FAIL_TO_UPDATE,
            );
        });

        describe('getConfirmTitle', () => {
            const { QUESTION } = COMMON_TEXT_ADMIN;
            const draft = createPublication({ status: VisibilityStatus.Draft });

            it.each([
                ['new, draft', ModalMode.Add, undefined, PendingAction.Draft, SCIENTIFIC_RESEARCH_TEXT.QUESTION.DRAFT],
                [
                    'new, publish',
                    ModalMode.Add,
                    undefined,
                    PendingAction.Publish,
                    SCIENTIFIC_RESEARCH_TEXT.QUESTION.PUBLISH,
                ],
                [
                    'published, unpublish',
                    ModalMode.Edit,
                    publication,
                    PendingAction.Draft,
                    QUESTION.REMOVE_FROM_PUBLICATION,
                ],
                [
                    'published, publish changes',
                    ModalMode.Edit,
                    publication,
                    PendingAction.Publish,
                    QUESTION.PUBLISH_CHANGES,
                ],
                ['draft, save', ModalMode.Edit, draft, PendingAction.Draft, QUESTION.SAVE_CHANGES],
                [
                    'draft, publish',
                    ModalMode.Edit,
                    draft,
                    PendingAction.Publish,
                    SCIENTIFIC_RESEARCH_TEXT.QUESTION.PUBLISH,
                ],
            ])('%s', (_label, mode, item, pending, expected) => {
                renderAdd();
                expect(getConfig().getConfirmTitle(mode, item, pending)).toBe(expected);
            });
        });

        describe('transformFormData', () => {
            it('maps add-mode values: id 0, trimmed text and a normalized url', () => {
                renderAdd();
                expect(getConfig().transformFormData(formValues, VisibilityStatus.Draft)).toEqual({
                    id: 0,
                    title: 'Title',
                    description: 'Description',
                    externalUrl: 'https://example.com',
                    status: VisibilityStatus.Draft,
                    file: null,
                    removePdf: false,
                });
            });

            it('sends null for an empty url', () => {
                renderAdd();
                expect(
                    getConfig().transformFormData({ ...formValues, externalUrl: '   ' }, VisibilityStatus.Draft)
                        .externalUrl,
                ).toBeNull();
            });

            it('uses the entity id and passes the picked file in edit mode', () => {
                const file = createPdfFile();
                renderEdit();
                const result = getConfig().transformFormData(
                    { ...formValues, pdfFile: file },
                    VisibilityStatus.Published,
                    publication,
                );

                expect(result).toMatchObject({ id: 12, file, status: VisibilityStatus.Published });
            });

            it('sets removePdf only when the pdf was removed and not replaced', () => {
                renderEdit();
                const removed = { ...formValues, removePdf: true };

                expect(getConfig().transformFormData(removed, VisibilityStatus.Draft, publication).removePdf).toBe(
                    true,
                );
                expect(
                    getConfig().transformFormData(
                        { ...removed, pdfFile: createPdfFile() },
                        VisibilityStatus.Draft,
                        publication,
                    ).removePdf,
                ).toBe(false);
            });
        });

        describe('apiCall', () => {
            const dto = createPublicationDto({ id: 99, title: 'From API' });
            const payload = {
                id: 0,
                title: 'T',
                description: 'D',
                externalUrl: null,
                status: VisibilityStatus.Draft,
                file: null,
                removePdf: false,
            };

            it('creates in add mode and returns the mapped model', async () => {
                (ScientificPublicationsApi.create as jest.Mock).mockResolvedValue(dto);
                renderAdd();

                await expect(getConfig().apiCall(payload)).resolves.toMatchObject({ id: 99, title: 'From API' });
                expect(ScientificPublicationsApi.create).toHaveBeenCalledWith(mockClient, payload);
                expect(ScientificPublicationsApi.update).not.toHaveBeenCalled();
            });

            it('updates in edit mode and returns the mapped model', async () => {
                (ScientificPublicationsApi.update as jest.Mock).mockResolvedValue(dto);
                renderEdit();

                await expect(getConfig().apiCall({ ...payload, id: 12 })).resolves.toMatchObject({ id: 99 });
                expect(ScientificPublicationsApi.update).toHaveBeenCalledWith(mockClient, { ...payload, id: 12 });
                expect(ScientificPublicationsApi.create).not.toHaveBeenCalled();
            });
        });
    });
});
