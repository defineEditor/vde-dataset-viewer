import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from 'react';
import { useAppSelector } from '@redux/hooks';
import SearchBox from '@components/DatasetView/SearchBox';
import { defaultSearchOptions, SearchOptions } from '@utils/searchDataset';
import {
    applyDomHighlights,
    clearDomHighlights,
    findDomMatches,
    scrollRangeIntoView,
} from '@utils/searchDom';

const DEFINE_SEARCH_OPTIONS: Array<keyof SearchOptions> = [
    'caseSensitive',
    'wholeWord',
    'useRegex',
];

export interface DefineSearchHandle {
    focus: () => void;
}

export interface DefineSearchProps {
    open: boolean;
    onClose: () => void;
}

const DefineSearch = forwardRef<DefineSearchHandle, DefineSearchProps>(
    ({ open, onClose }, ref) => {
        const inputRef = useRef<HTMLInputElement | null>(null);
        const matchesRef = useRef<Range[]>([]);

        const currentFileId = useAppSelector(
            (state) => state.ui.define.currentFileId,
        );
        const compactMode = useAppSelector(
            (state) => state.settings.other.compactMode,
        );

        const [query, setQuery] = useState('');
        const [options, setOptions] =
            useState<SearchOptions>(defaultSearchOptions);
        const [activeMatchIndex, setActiveMatchIndex] = useState(0);
        const [matchCount, setMatchCount] = useState(0);
        const [regexError, setRegexError] = useState<string | null>(null);

        useImperativeHandle(
            ref,
            () => ({
                focus: () => {
                    inputRef.current?.focus();
                    inputRef.current?.select();
                },
            }),
            [],
        );

        const navigateToMatch = useCallback((nextIndex: number) => {
            const ranges = matchesRef.current;
            if (ranges.length === 0) {
                return;
            }
            setActiveMatchIndex(nextIndex);
            applyDomHighlights(ranges, nextIndex);
            scrollRangeIntoView(ranges[nextIndex]);
        }, []);

        const handleNext = useCallback(() => {
            const total = matchesRef.current.length;
            if (total === 0) {
                return;
            }
            navigateToMatch((activeMatchIndex + 1) % total);
        }, [activeMatchIndex, navigateToMatch]);

        const handlePrevious = useCallback(() => {
            const total = matchesRef.current.length;
            if (total === 0) {
                return;
            }
            navigateToMatch((activeMatchIndex - 1 + total) % total);
        }, [activeMatchIndex, navigateToMatch]);

        const handleToggleOption = useCallback(
            (option: keyof SearchOptions) => {
                setOptions((prev) => ({
                    ...prev,
                    [option]: !prev[option],
                }));
            },
            [],
        );

        const handleClose = useCallback(() => {
            clearDomHighlights();
            onClose();
        }, [onClose]);

        // Run DOM search when query, options, open state, or file changes
        useEffect(() => {
            if (!open || !currentFileId || !query) {
                matchesRef.current = [];
                setMatchCount(0);
                setActiveMatchIndex(0);
                setRegexError(null);
                clearDomHighlights();
                return;
            }

            const root = document.getElementById('stylesheetContainer');
            if (!root) {
                matchesRef.current = [];
                setMatchCount(0);
                setActiveMatchIndex(0);
                setRegexError(null);
                clearDomHighlights();
                return;
            }

            const { ranges, error } = findDomMatches(root, query, options);
            matchesRef.current = ranges;
            setRegexError(error);
            setMatchCount(ranges.length);
            setActiveMatchIndex(0);
            applyDomHighlights(ranges, 0);
            if (ranges.length > 0) {
                scrollRangeIntoView(ranges[0]);
            }
        }, [open, query, options, currentFileId]);

        // Clear highlights when Define-XML file changes or closes
        useEffect(() => {
            clearDomHighlights();
        }, [currentFileId]);

        // Clear highlights on unmount
        useEffect(() => {
            return () => {
                clearDomHighlights();
            };
        }, []);

        return (
            <SearchBox
                open={open}
                query={query}
                options={options}
                enabledOptions={DEFINE_SEARCH_OPTIONS}
                activeMatchIndex={activeMatchIndex}
                matchCount={matchCount}
                compactMode={compactMode}
                regexError={regexError}
                placeholder="Find in Define-XML..."
                ariaLabel="Search in Define-XML"
                testId="define-search-box"
                onQueryChange={setQuery}
                onToggleOption={handleToggleOption}
                onNext={handleNext}
                onPrevious={handlePrevious}
                onClose={handleClose}
                inputRef={inputRef}
            />
        );
    },
);

DefineSearch.displayName = 'DefineSearch';

export default DefineSearch;
