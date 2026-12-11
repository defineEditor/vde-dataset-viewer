import React, {
    useEffect,
    useState,
    useContext,
    useRef,
    useMemo,
    useCallback,
} from 'react';
import { Box, CircularProgress, Typography, Stack } from '@mui/material';
import { Theme } from '@mui/material/styles';
import { useAppTheme } from '@renderer/theme';
import { useAppSelector, useAppDispatch } from '@redux/hooks';
import CompareDataContainer from '@components/Compare/CompareDataContainer';
import AppContext from '@utils/AppContext';
import {
    DatasetDiff,
    ITableData,
    ItemDataArray,
    IUiControl,
} from '@interfaces/common';
import { getData } from '@utils/readData';
import { diffChars } from 'diff';
import {
    openSnackbar,
    setCompareFileIds,
    setComparePage,
} from '@redux/slices/ui';
import BottomToolbar from '@components/Compare/BottomToolbar';
import ApiService from '@services/ApiService';
import DifferencesModal from '@components/Compare/DifferencesModal';
import { clearLoadedRecords } from '@redux/slices/data';
import {
    alignGroupedCompareData,
    findGroupPageForBaseRow,
} from '@components/Compare/GroupedTable/alignGroups';

const styles = {
    containerVertical: {
        overflow: 'hidden',
        height: 'calc(100%)',
    },
    containerHorizontal: {
        overflow: 'hidden',
        height: '100%',
    },
    splitViewHorizontal: {
        height: '100%',
    },
    splitViewVertical: {
        height: 'calc(100% - 52px)',
    },
    loading: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100%',
    },
};

const emptyArray = [];

const clampScrollOffset = (
    value: number,
    scrollSize: number,
    clientSize: number,
) => {
    const max = scrollSize - clientSize;
    if (max <= 0 && scrollSize === 0 && clientSize === 0) {
        return Math.max(0, value);
    }
    return Math.min(Math.max(0, value), Math.max(0, max));
};

const closeCompareFiles = (compareId: string, apiService: ApiService) => {
    const openedCompareFiles = apiService
        .getOpenedFiles()
        .filter((file) => file.compareId === compareId);
    const fileIds = openedCompareFiles.map((file) => file.fileId);
    openedCompareFiles.forEach((file) => {
        apiService.close(file.fileId);
    });
    return fileIds;
};

const Data: React.FC = () => {
    const { apiService } = useContext(AppContext);
    const dispatch = useAppDispatch();
    const appTheme = useAppTheme();
    const { rowSize } = appTheme.densitySettings.table;

    const pageSize = useAppSelector((state) => state.settings.viewer.pageSize);
    const ignoreColumnCase = useAppSelector(
        (state) => state.settings.compare.ignoreColumnCase,
    );
    const reorderCompareColumns = useAppSelector(
        (state) => state.settings.compare.reorderCompareColumns,
    );
    const currentCompareId = useAppSelector(
        (state) => state.ui.compare.currentCompareId,
    );
    const currentFilter = useAppSelector(
        (state) =>
            state.data.filterData.currentFilter[currentCompareId] || undefined,
    );
    const page = useAppSelector(
        (state) =>
            state.ui.compare.info[currentCompareId]?.currentComparePage || 0,
    );
    const fileBase = useAppSelector(
        (state) => state.data.compare.data[currentCompareId]?.fileBase,
    );
    const fileComp = useAppSelector(
        (state) => state.data.compare.data[currentCompareId]?.fileComp,
    );
    const datasetDiff = useAppSelector(
        (state) => state.data.compare.data[currentCompareId]?.datasetDiff,
    );
    const commonCols = datasetDiff?.metadata.commonCols || emptyArray;
    const groupColumns = datasetDiff?.groupColumns || emptyArray;
    const isGroupedMode = groupColumns.length > 0;
    const groupPageMaps = datasetDiff?.groupPageMaps;
    const hasGroupPageMaps = Boolean(
        isGroupedMode && groupPageMaps && groupPageMaps.length > 0,
    );
    const currentGroupPageRange = useMemo(() => {
        if (!hasGroupPageMaps || !groupPageMaps) return null;
        return groupPageMaps[page] || groupPageMaps[groupPageMaps.length - 1];
    }, [hasGroupPageMaps, groupPageMaps, page]);
    const view = useAppSelector((state) => state.ui.compare.view);
    const paneMode = useAppSelector((state) => state.ui.compare.paneMode);
    const settings = useAppSelector((state) => state.settings);
    const viewerSettings = useMemo(
        () => ({
            ...settings.viewer,
            denseHeader: true,
            disableSorting: true,
        }),
        [settings.viewer],
    );

    const noDataDifferences =
        datasetDiff !== null &&
        datasetDiff.data.modifiedRows.length === 0 &&
        datasetDiff.data.addedRows.length === 0 &&
        datasetDiff.data.deletedRows.length === 0 &&
        datasetDiff.summary.baseRows === datasetDiff.summary.compareRows;
    const totalRowsChecked = datasetDiff?.summary.totalRowsChecked || 0;

    const [data, setData] = useState<{
        base: ITableData | null;
        comp: ITableData | null;
        baseRowOffset: number;
        compRowOffset: number;
    }>({ base: null, comp: null, baseRowOffset: 0, compRowOffset: 0 });
    const [loading, setLoading] = useState(false);

    const splitContainerRef = useRef<HTMLDivElement>(null);
    const baseRef = useRef<HTMLDivElement>(null);
    const compRef = useRef<HTMLDivElement>(null);
    const prevPaneModeRef = useRef(paneMode);
    const activeScrollSourceRef = useRef<'base' | 'comp' | 'wheel' | null>(
        null,
    );
    const scrollUnlockRafRef = useRef<number | null>(null);

    const scheduleUnlockScrollSource = useCallback(() => {
        if (scrollUnlockRafRef.current !== null) {
            cancelAnimationFrame(scrollUnlockRafRef.current);
        }
        scrollUnlockRafRef.current = requestAnimationFrame(() => {
            activeScrollSourceRef.current = null;
            scrollUnlockRafRef.current = null;
        });
    }, []);

    useEffect(() => {
        return () => {
            if (scrollUnlockRafRef.current !== null) {
                cancelAnimationFrame(scrollUnlockRafRef.current);
            }
        };
    }, []);

    // Keep scroll positions aligned when revealing a hidden pane
    useEffect(() => {
        const prevMode = prevPaneModeRef.current;
        prevPaneModeRef.current = paneMode;
        if (prevMode === paneMode) return;

        if (prevMode === 'base' && baseRef.current && compRef.current) {
            activeScrollSourceRef.current = 'base';
            compRef.current.scrollTop = baseRef.current.scrollTop;
            compRef.current.scrollLeft = baseRef.current.scrollLeft;
            scheduleUnlockScrollSource();
        } else if (prevMode === 'comp' && compRef.current && baseRef.current) {
            activeScrollSourceRef.current = 'comp';
            baseRef.current.scrollTop = compRef.current.scrollTop;
            baseRef.current.scrollLeft = compRef.current.scrollLeft;
            scheduleUnlockScrollSource();
        }
    }, [paneMode, scheduleUnlockScrollSource]);

    const isSplitRendered =
        !loading &&
        Boolean(data.base) &&
        Boolean(data.comp) &&
        !noDataDifferences;

    // Synchronously apply wheel/trackpad deltas to both panes in the same frame
    useEffect(() => {
        const container = splitContainerRef.current;
        if (!container || paneMode !== 'both' || !isSplitRendered) {
            return undefined;
        }

        const handleWheel = (e: WheelEvent) => {
            if (e.ctrlKey || e.metaKey) {
                return;
            }
            const baseEl = baseRef.current;
            const compEl = compRef.current;
            if (!baseEl || !compEl) {
                return;
            }
            const targetNode = e.target as Node | null;
            if (
                targetNode &&
                !baseEl.contains(targetNode) &&
                !compEl.contains(targetNode)
            ) {
                return;
            }

            const leaderEl =
                targetNode && compEl.contains(targetNode) ? compEl : baseEl;

            let dx = e.deltaX;
            let dy = e.deltaY;

            if (e.deltaMode === 1) {
                dx *= rowSize;
                dy *= rowSize;
            } else if (e.deltaMode === 2) {
                dx *= leaderEl.clientWidth || rowSize * 10;
                dy *= leaderEl.clientHeight || rowSize * 10;
            }

            if (e.shiftKey && dx === 0 && dy !== 0) {
                dx = dy;
                dy = 0;
            }

            if (dx === 0 && dy === 0) {
                return;
            }

            e.preventDefault();

            const nextTop = clampScrollOffset(
                leaderEl.scrollTop + dy,
                leaderEl.scrollHeight,
                leaderEl.clientHeight,
            );
            const nextLeft = clampScrollOffset(
                leaderEl.scrollLeft + dx,
                leaderEl.scrollWidth,
                leaderEl.clientWidth,
            );

            activeScrollSourceRef.current = 'wheel';
            baseEl.scrollTop = nextTop;
            baseEl.scrollLeft = nextLeft;
            compEl.scrollTop = nextTop;
            compEl.scrollLeft = nextLeft;
            scheduleUnlockScrollSource();
        };

        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => {
            container.removeEventListener('wheel', handleWheel);
        };
    }, [paneMode, isSplitRendered, rowSize, scheduleUnlockScrollSource]);

    const handleScroll = useCallback(
        (source: 'base' | 'comp') => (e: React.UIEvent<HTMLDivElement>) => {
            if (paneMode !== 'both') return;
            if (
                activeScrollSourceRef.current !== null &&
                activeScrollSourceRef.current !== source
            ) {
                return;
            }
            const target =
                source === 'base' ? compRef.current : baseRef.current;
            if (target) {
                activeScrollSourceRef.current = source;
                target.scrollTop = e.currentTarget.scrollTop;
                target.scrollLeft = e.currentTarget.scrollLeft;
                scheduleUnlockScrollSource();
            }
        },
        [paneMode, scheduleUnlockScrollSource],
    );

    const getPaneSx = useCallback(
        (side: 'base' | 'comp') => (theme: Theme) => {
            const isVisible = paneMode === 'both' || paneMode === side;
            const sizeValue =
                paneMode === 'both' ? '50%' : isVisible ? '100%' : '0%';
            const isHorizontal = view === 'horizontal';

            return {
                flex: `0 0 ${sizeValue}`,
                position: 'relative',
                overflow: 'hidden',
                border: isVisible ? '1px solid' : '0px solid',
                borderColor: 'divider',
                opacity: isVisible ? 1 : 0,
                pointerEvents: isVisible ? 'auto' : 'none',
                ...(isHorizontal
                    ? { width: sizeValue, minWidth: 0, height: '100%' }
                    : { height: sizeValue, minHeight: 0, width: '100%' }),
                transition: theme.transitions.create(
                    [
                        'flex-basis',
                        'width',
                        'height',
                        'opacity',
                        'border-width',
                    ],
                    {
                        duration: theme.transitions.duration.standard,
                        easing: theme.transitions.easing.easeInOut,
                    },
                ),
            };
        },
        [paneMode, view],
    );

    // Map column IDs to indices for quick lookup
    const colIndicesBase = useMemo(() => {
        const map = new Map<string, number>();
        if (data.base?.header) {
            data.base.header.forEach((col, index) => {
                map.set(col.id, index);
            });
        }
        return map;
    }, [data.base?.header]);

    const colIndicesComp = useMemo(() => {
        const map = new Map<string, number>();
        if (data.comp?.header) {
            data.comp.header.forEach((col, index) => {
                map.set(col.id, index);
            });
        }
        return map;
    }, [data.comp?.header]);

    const [goTo, setGoTo] = useState<{
        row: number | null;
        column: string | null;
        cellSelection: boolean;
    }>({ row: null, column: null, cellSelection: false });

    const handleSetGoTo = useCallback(
        (newGoTo: Partial<IUiControl['goTo']>) => {
            // Detect if page change is needed
            if (newGoTo.row !== null && newGoTo.row !== undefined) {
                if (hasGroupPageMaps && groupPageMaps) {
                    const targetPage = findGroupPageForBaseRow(
                        groupPageMaps,
                        newGoTo.row - 1,
                    );
                    if (targetPage !== -1 && targetPage !== page) {
                        dispatch(
                            setComparePage({
                                compareId: currentCompareId,
                                page: targetPage,
                            }),
                        );
                    }
                } else if (
                    newGoTo.row > pageSize * (page + 1) ||
                    newGoTo.row <= pageSize * page
                ) {
                    const newPage = newGoTo.row
                        ? Math.floor((newGoTo.row - 1) / pageSize)
                        : 0;
                    dispatch(
                        setComparePage({
                            compareId: currentCompareId,
                            page: newPage,
                        }),
                    );
                }
            }
            setGoTo((prevGoTo) => ({
                ...prevGoTo,
                ...newGoTo,
            }));
        },
        [
            pageSize,
            page,
            dispatch,
            currentCompareId,
            hasGroupPageMaps,
            groupPageMaps,
        ],
    );

    // Keep track of the last datasetDiff to avoid resetting goTo on unrelated updates
    const lastDatasetDiffRef = useRef<DatasetDiff | null>(null);
    // Set goTo to the first difference when diffs are available
    useEffect(() => {
        if (
            datasetDiff &&
            datasetDiff !== lastDatasetDiffRef.current &&
            datasetDiff.data.modifiedRows.length > 0
        ) {
            const firstDiffRow = datasetDiff.data.modifiedRows[0];
            const firstDiffRowBase = firstDiffRow.rowBase || 0;
            const targetPage =
                hasGroupPageMaps && groupPageMaps
                    ? findGroupPageForBaseRow(groupPageMaps, firstDiffRowBase)
                    : Math.floor(firstDiffRowBase / pageSize);
            if (targetPage !== -1 && targetPage !== page) {
                dispatch(
                    setComparePage({
                        compareId: currentCompareId,
                        page: targetPage,
                    }),
                );
            }
            lastDatasetDiffRef.current = datasetDiff;
            // Column name here is base column name, so it will work correctly as navigation is handled by base dataset
            handleSetGoTo({
                row: firstDiffRowBase + 1,
                column: Object.keys(firstDiffRow.diff || {})[0] || null,
                cellSelection: true,
            });
        }
    }, [
        datasetDiff,
        handleSetGoTo,
        page,
        pageSize,
        dispatch,
        currentCompareId,
        hasGroupPageMaps,
        groupPageMaps,
    ]);

    const handleChangePage = (_event, newPage: number) => {
        dispatch(
            setComparePage({ compareId: currentCompareId, page: newPage }),
        );
    };

    const {
        baseAnnotations,
        compAnnotations,
        baseAnnotationsByColId,
        compAnnotationsByColId,
        baseDiffs,
    } = useMemo(() => {
        if (colIndicesBase.size === 0 || !datasetDiff) {
            return {
                baseAnnotations: null,
                compAnnotations: null,
                baseAnnotationsByColId: null,
                compAnnotationsByColId: null,
            };
        }

        const baseMap = new Map<
            string,
            {
                text: string | React.ReactElement;
                color: string;
            }
        >();
        const compMap = new Map<
            string,
            {
                text: string | React.ReactElement;
                color: string;
            }
        >();
        const baseMapByColId = new Map<
            string,
            {
                text: string | React.ReactElement;
                color: string;
            }
        >();
        const compMapByColId = new Map<
            string,
            {
                text: string | React.ReactElement;
                color: string;
            }
        >();

        const baseDiffsMap = new Map<
            number,
            {
                [colId: string]: {
                    baseVal: ItemDataArray[number];
                    compVal: ItemDataArray[number];
                    diff: React.ReactElement;
                };
            }
        >();

        const effectiveIgnoreColumnCase =
            datasetDiff?.settings?.ignoreColumnCase ?? ignoreColumnCase;

        datasetDiff?.data.modifiedRows.forEach((diffRow) => {
            const { rowBase, rowCompare, diff } = diffRow;
            if (diff) {
                const rowDiffCountText = `${Object.keys(diff).length} diffs`;
                // Add annotation for row
                baseMap.set(`${rowBase}`, {
                    text: rowDiffCountText,
                    color: '',
                });
                baseMapByColId.set(`${rowBase}`, {
                    text: rowDiffCountText,
                    color: '',
                });
                if (rowCompare !== null) {
                    compMapByColId.set(`${rowCompare}`, {
                        text: rowDiffCountText,
                        color: '',
                    });
                }
                const baseDiffsRow = {};
                Object.keys(diff).forEach((colId) => {
                    const baseColIndex = colIndicesBase.get(colId);
                    let compColIndex = colIndicesComp.get(colId);
                    if (
                        effectiveIgnoreColumnCase &&
                        compColIndex === undefined
                    ) {
                        // ColId is using base column names, so for the compare we need to get the corresponding index
                        // Try to find case-insensitive match
                        for (const [compColId, index] of colIndicesComp) {
                            if (
                                compColId.toLowerCase() === colId.toLowerCase()
                            ) {
                                compColIndex = index;
                                break;
                            }
                        }
                    }
                    if (
                        baseColIndex !== undefined &&
                        compColIndex !== undefined
                    ) {
                        const [baseVal, compVal] = diff[colId];
                        const diffParts = diffChars(
                            String(baseVal),
                            String(compVal),
                        );
                        const diffElement = (
                            <span>
                                {diffParts.map((part) => {
                                    const style = {
                                        backgroundColor: part.added
                                            ? 'lightgreen'
                                            : part.removed
                                              ? 'salmon'
                                              : 'transparent',
                                    };
                                    return (
                                        <span style={style}>{part.value}</span>
                                    );
                                })}
                            </span>
                        );

                        const diffElementBase = (
                            <Stack spacing={0} sx={{ flexWrap: 'wrap' }}>
                                <Typography variant="caption">
                                    {`Compare: ${String(compVal)}`}
                                </Typography>
                                {diffElement}
                            </Stack>
                        );
                        const diffElementComp = (
                            <Stack spacing={0} sx={{ flexWrap: 'wrap' }}>
                                <Typography variant="caption">
                                    {`Base: ${String(baseVal)}`}
                                </Typography>
                                {diffElement}
                            </Stack>
                        );

                        // Add annotation to base
                        // Note: DatasetView uses 1-based index for columns (0 is row number)
                        baseMap.set(`${rowBase}#${baseColIndex + 1}`, {
                            text: diffElementBase,
                            color: '',
                        });
                        baseMapByColId.set(
                            `${rowBase}#${colId.toLowerCase()}`,
                            {
                                text: diffElementBase,
                                color: '',
                            },
                        );

                        // Add annotation to comp
                        compMap.set(`${rowCompare}#${compColIndex + 1}`, {
                            text: diffElementComp,
                            color: '',
                        });
                        compMapByColId.set(
                            `${rowCompare}#${colId.toLowerCase()}`,
                            {
                                text: diffElementComp,
                                color: '',
                            },
                        );

                        // Add item to baseDiffs
                        baseDiffsRow[colId] = {
                            baseVal,
                            compVal,
                            diff: diffElement,
                        };
                    }
                });
                if (rowBase !== null) {
                    baseDiffsMap.set(rowBase, baseDiffsRow);
                }
            }
        });

        datasetDiff?.data.addedRows.forEach((addedRow) => {
            const { rowCompare, rowBase } = addedRow;
            if (rowBase !== null) {
                baseMap.set(`${rowBase}`, {
                    text: 'Row missing in compare',
                    color: '',
                });
                baseMapByColId.set(`${rowBase}`, {
                    text: 'Row missing in compare',
                    color: '',
                });
                const baseDiffsRow = {};
                baseDiffsRow['whole::row'] = {
                    baseVal: `Missing in compare`,
                    compVal: '',
                    diff: '',
                };
                baseDiffsMap.set(rowBase, baseDiffsRow);
            }
            if (rowCompare !== null) {
                compMap.set(`${rowCompare}`, {
                    text: 'Row missing in base',
                    color: '',
                });
                compMapByColId.set(`${rowCompare}`, {
                    text: 'Row missing in base',
                    color: '',
                });
                const baseDiffsRow = {};
                baseDiffsRow['whole::row'] = {
                    baseVal: '',
                    compVal: `Missing in base`,
                    diff: '',
                };
                baseDiffsMap.set(rowCompare, baseDiffsRow);
            }
        });

        datasetDiff?.data.deletedRows.forEach((deletedRow) => {
            const { rowCompare, rowBase } = deletedRow;
            if (rowBase !== null) {
                baseMap.set(`${rowBase}`, {
                    text: 'Row missing in compare',
                    color: '',
                });
                baseMapByColId.set(`${rowBase}`, {
                    text: 'Row missing in compare',
                    color: '',
                });
                const baseDiffsRow = {};
                baseDiffsRow['whole::row'] = {
                    baseVal: `Missing in compare`,
                    compVal: '',
                    diff: '',
                };
                baseDiffsMap.set(rowBase, baseDiffsRow);
            }
            if (rowCompare !== null) {
                compMap.set(`${rowCompare}`, {
                    text: 'Row missing in base',
                    color: '',
                });
                compMapByColId.set(`${rowCompare}`, {
                    text: 'Row missing in base',
                    color: '',
                });
                const baseDiffsRow = {};
                baseDiffsRow['whole::row'] = {
                    baseVal: '',
                    compVal: `Missing in base`,
                    diff: '',
                };
                baseDiffsMap.set(rowCompare, baseDiffsRow);
            }
        });

        return {
            baseAnnotations: baseMap,
            compAnnotations: compMap,
            baseAnnotationsByColId: baseMapByColId,
            compAnnotationsByColId: compMapByColId,
            baseDiffs: baseDiffsMap,
        };
    }, [datasetDiff, colIndicesBase, colIndicesComp, ignoreColumnCase]);

    const alignedGroupedData = useMemo(() => {
        if (!isGroupedMode || !data.base || !data.comp) {
            return null;
        }
        return alignGroupedCompareData({
            baseData: data.base.data,
            compData: data.comp.data,
            baseHeader: data.base.header,
            compHeader: data.comp.header,
            groupColumns,
            options: {
                ignoreColumnCase:
                    datasetDiff?.settings?.ignoreColumnCase ?? ignoreColumnCase,
                ignoreValueCase:
                    datasetDiff?.settings?.ignoreValueCase ??
                    settings.compare.ignoreValueCase,
                ignoreWhiteSpaces:
                    datasetDiff?.settings?.ignoreWhiteSpaces ??
                    settings.compare.ignoreWhiteSpaces,
            },
            datasetDiff: datasetDiff || null,
            currentPage: page,
            pageSize,
            baseRowOffset: data.baseRowOffset,
            compRowOffset: data.compRowOffset,
        });
    }, [
        isGroupedMode,
        data.base,
        data.comp,
        data.baseRowOffset,
        data.compRowOffset,
        groupColumns,
        datasetDiff,
        ignoreColumnCase,
        settings.compare.ignoreValueCase,
        settings.compare.ignoreWhiteSpaces,
        page,
        pageSize,
    ]);

    const [expandedGroupKeys, setExpandedGroupKeys] = useState<
        Record<string, boolean>
    >({});

    useEffect(() => {
        if (alignedGroupedData) {
            setExpandedGroupKeys(alignedGroupedData.initialExpandedGroupKeys);
        } else {
            setExpandedGroupKeys({});
        }
    }, [alignedGroupedData]);

    const currentlyLoading = useRef(false);

    useEffect(() => {
        const loadData = async () => {
            if (!fileBase || !fileComp || commonCols.length === 0) return;

            currentlyLoading.current = true;
            setLoading(true);
            try {
                // Close any previously opened compare files
                const closedFileIds = closeCompareFiles(
                    currentCompareId,
                    apiService,
                );
                if (closedFileIds.length > 0) {
                    dispatch(clearLoadedRecords({ fileIds: closedFileIds }));
                }
                // For filtered data we need to use pageMaps, as they correctly indicate where a page starts
                const pageMaps = datasetDiff?.pageMaps || {
                    base: [],
                    comp: [],
                };
                const baseStart = currentGroupPageRange
                    ? currentGroupPageRange.baseStart
                    : pageMaps.base[page] || page * pageSize;
                const baseLength = currentGroupPageRange
                    ? currentGroupPageRange.baseLength
                    : pageSize;
                const compStart = currentGroupPageRange
                    ? currentGroupPageRange.compStart
                    : pageMaps.comp[page] || page * pageSize;
                const compLength = currentGroupPageRange
                    ? currentGroupPageRange.compLength
                    : pageSize;

                // Load base file
                const fileBaseInfo = await apiService.openFile({
                    mode: 'local',
                    filePath: fileBase,
                    compareId: currentCompareId,
                    filterColumns: commonCols,
                });
                const newBaseData = await getData(
                    apiService,
                    fileBaseInfo.fileId,
                    baseStart,
                    baseLength,
                    settings,
                    commonCols,
                    currentFilter,
                    'initial',
                );

                // Load compare file
                const fileCompInfo = await apiService.openFile({
                    mode: 'local',
                    filePath: fileComp,
                    compareId: currentCompareId,
                    filterColumns: commonCols,
                });
                // Order commonCols as in compare dataset
                const commonColsComp = commonCols.slice().sort((a, b) => {
                    const indexA = fileCompInfo.metadata.columns
                        .map((col) => col.name.toLowerCase())
                        .indexOf(a.toLowerCase());
                    const indexB = fileCompInfo.metadata.columns
                        .map((col) => col.name.toLowerCase())
                        .indexOf(b.toLowerCase());
                    return indexA - indexB;
                });
                const newCompData = await getData(
                    apiService,
                    fileCompInfo.fileId,
                    compStart,
                    compLength,
                    settings,
                    commonColsComp,
                    currentFilter,
                    'initial',
                    true,
                );
                // Reorder columns to match data.base order
                if (reorderCompareColumns && newBaseData && newCompData) {
                    const baseColOrder = newBaseData.header.map((col) =>
                        col.id.toLowerCase(),
                    );
                    newCompData.header.sort(
                        (a, b) =>
                            baseColOrder.indexOf(a.id.toLowerCase()) -
                            baseColOrder.indexOf(b.id.toLowerCase()),
                    );
                }
                const baseRowOffset = currentGroupPageRange
                    ? currentGroupPageRange.baseStart
                    : !currentFilter &&
                        newBaseData &&
                        baseStart >= newBaseData.metadata.records
                      ? Math.max(newBaseData.metadata.records - baseLength, 0)
                      : page * pageSize;
                const compRowOffset = currentGroupPageRange
                    ? currentGroupPageRange.compStart
                    : !currentFilter &&
                        newCompData &&
                        compStart >= newCompData.metadata.records
                      ? Math.max(newCompData.metadata.records - compLength, 0)
                      : page * pageSize;
                setData({
                    base: newBaseData,
                    comp: newCompData,
                    baseRowOffset,
                    compRowOffset,
                });
                dispatch(
                    setCompareFileIds({
                        compareId: currentCompareId,
                        fileBaseId: fileBaseInfo.fileId,
                        fileCompId: fileCompInfo.fileId,
                    }),
                );
            } catch (error) {
                dispatch(
                    openSnackbar({
                        message: `Error loading comparison data: ${error}`,
                        type: 'error',
                    }),
                );
            } finally {
                currentlyLoading.current = false;
                setLoading(false);
            }
        };

        if (!currentlyLoading.current && !noDataDifferences) {
            loadData();
            return () => {};
        }
        // If a load is already in progress, add a loop to wait and retry
        const interval = setInterval(() => {
            if (!currentlyLoading.current) {
                loadData();
                clearInterval(interval);
            }
        }, 500);
        return () => clearInterval(interval);
    }, [
        fileBase,
        fileComp,
        apiService,
        settings,
        dispatch,
        commonCols,
        page,
        pageSize,
        currentCompareId,
        currentFilter,
        reorderCompareColumns,
        noDataDifferences,
        datasetDiff?.pageMaps,
        currentGroupPageRange,
    ]);

    if (loading) {
        return (
            <Box sx={styles.loading}>
                <CircularProgress />
            </Box>
        );
    }

    if (!data.base || !data.comp) {
        if (commonCols.length === 0) {
            return (
                <Box sx={styles.loading}>
                    <Typography>
                        No common columns to compare in the datasets.
                    </Typography>
                </Box>
            );
        }
        return (
            <Box sx={styles.loading}>
                <Typography>No data available</Typography>
            </Box>
        );
    }

    if (noDataDifferences) {
        return (
            <Box sx={styles.loading}>
                <Typography>No differences found</Typography>
                <DifferencesModal
                    datasetDiff={datasetDiff}
                    handleSetGoTo={handleSetGoTo}
                />
            </Box>
        );
    }

    return (
        <Stack
            sx={
                view === 'horizontal'
                    ? styles.containerHorizontal
                    : styles.containerVertical
            }
        >
            <Stack
                ref={splitContainerRef}
                sx={
                    view === 'horizontal'
                        ? styles.splitViewHorizontal
                        : styles.splitViewVertical
                }
                direction={view === 'horizontal' ? 'row' : 'column'}
            >
                <Box sx={getPaneSx('base')}>
                    <CompareDataContainer
                        tableData={data.base}
                        isLoading={false}
                        key={`base-${view}`}
                        settings={viewerSettings}
                        containerRef={baseRef}
                        onScroll={handleScroll('base')}
                        filePath={fileBase}
                        goTo={paneMode !== 'comp' ? goTo : undefined}
                        onSetGoTo={
                            paneMode !== 'comp' ? handleSetGoTo : undefined
                        }
                        currentPage={page}
                        annotatedCells={
                            alignedGroupedData &&
                            alignedGroupedData.baseGroupColIds.length > 0
                                ? baseAnnotationsByColId
                                : baseAnnotations
                        }
                        grouped={
                            alignedGroupedData
                                ? {
                                      alignedRows: alignedGroupedData.baseRows,
                                      groupColIds:
                                          alignedGroupedData.baseGroupColIds,
                                      groupMetaByKey:
                                          alignedGroupedData.groupMetaByKey,
                                      side: 'base',
                                      expandedGroupKeys,
                                      onExpandedGroupKeysChange:
                                          setExpandedGroupKeys,
                                      pageRowRange: currentGroupPageRange
                                          ? {
                                                start: currentGroupPageRange.baseStart,
                                                length: currentGroupPageRange.baseLength,
                                            }
                                          : null,
                                  }
                                : null
                        }
                    />
                </Box>
                <Box sx={getPaneSx('comp')}>
                    <CompareDataContainer
                        tableData={data.comp}
                        isLoading={false}
                        key={`comp-${view}`}
                        settings={viewerSettings}
                        containerRef={compRef}
                        onScroll={handleScroll('comp')}
                        filePath={fileComp}
                        goTo={paneMode === 'comp' ? goTo : undefined}
                        onSetGoTo={
                            paneMode === 'comp' ? handleSetGoTo : undefined
                        }
                        annotatedCells={
                            alignedGroupedData &&
                            alignedGroupedData.compGroupColIds.length > 0
                                ? compAnnotationsByColId
                                : compAnnotations
                        }
                        grouped={
                            alignedGroupedData
                                ? {
                                      alignedRows: alignedGroupedData.compRows,
                                      groupColIds:
                                          alignedGroupedData.compGroupColIds,
                                      groupMetaByKey:
                                          alignedGroupedData.groupMetaByKey,
                                      side: 'comp',
                                      expandedGroupKeys,
                                      onExpandedGroupKeysChange:
                                          setExpandedGroupKeys,
                                      pageRowRange: currentGroupPageRange
                                          ? {
                                                start: currentGroupPageRange.compStart,
                                                length: currentGroupPageRange.compLength,
                                            }
                                          : null,
                                  }
                                : null
                        }
                        currentPage={page}
                    />
                </Box>
            </Stack>
            <BottomToolbar
                totalRecords={
                    hasGroupPageMaps && groupPageMaps
                        ? (groupPageMaps.length - 1) * pageSize +
                          Math.min(
                              Math.max(
                                  groupPageMaps[groupPageMaps.length - 1]
                                      .baseLength,
                                  groupPageMaps[groupPageMaps.length - 1]
                                      .compLength,
                                  1,
                              ),
                              pageSize,
                          )
                        : totalRowsChecked
                }
                page={page}
                pageSize={pageSize}
                records={
                    hasGroupPageMaps &&
                    groupPageMaps &&
                    groupPageMaps.length > 1
                        ? Math.max(data.base.metadata.records, pageSize + 1)
                        : data.base.metadata.records
                }
                onPageChange={handleChangePage}
                diffs={baseDiffs || new Map()}
                onSetGoTo={handleSetGoTo}
            />
            <DifferencesModal
                datasetDiff={datasetDiff}
                handleSetGoTo={handleSetGoTo}
            />
        </Stack>
    );
};

export default Data;
