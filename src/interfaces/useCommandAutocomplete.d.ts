import type { DatasetJsonMetadata } from '@interfaces/api';
import type { FolderContents } from '@interfaces/main';
import type { IRecentFile, ISettings } from '@interfaces/store';
import type { ColumnType } from '@interfaces/table';

export type CommandAutocompleteCategory =
    | 'variables'
    | 'filter'
    | 'open'
    | 'blank'
    | 'history';

export interface UniqueValuesApi {
    getUniqueValues: (params: {
        fileId: string;
        columnIds: string[];
        limit: number;
        addCount: boolean;
        getAllValues: boolean;
        metadata: DatasetJsonMetadata;
        settings: ISettings;
    }) => Promise<
        Record<
            string,
            {
                values: Array<string | number | boolean | null>;
            }
        >
    >;
    getFolderFiles?: (folderPath: string) => Promise<FolderContents>;
}

export type FilterValueOptions = {
    value: string;
    type: 'value' | 'variable' | 'header';
}[];

export interface OpenFileOption {
    value: string;
    type: 'file' | 'folder' | 'header';
    filename: string;
    folder: string;
    group?: 'recent' | 'folder' | 'path';
}

export type OpenFileOptions = OpenFileOption[];

export interface CommandAutocompleteState {
    options: string[] | FilterValueOptions | OpenFileOptions;
    replaceStart: number;
    replaceEnd: number;
    insertSuffix: string;
    columnId: string;
    tokenType: 'value' | 'column' | 'operator' | 'connector' | 'file';
    loadingColumnId?: string;
}

export interface CommandHelperTextState {
    text: string;
    isError: boolean;
}

export interface ResolvedAutocompleteContext {
    category: CommandAutocompleteCategory;
    normalizedCommand?: string;
    sourceText: string;
    activeText: string;
}

export interface CategoryAutocompleteParams {
    context: ResolvedAutocompleteContext;
    allColumnNames: string[];
    columnTypes: Record<string, ColumnType>;
    uniqueValueOptions: Record<string, FilterValueOptions>;
    allValuesColumns: string[];
    historyOptions?: string[];
    recentFiles?: IRecentFile[];
    folderContents?: FolderContents;
    currentFilePath?: string;
}
