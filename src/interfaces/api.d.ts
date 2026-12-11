import DatasetJson from 'js-stream-dataset-json';
import { InputFileExtension } from '@interfaces/main';

export type DatasetJsonMetadata = Awaited<
    ReturnType<InstanceType<typeof DatasetJson>['getMetadata']>
>;
export type DatasetJsonData = Awaited<
    ReturnType<InstanceType<typeof DatasetJson>['getData']>
>;

export {
    BasicFilter,
    Connector,
    FilterCondition,
    ColumnMetadata,
} from 'js-array-filter';

// NDJSON/DSJC are the same type as JSON (Dataset-JSON)
export type DataType = Exclude<InputFileExtension, 'ndjson' | 'dsjc'>;
export type DataMode = 'local' | 'remote';

export interface ApiOpenedFile {
    fileId: string;
    name: string;
    mode: DataMode;
    path: string;
    type: DataType;
    lastModified?: number;
    size?: number;
    compareId?: string;
}

export interface ApiOpenedFileWithMetadata extends ApiOpenedFile {
    nCols: number;
    label: string;
    records: number;
    lastModified: number;
}

export interface IOpenFile {
    fileId: string;
    type: DataType;
    path: string;
    lastModified: number;
    datasetNames?: string[];
    errorMessage?: string;
    size?: number;
    compareId?: string;
}

export interface IOpenFileWithMetadata extends IOpenFile {
    metadata: DatasetJsonMetadata;
}

export interface IApiStudyDataset {
    itemGroupOID: string;
    name: string;
    label: string;
    standard: string;
    records: number;
    href: string;
    datasetJSONCreationDateTime: string;
    filename: string;
}

export interface IApiStudy {
    studyOID: string;
    name: string;
    label: string;
    standards: string[];
    href: string;
    path: string;
    studyCreationDateTime: string;
    datasets?: IApiStudyDataset[];
}

export interface IApiAbout {
    lastUpdated: string;
    author: string;
    repo: string;
    links: {
        name: string;
        href: string;
    }[];
}

export interface IFetchResponse {
    status: number;
    response: Record<string, unknown>;
    errorMessage: string | null;
}

export interface ValidationTaskFile {
    filePath: string;
    fileName: string;
    extension: InputFileExtension;
}
