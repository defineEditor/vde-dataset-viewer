import { SearchOptions } from '@utils/searchDataset';

export const DEFINE_SEARCH_MATCH_HIGHLIGHT = 'define-search-match';
export const DEFINE_SEARCH_ACTIVE_HIGHLIGHT = 'define-search-active';

export type DomSearchOptions = Pick<
    SearchOptions,
    'caseSensitive' | 'wholeWord' | 'useRegex'
>;

export interface DomSearchResult {
    ranges: Range[];
    error: string | null;
}

const escapeRegExp = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Compile a query string and DOM search options into a global RegExp.
 */
export const compileDomSearchRegex = (
    query: string,
    options: DomSearchOptions,
): { regex: RegExp | null; error: string | null } => {
    if (!query) {
        return { regex: null, error: null };
    }

    try {
        const basePattern = options.useRegex ? query : escapeRegExp(query);
        const pattern = options.wholeWord
            ? `(?<!\\w)(?:${basePattern})(?!\\w)`
            : basePattern;
        const flags = options.caseSensitive ? 'g' : 'gi';
        return {
            regex: new RegExp(pattern, flags),
            error: null,
        };
    } catch (error) {
        return {
            regex: null,
            error: (error as Error).message,
        };
    }
};

const HIDDEN_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT']);

/**
 * Check whether an element or any ancestor up to root is hidden or non-rendered.
 */
export const isElementHidden = (
    el: HTMLElement | null,
    root: HTMLElement,
): boolean => {
    let curr: HTMLElement | null = el;
    while (curr) {
        if (
            HIDDEN_TAGS.has(curr.tagName) ||
            curr.hidden ||
            curr.classList.contains('invisible') ||
            curr.style.display === 'none'
        ) {
            return true;
        }
        const computed = window.getComputedStyle(curr);
        if (computed.display === 'none' || computed.visibility === 'hidden') {
            return true;
        }
        if (curr === root) {
            break;
        }
        curr = curr.parentElement;
    }
    return false;
};

/**
 * Find all visible text Range matches inside root matching query and options.
 */
export const findDomMatches = (
    root: HTMLElement,
    query: string,
    options: DomSearchOptions,
): DomSearchResult => {
    const { regex, error } = compileDomSearchRegex(query, options);
    if (error || !regex) {
        return { ranges: [], error };
    }

    const ranges: Range[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let currentNode = walker.nextNode();

    while (currentNode) {
        const text = currentNode.textContent ?? '';
        if (
            text.length > 0 &&
            !isElementHidden(currentNode.parentElement, root)
        ) {
            regex.lastIndex = 0;
            let match = regex.exec(text);
            while (match !== null) {
                if (match[0].length === 0) {
                    regex.lastIndex += 1;
                } else {
                    const range = document.createRange();
                    range.setStart(currentNode, match.index);
                    range.setEnd(currentNode, match.index + match[0].length);
                    ranges.push(range);
                }
                match = regex.exec(text);
            }
        }
        currentNode = walker.nextNode();
    }

    return { ranges, error: null };
};

const getHighlightRegistry = (): Map<string, Highlight> | null => {
    if (typeof CSS === 'undefined' || !('highlights' in CSS)) {
        return null;
    }
    return CSS.highlights as unknown as Map<string, Highlight>;
};

/**
 * Remove any registered Define-XML search highlights from CSS.highlights.
 */
export const clearDomHighlights = (): void => {
    const registry = getHighlightRegistry();
    if (!registry) {
        return;
    }
    registry.delete(DEFINE_SEARCH_MATCH_HIGHLIGHT);
    registry.delete(DEFINE_SEARCH_ACTIVE_HIGHLIGHT);
};

/**
 * Register all match ranges and the active match range in CSS.highlights.
 */
export const applyDomHighlights = (
    ranges: Range[],
    activeIndex: number,
): void => {
    const registry = getHighlightRegistry();
    if (!registry || typeof Highlight === 'undefined') {
        return;
    }

    clearDomHighlights();

    if (ranges.length === 0) {
        return;
    }

    const otherRanges = ranges.filter((_, index) => index !== activeIndex);
    if (otherRanges.length > 0) {
        registry.set(
            DEFINE_SEARCH_MATCH_HIGHLIGHT,
            new Highlight(...otherRanges),
        );
    }

    if (activeIndex >= 0 && activeIndex < ranges.length) {
        const activeHighlight = new Highlight(ranges[activeIndex]);
        activeHighlight.priority = 1;
        registry.set(DEFINE_SEARCH_ACTIVE_HIGHLIGHT, activeHighlight);
    }
};

/**
 * Scroll the container element of the active match Range into view.
 */
export const scrollRangeIntoView = (range: Range | undefined): void => {
    if (!range) {
        return;
    }
    const el =
        range.startContainer.nodeType === Node.ELEMENT_NODE
            ? (range.startContainer as HTMLElement)
            : range.startContainer.parentElement;
    if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({
            behavior: 'instant',
            block: 'center',
            inline: 'nearest',
        });
    }
};
