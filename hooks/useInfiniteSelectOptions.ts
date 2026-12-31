"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import type { SelectOption } from "@/shared_components/Commons/Select/SelectTypes";
import { useDebounce } from "./useDebounce";

export interface InfinitePageResponse<T> {
    data: T[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

interface UseInfiniteSelectOptionsParams<T> {
    queryKey: readonly unknown[];
    fetchPage: (params: {
        search: string;
        page: number;
        limit: number;
    }) => Promise<InfinitePageResponse<T>>;
    mapOption: (item: T) => SelectOption;
    limit?: number;
    debounceMs?: number;
    enabled?: boolean;
    /** Currently selected option metadata so its label persists across remote searches/pages */
    pinnedOption?: SelectOption | null;
}

/**
 * Drives a remote-searchable, infinitely scrolling `<Select />` backed by a
 * paginated backend API.
 *
 * - Debounces search input before hitting the API.
 * - Deduplicates options across pages by `value`.
 * - Auto-calculates `hasMore` from `pagination.page < pagination.totalPages`.
 * - Keeps `pinnedOption` visible on the trigger if the selected record is not
 *   in the currently loaded page.
 */
export function useInfiniteSelectOptions<T>({
    queryKey,
    fetchPage,
    mapOption,
    limit = 20,
    debounceMs = 300,
    enabled = true,
    pinnedOption = null
}: UseInfiniteSelectOptionsParams<T>) {
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), debounceMs);

    const query = useInfiniteQuery({
        queryKey: [...queryKey, { search: debouncedSearch, limit }],
        initialPageParam: 1,
        queryFn: ({ pageParam }) =>
            fetchPage({
                search: debouncedSearch,
                page: Number(pageParam) || 1,
                limit
            }),
        getNextPageParam: (lastPage) => {
            const p = lastPage?.pagination;
            if (!p) return undefined;
            return p.page < p.totalPages ? p.page + 1 : undefined;
        },
        enabled,
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const options = useMemo<SelectOption[]>(() => {
        const seen = new Set<string>();
        const result: SelectOption[] = [];

        const pages = query.data?.pages ?? [];
        for (const page of pages) {
            for (const item of page.data ?? []) {
                const opt = mapOption(item);
                const key = opt.value === undefined || opt.value === null ? "" : String(opt.value);
                if (!seen.has(key)) {
                    seen.add(key);
                    result.push({ ...opt, value: key });
                }
            }
        }

        return result;
    }, [query.data?.pages, mapOption]);

    const onLoadMore = useCallback(() => {
        if (query.hasNextPage && !query.isFetchingNextPage) {
            query.fetchNextPage();
        }
    }, [query]);

    const onSearchChange = useCallback((value: string) => {
        setSearchQuery(value);
    }, []);

    return {
        options,
        searchQuery,
        onSearchChange,
        hasMore: Boolean(query.hasNextPage),
        isLoadingMore: query.isFetchingNextPage,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        onLoadMore,
        selectedOption: pinnedOption,
        totalCount: query.data?.pages?.[0]?.pagination?.total ?? 0
    };
}
