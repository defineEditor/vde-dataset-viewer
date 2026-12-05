import React, { useCallback, useEffect, useRef } from 'react';
import {
    Box,
    CircularProgress,
    Divider,
    IconButton,
    InputBase,
    Paper,
    Tooltip,
    Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FindInPageIcon from '@mui/icons-material/FindInPage';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import CloseIcon from '@mui/icons-material/Close';
import { SearchOptions } from '@utils/searchDataset';

export interface SearchBoxProps {
    open: boolean;
    query: string;
    options: SearchOptions;
    enabledOptions?: Array<keyof SearchOptions>;
    activeMatchIndex: number;
    matchCount: number;
    totalMatchesCount?: number | null;
    currentPage?: number;
    totalPages?: number;
    isScanningPages?: boolean;
    scanningPage?: number | null;
    canSearchOtherPages?: boolean;
    compactMode?: boolean;
    regexError?: string | null;
    placeholder?: string;
    ariaLabel?: string;
    testId?: string;
    onQueryChange: (query: string) => void;
    onToggleOption: (option: keyof SearchOptions) => void;
    onNext: () => void;
    onPrevious: () => void;
    onSearchOtherPages?: () => void;
    onClose: () => void;
    inputRef?: React.RefObject<HTMLInputElement | null>;
}

const ALL_SEARCH_OPTIONS: Array<keyof SearchOptions> = [
    'caseSensitive',
    'wholeWord',
    'wholeCell',
    'useRegex',
];

const styles = {
    container: (compactMode: boolean) => ({
        position: 'absolute',
        top: compactMode ? 8 : 16,
        right: { xs: 16, sm: 16, md: 32, lg: 64, xl: 96 },
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 0.25,
        px: 1,
        py: 0.5,
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'background.paper',
        boxShadow: 4,
        maxWidth: 'calc(100% - 32px)',
    }),
    searchIcon: {
        fontSize: 18,
        color: 'text.secondary',
        mr: 0.5,
        flexShrink: 0,
    },
    input: {
        width: 190,
        fontSize: '0.85rem',
        '& input': {
            padding: '2px 4px',
        },
    },
    optionButton: (active: boolean) => ({
        minWidth: 24,
        width: 24,
        height: 24,
        p: 0,
        borderRadius: 0.75,
        fontFamily: 'Roboto Mono, monospace',
        fontSize: '0.72rem',
        fontWeight: 700,
        lineHeight: 1,
        border: '1px solid',
        borderColor: active ? 'primary.main' : 'transparent',
        backgroundColor: active ? 'action.selected' : 'transparent',
        color: active ? 'primary.main' : 'text.secondary',
        '&:hover': {
            backgroundColor: active ? 'action.selected' : 'action.hover',
        },
    }),
    wholeWordLabel: {
        textDecoration: 'underline',
        textUnderlineOffset: '2px',
    },
    wholeCellLabel: {
        border: '1px solid currentColor',
        borderRadius: '2px',
        px: '2px',
        lineHeight: 1.1,
        fontSize: '0.65rem',
    },
    statusBox: {
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        minWidth: 68,
        justifyContent: 'flex-end',
        px: 0.5,
        flexShrink: 0,
    },
    statusText: {
        fontSize: '0.75rem',
        whiteSpace: 'nowrap',
        color: 'text.secondary',
    },
    errorText: {
        fontSize: '0.75rem',
        whiteSpace: 'nowrap',
        color: 'error.main',
    },
    navButton: {
        width: 24,
        height: 24,
        p: 0.25,
    },
    divider: {
        height: 18,
        mx: 0.25,
    },
};

const SearchBox: React.FC<SearchBoxProps> = ({
    open,
    query,
    options,
    enabledOptions = ALL_SEARCH_OPTIONS,
    activeMatchIndex,
    matchCount,
    totalMatchesCount = null,
    currentPage = 0,
    totalPages = 1,
    isScanningPages = false,
    scanningPage = null,
    canSearchOtherPages = false,
    compactMode = false,
    regexError = null,
    placeholder = 'Find in dataset...',
    ariaLabel = 'Search in dataset',
    testId = 'dataset-search-box',
    onQueryChange,
    onToggleOption,
    onNext,
    onPrevious,
    onSearchOtherPages = undefined,
    onClose,
    inputRef = undefined,
}) => {
    const internalInputRef = useRef<HTMLInputElement>(null);
    const resolvedInputRef = inputRef ?? internalInputRef;

    const focusInput = useCallback(() => {
        resolvedInputRef.current?.focus();
        resolvedInputRef.current?.select();
    }, [resolvedInputRef]);

    useEffect(() => {
        if (open) {
            // Focus and select existing query when opened
            const frameId = requestAnimationFrame(() => {
                focusInput();
            });
            return () => cancelAnimationFrame(frameId);
        }
        return undefined;
    }, [open, focusInput]);

    if (!open) {
        return null;
    }

    const canNavigate =
        Boolean(query) && !regexError && !isScanningPages && matchCount > 0;

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            if (canNavigate) {
                if (event.shiftKey) {
                    onPrevious();
                } else {
                    onNext();
                }
            }
            return;
        }

        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onClose();
            return;
        }

        if (event.ctrlKey || event.metaKey || event.altKey) {
            event.stopPropagation();
        }
    };

    const renderStatus = () => {
        if (regexError) {
            return (
                <Tooltip title={regexError} placement="bottom">
                    <Typography sx={styles.errorText}>Invalid regex</Typography>
                </Tooltip>
            );
        }

        if (isScanningPages) {
            return (
                <>
                    <CircularProgress size={12} thickness={5} />
                    <Typography sx={styles.statusText}>
                        {`p.${(scanningPage ?? currentPage) + 1}/${totalPages}`}
                    </Typography>
                </>
            );
        }

        if (!query) {
            return null;
        }

        if (matchCount > 0) {
            const totalSuffix =
                totalMatchesCount !== null
                    ? `, ${totalMatchesCount} total`
                    : '';
            const pageSuffix =
                totalPages > 1 ? ` (p.${currentPage + 1}${totalSuffix})` : '';
            return (
                <Typography sx={styles.statusText}>
                    {`${activeMatchIndex + 1} of ${matchCount}${pageSuffix}`}
                </Typography>
            );
        }

        return (
            <Typography sx={styles.errorText}>
                No results{' '}
                {canSearchOtherPages &&
                    totalPages > 1 &&
                    `(p.${currentPage + 1})`}
            </Typography>
        );
    };

    return (
        <Paper
            elevation={4}
            sx={styles.container(compactMode)}
            data-testid={testId}
            role="search"
            aria-label={ariaLabel}
        >
            <SearchIcon sx={styles.searchIcon} />
            <InputBase
                inputRef={resolvedInputRef}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                sx={styles.input}
                inputProps={{
                    'aria-label': 'Search query',
                }}
            />
            {enabledOptions.includes('caseSensitive') && (
                <Tooltip title="Match Case" enterDelay={600}>
                    <IconButton
                        size="small"
                        aria-label="Match Case"
                        aria-pressed={options.caseSensitive}
                        onClick={() => onToggleOption('caseSensitive')}
                        sx={styles.optionButton(options.caseSensitive)}
                    >
                        Aa
                    </IconButton>
                </Tooltip>
            )}
            {enabledOptions.includes('wholeWord') && (
                <Tooltip title="Match Whole Word" enterDelay={600}>
                    <IconButton
                        size="small"
                        aria-label="Match Whole Word"
                        aria-pressed={options.wholeWord}
                        onClick={() => onToggleOption('wholeWord')}
                        sx={styles.optionButton(options.wholeWord)}
                    >
                        <Box component="span" sx={styles.wholeWordLabel}>
                            ab
                        </Box>
                    </IconButton>
                </Tooltip>
            )}
            {enabledOptions.includes('wholeCell') && (
                <Tooltip title="Match Whole Cell" enterDelay={600}>
                    <IconButton
                        size="small"
                        aria-label="Match Whole Cell"
                        aria-pressed={options.wholeCell}
                        onClick={() => onToggleOption('wholeCell')}
                        sx={styles.optionButton(options.wholeCell)}
                    >
                        <Box component="span" sx={styles.wholeCellLabel}>
                            ab
                        </Box>
                    </IconButton>
                </Tooltip>
            )}
            {enabledOptions.includes('useRegex') && (
                <Tooltip title="Use Regular Expression" enterDelay={600}>
                    <IconButton
                        size="small"
                        aria-label="Use Regular Expression"
                        aria-pressed={options.useRegex}
                        onClick={() => onToggleOption('useRegex')}
                        sx={styles.optionButton(options.useRegex)}
                    >
                        .*
                    </IconButton>
                </Tooltip>
            )}
            <Box sx={styles.statusBox} aria-live="polite">
                {renderStatus()}
            </Box>
            {canSearchOtherPages && onSearchOtherPages && (
                <Tooltip title="Search all pages" enterDelay={600}>
                    <IconButton
                        size="small"
                        aria-label="Search in other pages"
                        onClick={onSearchOtherPages}
                        sx={styles.navButton}
                    >
                        <FindInPageIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            )}
            <Divider orientation="vertical" flexItem sx={styles.divider} />
            <Tooltip title="Previous Match (Shift+Enter)" enterDelay={600}>
                <span>
                    <IconButton
                        size="small"
                        aria-label="Previous Match"
                        onClick={onPrevious}
                        disabled={!canNavigate}
                        sx={styles.navButton}
                    >
                        <KeyboardArrowUpIcon fontSize="small" />
                    </IconButton>
                </span>
            </Tooltip>
            <Tooltip title="Next Match (Enter)" enterDelay={600}>
                <span>
                    <IconButton
                        size="small"
                        aria-label="Next Match"
                        onClick={onNext}
                        disabled={!canNavigate}
                        sx={styles.navButton}
                    >
                        <KeyboardArrowDownIcon fontSize="small" />
                    </IconButton>
                </span>
            </Tooltip>
            <Tooltip title="Close (Escape)" enterDelay={600}>
                <IconButton
                    size="small"
                    aria-label="Close Search"
                    onClick={onClose}
                    sx={styles.navButton}
                >
                    <CloseIcon fontSize="small" />
                </IconButton>
            </Tooltip>
        </Paper>
    );
};

export default SearchBox;
