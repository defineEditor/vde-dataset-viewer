import type {
    CategoryAutocompleteParams,
    CommandAutocompleteState,
    OpenFileOptions,
    ResolvedAutocompleteContext,
} from '@interfaces/common';

export interface OpenPathTarget {
    targetFolderPath: string;
    nameFilter: string;
    separator: string;
    isDirectoryQuery: boolean;
}

const isClosedQuotedArgument = (trimmedArg: string): boolean => {
    if (trimmedArg.length < 2) {
        return false;
    }
    return (
        (trimmedArg.startsWith('"') && trimmedArg.endsWith('"')) ||
        (trimmedArg.startsWith("'") && trimmedArg.endsWith("'"))
    );
};

const isPathInput = (value: string): boolean => {
    if (value === '') {
        return false;
    }

    return (
        value.includes('/') ||
        value.includes('\\') ||
        value.startsWith('.') ||
        /^[a-zA-Z]:/.test(value)
    );
};

const splitFilePath = (
    filePath: string,
    fallbackName?: string,
): { filename: string; folder: string } => {
    const lastSeparator = Math.max(
        filePath.lastIndexOf('/'),
        filePath.lastIndexOf('\\'),
    );

    if (lastSeparator === -1) {
        return {
            filename: filePath || fallbackName || '',
            folder: '',
        };
    }

    const filename = filePath.slice(lastSeparator + 1) || fallbackName || '';
    const folder =
        lastSeparator === 0
            ? filePath.slice(0, 1)
            : filePath.slice(0, lastSeparator);

    return { filename, folder };
};

const formatOpenPathValue = (filePath: string): string => {
    if (/[\s;']/.test(filePath)) {
        return `"${filePath}"`;
    }
    return filePath;
};

const formatFolderNavigationValue = (
    folderPath: string,
    separator: string,
    hasLeadingQuote: boolean,
): string => {
    const withSeparator = folderPath.endsWith(separator)
        ? folderPath
        : `${folderPath}${separator}`;
    return hasLeadingQuote ? `"${withSeparator}` : withSeparator;
};

const normalizePathForCompare = (filePath: string): string => {
    const normalized = filePath.replace(/\\/g, '/');
    const isWindows =
        typeof window !== 'undefined' && window.electron
            ? window.electron.isWindows
            : typeof process !== 'undefined' && process.platform === 'win32';
    return isWindows ? normalized.toLowerCase() : normalized;
};

const resolveRelativeFolder = (
    baseFolder: string,
    relativeDir: string,
): string => {
    const separator =
        baseFolder.includes('\\') || /^[a-zA-Z]:/.test(baseFolder) ? '\\' : '/';
    let root = '';
    let rest = baseFolder;

    if (/^[a-zA-Z]:/.test(baseFolder)) {
        root = `${baseFolder.slice(0, 2)}${separator}`;
        rest = baseFolder.slice(2);
    } else if (baseFolder.startsWith('/') || baseFolder.startsWith('\\')) {
        root = baseFolder[0];
        rest = baseFolder.slice(1);
    }

    const segments = rest.split(/[\\/]/).filter(Boolean);
    relativeDir.split(/[\\/]/).forEach((segment) => {
        if (segment === '' || segment === '.') {
            return;
        }
        if (segment === '..') {
            if (segments.length > 0) {
                segments.pop();
            }
            return;
        }
        segments.push(segment);
    });

    return `${root}${segments.join(separator)}`;
};

const joinFolderAndName = (
    folderPath: string,
    name: string,
    separator: string,
): string => {
    if (name === '') {
        return folderPath;
    }
    return folderPath.endsWith('/') || folderPath.endsWith('\\')
        ? `${folderPath}${name}`
        : `${folderPath}${separator}${name}`;
};

export const resolveOpenPathTarget = (
    rawSearch: string,
    currentFolderPath: string = '',
): OpenPathTarget | null => {
    if (!isPathInput(rawSearch)) {
        return null;
    }

    if (rawSearch.startsWith('.')) {
        if (!currentFolderPath) {
            return null;
        }
        const separator =
            rawSearch.includes('\\') ||
            currentFolderPath.includes('\\') ||
            /^[a-zA-Z]:/.test(currentFolderPath)
                ? '\\'
                : '/';

        if (rawSearch === '.' || rawSearch === '..') {
            return {
                targetFolderPath: resolveRelativeFolder(
                    currentFolderPath,
                    rawSearch,
                ),
                nameFilter: '',
                separator,
                isDirectoryQuery: true,
            };
        }

        const hasTrailingSeparator =
            rawSearch.endsWith('/') || rawSearch.endsWith('\\');
        if (hasTrailingSeparator) {
            return {
                targetFolderPath: resolveRelativeFolder(
                    currentFolderPath,
                    rawSearch,
                ),
                nameFilter: '',
                separator,
                isDirectoryQuery: true,
            };
        }

        const lastSeparator = Math.max(
            rawSearch.lastIndexOf('/'),
            rawSearch.lastIndexOf('\\'),
        );
        const dirPart = rawSearch.slice(0, lastSeparator);
        const nameFilter = rawSearch.slice(lastSeparator + 1);
        return {
            targetFolderPath: resolveRelativeFolder(currentFolderPath, dirPart),
            nameFilter,
            separator,
            isDirectoryQuery: false,
        };
    }

    const separator =
        rawSearch.includes('\\') || /^[a-zA-Z]:/.test(rawSearch) ? '\\' : '/';

    if (/^[a-zA-Z]:$/.test(rawSearch)) {
        return {
            targetFolderPath: `${rawSearch}\\`,
            nameFilter: '',
            separator: '\\',
            isDirectoryQuery: true,
        };
    }

    const hasTrailingSeparator =
        rawSearch.endsWith('/') || rawSearch.endsWith('\\');
    if (hasTrailingSeparator) {
        const isRoot =
            rawSearch === '/' ||
            rawSearch === '\\' ||
            /^[a-zA-Z]:[\\/]$/.test(rawSearch);
        return {
            targetFolderPath: isRoot ? rawSearch : rawSearch.slice(0, -1),
            nameFilter: '',
            separator,
            isDirectoryQuery: true,
        };
    }

    const lastSeparator = Math.max(
        rawSearch.lastIndexOf('/'),
        rawSearch.lastIndexOf('\\'),
    );
    const dirPart = rawSearch.slice(0, lastSeparator);
    const nameFilter = rawSearch.slice(lastSeparator + 1);

    let targetFolderPath = dirPart;
    if (lastSeparator === 0) {
        targetFolderPath = rawSearch[0];
    } else if (/^[a-zA-Z]:$/.test(dirPart)) {
        targetFolderPath = `${dirPart}${rawSearch[lastSeparator]}`;
    }

    return {
        targetFolderPath,
        nameFilter,
        separator,
        isDirectoryQuery: false,
    };
};

export const getOpenTargetFolder = (
    context: ResolvedAutocompleteContext,
    currentFolderPath: string = '',
): string => {
    if (context.category !== 'open') {
        return '';
    }

    const trimmedArg = context.activeText.trimStart();
    if (isClosedQuotedArgument(trimmedArg)) {
        return '';
    }

    const rawSearch = trimmedArg.replace(/^["']/, '');
    if (rawSearch.startsWith('~')) {
        return '';
    }

    const pathTarget = resolveOpenPathTarget(rawSearch, currentFolderPath);
    if (pathTarget) {
        return pathTarget.targetFolderPath;
    }

    return currentFolderPath;
};

export const getOpenAutocomplete = ({
    context,
    recentFiles = [],
    folderContents,
    currentFilePath = '',
}: CategoryAutocompleteParams): CommandAutocompleteState | null => {
    if (context.category !== 'open') {
        return null;
    }

    const trimmedArg = context.activeText.trimStart();
    if (isClosedQuotedArgument(trimmedArg)) {
        return null;
    }

    const hasLeadingQuote =
        trimmedArg.startsWith('"') || trimmedArg.startsWith("'");
    const rawSearch = trimmedArg.replace(/^["']/, '');
    if (rawSearch.startsWith('~')) {
        return null;
    }

    const currentFolderPath = currentFilePath
        ? splitFilePath(currentFilePath).folder
        : '';
    const pathTarget = resolveOpenPathTarget(rawSearch, currentFolderPath);

    if (pathTarget) {
        const folders = folderContents?.folders ?? [];
        const files = folderContents?.files ?? [];

        if (!pathTarget.isDirectoryQuery && pathTarget.nameFilter !== '') {
            const candidateFullPath = normalizePathForCompare(
                joinFolderAndName(
                    pathTarget.targetFolderPath,
                    pathTarget.nameFilter,
                    pathTarget.separator,
                ),
            );
            const isExactFileMatch = files.some(
                (file) =>
                    normalizePathForCompare(file.fullPath) ===
                    candidateFullPath,
            );
            if (isExactFileMatch) {
                return null;
            }
        }

        const normalizedFilter = pathTarget.nameFilter.toLowerCase();

        const folderOptions: OpenFileOptions = folders
            .filter(
                (folder) =>
                    normalizedFilter === '' ||
                    folder.name.toLowerCase().includes(normalizedFilter),
            )
            .map((folder) => ({
                value: formatFolderNavigationValue(
                    folder.fullPath,
                    pathTarget.separator,
                    hasLeadingQuote,
                ),
                type: 'folder' as const,
                filename: folder.name,
                folder: folder.fullPath,
                group: 'path' as const,
            }));

        const fileOptions: OpenFileOptions = files
            .filter(
                (file) =>
                    normalizedFilter === '' ||
                    file.filename.toLowerCase().includes(normalizedFilter),
            )
            .map((file) => {
                const split = splitFilePath(file.fullPath, file.filename);
                return {
                    value: formatOpenPathValue(file.fullPath),
                    type: 'file' as const,
                    filename: file.filename || split.filename,
                    folder: file.folder || split.folder,
                    group: 'path' as const,
                };
            });

        const options: OpenFileOptions = [...folderOptions, ...fileOptions];
        if (options.length === 0) {
            return null;
        }

        return {
            options,
            replaceStart: context.sourceText.length - trimmedArg.length,
            replaceEnd: context.sourceText.length,
            insertSuffix: '',
            columnId: '',
            tokenType: 'file',
        };
    }

    const normalizedSearch = rawSearch.toLowerCase();
    const recentPaths = new Set(
        recentFiles.map((file) => normalizePathForCompare(file.path)),
    );

    const recentOptions: OpenFileOptions = recentFiles
        .map((file) => {
            const { filename, folder } = splitFilePath(file.path, file.name);
            return {
                value: formatOpenPathValue(file.path),
                type: 'file' as const,
                filename,
                folder,
                group: 'recent' as const,
            };
        })
        .filter(
            (option) =>
                normalizedSearch === '' ||
                option.filename.toLowerCase().includes(normalizedSearch),
        );

    const folderOptions: OpenFileOptions = (folderContents?.files ?? [])
        .filter(
            (file) => !recentPaths.has(normalizePathForCompare(file.fullPath)),
        )
        .map((file) => {
            const split = splitFilePath(file.fullPath, file.filename);
            return {
                value: formatOpenPathValue(file.fullPath),
                type: 'file' as const,
                filename: file.filename || split.filename,
                folder: file.folder || split.folder,
                group: 'folder' as const,
            };
        })
        .filter(
            (option) =>
                normalizedSearch === '' ||
                option.filename.toLowerCase().includes(normalizedSearch),
        );

    const options: OpenFileOptions = [];
    if (recentOptions.length > 0) {
        options.push({
            value: '_header_recent_',
            type: 'header',
            filename: 'Recent Datasets',
            folder: '',
            group: 'recent',
        });
        options.push(...recentOptions);
    }

    if (folderOptions.length > 0) {
        options.push({
            value: '_header_folder_',
            type: 'header',
            filename: 'Same Folder',
            folder: '',
            group: 'folder',
        });
        options.push(...folderOptions);
    }

    if (options.length === 0) {
        return null;
    }

    return {
        options,
        replaceStart: context.sourceText.length - trimmedArg.length,
        replaceEnd: context.sourceText.length,
        insertSuffix: '',
        columnId: '',
        tokenType: 'file',
    };
};
