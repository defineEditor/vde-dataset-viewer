import { DatasetReadStat } from 'js-stream-statdata';
import DatasetXpt from 'xport-js';

// Determine whether an XPT file should be read with DatasetXpt (xport-js)
// rather than DatasetReadStat.
export const shouldUseDatasetXpt = (
    filePath: string,
    useReadStatForXptV5 = false,
): boolean => {
    if (useReadStatForXptV5) {
        return false;
    }
    const check = new DatasetReadStat(filePath);
    return check.getFormat() === 'xpt-v5';
};

// Create the appropriate dataset reader for an XPT file.
export const createXptReader = (
    filePath: string,
    useReadStatForXptV5 = false,
): DatasetXpt | DatasetReadStat =>
    shouldUseDatasetXpt(filePath, useReadStatForXptV5)
        ? new DatasetXpt(filePath)
        : new DatasetReadStat(filePath);
