import type {
    CategoryAutocompleteParams,
    CommandAutocompleteState,
    OpenFileOptions,
} from '@interfaces/common';

const isDirectPathInput = (value: string): boolean => {
    if (value === '') {
        return false;
    }

    return (
        value.includes('/') ||
        value.includes('\\') ||
        value.startsWith('.') ||
        value.startsWith('~') ||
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

const normalizePathForCompare = (filePath: string): string => {
    const normalized = filePath.replace(/\\/g, '/');
    const isWindows =
        typeof window !== 'undefined' && window.electron
            ? window.electron.isWindows
            : typeof process !== 'undefined' && process.platform === 'win32';
    return isWindows ? normalized.toLowerCase() : normalized;
};

export const getOpenAutocomplete = ({
    context,
    recentFiles = [],
    folderFiles = [],
}: CategoryAutocompleteParams): CommandAutocompleteState | null => {
    if (context.category !== 'open') {
        return null;
    }

    const trimmedArg = context.activeText.trimStart();
    const rawSearch = trimmedArg.replace(/^["']/, '');

    if (isDirectPathInput(rawSearch)) {
        return null;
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

    const folderOptions: OpenFileOptions = folderFiles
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
