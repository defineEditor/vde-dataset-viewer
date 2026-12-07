import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
    DatasetJsonMetadata,
    FolderContents,
    IRecentFile,
    ISettings,
    CommandAutocompleteCategory,
    CommandAutocompleteState,
    UniqueValuesApi,
    FilterValueOptions,
    ColumnType,
} from '@interfaces/common';
import { resolveAutocompleteContext } from '@components/hooks/useCommandAutocomplete/config';
import { getFilterAutocomplete } from '@components/hooks/useCommandAutocomplete/categories/filter';
import { getHistoryAutocomplete } from '@components/hooks/useCommandAutocomplete/categories/history';
import {
    getOpenAutocomplete,
    getOpenTargetFolder,
    splitFilePath,
} from '@components/hooks/useCommandAutocomplete/categories/open';
import { getVariablesAutocomplete } from '@components/hooks/useCommandAutocomplete/categories/variables';
import { formatFilterValueOption } from '@components/hooks/useCommandAutocomplete/utils';

const FOLDER_AUTOCOMPLETE_DEBOUNCE_MS = 150;

export type {
    CommandAutocompleteCategory,
    CommandAutocompleteState,
    CommandHelperTextState,
} from '@interfaces/useCommandAutocomplete';
export { getCommandHelperText } from '@components/hooks/useCommandAutocomplete/config';

export const useCommandAutocomplete = ({
    apiService,
    allColumnNames,
    category,
    columnTypes,
    allValuesColumns,
    command,
    currentFileId,
    historyOptions,
    metadata,
    settings,
    recentFiles,
    currentFilePath,
}: {
    apiService: UniqueValuesApi;
    allColumnNames: string[];
    category?: CommandAutocompleteCategory;
    columnTypes: Record<string, ColumnType>;
    allValuesColumns: string[];
    command: string;
    currentFileId: string;
    historyOptions?: string[];
    metadata?: DatasetJsonMetadata;
    settings: ISettings;
    recentFiles?: IRecentFile[];
    currentFilePath?: string;
}): {
    commandAutocomplete: CommandAutocompleteState | null;
    isAutocompleteLoading: boolean;
    resolvedCategory: CommandAutocompleteCategory;
} => {
    const [uniqueValueOptions, setUniqueValueOptions] = useState<
        Record<string, FilterValueOptions>
    >({});
    const [loadingValueColumnId, setLoadingValueColumnId] = useState<
        string | null
    >(null);

    const [allValuesLoaded, setAllValuesLoaded] = useState<
        Record<string, boolean>
    >({});
    const [folderContentsByPath, setFolderContentsByPath] = useState<
        Record<string, FolderContents>
    >({});
    const [loadingFolderPath, setLoadingFolderPath] = useState<string | null>(
        null,
    );
    const inFlightFoldersRef = useRef<Set<string>>(new Set());
    const loadedFoldersRef = useRef<Set<string>>(new Set());

    const currentFolderPath = useMemo(
        () => (currentFilePath ? splitFilePath(currentFilePath).folder : ''),
        [currentFilePath],
    );

    const context = useMemo(
        () => resolveAutocompleteContext({ category, command }),
        [category, command],
    );

    const openTargetFolderPath = useMemo(
        () => getOpenTargetFolder(context, currentFolderPath),
        [context, currentFolderPath],
    );

    const commandAutocomplete = useMemo<CommandAutocompleteState | null>(() => {
        if (
            !metadata &&
            context.category !== 'history' &&
            context.category !== 'open'
        ) {
            return null;
        }

        const params = {
            context,
            allColumnNames,
            columnTypes,
            uniqueValueOptions,
            historyOptions,
            allValuesColumns,
            recentFiles,
            folderContents: openTargetFolderPath
                ? folderContentsByPath[openTargetFolderPath]
                : undefined,
            currentFilePath,
        };

        switch (context.category) {
            case 'history':
                return getHistoryAutocomplete(params);
            case 'filter':
                return getFilterAutocomplete(params);
            case 'open':
                return getOpenAutocomplete(params);
            case 'variables':
                return getVariablesAutocomplete(params);
            case 'blank':
            default:
                return null;
        }
    }, [
        allColumnNames,
        columnTypes,
        context,
        currentFilePath,
        folderContentsByPath,
        historyOptions,
        metadata,
        openTargetFolderPath,
        recentFiles,
        uniqueValueOptions,
        allValuesColumns,
    ]);

    const loadValues = useCallback(
        async (columnId: string, getAll: boolean = false) => {
            setLoadingValueColumnId(columnId);
            setUniqueValueOptions((prev) => {
                const newValues = {
                    ...prev,
                };
                delete newValues[columnId];
                return newValues;
            });
            try {
                if (!metadata) {
                    return;
                }
                const values = await apiService.getUniqueValues({
                    fileId: currentFileId,
                    columnIds: [columnId],
                    limit: getAll ? 1000 : 100,
                    addCount: false,
                    getAllValues: getAll,
                    metadata,
                    settings,
                });

                const columnType = columnTypes[columnId.toLowerCase()];
                const formattedValues = (values[columnId]?.values ?? []).map(
                    (value) =>
                        formatFilterValueOption(
                            value,
                            columnType === 'string' || columnType === 'date',
                        ),
                );

                // Get variable names which are comparable to the column type and add them to the list of unique values
                const comparableVariables = metadata.columns
                    .filter(
                        (item) =>
                            item.name.toLowerCase() !==
                                columnId.toLowerCase() &&
                            columnTypes[item.name.toLowerCase()] ===
                                columnTypes[columnId.toLowerCase()],
                    )
                    .map((item) => item.name);

                const uniqueFormattedValues = Array.from(
                    new Set(formattedValues),
                );

                const newValues: FilterValueOptions = [];
                uniqueFormattedValues.forEach((value) => {
                    newValues.push({
                        value,
                        type: 'value',
                    });
                });
                comparableVariables.forEach((value) => {
                    newValues.push({
                        value,
                        type: 'variable',
                    });
                });
                setUniqueValueOptions((previousValues) => ({
                    ...previousValues,
                    [columnId]: newValues,
                }));
            } catch (_error) {
                setUniqueValueOptions((previousValues) => ({
                    ...previousValues,
                    [columnId]: [],
                }));
            } finally {
                setLoadingValueColumnId((currentColumnId) =>
                    currentColumnId === columnId ? null : currentColumnId,
                );
                if (getAll) {
                    setAllValuesLoaded((prev) => ({
                        ...prev,
                        [columnId]: true,
                    }));
                }
            }
        },
        [apiService, currentFileId, metadata, settings, columnTypes],
    );

    // If allValuesColumns is updated, load the values again for the current column;
    useEffect(() => {
        if (
            context.category === 'filter' &&
            commandAutocomplete?.columnId &&
            allValuesColumns.includes(commandAutocomplete.columnId) &&
            !allValuesLoaded[commandAutocomplete.columnId]
        ) {
            loadValues(commandAutocomplete.columnId, true).catch(
                () => undefined,
            );
        }
    }, [
        loadValues,
        allValuesColumns,
        commandAutocomplete?.columnId,
        context.category,
        allValuesLoaded,
    ]);

    useEffect(() => {
        if (
            !metadata ||
            !commandAutocomplete?.loadingColumnId ||
            uniqueValueOptions[commandAutocomplete.loadingColumnId] !==
                undefined ||
            allValuesLoaded[commandAutocomplete.loadingColumnId] ||
            loadingValueColumnId === commandAutocomplete.loadingColumnId
        ) {
            return;
        }

        const columnId = commandAutocomplete.loadingColumnId;

        loadValues(columnId, allValuesColumns.includes(columnId)).catch(
            () => undefined,
        );
    }, [
        loadValues,
        apiService,
        commandAutocomplete,
        allValuesColumns,
        currentFileId,
        loadingValueColumnId,
        metadata,
        settings,
        uniqueValueOptions,
        columnTypes,
        allValuesLoaded,
    ]);

    useEffect(() => {
        if (
            context.category !== 'open' ||
            !openTargetFolderPath ||
            loadedFoldersRef.current.has(openTargetFolderPath) ||
            inFlightFoldersRef.current.has(openTargetFolderPath)
        ) {
            return undefined;
        }

        let cancelled = false;
        const inFlightFolders = inFlightFoldersRef.current;
        const loadedFolders = loadedFoldersRef.current;
        const { getFolderFiles } = apiService;

        const timerId = setTimeout(() => {
            if (cancelled || loadedFolders.has(openTargetFolderPath)) {
                return;
            }

            inFlightFolders.add(openTargetFolderPath);
            setLoadingFolderPath(openTargetFolderPath);

            const loadFolderFiles = async () => {
                try {
                    const contents = await getFolderFiles(openTargetFolderPath);
                    if (!cancelled) {
                        loadedFolders.add(openTargetFolderPath);
                        setFolderContentsByPath((prev) => ({
                            ...prev,
                            [openTargetFolderPath]: contents ?? {
                                folderPath: openTargetFolderPath,
                                parentPath: null,
                                folders: [],
                                files: [],
                            },
                        }));
                    }
                } catch (_error) {
                    if (!cancelled) {
                        loadedFolders.add(openTargetFolderPath);
                        setFolderContentsByPath((prev) => ({
                            ...prev,
                            [openTargetFolderPath]: {
                                folderPath: openTargetFolderPath,
                                parentPath: null,
                                folders: [],
                                files: [],
                            },
                        }));
                    }
                } finally {
                    inFlightFolders.delete(openTargetFolderPath);
                    if (!cancelled) {
                        setLoadingFolderPath((prev) =>
                            prev === openTargetFolderPath ? null : prev,
                        );
                    }
                }
            };

            loadFolderFiles().catch(() => undefined);
        }, FOLDER_AUTOCOMPLETE_DEBOUNCE_MS);

        return () => {
            cancelled = true;
            clearTimeout(timerId);
            inFlightFolders.delete(openTargetFolderPath);
        };
    }, [apiService, context.category, openTargetFolderPath]);

    return {
        commandAutocomplete,
        isAutocompleteLoading: Boolean(
            (commandAutocomplete?.loadingColumnId &&
                uniqueValueOptions[commandAutocomplete.loadingColumnId] ===
                    undefined) ||
            (loadingValueColumnId &&
                uniqueValueOptions[loadingValueColumnId] === undefined) ||
            (context.category === 'open' &&
                Boolean(openTargetFolderPath) &&
                loadingFolderPath === openTargetFolderPath &&
                folderContentsByPath[openTargetFolderPath] === undefined),
        ),
        resolvedCategory: context.category,
    };
};
