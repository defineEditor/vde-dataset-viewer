import { IHeaderCell, ISettings } from '@interfaces/common';

// Constants for epoch conversion
// SAS epoch is January 1, 1960
// Unix epoch is January 1, 1970
const SECONDS_PER_DAY = 86400;
const MILLISECONDS_PER_DAY = SECONDS_PER_DAY * 1000;
const DAYS_BETWEEN_EPOCHS = 3653; // Days between 1960-01-01 and 1970-01-01 (10 years + 2 leap days)

// Convert SAS date (days since 1960-01-01) to JavaScript Date
export const sasDateToJsDate = (sasDate: number): Date => {
    // Convert SAS date (days since 1960-01-01) to days since Unix epoch (1970-01-01)
    const unixDays = sasDate - DAYS_BETWEEN_EPOCHS;
    // Convert days to milliseconds and create a JavaScript Date
    return new Date(unixDays * MILLISECONDS_PER_DAY);
};

// Convert JavaScript Date to SAS date (days since 1960-01-01)
export const jsDateToSasDate = (jsDate: Date): number => {
    // Convert milliseconds since Unix epoch to days since SAS epoch
    return (
        Math.floor(jsDate.getTime() / MILLISECONDS_PER_DAY) +
        DAYS_BETWEEN_EPOCHS
    );
};

// Convert SAS time (seconds since midnight) to JavaScript Date components
export const sasTimeToComponents = (
    sasTime: number,
): { hours: string; minutes: string; seconds: string } => {
    const totalSeconds = Math.round(sasTime);
    const isNegative = totalSeconds < 0;
    const absSeconds = Math.abs(totalSeconds);
    const hoursStr = Math.floor(absSeconds / 3600)
        .toString()
        .padStart(2, '0');
    const hours = isNegative ? `-${hoursStr}` : hoursStr;
    const minutes = Math.floor((absSeconds % 3600) / 60)
        .toString()
        .padStart(2, '0');
    const seconds = (absSeconds % 60).toString().padStart(2, '0');
    return { hours, minutes, seconds };
};

// Convert time components to SAS time (seconds since midnight)
export const componentsToSasTime = (
    hours: number | string,
    minutes: number | string,
    seconds: number | string,
): number => {
    const hoursNum = typeof hours === 'string' ? parseInt(hours, 10) : hours;
    const minutesNum =
        typeof minutes === 'string' ? parseInt(minutes, 10) : minutes;
    const secondsNum =
        typeof seconds === 'string' ? parseInt(seconds, 10) : seconds;

    return hoursNum * 3600 + minutesNum * 60 + secondsNum;
};

// Convert SAS datetime (seconds since 1960-01-01) to JavaScript Date
export const sasDatetimeToJsDate = (sasDatetime: number): Date => {
    // Convert SAS datetime (seconds since 1960-01-01) to milliseconds since Unix epoch
    const unixMilliseconds = Math.round(
        (sasDatetime - DAYS_BETWEEN_EPOCHS * SECONDS_PER_DAY) * 1000,
    );
    return new Date(unixMilliseconds);
};

// Convert JavaScript Date to SAS datetime (seconds since 1960-01-01)
export const jsDateToSasDatetime = (jsDate: Date): number => {
    // Convert milliseconds since Unix epoch to seconds since SAS epoch
    return jsDate.getTime() / 1000 + DAYS_BETWEEN_EPOCHS * SECONDS_PER_DAY;
};

export const formatDateToDDMONYYYY = (
    date: Date,
    addTime?: boolean,
): string => {
    const day = date.getUTCDate().toString().padStart(2, '0');
    const monthNames = [
        'JAN',
        'FEB',
        'MAR',
        'APR',
        'MAY',
        'JUN',
        'JUL',
        'AUG',
        'SEP',
        'OCT',
        'NOV',
        'DEC',
    ];
    const month = monthNames[date.getUTCMonth()];
    const year = date.getUTCFullYear().toString();
    if (addTime) {
        const hours = date.getUTCHours().toString().padStart(2, '0');
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');
        const seconds = date.getUTCSeconds().toString().padStart(2, '0');
        const ms = date.getUTCMilliseconds();
        const msPart = ms !== 0 ? `.${ms.toString().padStart(3, '0')}` : '';
        return `${day}${month}${year} ${hours}:${minutes}:${seconds}${msPart}`;
    }
    return `${day}${month}${year}`;
};

export const formatDDMONYYYYtoDate = (dateStr: string): Date => {
    // Check if string has time component
    const hasTime = dateStr.includes(' ');

    let datePart = dateStr;
    let timePart = '';

    if (hasTime) {
        [datePart, timePart] = dateStr.split(' ');
    }

    const day = parseInt(datePart.substring(0, 2), 10);
    const monthStr = datePart.substring(2, 5).toUpperCase();
    const year = parseInt(datePart.substring(5, 9), 10);

    const monthMap: { [key: string]: number } = {
        JAN: 0,
        FEB: 1,
        MAR: 2,
        APR: 3,
        MAY: 4,
        JUN: 5,
        JUL: 6,
        AUG: 7,
        SEP: 8,
        OCT: 9,
        NOV: 10,
        DEC: 11,
    };

    const month = monthMap[monthStr];

    const date = new Date(Date.UTC(year, month, day));

    // Handle time if present
    if (hasTime && timePart) {
        const tempDate = new Date(`2000-01-01T${timePart}Z`);
        date.setUTCHours(tempDate.getUTCHours());
        date.setUTCMinutes(tempDate.getUTCMinutes());
        date.setUTCSeconds(tempDate.getUTCSeconds());
        date.setUTCMilliseconds(tempDate.getUTCMilliseconds());
    }

    return date;
};

function handleTransformation(
    numericDatetimeType: IHeaderCell['numericDatetimeType'],
    value: string | number | boolean | null,
    dateFormat: ISettings['viewer']['dateFormat'],
    direction: 'toFormatted' | 'toNumeric',
): string | number | boolean | null {
    if (direction === 'toNumeric') {
        if (value === null || value === undefined || value === '') {
            return null;
        }
        let updatedValue: string | number | boolean | null = value;
        if (numericDatetimeType) {
            if (typeof value === 'number') {
                return value;
            }
            let date: Date | null = null;
            if (dateFormat === 'ISO8601' || numericDatetimeType === 'time') {
                if (numericDatetimeType === 'datetime') {
                    const normalized = String(value).trim().replace(' ', 'T');
                    const isoString = normalized.endsWith('Z')
                        ? normalized
                        : `${normalized}Z`;
                    date = new Date(isoString);
                } else if (numericDatetimeType === 'date') {
                    date = new Date(value as string);
                } else if (numericDatetimeType === 'time') {
                    date = new Date(`2000-01-01T${value}Z`);
                }
            } else if (dateFormat === 'DDMONYEAR') {
                date = formatDDMONYYYYtoDate(value as string);
            }

            if (date === null || Number.isNaN(date.getTime())) {
                updatedValue = null;
            } else if (numericDatetimeType === 'datetime') {
                updatedValue = jsDateToSasDatetime(date);
            } else if (numericDatetimeType === 'date') {
                updatedValue = jsDateToSasDate(date);
            } else if (numericDatetimeType === 'time') {
                updatedValue = componentsToSasTime(
                    date.getUTCHours(),
                    date.getUTCMinutes(),
                    date.getUTCSeconds(),
                );
            }
        }
        return updatedValue;
    }
    if (direction === 'toFormatted') {
        if (value === null || value === undefined || value === '') {
            return '';
        }
        let updatedValue: string | number | boolean | null = value;
        if (numericDatetimeType) {
            // Convert numeric dates to character format
            if (numericDatetimeType === 'date') {
                // Convert numeric SAS date to character format
                const dateValue = sasDateToJsDate(Number(updatedValue));
                updatedValue =
                    dateFormat === 'DDMONYEAR'
                        ? formatDateToDDMONYYYY(dateValue)
                        : dateValue.toISOString().split('T')[0];
            } else if (numericDatetimeType === 'time') {
                // Convert numeric SAS time to character format
                const { hours, minutes, seconds } = sasTimeToComponents(
                    Number(updatedValue),
                );
                updatedValue = `${hours}:${minutes}:${seconds}`;
            } else if (numericDatetimeType === 'datetime') {
                // Convert numeric SAS datetime to character format
                const datetimeValue = sasDatetimeToJsDate(Number(updatedValue));
                if (dateFormat === 'DDMONYEAR') {
                    updatedValue = formatDateToDDMONYYYY(datetimeValue, true);
                } else {
                    const ms = datetimeValue.getUTCMilliseconds();
                    updatedValue = datetimeValue
                        .toISOString()
                        .slice(0, ms !== 0 ? -1 : -5)
                        .replace('T', ' ');
                }
            }
        }
        return updatedValue;
    }
    return value;
}
export { handleTransformation };

// Get safe value;
export const getSafeValue = (
    header: IHeaderCell,
    rawVal: string | number | boolean | null,
    dateFormat: ISettings['viewer']['dateFormat'],
    isStringColumn: boolean,
) => {
    const val = handleTransformation(
        header.numericDatetimeType,
        rawVal,
        dateFormat,
        'toNumeric',
    );
    if (val === null) {
        return isStringColumn ? `''` : `null`;
    }
    if (isStringColumn && typeof val === 'string') {
        if (val.includes("'")) {
            return `"${val}"`;
        }

        return `'${val}'`;
    }
    return val;
};
