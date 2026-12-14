// PROTOTYPE-SETUP: floating Dummy/Empty data switch (bottom-right), mounted once in App.tsx.
import { Segmented } from 'antd';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { DataMode, setDataMode } from './slices/dataModeSlice';

const DataModeToggle = () => {
    const dispatch = useAppDispatch();
    const mode = useAppSelector(state => state.reducer.dataMode.mode);

    return (
        <div
            className="fixed bottom-4 right-4 z-[999] rounded-full border border-solid border-gray-200 bg-white p-1 shadow-lg"
            data-prototype-data-toggle
        >
            <Segmented<DataMode>
                size="small"
                value={mode}
                onChange={value => dispatch(setDataMode(value))}
                options={[
                    { label: 'Dummy data', value: 'dummy' },
                    { label: 'Empty', value: 'empty' },
                ]}
            />
        </div>
    );
};

export default DataModeToggle;
