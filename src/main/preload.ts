import {
    contextBridge,
    ipcRenderer,
    IpcRendererEvent,
    webUtils,
} from 'electron';
import {
    TaskProgress,
    NewWindowProps,
    FileWatcherEvent,
    IUiSnackbar,
} from '@interfaces/common';
import { ElectronApi, Channels } from '@interfaces/electron.api';
import getMemoryInfo from '@utils/getMemoryInfo';

const openFile: ElectronApi['openFile'] = (mode, fileSettings) =>
    ipcRenderer.invoke('main:openFile', mode, fileSettings);

const writeToClipboard: ElectronApi['writeToClipboard'] = (text) =>
    ipcRenderer.invoke('main:writeToClipboard', text);

const closeFile: ElectronApi['closeFile'] = (fileId, mode) =>
    ipcRenderer.invoke('main:closeFile', fileId, mode);

const getMetadata: ElectronApi['getMetadata'] = (fileId, forceReload) =>
    ipcRenderer.invoke('read:getMetadata', fileId, forceReload);

const getFileColumns: ElectronApi['getFileColumns'] = (
    filePath,
    encoding,
    useReadStatForXptV5,
) =>
    ipcRenderer.invoke(
        'read:getFileColumns',
        filePath,
        encoding,
        useReadStatForXptV5,
    );

const getData: ElectronApi['getData'] = (
    fileId,
    start,
    length,
    filterColumns,
    filterData,
    columns,
) =>
    ipcRenderer.invoke(
        'read:getObservations',
        fileId,
        start,
        length,
        filterColumns,
        filterData,
        columns,
    );

const countFilteredRecords: ElectronApi['countFilteredRecords'] = (
    fileId,
    filterData,
    columns,
) =>
    ipcRenderer.invoke(
        'read:countFilteredRecords',
        fileId,
        filterData,
        columns,
    );

const getUniqueValues: ElectronApi['getUniqueValues'] = (
    fileId,
    columnIds,
    limit,
    addCount,
) =>
    ipcRenderer.invoke(
        'read:getUniqueValues',
        fileId,
        columnIds,
        limit,
        addCount,
    );

const saveLocalStore: ElectronApi['saveLocalStore'] = (localStore) =>
    ipcRenderer.invoke('store:save', localStore);

const loadLocalStore: ElectronApi['loadLocalStore'] = () =>
    ipcRenderer.invoke('store:load');

const loadValidationReports: ElectronApi['loadValidationReports'] = () =>
    ipcRenderer.invoke('store:loadReports');

const saveValidationReport: ElectronApi['saveValidationReport'] = (report) =>
    ipcRenderer.invoke('store:saveReport', report);

const removeValidationReport: ElectronApi['removeValidationReport'] = (
    reportId,
) => ipcRenderer.invoke('store:removeReport', reportId);

const checkForUpdates: ElectronApi['checkForUpdates'] = () =>
    ipcRenderer.invoke('main:checkForUpdates');

const downloadUpdate: ElectronApi['downloadUpdate'] = () =>
    ipcRenderer.invoke('main:downloadUpdate');

const onSaveStore: ElectronApi['onSaveStore'] = (callback) => {
    ipcRenderer.on('renderer:saveStore', async () => {
        await callback();
        ipcRenderer.send('main:storeSaved');
    });
};

const onSnackbarMessage: ElectronApi['onSnackbarMessage'] = (callback) => {
    ipcRenderer.on(
        'renderer:snackbarMessage',
        (_event: IpcRendererEvent, data: IUiSnackbar) => {
            callback(data);
        },
    );
};

const onFileOpen: ElectronApi['onFileOpen'] = (callback) => {
    ipcRenderer.on(
        'renderer:openFile',
        (
            _event: IpcRendererEvent,
            filePath: string,
            props?: NewWindowProps,
        ) => {
            callback(filePath, props);
        },
    );
};

const removeFileOpenListener: ElectronApi['removeFileOpenListener'] = () => {
    ipcRenderer.removeAllListeners('renderer:openFile');
};

const onFileChanged: ElectronApi['onFileChanged'] = (callback) => {
    ipcRenderer.on(
        'renderer:fileChanged',
        (_event: IpcRendererEvent, watchEvent: FileWatcherEvent) => {
            callback(watchEvent);
        },
    );
};

const removeFileChangedListener: ElectronApi['removeFileChangedListener'] =
    () => {
        ipcRenderer.removeAllListeners('renderer:fileChanged');
    };

const pathForFile: ElectronApi['pathForFile'] = (file) =>
    webUtils.getPathForFile(file);

const fetch: ElectronApi['fetch'] = (input, init) =>
    ipcRenderer.invoke('main:fetch', input, init);

const openFileDialog: ElectronApi['openFileDialog'] = (options) =>
    ipcRenderer.invoke('main:openFileDialog', options);

const openDirectoryDialog: ElectronApi['openDirectoryDialog'] = (
    initialFolder,
) => ipcRenderer.invoke('main:openDirectoryDialog', initialFolder);

const getFilesInfo: ElectronApi['getFilesInfo'] = (filePaths) =>
    ipcRenderer.invoke('main:getFilesInfo', filePaths);

const getFolderFiles: ElectronApi['getFolderFiles'] = (folderPath) =>
    ipcRenderer.invoke('main:getFolderFiles', folderPath);

const deleteValidationReport: ElectronApi['deleteValidationReport'] = (
    fileName,
) => ipcRenderer.invoke('main:deleteValidationReport', fileName);

const compareValidationReports: ElectronApi['compareValidationReports'] = (
    fileNameBase,
    fileNameComp,
) =>
    ipcRenderer.invoke(
        'main:compareValidationReports',
        fileNameBase,
        fileNameComp,
    );

const showValidationLog: ElectronApi['showValidationLog'] = (logFileName) =>
    ipcRenderer.invoke('main:showValidationLog', logFileName);

const getValidationReport: ElectronApi['getValidationReport'] = (fileName) =>
    ipcRenderer.invoke('main:getValidationReport', fileName);

const downloadValidationReport: ElectronApi['downloadValidationReport'] = (
    fileName,
    initialFolder,
) =>
    ipcRenderer.invoke(
        'main:downloadValidationReport',
        fileName,
        initialFolder,
    );

const isWindows: ElectronApi['isWindows'] = process.platform === 'win32';

const isDevelopment: ElectronApi['isDevelopment'] =
    process.env.NODE_ENV === 'development';

const getDeveloperInfo: ElectronApi['getDeveloperInfo'] = async () => {
    const renderInfo = await getMemoryInfo('renderer');
    const mainInfo = await ipcRenderer.invoke('main:getDeveloperInfo');
    const rendererInfo = {
        isDev: String(isDevelopment),
        ...renderInfo,
    };
    return { ...rendererInfo, ...mainInfo };
};

const startTask: ElectronApi['startTask'] = (task) =>
    ipcRenderer.invoke('main:startTask', task);

const stopTask: ElectronApi['stopTask'] = (id) =>
    ipcRenderer.invoke('main:stopTask', id);

const onTaskProgress: ElectronApi['onTaskProgress'] = (callback) => {
    const subscription = (_event: IpcRendererEvent, info: TaskProgress) =>
        callback(info);
    ipcRenderer.on('renderer:taskProgress', subscription);
    return () => {
        ipcRenderer.removeListener('renderer:taskProgress', subscription);
    };
};

const cleanTaskProgressListeners: ElectronApi['cleanTaskProgressListeners'] =
    () => {
        ipcRenderer.removeAllListeners('renderer:taskProgress');
    };

const getAppVersion: ElectronApi['getAppVersion'] = () =>
    ipcRenderer.invoke('main:getVersion');

const openInNewWindow: ElectronApi['openInNewWindow'] = (
    filePath,
    position,
    props,
) => ipcRenderer.invoke('main:openInNewWindow', filePath, position, props);

const resizeWindow: ElectronApi['resizeWindow'] = (position) =>
    ipcRenderer.invoke('main:resizeWindow', position);

const setZoom: ElectronApi['setZoom'] = (zoomLevel) =>
    ipcRenderer.invoke('main:setZoom', zoomLevel);

const getZoom: ElectronApi['getZoom'] = () =>
    ipcRenderer.invoke('main:getZoom');

const openDefineXml: ElectronApi['openDefineXml'] = (filePath) =>
    ipcRenderer.invoke('main:openDefineXml', filePath);

const getDefineXmlContent: ElectronApi['getDefineXmlContent'] = (fileId) =>
    ipcRenderer.invoke('main:getDefineXmlContent', fileId);

const closeDefineXml: ElectronApi['closeDefineXml'] = (fileId) =>
    ipcRenderer.invoke('main:closeDefineXml', fileId);

const saveDefineXmlAsHtml: ElectronApi['saveDefineXmlAsHtml'] = (
    filePath,
    customStylesheetPath,
) =>
    typeof customStylesheetPath === 'string'
        ? ipcRenderer.invoke(
              'main:saveDefineXmlAsHtml',
              filePath,
              customStylesheetPath,
          )
        : ipcRenderer.invoke('main:saveDefineXmlAsHtml', filePath);

const openInDefaultApplication: ElectronApi['openInDefaultApplication'] = (
    filePath,
) => ipcRenderer.invoke('main:openInDefaultApplication', filePath);

const searchInPage: ElectronApi['searchInPage'] = (searchTerm) =>
    ipcRenderer.invoke('main:searchInPage', searchTerm);

const searchInPageNext: ElectronApi['searchInPageNext'] = (searchTerm) =>
    ipcRenderer.invoke('main:searchInPageNext', searchTerm);

const searchInPagePrevious: ElectronApi['searchInPagePrevious'] = (
    searchTerm,
) => ipcRenderer.invoke('main:searchInPagePrevious', searchTerm);

const clearSearchResults: ElectronApi['clearSearchResults'] = () =>
    ipcRenderer.invoke('main:clearSearchResults');

const openDevTools: ElectronApi['openDevTools'] = () =>
    ipcRenderer.invoke('main:openDevTools');

contextBridge.exposeInMainWorld('electron', {
    openFile,
    writeToClipboard,
    closeFile,
    getMetadata,
    getFileColumns,
    getData,
    countFilteredRecords,
    getUniqueValues,
    saveLocalStore,
    loadLocalStore,
    loadValidationReports,
    saveValidationReport,
    removeValidationReport,
    checkForUpdates,
    downloadUpdate,
    onSaveStore,
    onSnackbarMessage,
    onFileOpen,
    removeFileOpenListener,
    onFileChanged,
    removeFileChangedListener,
    pathForFile,
    fetch,
    openFileDialog,
    openDirectoryDialog,
    getFilesInfo,
    getFolderFiles,
    deleteValidationReport,
    compareValidationReports,
    showValidationLog,
    getValidationReport,
    downloadValidationReport,
    isWindows,
    isDevelopment,
    getDeveloperInfo,
    startTask,
    stopTask,
    onTaskProgress,
    cleanTaskProgressListeners,
    getAppVersion,
    openInNewWindow,
    resizeWindow,
    setZoom,
    getZoom,
    openDefineXml,
    getDefineXmlContent,
    closeDefineXml,
    saveDefineXmlAsHtml,
    openInDefaultApplication,
    searchInPage,
    searchInPageNext,
    searchInPagePrevious,
    clearSearchResults,
    openDevTools,
    ipcRenderer: {
        sendMessage(channel: Channels, args: unknown[]) {
            ipcRenderer.send(channel, args);
        },
        on(channel: Channels, func: (..._args: unknown[]) => void) {
            const subscription = (
                _event: IpcRendererEvent,
                ...args: unknown[]
            ) => func(...args);
            ipcRenderer.on(channel, subscription);

            return () => ipcRenderer.removeListener(channel, subscription);
        },
        once(channel: Channels, func: (..._args: unknown[]) => void) {
            ipcRenderer.once(channel, (_event, ...args) => func(...args));
        },
    },
});
