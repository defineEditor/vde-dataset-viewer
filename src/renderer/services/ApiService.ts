import {
    ItemDataArray,
    DatasetJsonMetadata,
    IOpenFile,
    BasicFilter,
    ColumnMetadata,
    ILocalStore,
    IStore,
    IOpenFileWithMetadata,
    ISettings,
    ITableRow,
    IApiAbout,
    IApiRecord,
    IApiStudy,
    IApiStudyDataset,
    MainTask,
    TaskProgress,
    TableRowValue,
    ValidatorConfig,
    ValidationTaskFile,
    ApiOpenedFile,
    ApiOpenedFileWithMetadata,
    ParsedValidationReport,
    ValidationReportCompare,
    ValidationRunReport,
    NewWindowProps,
    FileInfo,
    FolderContents,
    DefineFileInfo,
    DefineXmlContent,
    SaveDefineHtmlResult,
    FileWatcherEvent,
    RequestReason,
    ItemDescription,
} from '@interfaces/common';
import store from '@redux/store';
import transformData from '@services/transformData';
import { dehydrateState } from '@redux/stateUtils';
import Filter from 'js-array-filter';
import { setLoadedRecords } from '@redux/slices/data';
import {
    startValidation,
    deleteValidationReport,
    compareValidationReports,
    getValidationReport,
    downloadValidationReport,
    showValidationLog,
} from '@services/validation';

class ApiService {
    // List of opened files with basic information
    private openedFiles: ApiOpenedFile[] = [];

    // List of opened files metadata
    private openedFilesMetadata: {
        [fileId: string]: DatasetJsonMetadata;
    } = {};

    private openedFilesData: { [fileId: string]: ITableRow[] } = {};

    // Define-XML files
    private openedDefines: DefineFileInfo[] = [];

    private openedDefineContents: { [fileId: string]: DefineXmlContent } = {};

    private loadingValidationReportsPromise: Promise<{
        [id: string]: ValidationRunReport;
    }> | null = null;

    // Open file
    public openFile = async ({
        mode,
        filePath,
        folderPath,
        apiInfo,
        compareId,
        filterColumns,
    }: {
        mode: 'local' | 'remote';
        filePath?: string;
        folderPath?: string;
        apiInfo?: {
            api: IApiRecord;
            study: IApiStudy;
            dataset: IApiStudyDataset;
        };
        compareId?: string;
        filterColumns?: string[];
    }): Promise<IOpenFileWithMetadata> => {
        let fileData: IOpenFile;
        // Check if the file is already open
        if (filePath !== undefined) {
            let foundFileData: IOpenFile | undefined;
            this.openedFiles.forEach((file) => {
                if (file.path === filePath && file.compareId === compareId) {
                    foundFileData = {
                        fileId: file.fileId,
                        type: file.type,
                        path: file.path,
                        lastModified: file.lastModified || 0,
                        size: file.size,
                        compareId,
                    };
                }
            });
            if (foundFileData !== undefined) {
                // Get metadata
                const metadata = await this.getMetadata(
                    foundFileData.fileId,
                    filterColumns,
                );
                if (metadata === null) {
                    // Error reading metadata
                    return {
                        ...foundFileData,
                        metadata: {} as DatasetJsonMetadata,
                        errorMessage: 'Error reading metadata',
                    };
                }
                return { ...foundFileData, metadata };
            }
        }
        if (mode === 'remote') {
            if (apiInfo === undefined) {
                return {
                    fileId: '',
                    type: 'json',
                    path: '',
                    metadata: {} as DatasetJsonMetadata,
                    errorMessage: 'API info not provided reading metadata',
                    lastModified: 0,
                    compareId,
                };
            }
            fileData = await this.openFileRemote(apiInfo, compareId);
        } else {
            fileData = await this.openFileLocal(
                filePath,
                folderPath,
                compareId,
            );
        }

        if (fileData.errorMessage) {
            // If error was found do not add it to the list of opened files
            return {
                ...fileData,
                metadata: {} as DatasetJsonMetadata,
                errorMessage: fileData.errorMessage,
            };
        }

        // Check if the file is already open
        const fileIndex = this.openedFiles.findIndex(
            (file) =>
                file.path === fileData.path && file.compareId === compareId,
        );
        if (fileIndex !== -1) {
            // Check that fileId is the same (it must be)
            if (this.openedFiles[fileIndex].fileId !== fileData.fileId) {
                throw new Error(
                    'Internal error: New File ID is not matching the old file id',
                );
            }
            this.openedFiles[fileIndex] = {
                fileId: fileData.fileId,
                path: fileData.path,
                type: fileData.type,
                mode,
                name: fileData.path,
                lastModified: fileData.lastModified,
                size: fileData.size,
                compareId,
            };
        } else {
            this.openedFiles.push({
                fileId: fileData.fileId,
                path: fileData.path,
                type: fileData.type,
                mode,
                name: fileData.path,
                lastModified: fileData.lastModified,
                size: fileData.size,
                compareId,
            });
        }

        // Get metadata
        const metadata = await this.getMetadata(fileData.fileId, filterColumns);
        if (metadata === null) {
            // Error reading metadata
            // Remove the file from opened files
            this.openedFiles = this.openedFiles.filter(
                (file) => file.fileId !== fileData.fileId,
            );
            return {
                ...fileData,
                metadata: {} as DatasetJsonMetadata,
                errorMessage: 'Error reading metadata',
            };
        }

        return { ...fileData, metadata };
    };

    private openFileLocal = async (
        filePath?: string,
        folderPath?: string,
        compareId?: string,
    ): Promise<IOpenFile> => {
        // Read settings from state
        const { settings } = store.getState();
        const encoding = settings.other.inEncoding;
        const autoReload = settings.viewer.autoReload || false;
        const createLockFile = settings.other.createLockFile || false;
        const lockFilePathFilter = settings.other.lockFilePathFilter || '';
        const useReadStatForXptV5 = settings.other.useReadStatForXptV5 || false;

        const response = await window.electron.openFile('local', {
            encoding,
            filePath,
            folderPath,
            fileIdPrefix: compareId || 'f',
            autoReload,
            createLockFile,
            lockFilePathFilter,
            useReadStatForXptV5,
        });
        if (response === null) {
            return {
                fileId: '',
                type: 'json',
                path: '',
                errorMessage: 'Failed to open the file',
                lastModified: 0,
                compareId,
            };
        }
        return { ...response, compareId };
    };

    private openFileRemote = async (
        apiInfo: {
            api: IApiRecord;
            study: IApiStudy;
            dataset: IApiStudyDataset;
        },
        compareId?: string,
    ): Promise<IOpenFile> => {
        // At this stage it is already know that the dataset exists
        let lastModified = 0;
        if (apiInfo.dataset.datasetJSONCreationDateTime) {
            lastModified = new Date(
                apiInfo.dataset.datasetJSONCreationDateTime,
            ).getTime();
        }
        const result: IOpenFile = {
            fileId: `${apiInfo.api.id}-${apiInfo.study.studyOID}-${apiInfo.dataset.itemGroupOID}`,
            type: 'json',
            path: `${apiInfo.api.address}${apiInfo.dataset.href}`,
            lastModified,
            compareId,
        };
        return result;
    };

    // Get dataset metadata
    public getMetadata = async (
        fileId: string,
        filterColumns?: string[],
        forceReload?: boolean,
    ): Promise<DatasetJsonMetadata | null> => {
        const file = this.openedFiles.find(
            (fileItem) => fileItem.fileId === fileId,
        );
        if (file === undefined) {
            throw new Error(
                'Trying to read metadata from the file which is not opened',
            );
        }
        // Check if the metadata is already loaded
        if (this.openedFilesMetadata[fileId] !== undefined) {
            return this.openedFilesMetadata[fileId];
        }
        let result: {
            metadata: DatasetJsonMetadata;
            lastModified: number;
            size?: number;
        } | null;
        if (file.mode === 'remote') {
            result = await this.getMetadataRemote(fileId);
        } else {
            result = await this.getMetadataLocal(fileId, forceReload);
        }
        if (result === null) {
            return null;
        }

        let { metadata } = result;

        // If filterColumns is specified filter metadata columns
        if (filterColumns !== undefined && filterColumns.length > 0) {
            metadata = {
                ...metadata,
                columns: metadata.columns.filter((col) =>
                    filterColumns
                        .map((fCol) => fCol.toLowerCase())
                        .includes(col.name.toLowerCase()),
                ),
            };
        }

        // Save metadata
        this.openedFilesMetadata[fileId] = metadata;
        // Update last modified time and file size
        file.lastModified = result.lastModified;
        if (result.size !== undefined) {
            file.size = result.size;
        }

        return metadata;
    };

    private getMetadataLocal = async (
        fileId: string,
        forceReload?: boolean,
    ): Promise<{
        metadata: DatasetJsonMetadata;
        lastModified: number;
        size?: number;
    } | null> => {
        const result = await window.electron.getMetadata(fileId, forceReload);
        return result;
    };

    private getMetadataRemote = async (
        fileId: string,
    ): Promise<{
        metadata: DatasetJsonMetadata;
        lastModified: number;
        size?: number;
    } | null> => {
        let result: {
            metadata: DatasetJsonMetadata;
            lastModified: number;
            size?: number;
        } | null;
        const file = this.openedFiles.find((item) => item.fileId === fileId);

        if (file === undefined) {
            return null;
        }

        const requestOptions = {
            method: 'GET',
            headers: {
                Accept: 'application/json',
            },
        };
        const requestResponse = await window.electron.fetch(
            `${file.path}?metadata=true`,
            requestOptions,
        );

        if ([200, 204].includes(requestResponse.status)) {
            const metadata =
                requestResponse.response as unknown as DatasetJsonMetadata;
            const lastModified = new Date(
                metadata.datasetJSONCreationDateTime,
            ).getTime();
            result = {
                metadata,
                lastModified,
            };
        } else {
            result = null;
        }

        return result;
    };

    // Get dataset data
    public getObservations = async (
        fileId: string,
        start: number,
        length: number,
        settings: ISettings,
        filterColumns?: string[],
        filterData?: BasicFilter,
        _requestReason?: RequestReason,
        keepOpenedData: boolean = false,
        skipStoreUpdate: boolean = false,
    ): Promise<ITableRow[]> => {
        const file = this.openedFiles.find(
            (fileItem) => fileItem.fileId === fileId,
        );
        if (file === undefined) {
            throw new Error(
                'Trying to read metadata from the file which is not opened',
            );
        }

        // Get metadata
        const metadata = await this.getMetadata(fileId);
        if (metadata === null) {
            return [];
        }

        let result: ItemDataArray[] | null;
        try {
            if (file.mode === 'remote') {
                result = await this.getObservationsRemote(
                    fileId,
                    start,
                    length,
                    filterData,
                    metadata.columns,
                );
            } else {
                result = await this.getObservationsLocal(
                    fileId,
                    start,
                    length,
                    filterColumns,
                    filterData,
                    metadata.columns,
                );
            }
        } catch (error) {
            result = null;
        }

        if (result === null) {
            return [];
        }

        let metadataFiltered = metadata;
        if (filterColumns !== undefined) {
            metadataFiltered = {
                ...metadata,
                columns: metadata.columns.filter((col) =>
                    filterColumns
                        .map((fCol) => fCol.toLowerCase())
                        .includes(col.name.toLowerCase()),
                ),
            };
        }

        // Transform data
        const transformedData = transformData(
            result,
            metadataFiltered,
            settings,
            start,
            'object',
        ).data;

        if (!skipStoreUpdate) {
            // TODO: small datasets can be kept without resettings by default
            if (!keepOpenedData) {
                this.openedFilesData = {};
            }
            this.openedFilesData[fileId] = transformedData;

            store.dispatch(
                setLoadedRecords({ fileId, records: transformedData.length }),
            );
        }

        return transformedData;
    };

    private getObservationsLocal = async (
        fileId: string,
        start: number,
        length: number,
        filterColumns?: string[],
        filterData?: BasicFilter,
        columns?: ColumnMetadata[],
    ) => {
        const result = await window.electron.getData(
            fileId,
            start,
            length,
            filterColumns,
            filterData,
            columns,
        );
        return result;
    };

    private getObservationsRemote = async (
        fileId: string,
        offset?: number,
        limit?: number,
        filterData?: BasicFilter,
        columns?: ColumnMetadata[],
    ): Promise<ItemDataArray[] | null> => {
        let result: ItemDataArray[] | null;
        const file = this.openedFiles.find((item) => item.fileId === fileId);

        if (file === undefined) {
            return null;
        }

        const requestOptions = {
            method: 'GET',
            headers: {
                Accept: 'application/json',
            },
        };

        let url: string = `${file.path}`;
        const params: string[] = [];
        if (limit !== undefined) {
            params.push(`limit=${limit}`);
        }
        if (offset !== undefined) {
            params.push(`offset=${offset}`);
        }
        if (params.length > 0) {
            url += `?${params.join('&')}`;
        }

        const requestResponse = await window.electron.fetch(
            url,
            requestOptions,
        );

        if ([200, 204].includes(requestResponse.status)) {
            result = requestResponse.response
                .rows as unknown as ItemDataArray[];
        } else {
            result = null;
        }

        if (
            filterData !== undefined &&
            columns !== undefined &&
            result !== null
        ) {
            const filter = new Filter('dataset-json1.1', columns, filterData);
            result = filter.filterDataframe(result);
        }
        return result;
    };

    public countFilteredRecords = async (
        fileId: string,
        filterData?: BasicFilter,
    ): Promise<number | null> => {
        const file = this.openedFiles.find(
            (fileItem) => fileItem.fileId === fileId,
        );
        if (file === undefined || file.mode === 'remote') {
            return null;
        }
        const metadata = await this.getMetadata(fileId);
        if (metadata === null) {
            return null;
        }
        try {
            return await window.electron.countFilteredRecords(
                fileId,
                filterData,
                metadata.columns,
            );
        } catch (error) {
            return null;
        }
    };

    public getUniqueValues = async ({
        fileId,
        columnIds,
        limit,
        addCount,
        getAllValues,
        metadata,
        settings,
    }: {
        fileId: string;
        columnIds: string[];
        limit?: number;
        addCount: boolean;
        getAllValues: boolean;
        metadata?: DatasetJsonMetadata;
        settings?: ISettings;
    }): Promise<{
        [columnId: string]: {
            values: TableRowValue[];
            counts: { [value: string]: number };
        };
    }> => {
        // Check if the data is already loaded and no filter is needed
        const result = {};
        columnIds.forEach((columnId) => {
            result[columnId] = {
                values: [],
                counts: {},
            };
        });

        const fullyLoaded = this.isFullyLoaded(fileId);

        if (fullyLoaded || getAllValues === false) {
            columnIds.forEach((columnId) => {
                const uniqueValues = this.openedFilesData[fileId]
                    .map((row) => row[columnId])
                    .filter(
                        (value, index, self) => self.indexOf(value) === index,
                    )
                    .sort();
                result[columnId] = {
                    values: uniqueValues,
                    counts: {},
                };
            });
            // Get counts if needed
            if (addCount) {
                columnIds.forEach((columnId) => {
                    const counts = {};
                    this.openedFilesData[fileId].forEach((row) => {
                        const rawValue = row[columnId];
                        const value =
                            rawValue === null ? 'null' : String(rawValue);
                        if (counts[value] === undefined) {
                            counts[value] = 1;
                        } else {
                            counts[value] += 1;
                        }
                    });
                    // Sort by counts
                    result[columnId].counts = Object.fromEntries(
                        Object.entries(counts).sort(
                            ([, a], [, b]): number =>
                                (b as number) - (a as number),
                        ),
                    );
                });
            }
            if (limit !== undefined) {
                columnIds.forEach((columnId) => {
                    result[columnId].values = result[columnId].values.slice(
                        0,
                        limit,
                    );
                    result[columnId].counts = Object.fromEntries(
                        Object.entries(result[columnId].counts).slice(0, limit),
                    );
                });
            }
        }

        if (!fullyLoaded && getAllValues) {
            // Get unique values from the file
            const file = this.openedFiles.find(
                (fileItem) => fileItem.fileId === fileId,
            );
            if (file === undefined) {
                throw new Error(
                    'Trying to get unique values from the file which is not opened',
                );
            }
            const uniqueValues = await window.electron.getUniqueValues(
                fileId,
                columnIds,
                limit,
                addCount,
            );
            if (uniqueValues === null) {
                return result;
            }
            // We need to transform the values according to settings
            if (settings !== undefined && metadata !== undefined) {
                Object.keys(uniqueValues).forEach((columnId) => {
                    const tableData = uniqueValues[columnId].values.map(
                        (value) => [value],
                    );
                    const tableMetadata: DatasetJsonMetadata = {
                        ...metadata,
                        columns: metadata.columns.filter(
                            (col) => col.name === columnId,
                        ),
                    };
                    const transformedData = transformData(
                        tableData,
                        tableMetadata,
                        settings,
                        0,
                        'array',
                    );
                    if (transformedData.isTransformed) {
                        const valueMap = new Map<
                            TableRowValue,
                            TableRowValue
                        >();
                        const { values, counts } = uniqueValues[columnId];
                        const newValues: TableRowValue[] = [];
                        transformedData.data.forEach((row, index) => {
                            valueMap.set(String(values[index]), String(row[0]));
                            newValues.push(row[0]);
                        });
                        uniqueValues[columnId].values = newValues;

                        if (addCount) {
                            // Remap keys in counts
                            const newCounts = {};
                            Object.entries(counts).forEach(([value, count]) => {
                                newCounts[String(valueMap.get(String(value)))] =
                                    count;
                            });
                            uniqueValues[columnId].counts = newCounts;
                        }
                    }
                });
            }

            return uniqueValues;
        }

        return result;
    };

    // Close file
    public close = async (fileId: string): Promise<boolean> => {
        const file = this.openedFiles.find(
            (fileItem) => fileItem.fileId === fileId,
        );
        if (file === undefined) {
            throw new Error('Trying to close file which is not opened');
        }
        if (this.openedFilesMetadata[fileId] !== undefined) {
            delete this.openedFilesMetadata[fileId];
        }
        if (this.openedFilesData[fileId] !== undefined) {
            delete this.openedFilesData[fileId];
        }
        const fileIndex = this.openedFiles.findIndex(
            (openFile) => openFile.fileId === fileId,
        );
        if (fileIndex !== -1) {
            this.openedFiles.splice(fileIndex, 1);
        }
        if (file.mode === 'remote') {
            return this.closeRemote(fileId);
        }
        return this.closeLocal(fileId);
    };

    private closeLocal = async (fileId: string): Promise<boolean> => {
        const result = await window.electron.closeFile(fileId, 'local');
        return result;
    };

    private closeRemote = async (fileId: string): Promise<boolean> => {
        try {
            const requestOptions = {
                method: 'DELETE',
            };
            const requestResponse = await fetch(
                `http://localhost:8000/jsons/${fileId}`,
                requestOptions,
            );
            if ([200, 204].includes(requestResponse.status)) {
                // Closed succussfully
                return true;
            }
        } catch (error) {
            // Handle exception
        }
        return false;
    };

    // Reload file
    public reloadFile = async (
        fileId: string,
    ): Promise<IOpenFileWithMetadata | null> => {
        // Check if file is opened;
        const file = this.openedFiles.find(
            (fileItem) => fileItem.fileId === fileId,
        );
        if (file === undefined) {
            throw new Error('Trying to reload file which is not opened');
        }

        // Clean loaded content for the file;
        if (this.openedFilesMetadata[fileId] !== undefined) {
            delete this.openedFilesMetadata[fileId];
        }
        if (this.openedFilesData[fileId] !== undefined) {
            // Delete the current data. Request to reload it will come from the render
            delete this.openedFilesData[fileId];
        }
        // Reload file
        const newMetadata = await this.getMetadata(fileId, undefined, true);
        if (newMetadata === null) {
            throw new Error('Failed to reload file metadata');
        } else {
            this.openedFilesMetadata[fileId] = newMetadata;
        }
        // getMetadata updates last modified time
        return {
            ...file,
            lastModified: file.lastModified || 0,
            metadata: newMetadata,
        };
    };

    // Get all opened files
    public getOpenedFiles = (fileId?: string): ApiOpenedFileWithMetadata[] => {
        // If fileId is not specified return all opened files
        return this.openedFiles
            .filter((file) => (fileId ? file.fileId === fileId : true))
            .map((file) => {
                const metadata = this.openedFilesMetadata[file.fileId];
                return {
                    fileId: file.fileId,
                    name: metadata?.name,
                    label: metadata?.label || '',
                    mode: file.mode,
                    nCols: metadata?.columns.length || 0,
                    records: metadata?.records || 0,
                    type: file.type,
                    path: file.path,
                    lastModified: file.lastModified || 0,
                    size: file.size,
                    compareId: file.compareId,
                };
            });
    };

    // Check if a file is fully loaded
    public isFullyLoaded = (fileId: string): boolean => {
        if (this.openedFilesMetadata[fileId] === undefined) {
            throw new Error(
                'Trying to check if file is fully loaded and it is not opened',
            );
        }

        return (
            this.openedFilesMetadata[fileId].records ===
            this.openedFilesData[fileId]?.length
        );
    };

    public getOpenedFileMetadata = (fileId: string): DatasetJsonMetadata => {
        if (this.openedFilesMetadata[fileId] === undefined) {
            throw new Error(
                'Trying to read metadata from the file which is not opened',
            );
        }
        return this.openedFilesMetadata[fileId];
    };

    // Read column metadata from a file path without opening it in the viewer
    public getFileColumns = async (
        filePath: string,
    ): Promise<ItemDescription[]> => {
        const { settings } = store.getState();
        return window.electron.getFileColumns(
            filePath,
            settings.other.inEncoding,
            settings.other.useReadStatForXptV5,
        );
    };

    public getOpenedFileData = (fileId: string): ITableRow[] => {
        if (this.openedFilesData[fileId] === undefined) {
            throw new Error(
                'Trying to read data from the file which is not opened',
            );
        }
        return this.openedFilesData[fileId];
    };

    // Load local store
    public loadLocalStore = async (): Promise<ILocalStore> => {
        const result = await window.electron.loadLocalStore();
        return result;
    };

    // Save local store
    public saveLocalStore = async ({ reduxStore }: { reduxStore: IStore }) => {
        window.electron.saveLocalStore({ reduxStore });
    };

    // Check for updates
    public checkUpdates = async () => {
        const result = await window.electron.checkForUpdates();
        return result;
    };

    // Download update
    public downloadUpdate = async () => {
        const result = await window.electron.downloadUpdate();
        return result;
    };

    // Select files
    public openFileDialog = async (options?: {
        multiple?: boolean;
        initialFolder?: string;
        filters?: Array<{ name: string; extensions: string[] }>;
    }) => {
        const {
            multiple = false,
            initialFolder,
            filters = [{ name: 'All Files', extensions: ['*'] }],
        } = options || {};
        const result = await window.electron.openFileDialog({
            multiple,
            initialFolder,
            filters,
        });
        return result;
    };

    public openDirectoryDialog = async (
        initialFolder: string | null = null,
    ) => {
        const result = await window.electron.openDirectoryDialog(initialFolder);
        return result;
    };

    // Retrieve datasets via API
    public getApiAbout = async (
        apiRecord: IApiRecord,
    ): Promise<IApiAbout | null> => {
        let result: IApiAbout | null;

        try {
            const requestOptions = {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                },
            };
            const requestResponse = await window.electron.fetch(
                `${apiRecord.address}/about`,
                requestOptions,
            );

            if ([200, 204].includes(requestResponse.status)) {
                result = requestResponse.response as unknown as IApiAbout;
            } else {
                result = null;
            }
        } catch (error) {
            result = null;
        }
        return result;
    };

    public getApiStudies = async (
        apiRecord: IApiRecord,
    ): Promise<IApiStudy[] | null> => {
        let result: IApiStudy[] | null;

        try {
            const requestOptions = {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                },
            };
            const requestResponse = await window.electron.fetch(
                `${apiRecord.address}/studies`,
                requestOptions,
            );

            if ([200, 204].includes(requestResponse.status)) {
                result = requestResponse.response as unknown as IApiStudy[];
            } else {
                result = null;
            }
        } catch (error) {
            result = null;
        }
        return result;
    };

    public getApiDatasets = async (
        api: IApiRecord,
        study: IApiStudy,
    ): Promise<IApiStudyDataset[] | null> => {
        let result: IApiStudyDataset[] | null;

        try {
            const requestOptions = {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                },
            };
            const requestResponse = await window.electron.fetch(
                `${api.address}${study.href}/datasets`,
                requestOptions,
            );

            if ([200, 204].includes(requestResponse.status)) {
                result = requestResponse.response
                    .datasets as unknown as IApiStudyDataset[];
            } else {
                result = null;
            }
        } catch (error) {
            result = null;
        }
        return result;
    };

    // Tasks
    public startTask = async (task: MainTask) => {
        const result = await window.electron.startTask(task);
        return result;
    };

    public stopTask = async (id: string) => {
        const result = window.electron.stopTask(id);
        return result;
    };

    public subscribeToTaskProgress = (
        callback: (info: TaskProgress) => void,
    ): (() => void) => {
        return window.electron.onTaskProgress(callback);
    };

    public cleanTaskProgressListeners = () => {
        window.electron.cleanTaskProgressListeners();
    };

    // Validation
    public startValidation = async ({
        files,
        configuration,
        settings,
        validationId,
    }: {
        files: ValidationTaskFile[];
        configuration: ValidatorConfig;
        settings: ISettings;
        validationId: string;
    }): Promise<boolean | { error: string }> => {
        return startValidation(this, {
            files,
            configuration,
            settings,
            validationId,
        });
    };

    public deleteValidationReport = async (
        fileName: string,
    ): Promise<boolean> => {
        return deleteValidationReport(fileName);
    };

    public getValidationReport = async (
        fileName: string,
    ): Promise<ParsedValidationReport | null> => {
        return getValidationReport(fileName);
    };

    public downloadValidationReport = async (
        fileName: string,
        initialFolder?: string,
    ): Promise<string | false> => {
        return downloadValidationReport(fileName, initialFolder);
    };

    public showValidationLog = async (
        logFileName: string,
    ): Promise<boolean> => {
        return showValidationLog(logFileName);
    };

    public compareValidationReports = async (
        fileNameBase: string,
        fileNameComp: string,
    ): Promise<ValidationReportCompare | null> => {
        return compareValidationReports(fileNameBase, fileNameComp);
    };

    public loadValidationReports = async (): Promise<{
        [id: string]: ValidationRunReport;
    }> => {
        if (!this.loadingValidationReportsPromise) {
            this.loadingValidationReportsPromise = window.electron
                .loadValidationReports()
                .finally(() => {
                    this.loadingValidationReportsPromise = null;
                });
        }
        return this.loadingValidationReportsPromise;
    };

    public saveValidationReport = async (
        report: ValidationRunReport,
    ): Promise<void> => {
        await window.electron.saveValidationReport(report);
    };

    public removeValidationReport = async (reportId: string): Promise<void> => {
        await window.electron.removeValidationReport(reportId);
    };

    // Misc
    public getAppVersion = async (): Promise<string> => {
        const result = await window.electron.getAppVersion();
        return result;
    };

    public openInNewWindow = async (
        filePath: string,
        position?: 'top' | 'bottom' | 'left' | 'right',
        props?: NewWindowProps,
    ): Promise<void> => {
        // Save settings to local store, so that new window uses the same settings
        const state = dehydrateState(store.getState());
        await this.saveLocalStore({ reduxStore: state });
        // Open dataset in new window
        await window.electron.openInNewWindow(filePath, position, props);
    };

    public resizeWindow = async (
        position: 'top' | 'bottom' | 'left' | 'right',
    ): Promise<void> => {
        await window.electron.resizeWindow(position);
    };

    public setZoom = async (level: number): Promise<void> => {
        await window.electron.setZoom(level);
    };

    public getZoom = async (): Promise<number> => {
        return window.electron.getZoom();
    };

    public onFileOpen = (
        callback: (filePath: string, newWindowProps?: NewWindowProps) => void,
    ) => {
        window.electron.onFileOpen(callback);
    };

    public removeFileOpenListener = () => {
        window.electron.removeFileOpenListener();
    };

    public onFileChanged = (callback: (event: FileWatcherEvent) => void) => {
        window.electron.onFileChanged(callback);
    };

    public removeFileChangedListener = () => {
        window.electron.removeFileChangedListener();
    };

    public writeToClipboard = (text: string) => {
        window.electron.writeToClipboard(text);
    };

    public getFilesInfo = async (filePaths: string[]): Promise<FileInfo[]> => {
        const result = await window.electron.getFilesInfo(filePaths);
        return result;
    };

    public getFolderFiles = async (
        folderPath: string,
    ): Promise<FolderContents> => {
        const result = await window.electron.getFolderFiles(folderPath);
        return result;
    };

    // Define XML
    public openDefineXml = async (
        filePath?: string,
    ): Promise<DefineFileInfo | null> => {
        // Check if the file is already open
        let defineFileInfo: DefineFileInfo | null = null;
        if (filePath !== undefined) {
            const foundDefine = this.openedDefines.find(
                (define) => define.fullPath === filePath,
            );
            if (foundDefine !== undefined) {
                defineFileInfo =
                    this.openedDefines.find(
                        (define) => define.fullPath === filePath,
                    ) || null;
            }
        }

        // If the file is already open return the info
        if (defineFileInfo !== null) {
            return defineFileInfo;
        }

        // Open a new Define-XML file
        defineFileInfo = await window.electron.openDefineXml(filePath);
        if (defineFileInfo !== null) {
            this.openedDefines.push(defineFileInfo);
        }
        return defineFileInfo;
    };

    public getOpenedDefineFiles = (): DefineFileInfo[] => {
        return this.openedDefines;
    };

    public getDefineXmlContent = async (
        fileId: string,
    ): Promise<DefineXmlContent | { error: string }> => {
        // Check if the content is already loaded
        if (this.openedDefineContents[fileId] !== undefined) {
            return this.openedDefineContents[fileId];
        }
        const content = await window.electron.getDefineXmlContent(fileId);
        if ('error' in content) {
            return content;
        }
        this.openedDefineContents[fileId] = content;
        return content;
    };

    public closeDefineXml = async (fileId: string): Promise<boolean> => {
        const result = await window.electron.closeDefineXml(fileId);
        if (result) {
            delete this.openedDefineContents[fileId];
            this.openedDefines = this.openedDefines.filter(
                (define) => define.fileId !== fileId,
            );
        }
        return result;
    };

    public saveDefineXmlAsHtml = async (
        filePath: string,
        customStylesheetPath?: string,
    ): Promise<SaveDefineHtmlResult> => {
        if (customStylesheetPath === undefined) {
            return window.electron.saveDefineXmlAsHtml(filePath);
        }
        return window.electron.saveDefineXmlAsHtml(
            filePath,
            customStylesheetPath,
        );
    };

    public openFileInDefaultApp = async (filePath: string): Promise<string> => {
        const result = await window.electron.openInDefaultApplication(filePath);
        return result;
    };

    // Search in page
    public searchInPage = async (searchTerm: string): Promise<void> => {
        await window.electron.searchInPage(searchTerm);
    };

    public searchInPageNext = async (searchTerm: string): Promise<void> => {
        await window.electron.searchInPageNext(searchTerm);
    };

    public searchInPagePrevious = async (searchTerm: string): Promise<void> => {
        await window.electron.searchInPagePrevious(searchTerm);
    };

    public clearSearchResults = async (): Promise<void> => {
        await window.electron.clearSearchResults();
    };

    // Miscellaneous
    public getPathForFile = (file: File): string => {
        return window.electron.pathForFile(file);
    };

    public isDevelopment = (): boolean => {
        return window.electron.isDevelopment;
    };

    public getDeveloperInfo = async (): Promise<{
        [key: string]: string | number;
    }> => {
        const result = await window.electron.getDeveloperInfo();
        return result;
    };

    public openDevTools = async (): Promise<void> => {
        await window.electron.openDevTools();
    };
}

export default ApiService;
