import { Form, Select } from 'antd';
import { useField } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { CATEGORY_OPTIONS, MAX_CATEGORIES } from '../../utils/startupIndiaForm';

// MultiSelectInput's maxCount blocks the 6th chip silently; the doc wants a toast for it.
const StartupIndiaCategoriesSelect = () => {
    const dispatch = useAppDispatch();
    const [field, meta, helpers] = useField<string[]>('categories');
    const hasError = Boolean(meta.touched && meta.error);

    const handleChange = (next: string[]) => {
        if (next.length > MAX_CATEGORIES) {
            dispatch(showToast({ description: `Only ${MAX_CATEGORIES} can be selected`, variant: 'warning' }));
            return;
        }
        helpers.setValue(next);
    };

    return (
        <Form.Item
            label="Categories"
            required
            validateStatus={hasError ? 'error' : ''}
            help={hasError ? (meta.error as string) : undefined}
        >
            <Select
                id="categories"
                mode="multiple"
                value={field.value}
                placeholder="Select up to 5 categories"
                options={CATEGORY_OPTIONS}
                optionFilterProp="label"
                onChange={handleChange}
                onBlur={() => helpers.setTouched(true)}
            />
        </Form.Item>
    );
};

export default StartupIndiaCategoriesSelect;
