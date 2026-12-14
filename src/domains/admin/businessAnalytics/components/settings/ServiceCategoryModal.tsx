import { useMemo, useState } from 'react';

import { Form } from 'antd';
import { useFormikContext } from 'formik';

import CustomSelectSearch from '@components/atomic/inputs/CustomSelectSearch';
import SwitchInput from '@components/atomic/inputs/SwitchInput';
import TextInput from '@components/atomic/inputs/TextInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';

import { serviceCategorySchema } from '../../schema/serviceCategorySchema';
import { ServiceCategoryInput, ServiceCategoryRow } from '../../types';

const CategoryField = ({ categories }: { categories: string[] }) => {
    const { values } = useFormikContext<ServiceCategoryInput>();
    const [typed, setTyped] = useState('');

    const options = useMemo(() => {
        const names = new Set(categories);
        if (values.category) names.add(values.category);
        const existing = [...names]
            .sort((a, b) => a.localeCompare(b))
            .map(name => ({ oName: name, oValue: name }));
        const fresh = typed.trim();
        return fresh && !names.has(fresh)
            ? [...existing, { oName: `Add “${fresh}” as a new category`, oValue: fresh }]
            : existing;
    }, [categories, values.category, typed]);

    return (
        <CustomSelectSearch
            name="category"
            label="Dashboard category"
            placeholder="Select a category, or type a new one"
            options={options}
            onSearch={setTyped}
            isRequired
        />
    );
};

interface ServiceCategoryModalProps {
    service: ServiceCategoryRow;
    categories: string[];
    onCancel: () => void;
    onSave: (input: ServiceCategoryInput) => Promise<boolean>;
}

const ServiceCategoryModal = ({
    service,
    categories,
    onCancel,
    onSave,
}: ServiceCategoryModalProps) => {
    const [isSaving, setIsSaving] = useState(false);

    return (
        <CustomModalWithForm
            open
            modalTitle={`Dashboard category · ${service.name}`}
            firstBtnTxt="Save"
            isLoading={isSaving}
            handleCancel={onCancel}
            validationSchema={serviceCategorySchema}
            initialValues={{
                category: service.category ?? '',
                displayName: service.displayName ?? service.name.trim(),
                showOnDashboard: service.showOnDashboard ?? true,
            }}
            handleFormSubmit={async (values: ServiceCategoryInput) => {
                setIsSaving(true);
                const saved = await onSave(values);
                setIsSaving(false);
                if (saved) onCancel();
            }}
        >
            <Form layout="vertical">
                <CategoryField categories={categories} />
                <TextInput
                    name="displayName"
                    label="Name on the dashboard"
                    type="text"
                    placeholder="Enter the name shown on the Services tab"
                    isRequired
                    maxLength={100}
                />
                <SwitchInput
                    name="showOnDashboard"
                    label="Show on the Services tab"
                    showToolTip
                    tooltipText="Turn off for test entries, internal payment tools and add-on modules. A switched-off service with past orders still shows, marked “no longer offered”."
                />
            </Form>
        </CustomModalWithForm>
    );
};

export default ServiceCategoryModal;
