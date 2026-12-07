import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { data as initialData } from '@redux/initialState';
import {
    IRecentFile,
    IRecentDefineFile,
    BasicFilter,
    ConverterData,
    ValidationRunReport,
    ParsedValidationReport,
    IMask,
    IIdColumnSet,
    IUiValidationPage,
    ValidatorData,
    DatasetDiff,
} from '@interfaces/common';
import deepEqual from '@utils/deepEqual';
import getFolderName from '@utils/getFolderName';
import { closeDataset, closeCompare } from '@redux/slices/ui';

export const dataSlice = createSlice({
    name: 'data',
    initialState: initialData,
    reducers: {
        addRecent: (state, action: PayloadAction<IRecentFile>) => {
            // Check if the new file is already present in the recent files
            const index = state.recentFiles.findIndex(
                (recentFile) => recentFile.path === action.payload.path,
            );

            if (index !== -1) {
                // If it is, remove the old entry
                state.recentFiles.splice(index, 1);
            } else if (state.recentFiles.length >= 20) {
                state.recentFiles.pop();
            }

            state.recentFiles.unshift(action.payload);
            // Get folder from the file path
            const folder = getFolderName(action.payload.path);
            // Check if the folder is already present in the recent folders
            const folderIndex = state.recentFolders.findIndex(
                (recentFolder) => recentFolder === folder,
            );
            if (folderIndex !== -1) {
                // If it is, remove the old entry
                state.recentFolders.splice(folderIndex, 1);
            } else if (state.recentFolders.length >= 10) {
                state.recentFolders.pop();
            }
            state.recentFolders.unshift(folder);

            return state;
        },
        addRecentDefine: (state, action: PayloadAction<IRecentDefineFile>) => {
            const index = state.recentDefineFiles.findIndex(
                (recentFile) => recentFile.fullPath === action.payload.fullPath,
            );

            if (index !== -1) {
                state.recentDefineFiles.splice(index, 1);
            } else if (state.recentDefineFiles.length >= 10) {
                state.recentDefineFiles.pop();
            }

            state.recentDefineFiles.unshift(action.payload);
        },
        setFilter: (
            state,
            action: PayloadAction<{
                fileId: string;
                filter: BasicFilter;
                datasetName: string;
            }>,
        ) => {
            const newRecentFilters = state.filterData.recentFilters.slice();
            // Check if the new filter is already present in the recent filters
            const index = newRecentFilters.findIndex((recentFilter) =>
                // Do not compare options
                deepEqual(
                    { ...recentFilter.filter, options: {} },
                    { ...action.payload.filter, options: {} },
                ),
            );
            if (index !== -1) {
                // If it is, remove the old entry
                newRecentFilters.splice(index, 1);
            } else if (newRecentFilters.length >= 100) {
                // If there are more than 100 recent filters, remove the oldest one
                newRecentFilters.pop();
            }
            newRecentFilters.unshift({
                filter: action.payload.filter,
                datasetName: action.payload.datasetName,
                date: Date.now(),
            });
            const newState = {
                ...state,
                filterData: {
                    ...state.filterData,
                    currentFilter: {
                        ...state.filterData.currentFilter,
                        [action.payload.fileId]: action.payload.filter,
                    },
                    recentFilters: newRecentFilters,
                    lastOptions: action.payload.filter.options,
                },
            };
            return newState;
        },
        addRecentCommand: (
            state,
            action: PayloadAction<{
                command: string;
            }>,
        ) => {
            const newRecentCommands = state.filterData.recentCommands.slice();
            const index = newRecentCommands.findIndex(
                (recentCommand) =>
                    recentCommand.command === action.payload.command,
            );

            if (index !== -1) {
                newRecentCommands.splice(index, 1);
            } else if (newRecentCommands.length >= 100) {
                newRecentCommands.pop();
            }

            newRecentCommands.unshift({
                command: action.payload.command,
                date: Date.now(),
            });

            state.filterData.recentCommands = newRecentCommands;
            return state;
        },
        resetFilter: (state, action: PayloadAction<{ fileId: string }>) => {
            if (state.filterData.currentFilter[action.payload.fileId]) {
                delete state.filterData.currentFilter[action.payload.fileId];
            }
            return state;
        },
        setLoadedRecords: (
            state,
            action: PayloadAction<{ fileId: string; records: number }>,
        ) => {
            state.loadedRecords[action.payload.fileId] = action.payload.records;
        },
        clearLoadedRecords: (
            state,
            action: PayloadAction<{ fileIds: string[] }>,
        ) => {
            action.payload.fileIds.forEach((fileId) => {
                if (state.loadedRecords[fileId]) {
                    delete state.loadedRecords[fileId];
                }
            });
        },
        setConverterData: (state, action: PayloadAction<ConverterData>) => {
            state.converter = action.payload;
        },
        saveMask: (state, action: PayloadAction<IMask>) => {
            // Check if mask with this id already exists
            const existingIndex = state.maskData.savedMasks.findIndex(
                (mask) => mask.id === action.payload.id,
            );

            if (existingIndex !== -1) {
                // Update existing mask
                state.maskData.savedMasks[existingIndex] = action.payload;
            } else {
                // Add new mask
                state.maskData.savedMasks.push(action.payload);
            }

            return state;
        },
        deleteMask: (state, action: PayloadAction<IMask>) => {
            // Remove mask from saved masks
            state.maskData.savedMasks = state.maskData.savedMasks.filter(
                (mask) => mask.id !== action.payload.id,
            );
            return state;
        },
        saveIdColumnSet: (state, action: PayloadAction<IIdColumnSet>) => {
            const existingIndex = state.idColumnData.savedSets.findIndex(
                (savedSet) => savedSet.id === action.payload.id,
            );

            if (existingIndex !== -1) {
                state.idColumnData.savedSets[existingIndex] = action.payload;
            } else {
                state.idColumnData.savedSets.push(action.payload);
            }

            return state;
        },
        deleteIdColumnSet: (state, action: PayloadAction<IIdColumnSet>) => {
            state.idColumnData.savedSets = state.idColumnData.savedSets.filter(
                (savedSet) => savedSet.id !== action.payload.id,
            );
            return state;
        },
        setValidatorData: (
            state,
            action: PayloadAction<Partial<ValidatorData>>,
        ) => {
            // Set validator info
            state.validator = {
                ...state.validator,
                ...action.payload,
            };
        },
        resetValidatorInfo: (state) => {
            // Reset validator info
            state.validator.info = initialData.validator.info;
        },
        addValidationReport: (
            state,
            action: PayloadAction<ValidationRunReport>,
        ) => {
            state.validator.reports = {
                ...state.validator.reports,
                [action.payload.id]: action.payload,
            };
        },
        setValidationReports: (
            state,
            action: PayloadAction<{ [id: string]: ValidationRunReport }>,
        ) => {
            state.validator.reports = action.payload;
            state.validator.reportsLoaded = true;
        },
        removeValidationReport: (
            state,
            action: PayloadAction<{ id: string }>,
        ) => {
            // Remove a validation report
            if (state.validator.reports[action.payload.id]) {
                delete state.validator.reports[action.payload.id];
            }
            // If it is currently loaded, then clean the report data
            if (state.validator.reportData[action.payload.id]) {
                delete state.validator.reportData[action.payload.id];
            }
        },
        setReport: (
            state,
            action: PayloadAction<{
                reportId: string;
                report: ParsedValidationReport;
            }>,
        ) => {
            const sameReport =
                state.validator.reportData[action.payload.reportId] !==
                undefined;
            // Keep only one report in memory
            state.validator.reportData = {
                [action.payload.reportId]: action.payload.report,
            };
            // Clean the filters if the report was changed
            if (!sameReport) {
                state.validator.reportFilters = {};
            }
        },
        setReportFilter: (
            state,
            action: PayloadAction<{
                filter: BasicFilter | null;
                reportTab: IUiValidationPage['currentReportTab'];
            }>,
        ) => {
            state.validator.reportFilters = {
                [action.payload.reportTab]: action.payload.filter,
            };
        },
        resetReportFilter: (state) => {
            state.validator.reportFilters = {};
        },
        setReportLastSaveFolder: (state, action: PayloadAction<string>) => {
            state.validator.lastReportSaveFolder = action.payload;
        },
        setCompareData: (
            state,
            action: PayloadAction<{
                compareId: string;
                fileBase: string | null;
                fileComp: string | null;
                datasetDiff: DatasetDiff | null;
            }>,
        ) => {
            // Delete existing compare data for the same files
            Object.keys(state.compare.data).forEach((cId) => {
                const compareEntry = state.compare.data[cId];
                if (
                    compareEntry.fileBase === action.payload.fileBase &&
                    compareEntry.fileComp === action.payload.fileComp
                ) {
                    delete state.compare.data[cId];
                }
            });

            state.compare.data[action.payload.compareId] = {
                fileBase: action.payload.fileBase,
                fileComp: action.payload.fileComp,
                datasetDiff: action.payload.datasetDiff,
            };
        },
        addRecentCompare: (
            state,
            action: PayloadAction<{
                fileBase: string;
                fileComp: string;
                groupColumns?: string[];
            }>,
        ) => {
            const { fileBase, fileComp, groupColumns } = action.payload;
            const normalizedGroupColumns =
                groupColumns && groupColumns.length > 0
                    ? groupColumns
                    : undefined;
            // Check if already exists
            const index = state.compare.recentCompares.findIndex(
                (c) =>
                    c.fileBase === fileBase &&
                    c.fileComp === fileComp &&
                    deepEqual(
                        c.groupColumns || [],
                        normalizedGroupColumns || [],
                    ),
            );
            if (index !== -1) {
                state.compare.recentCompares.splice(index, 1);
            } else if (state.compare.recentCompares.length >= 20) {
                state.compare.recentCompares.pop();
            }
            state.compare.recentCompares.unshift({
                fileBase,
                fileComp,
                groupColumns: normalizedGroupColumns,
            });
        },
    },
    extraReducers: (builder) => {
        builder.addCase(closeDataset, (state, action) => {
            // Remove file from the loaded records
            const { fileId } = action.payload;
            if (state.loadedRecords[fileId]) {
                delete state.loadedRecords[fileId];
            }
            // Remove filters associated with the closed file
            if (state.filterData.currentFilter[fileId]) {
                delete state.filterData.currentFilter[fileId];
            }
        });
        builder.addCase(closeCompare, (state, action) => {
            const { compareId } = action.payload;
            if (state.compare.data[compareId]) {
                delete state.compare.data[compareId];
            }
            // Remove all filters associated with comparison
            if (state.filterData.currentFilter[compareId]) {
                delete state.filterData.currentFilter[compareId];
            }
        });
    },
});

export const {
    addRecent,
    addRecentDefine,
    setFilter,
    addRecentCommand,
    resetFilter,
    setLoadedRecords,
    clearLoadedRecords,
    setConverterData,
    saveMask,
    deleteMask,
    saveIdColumnSet,
    deleteIdColumnSet,
    setValidatorData,
    resetValidatorInfo,
    addValidationReport,
    setValidationReports,
    removeValidationReport,
    setReport,
    setReportFilter,
    resetReportFilter,
    setReportLastSaveFolder,
    setCompareData,
    addRecentCompare,
} = dataSlice.actions;

export default dataSlice.reducer;
