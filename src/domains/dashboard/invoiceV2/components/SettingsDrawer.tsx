import React, { useEffect } from 'react';

import { Button, Drawer, Flex, Spin } from 'antd';
import { Formik } from 'formik';

import LeftHeader from './shared/LeftHeader';
import { buildDefaultDocumentTexts } from '../constants/settings';
import SettingsForm from '../forms/SettingsForm';
import { useFormAutoFocus } from '../hooks/useFormAutoFocus';
import useSettings from '../hooks/useSettings';
import { settingsSchema } from '../schema/settingsSchema';
import { SettingsFormValues } from '../types/settings';
import { splitSettingsValues } from '../utils/settingsUtils';

interface SettingsDrawerProps {
    open: boolean;
    onClose: () => void;
    // Called with the saved values after a successful save, so an open form (e.g. Create
    // Invoice) can pick up the new prefix / due days without a reload.
    onSaved?: (values: SettingsFormValues) => void;
}

const INITIAL_VALUES: SettingsFormValues = {
    businessName: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
    email: '',
    gstNo: '',
    autoUpdateDocNumber: true,
    autoAddItemsToCatalog: false,
    gstPercent: '5',
    currency: 'INR',
    paymentMode: undefined,
    defaultDueDays: 14,
    selectedDocumentType: undefined,
    documentPrefixes: {
        Invoice: 'INV',
        Quotation: 'QO',
        'Sales Order': 'SO',
        Agreement: 'AGR',
        'Credit Note': 'CN',
    },
    documentTexts: buildDefaultDocumentTexts(''),
    signature: null,
    removeSignature: false,
};

const SettingsDrawer: React.FC<SettingsDrawerProps> = ({ open, onClose, onSaved }) => {
    const { settings, saveSettings, isLoading, fetchSettings } = useSettings({ autoFetch: false });
    const { handleFormSubmitWithAutoFocus } = useFormAutoFocus({
        schema: settingsSchema,
    });

    useEffect(() => {
        if (open) fetchSettings();
    }, [open, fetchSettings]);

    return (
        <Formik
            initialValues={settings ?? INITIAL_VALUES}
            validationSchema={settingsSchema}
            enableReinitialize
            onSubmit={async (values, { resetForm }) => {
                const saved = await saveSettings(splitSettingsValues(values));
                // On failure keep the drawer open with the user's edits; the error toast is
                // already shown. Closing (and resetting) here used to throw every edit away.
                if (!saved) return;
                onSaved?.(values);
                resetForm();
                onClose();
            }}
        >
            {({ handleSubmit, resetForm, setFieldTouched, values }) => {
                const handleClose = () => {
                    resetForm();
                    onClose();
                };

                const handleSave = () => {
                    handleFormSubmitWithAutoFocus(handleSubmit, setFieldTouched, values);
                };

                const drawerFooter = (
                    <Flex justify="flex-end" gap={10}>
                        <Button onClick={handleClose} className="px-5">
                            Cancel
                        </Button>
                        <Button
                            type="primary"
                            danger
                            onClick={handleSave}
                            className="px-5"
                            loading={isLoading}
                        >
                            Save Settings
                        </Button>
                    </Flex>
                );

                return (
                    <Drawer
                        open={open}
                        onClose={handleClose}
                        title={<LeftHeader title="Settings" />}
                        closable={false}
                        width={480}
                        destroyOnHidden
                        footer={drawerFooter}
                        styles={{
                            header: { borderBottom: '1px solid #F1F1F1', padding: '10px 16px' },
                            body: { padding: '10px 16px 12px' },
                        }}
                    >
                        {isLoading && !settings ? (
                            <Flex justify="center" align="center" className="h-full">
                                <Spin />
                            </Flex>
                        ) : (
                            <SettingsForm />
                        )}
                    </Drawer>
                );
            }}
        </Formik>
    );
};

export default React.memo(SettingsDrawer);
