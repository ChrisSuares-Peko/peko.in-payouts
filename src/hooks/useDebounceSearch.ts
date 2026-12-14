import { useEffect, useRef, useState } from 'react';

import useDebounce from './useDebounce';

const useDebounceSearch = (setFilters: any, initialValue = '') => {
    const [searchText, setSearchText] = useState(initialValue);
    const debouncedSearchText = useDebounce(searchText, 300);

    const updateSearchText = (e: React.ChangeEvent<HTMLInputElement>) => {
        const clean = e.target.value
            .replace(
                /\p{Emoji_Presentation}|\p{Extended_Pictographic}|\p{Emoji_Modifier_Base}|\p{Emoji_Modifier}/gu,
                ''
            )
            .trimStart();
        if (clean === searchText) return;
        setSearchText(clean);
    };

    // Skip the mount-time call: the search text hasn't changed yet, but writing it into a new
    // filters object made every list using this hook fetch twice on load. Any real change to
    // the search text still updates the filters (and resets to page 1) exactly as before.
    const isFirstRun = useRef(true);
    useEffect(() => {
        if (isFirstRun.current) {
            isFirstRun.current = false;
            if (debouncedSearchText === initialValue) return;
        }
        setFilters((prevFilters: any) => ({
            ...prevFilters,
            searchText: debouncedSearchText,
            page: 1,
        }));
        // initialValue is only meaningful on the first run.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [setFilters, debouncedSearchText]);

    return {
        searchText,
        setSearchText,
        updateSearchText,
    };
};

export default useDebounceSearch;
