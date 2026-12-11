/* eslint-disable no-redeclare */
import {
    DatasetJsonMetadata,
    IHeaderCell,
    ISettings,
    ITableRow,
} from '@interfaces/common';
import { ItemDataArray } from 'js-stream-dataset-json';
import { handleTransformation } from '@utils/transformUtils';

function transformData(
    data: ItemDataArray[],
    metadata: DatasetJsonMetadata,
    settings: ISettings,
    start: number,
    type: 'array',
): {
    data: ItemDataArray[];
    isTransformed: boolean;
};

function transformData(
    data: ItemDataArray[],
    metadata: DatasetJsonMetadata,
    settings: ISettings,
    start: number,
    type: 'object',
): {
    data: ITableRow[];
    isTransformed: boolean;
};

function transformData(
    data: ItemDataArray[],
    metadata: DatasetJsonMetadata,
    settings: ISettings,
    start: number,
    type: 'array' | 'object',
): {
    data: ITableRow[] | ItemDataArray[];
    isTransformed: boolean;
} {
    // Inital rows;
    // If the data is rounded, round the numbers
    const colsToRound: number[] = [];
    if (settings.viewer.roundNumbers) {
        metadata.columns.forEach((column, index) => {
            if (['float', 'double', 'decimal'].includes(column.dataType)) {
                colsToRound.push(index);
            }
        });
    }

    const numericDatetimeCols: Record<
        number,
        IHeaderCell['numericDatetimeType']
    > = {};
    if (settings.viewer.applyDateFormat) {
        metadata.columns.forEach((column, index) => {
            if (
                !column.displayFormat ||
                !['integer', 'float', 'double', 'decimal'].includes(
                    column.dataType,
                )
            ) {
                return;
            }

            const updatedDisplayFormat = column.displayFormat
                .toUpperCase()
                .replace(/(.+?)\d*(\.\d*)?$/, '$1');

            if (settings.converter.dateFormats.includes(updatedDisplayFormat)) {
                numericDatetimeCols[index] = 'date';
            } else if (
                settings.converter.timeFormats.includes(updatedDisplayFormat)
            ) {
                numericDatetimeCols[index] = 'time';
            } else if (
                settings.converter.datetimeFormats.includes(
                    updatedDisplayFormat,
                )
            ) {
                numericDatetimeCols[index] = 'datetime';
            }
        });
    }

    const isTransformed =
        colsToRound.length > 0 || Object.keys(numericDatetimeCols).length > 0;

    if (!isTransformed && type === 'array') {
        // Nothing to change
        return { data, isTransformed };
    }

    const newData = data.map((row, index) => {
        const newRow: ITableRow | ItemDataArray = type === 'array' ? [] : {};
        row.forEach((cell, cellIndex) => {
            // Round values
            let newCell = cell;
            if (
                settings.viewer.roundNumbers &&
                cell != null &&
                colsToRound.includes(cellIndex)
            ) {
                newCell = parseFloat(
                    Number(cell).toFixed(settings.viewer.maxPrecision),
                );
            }

            // Convert numeric dates, times, and datetimes to character format
            const datetimeType = numericDatetimeCols[cellIndex];
            if (
                settings.viewer.applyDateFormat &&
                cell != null &&
                cell !== '' &&
                datetimeType
            ) {
                newCell = handleTransformation(
                    datetimeType,
                    cell,
                    settings.viewer.dateFormat,
                    'toFormatted',
                );
            }

            if (type === 'array') {
                newRow[cellIndex] = newCell;
            } else {
                newRow[metadata.columns[cellIndex].name] = newCell;
            }
        });
        if (type === 'object') {
            // Add row number
            newRow['#'] = index + 1 + start;
        }
        return newRow;
    });

    return {
        data: newData as ITableRow[] | ItemDataArray[],
        isTransformed,
    };
}

export default transformData;
