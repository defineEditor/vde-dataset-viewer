import { useContext, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@redux/hooks';
import { setValidationReports } from '@redux/slices/data';
import AppContext from '@utils/AppContext';

const useLoadValidationReports = (enabled = true) => {
    const dispatch = useAppDispatch();
    const { apiService } = useContext(AppContext);
    const reportsLoaded = useAppSelector(
        (state) => state.data.validator.reportsLoaded,
    );
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (
            !enabled ||
            reportsLoaded ||
            typeof apiService?.loadValidationReports !== 'function'
        ) {
            return undefined;
        }

        let cancelled = false;

        const loadReports = async () => {
            setIsLoading(true);
            try {
                const loadedReports = await apiService.loadValidationReports();
                if (!cancelled) {
                    dispatch(setValidationReports(loadedReports || {}));
                }
            } catch {
                if (!cancelled) {
                    dispatch(setValidationReports({}));
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        loadReports();

        return () => {
            cancelled = true;
        };
    }, [enabled, reportsLoaded, apiService, dispatch]);

    return { isLoading, reportsLoaded };
};

export default useLoadValidationReports;
