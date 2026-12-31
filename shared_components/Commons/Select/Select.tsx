"use client";

import React, {
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";
import type { SelectOption, SelectProps, SelectSize } from "./SelectTypes";

const AUTO_SEARCH_THRESHOLD = 8;

const SIZE_STYLES: Record<SelectSize, string> = {
    xs: "h-7 px-2 text-[11px] rounded-md gap-1",
    sm: "h-9 px-3 text-xs rounded-lg gap-2",
    md: "h-10 px-3 text-xs rounded-lg gap-2"
};

const ICON_SIZES: Record<SelectSize, number> = {
    xs: 12,
    sm: 14,
    md: 14
};

const OPTION_PADDING: Record<SelectSize, string> = {
    xs: "px-2 py-1 text-[11px]",
    sm: "px-2.5 py-1.5 text-xs",
    md: "px-2.5 py-2 text-xs"
};

export function Select({
    value,
    onChange,
    options,
    placeholder = "Select option...",
    searchPlaceholder = "Search...",
    searchable,
    clearable = false,
    disabled = false,
    isLoading = false,
    required = false,
    error,
    size = "sm",
    align = "left",
    name,
    id,
    ariaLabel,
    className = "",
    triggerClassName = "",
    menuClassName = "",
    emptyText = "No options found",
    onBlur,
    allowEmptyOption = false,
    emptyOptionLabel,
    onSearchChange,
    searchValue,
    isSearching = false,
    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
    selectedOption: selectedOptionOverride = null
}: SelectProps) {
    const reactId = useId();
    const controlId = id || `select-${reactId}`;
    const listboxId = `${controlId}-listbox`;

    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [internalQuery, setInternalQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);
    const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});

    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const sentinelRef = useRef<HTMLDivElement>(null);

    const isRemoteSearch = typeof onSearchChange === "function";
    const query = isRemoteSearch ? (searchValue ?? internalQuery) : internalQuery;

    const updateQuery = useCallback(
        (next: string) => {
            setInternalQuery(next);
            if (isRemoteSearch) onSearchChange(next);
        },
        [isRemoteSearch, onSearchChange]
    );

    useEffect(() => {
        setMounted(true);
    }, []);

    const stringValue = value === null || value === undefined ? "" : String(value);
    const hasError = Boolean(error);

    const normalizedOptions = useMemo<ReadonlyArray<SelectOption>>(() => {
        const mapped: SelectOption[] = options.map((opt) => ({
            ...opt,
            value: opt.value === undefined || opt.value === null ? "" : String(opt.value)
        }));
        if (allowEmptyOption) {
            return [
                {
                    value: "",
                    label: emptyOptionLabel || placeholder
                },
                ...mapped
            ];
        }
        return mapped;
    }, [options, allowEmptyOption, emptyOptionLabel, placeholder]);

    const showSearch =
        isRemoteSearch ||
        (searchable !== undefined ? searchable : options.length >= AUTO_SEARCH_THRESHOLD);

    const selectedOption = useMemo(() => {
        const matched = normalizedOptions.find((o) => o.value === stringValue);
        if (matched) return matched;
        if (
            selectedOptionOverride &&
            String(selectedOptionOverride.value ?? "") === stringValue
        ) {
            return selectedOptionOverride;
        }
        return null;
    }, [normalizedOptions, stringValue, selectedOptionOverride]);

    const filteredOptions = useMemo(() => {
        // Remote search mode relies on the backend API for global filtering
        if (isRemoteSearch) return normalizedOptions;
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) return normalizedOptions;
        return normalizedOptions.filter((opt) => {
            const haystack = `${opt.label} ${opt.description || ""} ${opt.group || ""} ${opt.searchText || ""}`.toLowerCase();
            return haystack.includes(trimmed);
        });
    }, [normalizedOptions, query, isRemoteSearch]);

    // Group options while keeping flat index mapping for keyboard nav
    const groupedEntries = useMemo(() => {
        const hasGroups = filteredOptions.some((o) => Boolean(o.group));
        if (!hasGroups) {
            return [{ group: null as string | null, items: filteredOptions.map((opt, idx) => ({ opt, idx })) }];
        }
        const map = new Map<string | null, Array<{ opt: SelectOption; idx: number }>>();
        filteredOptions.forEach((opt, idx) => {
            const key = opt.group || null;
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push({ opt, idx });
        });
        return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
    }, [filteredOptions]);

    const updatePosition = useCallback(() => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const estimatedHeight = showSearch ? 300 : 250;
        const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
        const minW = size === "xs" ? Math.max(rect.width, 72) : Math.max(rect.width, 168);

        const maxAvailableHeight = Math.max(140, Math.min(280, (openUp ? spaceAbove : spaceBelow) - 16));

        setMenuStyle({
            position: "fixed",
            top: openUp ? undefined : rect.bottom + 6,
            bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
            left: align === "right" ? undefined : rect.left,
            right: align === "right" ? window.innerWidth - rect.right : undefined,
            minWidth: minW,
            maxWidth: "min(92vw, 380px)",
            maxHeight: maxAvailableHeight,
            zIndex: 10050
        });
    }, [align, showSearch, size]);

    const closeMenu = useCallback(
        (restoreFocus = false) => {
            setOpen(false);
            updateQuery("");
            setActiveIndex(-1);
            if (restoreFocus) triggerRef.current?.focus();
            onBlur?.();
        },
        [onBlur, updateQuery]
    );

    const openMenu = useCallback(() => {
        if (disabled || isLoading) return;
        updatePosition();
        setOpen(true);
        const currentIdx = normalizedOptions.findIndex((o) => o.value === stringValue && !o.disabled);
        setActiveIndex(currentIdx >= 0 ? currentIdx : 0);
    }, [disabled, isLoading, normalizedOptions, stringValue, updatePosition]);

    const handleSelect = useCallback(
        (opt: SelectOption) => {
            if (opt.disabled) return;
            onChange(opt.value === undefined ? "" : String(opt.value));
            closeMenu(true);
        },
        [onChange, closeMenu]
    );

    const handleClear = useCallback(
        (e: React.MouseEvent) => {
            e.stopPropagation();
            if (disabled) return;
            onChange("");
            triggerRef.current?.focus();
        },
        [disabled, onChange]
    );

    useLayoutEffect(() => {
        if (!open) return;
        updatePosition();
    }, [open, updatePosition, filteredOptions.length]);

    useEffect(() => {
        if (!open) return;
        if (showSearch) {
            const frame = requestAnimationFrame(() => searchInputRef.current?.focus());
            return () => cancelAnimationFrame(frame);
        }
    }, [open, showSearch]);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (e: MouseEvent | TouchEvent) => {
            const target = e.target as Node;
            if (!target?.isConnected) return;
            if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
                return;
            }
            closeMenu(false);
        };

        const handleScroll = (e: Event) => {
            // Keep open while scrolling inside the dropdown list itself
            const target = e.target as Node | null;
            if (target && menuRef.current?.contains(target)) return;
            updatePosition();
        };

        const handleResize = () => updatePosition();

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("touchstart", handlePointerDown);
        window.addEventListener("scroll", handleScroll, true);
        window.addEventListener("resize", handleResize);
        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("touchstart", handlePointerDown);
            window.removeEventListener("scroll", handleScroll, true);
            window.removeEventListener("resize", handleResize);
        };
    }, [open, closeMenu, updatePosition]);

    // Scroll active item into view on keyboard navigation
    useEffect(() => {
        if (!open || activeIndex < 0 || !listRef.current) return;
        const el = listRef.current.querySelector<HTMLElement>(`[data-opt-idx="${activeIndex}"]`);
        el?.scrollIntoView({ block: "nearest" });
    }, [open, activeIndex]);

    // Auto-fetch next page when scrolling to the bottom of the dropdown list
    useEffect(() => {
        if (!open || !hasMore || !onLoadMore || isLoadingMore) return;
        const root = listRef.current;
        const target = sentinelRef.current;
        if (!root || !target || typeof IntersectionObserver === "undefined") return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    onLoadMore();
                }
            },
            { root, rootMargin: "48px", threshold: 0.1 }
        );
        observer.observe(target);
        return () => observer.disconnect();
    }, [open, hasMore, onLoadMore, isLoadingMore, filteredOptions.length]);

    const handleListScroll = useCallback(
        (e: React.UIEvent<HTMLDivElement>) => {
            if (!hasMore || !onLoadMore || isLoadingMore) return;
            const el = e.currentTarget;
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 48) {
                onLoadMore();
            }
        },
        [hasMore, onLoadMore, isLoadingMore]
    );

    const moveActive = (delta: 1 | -1) => {
        if (filteredOptions.length === 0) return;
        let next = activeIndex;
        for (let i = 0; i < filteredOptions.length; i++) {
            next = (next + delta + filteredOptions.length) % filteredOptions.length;
            if (!filteredOptions[next]?.disabled) {
                setActiveIndex(next);
                return;
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (disabled) return;
        if (e.key === "Escape") {
            if (open) {
                // Critical: prevent Escape from closing enclosing SlideOverDrawer
                e.preventDefault();
                e.stopPropagation();
                closeMenu(true);
            }
            return;
        }
        if (!open) {
            if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openMenu();
            }
            return;
        }
        if (e.key === "ArrowDown") {
            e.preventDefault();
            moveActive(1);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            moveActive(-1);
        } else if (e.key === "Home") {
            e.preventDefault();
            setActiveIndex(filteredOptions.findIndex((o) => !o.disabled));
        } else if (e.key === "End") {
            e.preventDefault();
            for (let i = filteredOptions.length - 1; i >= 0; i--) {
                if (!filteredOptions[i]?.disabled) {
                    setActiveIndex(i);
                    break;
                }
            }
        } else if (e.key === "Enter") {
            e.preventDefault();
            const opt = filteredOptions[activeIndex];
            if (opt && !opt.disabled) handleSelect(opt);
        } else if (e.key === "Tab") {
            closeMenu(false);
        }
    };

    const displayText = selectedOption?.label || placeholder;
    const isPlaceholder = !selectedOption || (allowEmptyOption && selectedOption.value === "");

    return (
        <div className={`relative inline-block ${className}`}>
            {name && <input type="hidden" name={name} value={stringValue} required={required} />}
            <button
                ref={triggerRef}
                id={controlId}
                type="button"
                role="combobox"
                aria-label={ariaLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listboxId : undefined}
                aria-invalid={hasError || undefined}
                disabled={disabled}
                onClick={() => (open ? closeMenu(false) : openMenu())}
                onKeyDown={handleKeyDown}
                className={`w-full flex items-center justify-between text-left border bg-white outline-none transition-all duration-150 select-none ${
                    SIZE_STYLES[size]
                } ${
                    disabled
                        ? "bg-neutral-50 text-black/40 border-light-border cursor-not-allowed"
                        : hasError
                          ? "border-rose-400 text-black ring-2 ring-rose-500/15 cursor-pointer"
                          : open
                            ? "border-black/60 text-black ring-2 ring-neutral-400/30 cursor-pointer"
                            : "border-input-border text-black/85 hover:border-neutral-400 cursor-pointer"
                } ${triggerClassName}`}
            >
                <span className="flex items-center gap-2 min-w-0 flex-1 truncate">
                    {selectedOption?.icon && (
                        <span className="shrink-0 text-black/60">{selectedOption.icon}</span>
                    )}
                    <span
                        className={`truncate tabular-nums ${
                            isPlaceholder ? "text-black/45 font-normal" : "text-black font-medium"
                        }`}
                    >
                        {displayText}
                    </span>
                </span>

                <span className="flex items-center gap-1 shrink-0">
                    {clearable && stringValue !== "" && !disabled && !required && (
                        <span
                            role="button"
                            tabIndex={-1}
                            aria-label="Clear selection"
                            onClick={handleClear}
                            className="p-0.5 rounded hover:bg-neutral-100 text-black/40 hover:text-black transition cursor-pointer"
                        >
                            <X size={ICON_SIZES[size] - 1} />
                        </span>
                    )}
                    {isLoading ? (
                        <Loader2 size={ICON_SIZES[size]} className="animate-spin text-black/40" />
                    ) : (
                        <ChevronDown
                            size={ICON_SIZES[size]}
                            className={`text-black/45 transition-transform duration-150 ${
                                open ? "rotate-180 text-black" : ""
                            }`}
                        />
                    )}
                </span>
            </button>

            {open &&
                mounted &&
                createPortal(
                    <div
                        ref={menuRef}
                        style={menuStyle}
                        onKeyDown={handleKeyDown}
                        className={`bg-white rounded-xl border border-light-border shadow-[0_12px_32px_rgba(0,0,0,0.10)] flex flex-col overflow-hidden ${menuClassName}`}
                    >
                        {showSearch && (
                            <div className="p-2 border-b border-light-border shrink-0 bg-white">
                                <div className="relative">
                                    <Search
                                        size={13}
                                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-black/40 pointer-events-none"
                                    />
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        value={query}
                                        onChange={(e) => {
                                            updateQuery(e.target.value);
                                            setActiveIndex(0);
                                        }}
                                        placeholder={searchPlaceholder}
                                        className="w-full h-8 pl-8 pr-7 rounded-md border border-light-border bg-neutral-50/70 text-xs text-black placeholder:text-black/40 outline-none focus:bg-white focus:border-black/40"
                                    />
                                    {isSearching ? (
                                        <Loader2
                                            size={12}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black/45 animate-spin pointer-events-none"
                                        />
                                    ) : query ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                updateQuery("");
                                                searchInputRef.current?.focus();
                                            }}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-black/40 hover:text-black cursor-pointer"
                                        >
                                            <X size={12} />
                                        </button>
                                    ) : null}
                                </div>
                            </div>
                        )}

                        <div
                            ref={listRef}
                            id={listboxId}
                            role="listbox"
                            onScroll={handleListScroll}
                            className="p-1.5 overflow-y-auto slim-scrollbar flex-1"
                        >
                            {filteredOptions.length === 0 ? (
                                <div className="py-6 px-3 text-center text-xs text-black/45">
                                    {isSearching ? "Searching..." : emptyText}
                                </div>
                            ) : (
                                groupedEntries.map(({ group, items }) => (
                                    <div key={group || "__default__"} className="mb-1 last:mb-0">
                                        {group && (
                                            <div className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-black/40">
                                                {group}
                                            </div>
                                        )}
                                        {items.map(({ opt, idx }) => {
                                            const isSelected = opt.value === stringValue;
                                            const isActive = idx === activeIndex;
                                            return (
                                                <button
                                                    key={`${opt.value}-${idx}`}
                                                    type="button"
                                                    role="option"
                                                    data-opt-idx={idx}
                                                    aria-selected={isSelected}
                                                    disabled={opt.disabled}
                                                    onMouseEnter={() =>
                                                        !opt.disabled && setActiveIndex(idx)
                                                    }
                                                    onClick={() => handleSelect(opt)}
                                                    className={`w-full flex items-center justify-between gap-2 rounded-lg text-left transition-colors ${
                                                        OPTION_PADDING[size]
                                                    } ${
                                                        opt.disabled
                                                            ? "text-black/30 cursor-not-allowed"
                                                            : isSelected
                                                              ? "bg-neutral-100/90 text-black font-semibold cursor-pointer"
                                                              : isActive
                                                                ? "bg-neutral-100 text-black cursor-pointer"
                                                                : "text-black/80 hover:bg-neutral-50 cursor-pointer"
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2 min-w-0 flex-1">
                                                        {opt.icon && (
                                                            <span className="shrink-0 text-black/55">
                                                                {opt.icon}
                                                            </span>
                                                        )}
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block truncate tabular-nums">
                                                                {opt.label}
                                                            </span>
                                                            {opt.description && (
                                                                <span className="block text-[11px] font-normal text-black/45 truncate">
                                                                    {opt.description}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </span>
                                                    <span className="flex items-center gap-1.5 shrink-0">
                                                        {opt.badge && (
                                                            <span className="px-1.5 py-0.5 rounded bg-neutral-100 border border-light-border text-[10px] font-medium text-black/60 tabular-nums">
                                                                {opt.badge}
                                                            </span>
                                                        )}
                                                        {isSelected && (
                                                            <Check
                                                                size={size === "xs" ? 12 : 14}
                                                                className="text-black shrink-0"
                                                            />
                                                        )}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ))
                            )}

                            {/* Infinite-scroll sentinel / loading footer */}
                            {hasMore && (
                                <div
                                    ref={sentinelRef}
                                    className="py-2 px-2 text-center text-[11px] text-black/45 flex items-center justify-center gap-1.5"
                                >
                                    {isLoadingMore ? (
                                        <>
                                            <Loader2 size={12} className="animate-spin text-black/45" />
                                            <span>Loading more...</span>
                                        </>
                                    ) : (
                                        <span>Scroll for more</span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
