import initialState, { data, ui, api } from '@redux/initialState';
import { IStore, IUi, IApi, IData, ILocalStore } from '@interfaces/common';
import store from '@redux/store';

// In case new state slices are added, the previous state will be merged with the new version to add all required attributes
const mergeDefaults = (
    state: Record<string, unknown>,
    defaultState: Record<string, unknown>,
): Record<string, unknown> => {
    if (state === null || state === undefined) {
        return defaultState;
    }
    const newState = { ...state };
    Object.keys(defaultState).forEach((attr) => {
        if (
            !!defaultState[attr] &&
            (defaultState[attr] as Record<string, unknown>).constructor ===
                Object
        ) {
            newState[attr] = mergeDefaults(
                newState[attr] as Record<string, unknown>,
                defaultState[attr] as Record<string, unknown>,
            );
        } else if (state[attr] === undefined) {
            newState[attr] = defaultState[attr];
        }
    });
    return newState;
};

export const safeLoadState = (state: IStore): IStore => {
    try {
        return mergeDefaults(
            state as unknown as Record<string, unknown>,
            initialState as unknown as Record<string, unknown>,
        ) as unknown as IStore;
    } catch (err) {
        return initialState;
    }
};

export const dehydrateState = (state: IStore): IStore => {
    // Remove some things, which should not be kept between sessions
    const newData: IData = { ...state.data };
    // Reset opened files
    newData.loadedRecords = data.loadedRecords;
    // Remove filter if it was applied
    newData.filterData = { ...newData.filterData, currentFilter: {} };
    // Reset compare data, keep only recent compares
    newData.compare = {
        ...data.compare,
        recentCompares: newData.compare.recentCompares,
    };
    // Remove validation filter, loaded reports, and current report
    newData.validator = {
        ...newData.validator,
        reports: {},
        reportsLoaded: false,
        reportFilters: {},
        reportData: {},
        selectedFiles: [],
        configuration: {
            ...state.data.validator.configuration,
            defineXmlPath: '',
        },
    };
    // Remove all comparison data
    newData.compare = {
        ...newData.compare,
        data: {},
    };
    // Keep zoom level between sessions
    const newUi: IUi = {
        ...ui,
        appBarExpanded: state.ui.appBarExpanded,
        validation: {},
        validationPage: {
            ...state.ui.validationPage,
            currentReportId: null,
            currentTab: 'validation',
            currentReportTab: 'overview',
        },
        zoomLevel: state.ui.zoomLevel,
        dataSettings: {},
    };
    // Remove all but API records
    const newApi: IApi = { ...api, apiRecords: state.api.apiRecords };

    return { ...state, ui: newUi, data: newData, api: newApi };
};

interface LocalStoreSaver {
    saveLocalStore: (localStore: ILocalStore) => Promise<void>;
}

export const saveStore = async (apiService: LocalStoreSaver) => {
    const state = dehydrateState(store.getState());
    if (state) {
        await apiService.saveLocalStore({
            reduxStore: state,
        });
    }
};
