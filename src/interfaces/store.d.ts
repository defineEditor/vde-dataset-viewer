import { BasicFilter, IApiStudy, IApiStudyDataset } from '@interfaces/api';
import {
    ICheckUpdateResult,
    SettingsConverter,
    SettingsValidator,
    ValidatorConfig,
    ValidationRunReport,
    FileInfo,
    DefineFileInfo,
    DatasetDiff,
    CompareSettings,
} from '@interfaces/main';
import { ParsedValidationReport } from '@interfaces/core.report';
import { modals, ModalType, AllowedPathnames } from '@/misc/constants';
import { ConversionConfig } from '@interfaces/converter';
import { ThemeModePreference, ThemePalette } from '@interfaces/theme';
import { HelpModalId } from '@/misc/help';

export interface IMask {
    name: string;
    id: string;
    columns: string[];
    sticky?: boolean;
}

export interface IIdColumnSet {
    name: string;
    id: string;
    columns: string[];
}

export type ClipboardCopyFormat = 'tab' | 'csv' | 'json';

export interface SettingsDefine {
    stylesheetShowComments: boolean;
    useCustomStylesheet: boolean;
    customStylesheetPath: string;
}

export interface SettingsViewer {
    pageSize: number;
    estimateWidthRows: number;
    dynamicRowHeight: boolean;
    maxColWidth: number;
    dateFormat: 'ISO8601' | 'DDMONYEAR';
    roundNumbers: boolean;
    maxPrecision?: number;
    applyDateFormat: boolean;
    copyFormat: ClipboardCopyFormat;
    showTypeIcons: boolean;
    copyWithHeaders: boolean;
    showLabels: boolean;
    showColumnTooltips: boolean;
    debug: boolean;
    autoReload: boolean;
}

export interface ISettings {
    viewer: SettingsViewer;
    define: SettingsDefine;
    converter: SettingsConverter;
    validator: SettingsValidator;
    other: {
        checkForUpdates: boolean;
        colorMode: ThemeModePreference;
        themePalette: ThemePalette;
        compactMode: boolean;
        loadingAnimation: 'santa' | 'cat' | 'dog' | 'normal' | 'random';
        inEncoding:
            | 'default'
            | 'utf8'
            | 'utf16le'
            | 'base64'
            | 'ucs2'
            | 'latin1'
            | 'ascii';
        dragoverAnimation: boolean;
        disableUiAnimation: boolean;
        createLockFile: boolean;
        lockFilePathFilter: string;
        useReadStatForXptV5: boolean;
    };
    compare: CompareSettings;
}

export interface IUiModalBase {
    type: ModalType;
}

export interface IUiModalAppUpdate extends IUiModalBase {
    type: typeof modals.APPUPDATE;
    data: ICheckUpdateResult;
}

export interface IUiModalGeneral extends IUiModalBase {
    type:
        | typeof modals.COMMANDLINE
        | typeof modals.GOTO
        | typeof modals.DATASETINFO
        | typeof modals.MASK
        | typeof modals.SORTING
        | typeof modals.IDCOLUMNS
        | typeof modals.VALIDATOR
        | typeof modals.SELECTCOMPARE
        | typeof modals.DEVELOPER;
    data: {};
}

export interface IUiModalHelp extends IUiModalBase {
    type: typeof modals.HELP;
    data: {
        helpId: HelpModalId;
    };
}

export interface IUiModalEditApi extends IUiModalBase {
    type: typeof modals.EDITAPI;
    data: {
        apiId: string;
    };
}

export interface IUiModalMessage extends IUiModalBase {
    type: typeof modals.ERROR;
    data: { message: string };
}

export interface IUiModalVariableInfo extends IUiModalBase {
    type: typeof modals.VARIABLEINFO;
    data: { columnId: string };
}

export interface IUiModalFilter extends IUiModalBase {
    type: typeof modals.FILTER;
    filterType: 'dataset' | 'report' | 'compare';
    data: {
        defaultFilter?: BasicFilter;
    };
}

export type IUiModal =
    | IUiModalAppUpdate
    | IUiModalFilter
    | IUiModalHelp
    | IUiModalVariableInfo
    | IUiModalGeneral
    | IUiModalEditApi
    | IUiModalMessage;

export interface IUiSnackbar {
    type: 'success' | 'error' | 'info' | 'warning' | null;
    message: string | null;
    props?: {
        duration?: number;
    };
}

export interface IUiControl {
    goTo: {
        row: number | null;
        column: string | null;
        cellSelection: boolean;
        highlight?: boolean;
    };
    select: {
        row: number | null;
        column: string | null;
    };
    scrollPosition: {
        offsetY: number;
        offsetX: number;
    };
    currentPage: number;
    sorting: {
        desc: boolean;
        id: string;
    }[];
    idCols: string[];
    mask: IMask | null;
    showLabels?: boolean;
    search?: {
        matches: { row: number; column: string }[];
        activeMatch: { row: number; column: string } | null;
    };
}

export interface IUiViewer {
    datasetInfoTab: 0 | 1;
    validatorTab: 'validation' | 'results' | 'issues';
    filterInputMode: 'manual' | 'interactive';
    sidebarOpen: boolean;
    defineSidebarOpen: boolean;
    bottomSection: 'dataset' | 'issues';
    searchOpen: boolean;
}

export interface IUiValidation {
    validationProgress: number;
    status: 'not started' | 'validating' | 'completed';
    conversionProgress: number | null;
    dateCompleted: number | null;
    error: string | null;
    logFileName: string | null;
}

export interface IUiValidationPage {
    currentTab: 'validation' | 'results' | 'report';
    currentReportTab:
        | 'overview'
        | 'summary'
        | 'details'
        | 'rules'
        | 'configuration';
    currentReportId: string | null;
    showOnlyDatasetsWithIssues: boolean;
    reportSummaryType: 'datasets' | 'issues';
}

export type DefineTab =
    | 'overview'
    | 'datasets'
    | 'variables'
    | 'codelists'
    | 'methods'
    | 'comments'
    | 'analysis';

export interface IDefineXmlFiles {
    [fileId: string]: DefineFileInfo;
}

export interface IUiDefine {
    currentFileId: string | null;
    isDefineLoading: boolean;
    currentTab: DefineTab;
    selectedItemGroupOid: string | null;
    selectedVariableOid: string | null;
    searchTerm: string;
    scrollPosition: { [fileId: string]: number };
}

export interface IUiCompare {
    currentCompareId: string;
    startCompare: boolean;
    fileBase: string | null;
    fileComp: string | null;
    groupColumns: string[];
    customSettings: Partial<CompareSettings>;
    view: 'horizontal' | 'vertical';
    paneMode: 'base' | 'both' | 'comp';
    resultTab: 'summary' | 'metadata' | 'data';
    showAllDifferences: boolean;
    info: {
        [compareId: string]: {
            isComparing: boolean;
            fileBase: string;
            fileComp: string;
            fileBaseId?: string;
            fileCompId?: string;
            currentComparePage: number;
        };
    };
}

export interface IUi {
    pathname: AllowedPathnames;
    currentFileId: string;
    zoomLevel: number;
    appBarExpanded: boolean;
    viewer: IUiViewer;
    modals: IUiModal[];
    snackbar: IUiSnackbar;
    control: { [fileId: string]: IUiControl };
    validation: { [validationId: string]: IUiValidation };
    dataSettings: {
        [datasetId: string]: {
            showIssues: boolean;
            filteredIssues: string[];
            currentIssueIndex: number;
        };
    };
    validationPage: IUiValidationPage;
    define: IUiDefine;
    compare: IUiCompare;
    reloadRequested: boolean;
    settingsTab: number;
}

export interface IRecentFile {
    name: string;
    label: string;
    path: string;
}

export interface IRecentDefineFile {
    filename: string;
    fullPath: string;
    folder: string;
}

export interface ConverterData {
    configuration: ConversionConfig;
    destinationDir: string;
    sourceDir: string;
}

export interface ValidatorData {
    info: {
        version: string;
        standards: string[];
        terminology: string[];
    };
    reports: { [id: string]: ValidationRunReport };
    reportsLoaded: boolean;
    reportData: { [id: string]: ParsedValidationReport };
    reportFilters: {
        [id: string]: BasicFilter | null;
    };
    lastReportSaveFolder: string;
    configuration: ValidatorConfig;
    selectedFiles: FileInfo[];
}

export interface CompareData {
    data: {
        [compareId: string]: {
            fileBase: string | null;
            fileComp: string | null;
            datasetDiff: DatasetDiff | null;
        };
    };
    recentCompares: {
        fileBase: string;
        fileComp: string;
        groupColumns?: string[];
    }[];
}

export interface IData {
    loadedRecords: {
        [name: string]: number;
    };
    recentFolders: string[];
    recentFiles: IRecentFile[];
    recentDefineFiles: IRecentDefineFile[];
    filterData: {
        currentFilter: { [fileId: string]: BasicFilter };
        recentFilters: {
            filter: BasicFilter;
            datasetName: string;
            date: number;
        }[];
        lastOptions: BasicFilter['options'];
        lastType: 'manual' | 'ui';
        recentCommands: {
            command: string;
            date: number;
        }[];
    };
    maskData: {
        savedMasks: IMask[];
    };
    idColumnData: {
        savedSets: IIdColumnSet[];
    };
    converter: ConverterData;
    validator: ValidatorData;
    compare: CompareData;
}

export interface IApiRecord {
    id: string;
    address: string;
    key: string;
    name: string;
    lastAccessDate: number;
}

export interface IApi {
    apiRecords: { [key: string]: IApiRecord };
    currentApiId: string | null;
    currentStudyId: string | null;
    currentDatasetId: string | null;
    studies: { [key: string]: IApiStudy };
    datasets: { [key: string]: IApiStudyDataset };
}

export interface IStore {
    ui: IUi;
    data: IData;
    api: IApi;
    settings: ISettings;
}
