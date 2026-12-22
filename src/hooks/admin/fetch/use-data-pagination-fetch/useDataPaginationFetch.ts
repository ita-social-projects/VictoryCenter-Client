import { useState, useCallback, useRef, useEffect, Dispatch, SetStateAction } from 'react';
import { RequestOptions } from '@/types/common/api';
import { PaginationResult } from '@/types/admin/common';
import axios from 'axios';

export interface PaginationRequestParams {
    offset?: number;
    limit?: number;
    requestOptions?: RequestOptions;
}

export interface UseDataPaginationFetchResult<TResult> {
    data: TResult[];
    isLoading: boolean;
    hasMore: boolean;
    error: any | null;
    fetchMore: () => void;
    fetchFromStart: () => void;
    setData: Dispatch<SetStateAction<TResult[]>>;
    resetList: () => void;
}

export interface useDataPaginationFetchProps<TResult> {
    initialData: TResult[];
    fetchHandler: (paginationParams: PaginationRequestParams) => Promise<PaginationResult<TResult>>;
    autoFetchDependencies?: any[];
    autoFetchDisabled?: boolean;
    /** Optional function to extract unique ID from items to prevent duplicates during pagination fetch*/
    getUniqueId?: (item: TResult) => string | number;
    pageSize?: number;
    /** Optional limit for each fetchMore call. Defaults to pageSize */
    loadMoreLimit?: number;
}

export const useDataPaginationFetch = <TResult>({
    initialData = [],
    fetchHandler,
    /** Optional function to extract unique ID from items to prevent duplicates during pagination fetch*/
    getUniqueId,
    autoFetchDependencies = [],
    autoFetchDisabled = false,
    pageSize = 10,
    loadMoreLimit = pageSize,
}: useDataPaginationFetchProps<TResult>): UseDataPaginationFetchResult<TResult> => {
    const [data, setData] = useState<TResult[]>(initialData);
    const [hasMore, setHasMore] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<any | null>(null);
    const nextOffsetRef = useRef(0);
    const abortControllerRef = useRef<AbortController | null>(null);

    const resetList = useCallback(() => {
        setData([]);
        setHasMore(true);
        setError(null);
        nextOffsetRef.current = 0;
    }, []);

    const fetchData = useCallback(
        async (isReset: boolean) => {
            abortControllerRef.current?.abort();
            const newAbortController = new AbortController();
            abortControllerRef.current = newAbortController;

            setIsLoading(true);
            setError(null);
            if (isReset) {
                setData([]);
                nextOffsetRef.current = 0;
            }

            try {
                const offset = isReset ? 0 : nextOffsetRef.current;
                const limit = isReset ? pageSize : loadMoreLimit;
                const paginationParams: PaginationRequestParams = {
                    offset,
                    limit,
                    requestOptions: { cancellationSignal: newAbortController.signal },
                };

                const result = await fetchHandler(paginationParams);

                // Check abort status before updating state
                if (newAbortController.signal.aborted) return;

                const nextOffset = offset + limit;
                const newHasMore = nextOffset < result.totalItemsCount;

                setData((prev) => {
                    if (isReset) {
                        return result.items;
                    }

                    if (getUniqueId) {
                        const existingIds = new Set(prev.map((item) => getUniqueId(item)));
                        const uniqueItems = result.items.filter((item) => !existingIds.has(getUniqueId(item)));
                        return [...prev, ...uniqueItems];
                    }

                    return [...prev, ...result.items];
                });

                setHasMore(newHasMore);
                nextOffsetRef.current = nextOffset;
            } catch (error: any) {
                if (axios.isCancel?.(error) || error.name === 'CanceledError' || error.name === 'AbortError') {
                    return;
                }
                // Check abort status before setting error
                if (!newAbortController.signal.aborted) {
                    setError(error);
                }
            } finally {
                if (!newAbortController.signal.aborted) {
                    setIsLoading(false);
                }
            }
        },
        [getUniqueId, pageSize, loadMoreLimit, fetchHandler],
    );

    const fetchMore = useCallback(() => {
        if (isLoading || !hasMore) {
            return;
        }
        fetchData(false);
    }, [isLoading, hasMore, fetchData]);

    const fetchFromStart = useCallback(() => {
        fetchData(true);
    }, [fetchData]);

    useEffect(() => {
        if (autoFetchDisabled) {
            return;
        }

        fetchFromStart();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoFetchDisabled, fetchFromStart, pageSize, ...autoFetchDependencies]);

    // Cleanup on unmount
    useEffect(() => {
        return () => abortControllerRef.current?.abort();
    }, []);

    return {
        data,
        isLoading,
        hasMore,
        error,
        fetchMore,
        fetchFromStart,
        resetList,
        setData,
    };
};
