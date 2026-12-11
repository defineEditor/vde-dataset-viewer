import {
    forwardRef,
    useCallback,
    useContext,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react';
import { DatasetJsonMetadata, ITableRow } from '@interfaces/common';
import AppContext from '@utils/AppContext';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import {
    clearSearchResults,
    setGoTo,
    setSearchOpen,
    setSearchResults,
} from '@redux/slices/ui';
import {
    compileSearchMatcher,
    defaultSearchOptions,
    findMatchesInRows,
    getSearchableColumnIds,
    SearchMatch,
    SearchOptions,
} from '@utils/searchDataset';
import SearchBox from '@components/DatasetView/SearchBox';

const emptyIdCols: string[] = [];

export interface DatasetSearchHandle {
    focus: () => void;
}

const DatasetSearch = forwardRef<DatasetSearchHandle>((_, ref) => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);
    const inputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(
        ref,
        () => ({
            focus: () => {
                inputRef.current?.focus();
                inputRef.current?.select();
            },
        }),
        [],
    );

    const currentFileId = useAppSelector((state) => state.ui.currentFileId);
    const searchOpen = useAppSelector((state) => state.ui.viewer.searchOpen);
    const page = useAppSelector(
        (state) => state.ui.control[currentFileId]?.currentPage ?? 0,
    );
    const pageSize = useAppSelector((state) => state.settings.viewer.pageSize);
    const compactMode = useAppSelector(
        (state) => state.settings.other.compactMode,
    );
    const settings = useAppSelector((state) => state.settings);
    const currentFilter = useAppSelector(
        (state) => state.data.filterData.currentFilter[currentFileId] || null,
    );
    const currentMask = useAppSelector(
        (state) => state.ui.control[currentFileId]?.mask ?? null,
    );
    const idCols = useAppSelector(
        (state) => state.ui.control[currentFileId]?.idCols ?? emptyIdCols,
    );
    const loadedRecords = useAppSelector(
        (state) => state.data.loadedRecords[currentFileId] ?? 0,
    );
    const reloadRequested = useAppSelector((state) => state.ui.reloadRequested);

    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const [searchOptions, setSearchOptions] =
        useState<SearchOptions>(defaultSearchOptions);
    const [currentPageMatches, setCurrentPageMatches] = useState<SearchMatch[]>(
        [],
    );
    const [activeMatchIndex, setActiveMatchIndex] = useState(0);
    const [regexError, setRegexError] = useState<string | null>(null);
    const [isScanningPages, setIsScanningPages] = useState(false);
    const [scanningPage, setScanningPage] = useState<number | null>(null);
    const [hasSearchedAllPages, setHasSearchedAllPages] = useState(false);
    const [totalMatchesCount, setTotalMatchesCount] = useState<number | null>(
        null,
    );

    const scanIdRef = useRef(0);
    const pendingMatchTargetRef = useRef<'first' | 'last' | null>(null);
    const pageMatchCountsRef = useRef<Record<number, number> | null>(null);

    const cancelActiveScan = useCallback(() => {
        scanIdRef.current += 1;
        setIsScanningPages(false);
        setScanningPage(null);
    }, []);

    useEffect(() => {
        if (!searchOpen || !searchQuery) {
            setDebouncedQuery('');
            return undefined;
        }
        const timerId = setTimeout(() => {
            setDebouncedQuery(searchQuery);
        }, 250);
        return () => clearTimeout(timerId);
    }, [searchOpen, searchQuery]);

    useEffect(() => {
        if (!searchOpen) {
            cancelActiveScan();
            setHasSearchedAllPages(false);
            setTotalMatchesCount(null);
            pageMatchCountsRef.current = null;
            pendingMatchTargetRef.current = null;
        }
    }, [cancelActiveScan, searchOpen]);

    useEffect(() => {
        cancelActiveScan();
        setHasSearchedAllPages(false);
        setTotalMatchesCount(null);
        pageMatchCountsRef.current = null;
        pendingMatchTargetRef.current = null;
    }, [cancelActiveScan, currentFileId, currentFilter, currentMask, idCols]);

    useEffect(() => {
        if (reloadRequested) {
            cancelActiveScan();
            setHasSearchedAllPages(false);
            setTotalMatchesCount(null);
            pageMatchCountsRef.current = null;
            pendingMatchTargetRef.current = null;
        }
    }, [cancelActiveScan, reloadRequested]);

    const getOpenedMetadataAndRows = useCallback((): {
        metadata: DatasetJsonMetadata | null;
        rows: ITableRow[];
    } => {
        if (!currentFileId || !apiService) {
            return { metadata: null, rows: [] };
        }
        let metadata: DatasetJsonMetadata | null = null;
        let rows: ITableRow[] = [];
        try {
            metadata = apiService.getOpenedFileMetadata(currentFileId);
        } catch {
            metadata = null;
        }
        try {
            rows = apiService.getOpenedFileData(currentFileId);
        } catch {
            rows = [];
        }
        return { metadata, rows };
    }, [apiService, currentFileId]);

    const { totalPages, searchableColumnIds } = useMemo(() => {
        const { metadata, rows } = getOpenedMetadataAndRows();
        const totalRecords =
            currentFilter !== null
                ? rows.length
                : (metadata?.records ?? rows.length);
        const pages =
            currentFilter !== null
                ? 1
                : Math.max(1, Math.ceil(totalRecords / Math.max(pageSize, 1)));

        const header = metadata?.columns
            ? metadata.columns.map((col) => ({ id: col.name }))
            : rows.length > 0
              ? Object.keys(rows[0]).map((id) => ({ id }))
              : [];

        return {
            totalPages: pages,
            searchableColumnIds: getSearchableColumnIds(
                header,
                currentMask,
                idCols,
            ),
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        getOpenedMetadataAndRows,
        currentFilter,
        pageSize,
        currentMask,
        idCols,
        loadedRecords,
        page,
    ]);

    const navigateToMatch = useCallback(
        (matches: SearchMatch[], index: number, scrollWithGoTo = true) => {
            const match = matches[index];
            setActiveMatchIndex(index);
            dispatch(
                setSearchResults({
                    fileId: currentFileId,
                    matches,
                    activeMatch: match,
                }),
            );
            if (scrollWithGoTo && match) {
                dispatch(
                    setGoTo({
                        fileId: currentFileId,
                        row: match.row,
                        column: match.column,
                        highlight: false,
                    }),
                );
            }
        },
        [currentFileId, dispatch],
    );

    // Search current loaded page when query, options, or loaded data change
    useEffect(() => {
        if (!currentFileId || reloadRequested) {
            return;
        }

        if (!searchOpen || !debouncedQuery) {
            setCurrentPageMatches([]);
            setActiveMatchIndex(0);
            setRegexError(null);
            pendingMatchTargetRef.current = null;
            dispatch(clearSearchResults({ fileId: currentFileId }));
            return;
        }

        const { matcher, error } = compileSearchMatcher(
            debouncedQuery,
            searchOptions,
        );
        if (error || !matcher) {
            setCurrentPageMatches([]);
            setActiveMatchIndex(0);
            setRegexError(error);
            pendingMatchTargetRef.current = null;
            dispatch(clearSearchResults({ fileId: currentFileId }));
            return;
        }

        const { rows } = getOpenedMetadataAndRows();
        const matches = findMatchesInRows(rows, searchableColumnIds, matcher);
        setRegexError(null);
        setCurrentPageMatches(matches);

        if (matches.length > 0) {
            const wasCrossPageJump = pendingMatchTargetRef.current !== null;
            const nextIndex =
                pendingMatchTargetRef.current === 'last'
                    ? matches.length - 1
                    : 0;
            pendingMatchTargetRef.current = null;
            navigateToMatch(matches, nextIndex, !wasCrossPageJump);
            return;
        }

        pendingMatchTargetRef.current = null;
        setActiveMatchIndex(0);
        dispatch(clearSearchResults({ fileId: currentFileId }));
    }, [
        currentFileId,
        searchOpen,
        debouncedQuery,
        searchOptions,
        page,
        loadedRecords,
        reloadRequested,
        currentFilter,
        searchableColumnIds,
        getOpenedMetadataAndRows,
        navigateToMatch,
        dispatch,
    ]);

    const scanAcrossPages = useCallback(
        async (
            direction: 'forward' | 'backward',
            targetOnFound: 'first' | 'last',
            options: { scanAll?: boolean; navigateOnFound?: boolean } = {},
        ): Promise<'found' | 'not_found' | 'cancelled'> => {
            const { scanAll = false, navigateOnFound = true } = options;
            if (
                !apiService ||
                !currentFileId ||
                currentFilter !== null ||
                totalPages <= 1
            ) {
                return 'not_found';
            }

            const { matcher, error } = compileSearchMatcher(
                debouncedQuery,
                searchOptions,
            );
            if (!matcher || error || searchableColumnIds.length === 0) {
                return 'not_found';
            }

            const myScanId = scanIdRef.current + 1;
            scanIdRef.current = myScanId;
            setIsScanningPages(true);

            const counts: Record<number, number> = {
                [page]: currentPageMatches.length,
            };
            let total = currentPageMatches.length;
            let foundMatch: SearchMatch | null = null;

            const step = direction === 'forward' ? 1 : -1;
            for (let offset = 1; offset < totalPages; offset += 1) {
                const candidatePage =
                    (page + step * offset + totalPages) % totalPages;
                if (
                    !scanAll &&
                    pageMatchCountsRef.current?.[candidatePage] === 0
                ) {
                    // Skip pages already known to have 0 matches
                    // eslint-disable-next-line no-continue
                    continue;
                }
                setScanningPage(candidatePage);

                try {
                    // eslint-disable-next-line no-await-in-loop
                    const pageRows = await apiService.getObservations(
                        currentFileId,
                        candidatePage * pageSize,
                        pageSize,
                        settings,
                        undefined,
                        undefined,
                        undefined,
                        false,
                        true,
                    );

                    if (scanIdRef.current !== myScanId) {
                        return 'cancelled';
                    }

                    const pageMatches = findMatchesInRows(
                        pageRows,
                        searchableColumnIds,
                        matcher,
                    );
                    counts[candidatePage] = pageMatches.length;
                    total += pageMatches.length;

                    if (pageMatches.length > 0 && foundMatch === null) {
                        foundMatch =
                            targetOnFound === 'last'
                                ? pageMatches[pageMatches.length - 1]
                                : pageMatches[0];
                        if (!scanAll) {
                            break;
                        }
                    }
                } catch {
                    if (scanIdRef.current !== myScanId) {
                        return 'cancelled';
                    }
                    counts[candidatePage] = 0;
                }
            }

            if (scanIdRef.current !== myScanId) {
                return 'cancelled';
            }

            setIsScanningPages(false);
            setScanningPage(null);

            if (scanAll) {
                pageMatchCountsRef.current = counts;
                setTotalMatchesCount(total);
                setHasSearchedAllPages(true);
            }

            if (foundMatch !== null) {
                if (navigateOnFound) {
                    pendingMatchTargetRef.current = targetOnFound;
                    dispatch(
                        setGoTo({
                            fileId: currentFileId,
                            row: foundMatch.row,
                            column: foundMatch.column,
                            highlight: false,
                        }),
                    );
                }
                return 'found';
            }

            return 'not_found';
        },
        [
            apiService,
            currentFileId,
            currentFilter,
            totalPages,
            debouncedQuery,
            searchOptions,
            searchableColumnIds,
            page,
            currentPageMatches.length,
            pageSize,
            settings,
            dispatch,
        ],
    );

    const handleQueryChange = useCallback(
        (nextQuery: string) => {
            cancelActiveScan();
            setHasSearchedAllPages(false);
            setTotalMatchesCount(null);
            pageMatchCountsRef.current = null;
            setSearchQuery(nextQuery);
        },
        [cancelActiveScan],
    );

    const handleToggleOption = useCallback(
        (option: keyof SearchOptions) => {
            cancelActiveScan();
            setHasSearchedAllPages(false);
            setTotalMatchesCount(null);
            pageMatchCountsRef.current = null;
            setSearchOptions((prev) => {
                const nextValue = !prev[option];
                const next = {
                    ...prev,
                    [option]: nextValue,
                };
                if (option === 'wholeWord' && nextValue) {
                    next.wholeCell = false;
                } else if (option === 'wholeCell' && nextValue) {
                    next.wholeWord = false;
                }
                return next;
            });
        },
        [cancelActiveScan],
    );

    const handleClose = useCallback(() => {
        cancelActiveScan();
        if (currentFileId) {
            dispatch(clearSearchResults({ fileId: currentFileId }));
        }
        dispatch(setSearchOpen(false));
    }, [cancelActiveScan, currentFileId, dispatch]);

    const canSearchOtherPages =
        Boolean(debouncedQuery) &&
        searchQuery === debouncedQuery &&
        totalPages > 1 &&
        currentFilter === null &&
        !hasSearchedAllPages &&
        !isScanningPages &&
        !regexError;

    const handleSearchOtherPages = useCallback(async () => {
        if (!canSearchOtherPages) {
            return;
        }
        await scanAcrossPages('forward', 'first', {
            scanAll: true,
            navigateOnFound: currentPageMatches.length === 0,
        });
    }, [canSearchOtherPages, currentPageMatches.length, scanAcrossPages]);

    const handleNext = useCallback(async () => {
        if (currentPageMatches.length === 0) {
            return;
        }
        if (activeMatchIndex < currentPageMatches.length - 1) {
            navigateToMatch(currentPageMatches, activeMatchIndex + 1);
            return;
        }
        if (totalPages > 1 && currentFilter === null) {
            const result = await scanAcrossPages('forward', 'first');
            if (result === 'not_found') {
                navigateToMatch(currentPageMatches, 0);
            }
            return;
        }
        navigateToMatch(currentPageMatches, 0);
    }, [
        currentPageMatches,
        activeMatchIndex,
        totalPages,
        currentFilter,
        navigateToMatch,
        scanAcrossPages,
    ]);

    const handlePrevious = useCallback(async () => {
        if (currentPageMatches.length === 0) {
            return;
        }
        if (activeMatchIndex > 0) {
            navigateToMatch(currentPageMatches, activeMatchIndex - 1);
            return;
        }
        if (totalPages > 1 && currentFilter === null) {
            const result = await scanAcrossPages('backward', 'last');
            if (result === 'not_found') {
                navigateToMatch(
                    currentPageMatches,
                    currentPageMatches.length - 1,
                );
            }
            return;
        }
        navigateToMatch(currentPageMatches, currentPageMatches.length - 1);
    }, [
        currentPageMatches,
        activeMatchIndex,
        totalPages,
        currentFilter,
        navigateToMatch,
        scanAcrossPages,
    ]);

    return (
        <SearchBox
            inputRef={inputRef}
            open={searchOpen}
            query={searchQuery}
            options={searchOptions}
            activeMatchIndex={activeMatchIndex}
            matchCount={currentPageMatches.length}
            totalMatchesCount={totalMatchesCount}
            currentPage={page}
            totalPages={totalPages}
            isScanningPages={isScanningPages}
            scanningPage={scanningPage}
            canSearchOtherPages={canSearchOtherPages}
            compactMode={compactMode}
            regexError={regexError}
            onQueryChange={handleQueryChange}
            onToggleOption={handleToggleOption}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSearchOtherPages={handleSearchOtherPages}
            onClose={handleClose}
        />
    );
});

DatasetSearch.displayName = 'DatasetSearch';

export default DatasetSearch;
