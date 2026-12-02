import {
    IHeaderCell,
    IMask,
    ITableRow,
    TableRowValue,
} from '@interfaces/common';

export interface SearchOptions {
    caseSensitive: boolean;
    wholeWord: boolean;
    wholeCell: boolean;
    useRegex: boolean;
}

export interface SearchMatch {
    row: number;
    column: string;
}

export type SearchMatcher = (value: TableRowValue | undefined) => boolean;

export interface CompiledSearch {
    matcher: SearchMatcher | null;
    error: string | null;
}

export const defaultSearchOptions: SearchOptions = {
    caseSensitive: false,
    wholeWord: false,
    wholeCell: false,
    useRegex: false,
};

const escapeRegExp = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Compile a query string and search options into a stateless cell-value matcher.
export const compileSearchMatcher = (
    query: string,
    options: SearchOptions,
): CompiledSearch => {
    if (!query) {
        return { matcher: null, error: null };
    }

    if (options.useRegex || options.wholeWord) {
        try {
            const basePattern = options.useRegex ? query : escapeRegExp(query);
            let pattern = basePattern;
            if (options.wholeCell) {
                pattern = `^(?:${basePattern})$`;
            } else if (options.wholeWord) {
                pattern = `(?<!\\w)(?:${basePattern})(?!\\w)`;
            }
            const flags = options.caseSensitive ? '' : 'i';
            const regex = new RegExp(pattern, flags);
            return {
                matcher: (value: TableRowValue | undefined) =>
                    value !== null &&
                    value !== undefined &&
                    regex.test(String(value)),
                error: null,
            };
        } catch (error) {
            return {
                matcher: null,
                error: (error as Error).message,
            };
        }
    }

    const needle = options.caseSensitive ? query : query.toLowerCase();

    return {
        matcher: (value: TableRowValue | undefined) => {
            if (value === null || value === undefined) {
                return false;
            }
            const text = options.caseSensitive
                ? String(value)
                : String(value).toLowerCase();
            return options.wholeCell ? text === needle : text.includes(needle);
        },
        error: null,
    };
};

// Return ordered column IDs that are currently visible and searchable (excluding row number '#').
export const getSearchableColumnIds = (
    header: Pick<IHeaderCell, 'id'>[],
    currentMask: IMask | null,
    idCols: string[],
): string[] => {
    const hasMask = Boolean(currentMask && currentMask.columns.length > 0);
    const visibleHeaders = header.filter((col) => {
        if (col.id === '#') {
            return false;
        }
        if (!hasMask) {
            return true;
        }
        return currentMask!.columns.includes(col.id) || idCols.includes(col.id);
    });

    // Match pinned-left (idCols) before remaining center columns
    const pinnedIds = idCols.filter((id) =>
        visibleHeaders.some((col) => col.id === id),
    );
    const centerIds = visibleHeaders
        .map((col) => col.id)
        .filter((id) => !pinnedIds.includes(id));

    return [...pinnedIds, ...centerIds];
};

const getRowNumber = (row: ITableRow, fallbackIndex: number): number => {
    const raw = row['#'];
    if (typeof raw === 'number' && !Number.isNaN(raw)) {
        return raw;
    }
    if (raw !== null && raw !== undefined && !Number.isNaN(Number(raw))) {
        return Number(raw);
    }
    return fallbackIndex + 1;
};

// Find all matching cells in row-major order using 1-based dataset row numbers.
export const findMatchesInRows = (
    rows: ITableRow[],
    columnIds: string[],
    matcher: SearchMatcher | null,
): SearchMatch[] => {
    if (!matcher || rows.length === 0 || columnIds.length === 0) {
        return [];
    }

    const searchableCols = columnIds.filter((id) => id !== '#');
    const matches: SearchMatch[] = [];

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
        const rowData = rows[rowIndex];
        const rowNumber = getRowNumber(rowData, rowIndex);
        for (
            let colIndex = 0;
            colIndex < searchableCols.length;
            colIndex += 1
        ) {
            const column = searchableCols[colIndex];
            if (matcher(rowData[column])) {
                matches.push({ row: rowNumber, column });
            }
        }
    }

    return matches;
};
