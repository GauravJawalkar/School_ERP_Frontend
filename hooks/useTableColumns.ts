"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";

export interface TableColumnOption<T extends string = string> {
    id: T;
    label: string;
    isAlwaysVisible?: boolean;
    defaultVisible?: boolean;
    icon?: React.ReactNode;
    group?: string;
}

export type TableColumnDef<T extends string = string> = TableColumnOption<T>;

export interface UseTableColumnsOptions<T extends string = string> {
    tableId?: string; // If provided, persists user preferences in localStorage
    columns: TableColumnOption<T>[];
}

function buildDefaultColumns<T extends string>(columns: TableColumnOption<T>[]): Set<T> {
    const defaultSet = new Set<T>();
    columns.forEach((col) => {
        if (col.defaultVisible !== false || col.isAlwaysVisible) {
            defaultSet.add(col.id);
        }
    });
    return defaultSet;
}

export function useTableColumns<T extends string = string>({
    tableId,
    columns
}: UseTableColumnsOptions<T>) {
    // Keep latest columns in a ref so effects don't re-fire on inline array identity changes
    const columnsRef = useRef(columns);
    columnsRef.current = columns;

    // Stable signature representing the set of available column IDs
    const columnsSignature = useMemo(() => columns.map((c) => c.id).join("|"), [columns]);

    // Initialize deterministically from defaults so SSR and initial client render always match
    const [visibleColumns, setVisibleColumns] = useState<Set<T>>(() =>
        buildDefaultColumns(columns)
    );
    const hydratedKeyRef = useRef<string | null>(null);

    // Hydrate saved preferences from localStorage once per tableId + column set
    useEffect(() => {
        const currentCols = columnsRef.current;
        const storageKey = tableId ? `erp_table_cols_${tableId}` : null;
        const hydrationToken = `${storageKey ?? "no-persist"}::${columnsSignature}`;

        if (hydratedKeyRef.current === hydrationToken) return;
        hydratedKeyRef.current = hydrationToken;

        const validIds = new Set<T>(currentCols.map((c) => c.id));
        const defaults = buildDefaultColumns(currentCols);

        if (typeof window !== "undefined" && storageKey) {
            try {
                const saved = localStorage.getItem(storageKey);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed)) {
                        const next = new Set<T>();
                        parsed.forEach((id) => {
                            if (validIds.has(id as T)) {
                                next.add(id as T);
                            }
                        });
                        // Ensure always-visible mandatory columns are strictly preserved
                        currentCols.forEach((col) => {
                            if (col.isAlwaysVisible) {
                                next.add(col.id);
                            }
                        });
                        if (next.size > 0) {
                            setVisibleColumns(next);
                            return;
                        }
                    }
                }
            } catch (e) {
                console.error("Failed to parse saved columns from localStorage:", e);
            }
        }

        setVisibleColumns(defaults);
    }, [tableId, columnsSignature]);

    // Persist user changes to localStorage only after hydration for this tableId
    useEffect(() => {
        if (!tableId || typeof window === "undefined") return;
        const storageKey = `erp_table_cols_${tableId}`;
        const expectedToken = `${storageKey}::${columnsSignature}`;
        if (hydratedKeyRef.current !== expectedToken) return;

        try {
            localStorage.setItem(
                storageKey,
                JSON.stringify(Array.from(visibleColumns))
            );
        } catch (e) {
            console.error("Failed to save columns to localStorage:", e);
        }
    }, [tableId, columnsSignature, visibleColumns]);

    const isVisible = useCallback(
        (columnId: T): boolean => {
            const colDef = columns.find((c) => c.id === columnId);
            if (colDef?.isAlwaysVisible) return true;
            return visibleColumns.has(columnId);
        },
        [columns, visibleColumns]
    );

    const toggleColumn = useCallback(
        (columnId: T) => {
            const colDef = columns.find((c) => c.id === columnId);
            if (colDef?.isAlwaysVisible) return; // Locked columns cannot be unchecked

            setVisibleColumns((prev) => {
                const next = new Set(prev);
                if (next.has(columnId)) {
                    next.delete(columnId);
                } else {
                    next.add(columnId);
                }
                return next;
            });
        },
        [columns]
    );

    const showAll = useCallback(() => {
        const allSet = new Set<T>(columns.map((c) => c.id));
        setVisibleColumns(allSet);
    }, [columns]);

    const hideAll = useCallback(() => {
        const minimalSet = new Set<T>();
        columns.forEach((c) => {
            if (c.isAlwaysVisible) {
                minimalSet.add(c.id);
            }
        });
        setVisibleColumns(minimalSet);
    }, [columns]);

    const resetToDefault = useCallback(() => {
        const defaultSet = new Set<T>();
        columns.forEach((col) => {
            if (col.defaultVisible !== false || col.isAlwaysVisible) {
                defaultSet.add(col.id);
            }
        });
        setVisibleColumns(defaultSet);
    }, [columns]);

    const visibleCount = useMemo(() => {
        return columns.filter((c) => isVisible(c.id)).length;
    }, [columns, isVisible]);

    const totalCount = columns.length;

    return {
        columns,
        visibleColumns,
        isVisible,
        toggleColumn,
        showAll,
        hideAll,
        resetToDefault,
        visibleCount,
        totalCount
    };
}
