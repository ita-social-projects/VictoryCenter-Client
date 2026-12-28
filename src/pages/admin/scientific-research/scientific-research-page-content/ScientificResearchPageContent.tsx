import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScientificPublication } from '@/types/admin/scientific-research';
import { PaginationResult } from '@/types/admin/common';
import { PaginationRequestParams } from '@/hooks/admin/fetch/use-data-pagination-fetch/useDataPaginationFetch';
import { VisibilityStatus } from '@/types/admin/common';
import { InfiniteScrollList } from '@/components/admin/infinite-scroll-list/InfiniteScrollList';
import { DraggableListItem } from '@/components/admin/draggable-list-item/DraggableListItem';
import { AdminPanelToolbar } from '@/components/admin/admin-panel-toolbar/AdminPageToolbar';
import { ToastContainer } from '@/components/admin/toast/toast-container/ToastContainer';
import { useModalsState } from '@/hooks/admin/use-modals-state/useModalsState';
import { useAdminClient } from '@/hooks/admin/use-admin-client/useAdminClient';
import { useDataFetch } from '@/hooks/common/use-data-fetch/useDataFetch';
import { useLocalizationToolkit } from '@/hooks/admin/use-localization-toolkit/useLocalizationToolkit';
import { useToast } from '@/contexts/admin/toast-context-provider/ToastContextProvider';
import { ToastType } from '@/types/admin/toast';
import { TranslationStatusFilter } from '@/types/common/language';
import { COMMON_TEXT_ADMIN } from '@/const/admin/common';
import { SCIENTIFIC_RESEARCH_TEXT } from '@/const/admin/scientific-research';
import { ScientificPublicationsApi } from '@/services/api/admin/scientific-research/scientific-research-api';
import {
    mapScientificPublicationDtoToModel,
    sortByPriority,
} from '@/utils/functions/mappers/admin/scientific-research/scientific-research-mappers';
import { ScientificResearchListItem } from '../scientific-research-list-item/ScientificResearchListItem';
import { ScientificResearchPageModals } from '../scientific-research-page-modals/ScientificResearchPageModals';
import '@/pages/admin/programs/components/programs-page-content/ProgramsPageContent.scss';

interface ScientificSearchItem {
    id: number;
    title: string;
}

export const ScientificResearchPageContent = () => {
    const client = useAdminClient();
    const { addToast } = useToast();
    const [statusFilter, setStatusFilter] = useState<VisibilityStatus | undefined>();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [searchId, setSearchId] = useState<number | undefined>();
    const modalsStateControl = useModalsState<ScientificPublication>();
    const { openModalActions, closeModalActions } = modalsStateControl;

    const setErrorState = useCallback((message: string) => setErrorMessage(message), []);
    const {
        allLanguages,
        translationLanguages,
        selectedLanguage,
        onLanguageChange,
        translationStatusFilter,
        onTranslationStatusFilterChange,
        retryFetchLanguages,
    } = useLocalizationToolkit({ setErrorState });

    const fetchPublications = useCallback(async (): Promise<ScientificPublication[]> => {
        const dtos = await ScientificPublicationsApi.fetchAll(client, translationStatusFilter);
        return sortByPriority(dtos.map(mapScientificPublicationDtoToModel));
    }, [client, translationStatusFilter]);

    const {
        data: publications,
        isLoading,
        error,
        setData: updatePublications,
        refetch,
    } = useDataFetch<ScientificPublication[]>({
        initialData: [],
        fetchHandler: fetchPublications,
        autoFetchDependencies: [translationStatusFilter],
        autoFetchDisabled: false,
    });

    useEffect(() => {
        if (error) setErrorMessage(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_FETCH);
    }, [error]);

    const displayItems = useMemo(() => {
        if (searchId !== undefined) return publications.filter((p) => p.id === searchId);
        return statusFilter === undefined ? publications : publications.filter((p) => p.status === statusFilter);
    }, [publications, statusFilter, searchId]);

    const fetchSearchItems = useCallback(
        (term: string, params: PaginationRequestParams): Promise<PaginationResult<ScientificSearchItem>> => {
            const q = term.toLowerCase();
            const matches = publications
                .filter((p) => p.title.toLowerCase().includes(q))
                .map((p) => ({ id: p.id, title: p.title }));
            const offset = params.offset ?? 0;
            return Promise.resolve({
                items: matches.slice(offset, offset + (params.limit ?? 5)),
                totalItemsCount: matches.length,
            });
        },
        [publications],
    );

    const handleRetry = useCallback(() => {
        setErrorMessage(null);
        if (!selectedLanguage) void retryFetchLanguages();
        void refetch();
    }, [selectedLanguage, retryFetchLanguages, refetch]);

    const isTranslationFilterActive =
        translationStatusFilter !== undefined &&
        translationStatusFilter !== null &&
        translationStatusFilter !== TranslationStatusFilter.All;
    const isFilteredView = statusFilter !== undefined || isTranslationFilterActive || searchId !== undefined;

    const reload = useCallback(async () => {
        try {
            updatePublications(await fetchPublications());
        } catch {
            setErrorMessage(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_FETCH);
        }
    }, [fetchPublications, updatePublications]);

    const handleSaved = useCallback(
        (saved: ScientificPublication) => {
            addToast(
                saved.status === VisibilityStatus.Published
                    ? SCIENTIFIC_RESEARCH_TEXT.MESSAGE.PUBLISHED
                    : SCIENTIFIC_RESEARCH_TEXT.MESSAGE.SAVED,
                ToastType.Info,
            );
            void reload();
        },
        [addToast, reload],
    );

    const handleDeleted = useCallback(
        (item: ScientificPublication) => {
            updatePublications((prev) => prev.filter((p) => p.id !== item.id));
            addToast(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.DELETED, ToastType.Info);
        },
        [updatePublications, addToast],
    );

    const handleTranslated = useCallback(() => {
        closeModalActions.closeTranslateItemModal();
        addToast(COMMON_TEXT_ADMIN.MESSAGE.TRANSLATION_SAVED_SUCCESS, ToastType.Success);
        void reload();
    }, [closeModalActions, addToast, reload]);

    const handleReordered = useCallback(
        async (reordered: ScientificPublication[]) => {
            const previous = publications;
            updatePublications(reordered);
            try {
                await ScientificPublicationsApi.reorder(client, { orderedIds: reordered.map((p) => p.id) });
            } catch {
                updatePublications(previous);
                setErrorMessage(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.FAIL_TO_REORDER);
            }
        },
        [client, publications, updatePublications],
    );

    const handleViewPdf = useCallback(
        async (item: ScientificPublication) => {
            try {
                await ScientificPublicationsApi.openPdfInNewTab(client, item.id);
            } catch {
                addToast(SCIENTIFIC_RESEARCH_TEXT.MESSAGE.VIEW_ERROR, ToastType.Error);
            }
        },
        [client, addToast],
    );

    const renderItem = useCallback(
        (item: ScientificPublication) => {
            if (!selectedLanguage) return null;
            const component = (
                <ScientificResearchListItem
                    key={item.id}
                    publication={item}
                    language={selectedLanguage}
                    translationLanguages={translationLanguages}
                    handleOnTranslate={openModalActions.openTranslateItemModal}
                    handleOnEdit={openModalActions.openEditItemModal}
                    handleOnDelete={openModalActions.openDeleteItemModal}
                    handleOnViewPdf={handleViewPdf}
                />
            );
            return (
                <DraggableListItem
                    key={item.id}
                    entity={item}
                    id={item.id}
                    ariaLabel={SCIENTIFIC_RESEARCH_TEXT.ACTIONS.REORDER}
                    renderEntityComponent={() => component}
                    entities={publications}
                    idSelector={(p) => p.id}
                    onEntitiesReordered={handleReordered}
                    hideDragHandle={isFilteredView}
                />
            );
        },
        [
            selectedLanguage,
            translationLanguages,
            openModalActions,
            handleViewPdf,
            isFilteredView,
            publications,
            handleReordered,
        ],
    );

    return (
        <div className="programs-page-wrapper" data-testid="scientific-research-page-content">
            <div className="programs-page-toolbar-container">
                <AdminPanelToolbar<ScientificSearchItem>
                    getSearchItemKey={(item) => item.id}
                    getSearchItemLabel={(item) => item.title}
                    fetchSearchItems={fetchSearchItems}
                    placeholder={SCIENTIFIC_RESEARCH_TEXT.PLACEHOLDER.SEARCH}
                    onSearchClear={() => setSearchId(undefined)}
                    onSuggestionSelect={(key) => {
                        setStatusFilter(undefined);
                        setSearchId(Number(key));
                    }}
                    statusFilter={statusFilter}
                    onStatusFilterChange={(status) => {
                        setSearchId(undefined);
                        setStatusFilter(status);
                    }}
                    onAddItem={openModalActions.openAddItemModal}
                    AddItemButtonText={SCIENTIFIC_RESEARCH_TEXT.BUTTON.ADD_PUBLICATION}
                    languages={allLanguages}
                    onLanguageChange={onLanguageChange}
                    onTranslationStatusFilterChange={onTranslationStatusFilterChange}
                />
            </div>

            <div className="programs-page-list-container">
                {errorMessage && (
                    <div className="programs-page-error-container" data-testid="scientific-research-error-container">
                        <span>{errorMessage}</span>
                        <button onClick={handleRetry} type="button" className="retry-link">
                            {COMMON_TEXT_ADMIN.BUTTON.TRY_AGAIN}
                        </button>
                    </div>
                )}
                <InfiniteScrollList<ScientificPublication>
                    items={displayItems}
                    renderItem={renderItem}
                    onLoadMore={() => undefined}
                    hasMore={false}
                    isLoading={isLoading}
                    emptyStateMessage={COMMON_TEXT_ADMIN.LIST.NOT_FOUND}
                />
            </div>

            <ScientificResearchPageModals
                modalsStateControl={modalsStateControl}
                translatedLanguages={translationLanguages}
                onAdd={handleSaved}
                onEdit={handleSaved}
                onDelete={handleDeleted}
                onTranslate={handleTranslated}
            />
            <ToastContainer />
        </div>
    );
};
