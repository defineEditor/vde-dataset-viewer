import {
    DataType,
    DatasetJsonMetadata,
    ItemDataArray,
    BasicFilter,
    ColumnMetadata,
    ILocalStore,
    FileWatcherEvent,
    ICheckUpdateResult,
    IFetchResponse,
    FileInfo,
    FolderContents,
    MainTask,
    TableRowValue,
    TaskProgress,
    ParsedValidationReport,
    ValidationReportCompare,
    ValidationRunReport,
    NewWindowProps,
    DefineFileInfo,
    DefineXmlContent,
    SaveDefineHtmlResult,
    IUiSnackbar,
    ItemDescription,
} from '@interfaces/common';

export type Channels = 'ipc-vde';

export interface ElectronApi {
    openFile: (
        mode: 'local' | 'remote',
        fileSettings?: {
            encoding: BufferEncoding | 'default';
            filePath?: string;
            folderPath?: string;
            fileIdPrefix?: string;
            autoReload?: boolean;
            createLockFile?: boolean;
            lockFilePathFilter?: string;
            useReadStatForXptV5?: boolean;
        },
    ) => Promise<{
        fileId: string;
        type: DataType;
        path: string;
        lastModified: number;
        size?: number;
    } | null>;
    closeFile: (fileId: string, mode: 'local' | 'remote') => Promise<boolean>;
    getMetadata: (
        fileId: string,
        forceReload?: boolean,
    ) => Promise<{
        metadata: DatasetJsonMetadata;
        lastModified: number;
        size?: number;
    } | null>;
    getFileColumns: (
        filePath: string,
        encoding: BufferEncoding | 'default',
        useReadStatForXptV5?: boolean,
    ) => Promise<ItemDescription[]>;
    getData: (
        fileId: string,
        start: number,
        length: number,
        filterColumns?: string[],
        filterData?: BasicFilter,
        columns?: ColumnMetadata[],
    ) => Promise<ItemDataArray[] | null>;
    countFilteredRecords: (
        fileId: string,
        filterData?: BasicFilter,
        columns?: ColumnMetadata[],
    ) => Promise<number | null>;
    getUniqueValues: (
        fileId: string,
        columnIds: string[],
        limit?: number,
        addCount?: boolean,
    ) => Promise<{
        [columnId: string]: {
            values: TableRowValue[];
            counts: { [name: string]: number };
        };
    } | null>;
    pathForFile: (file: File) => string;
    fetch: (
        input: RequestInfo | URL,
        init?: RequestInit,
    ) => Promise<IFetchResponse>;
    saveLocalStore: (localStore: ILocalStore) => void;
    loadLocalStore: () => Promise<ILocalStore>;
    loadValidationReports: () => Promise<{ [id: string]: ValidationRunReport }>;
    saveValidationReport: (report: ValidationRunReport) => Promise<void>;
    removeValidationReport: (reportId: string) => Promise<void>;
    onSaveStore: (callback: () => Promise<void>) => void;
    onSnackbarMessage: (callback: (data: IUiSnackbar) => void) => void;
    onFileOpen: (
        callback: (filePath: string, props?: NewWindowProps) => void,
    ) => void;
    removeFileOpenListener: () => void;
    onFileChanged: (callback: (event: FileWatcherEvent) => void) => void;
    removeFileChangedListener: () => void;
    checkForUpdates: () => Promise<ICheckUpdateResult>;
    downloadUpdate: () => Promise<boolean>;
    writeToClipboard: (text: string) => Promise<boolean>;
    startTask: (task: MainTask) => Promise<boolean | { error: string }>;
    stopTask: (id: string) => Promise<boolean>;
    onTaskProgress: (callback: (info: TaskProgress) => void) => () => void;
    cleanTaskProgressListeners: () => void;
    openFileDialog: (options: {
        multiple?: boolean;
        initialFolder?: string;
        filters?: { name: string; extensions: string[] }[];
    }) => Promise<FileInfo[] | null>;
    openDirectoryDialog: (initialFolder: string | null) => Promise<string>;
    getFilesInfo: (filePaths: string[]) => Promise<FileInfo[]>;
    getFolderFiles: (folderPath: string) => Promise<FolderContents>;
    deleteValidationReport: (fileName: string) => Promise<boolean>;
    getValidationReport: (
        fileName: string,
    ) => Promise<ParsedValidationReport | null>;
    downloadValidationReport: (
        fileName: string,
        initialFolder?: string,
    ) => Promise<string | false>;
    compareValidationReports: (
        fileNameBase: string,
        fileNameComp: string,
    ) => Promise<ValidationReportCompare | null>;
    showValidationLog: (logFileName: string) => Promise<boolean>;
    getAppVersion: () => Promise<string>;
    openInNewWindow: (
        filePath: string,
        position?: 'top' | 'bottom' | 'left' | 'right',
        props?: NewWindowProps,
    ) => Promise<void>;
    openDefineXml: (filePath?: string) => Promise<DefineFileInfo | null>;
    getDefineXmlContent: (
        fileId: string,
    ) => Promise<DefineXmlContent | { error: string }>;
    closeDefineXml: (fileId: string) => Promise<boolean>;
    saveDefineXmlAsHtml: (
        filePath: string,
        customStylesheetPath?: string,
    ) => Promise<SaveDefineHtmlResult>;
    isWindows: boolean;
    isDevelopment: boolean;
    getDeveloperInfo: () => Promise<{ [key: string]: string | number }>;
    resizeWindow: (
        position: 'top' | 'bottom' | 'left' | 'right',
    ) => Promise<void>;
    setZoom: (zoomLevel: number) => Promise<void>;
    getZoom: () => Promise<number>;
    openInDefaultApplication: (filePath: string) => Promise<string>;
    searchInPage: (searchTerm: string) => Promise<void>;
    searchInPageNext: (searchTerm: string) => Promise<void>;
    searchInPagePrevious: (searchTerm: string) => Promise<void>;
    clearSearchResults: () => Promise<void>;
    openDevTools: () => Promise<void>;
}
