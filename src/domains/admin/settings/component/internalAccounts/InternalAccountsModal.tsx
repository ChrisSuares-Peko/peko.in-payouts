import { useEffect, useMemo, useState } from 'react';

import { Flex, Form } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import useAddInternalAccounts from '../../hooks/internalAccounts/useAddInternalAccounts';
import internalAccountsSchema from '../../schema/internalAccountsSchema';
import { InternalAccount } from '../../types/internalAccountsTypes';

type Props = {
    open: boolean;
    data: InternalAccount[];
    handleCancel: () => void;
    handleRefresh: () => void;
};

const InternalAccountsModal = ({ open, handleCancel, handleRefresh, data }: Props) => {
    const { isLoading, allAccounts, getAllAccountsData, createInternalAccounts } =
        useAddInternalAccounts();
    const dispatch = useAppDispatch();
    const [searchText, setSearchText] = useState('');

    const options = useMemo(() => {
        const existingUsernames = new Set(data.map(item => item.username));
        return allAccounts
            .filter(acc => !existingUsernames.has(acc.username))
            .map(acc => ({
                label: acc.name ? `${acc.username} - ${acc.name}` : acc.username,
                value: acc.username,
            }));
    }, [allAccounts, data]);

    useEffect(() => {
        const timeout = setTimeout(() => getAllAccountsData(searchText), 250);
        return () => clearTimeout(timeout);
    }, [searchText, getAllAccountsData]);

    let notFoundContent = 'No connected accounts found';
    if (isLoading) {
        notFoundContent = 'Searching connected accounts...';
    } else if (searchText.trim().length < 2) {
        notFoundContent = 'Type at least 2 characters';
    }

    return (
        <CustomModalWithForm
            modalTitle="Internal Account Management"
            open={open}
            isLoading={isLoading}
            handleCancel={handleCancel}
            handleFormSubmit={async values => {
                const result = await createInternalAccounts({
                    accounts: values.accounts,
                });
                if (result) {
                    dispatch(
                        showToast({
                            description: `Account added successfully`,
                            variant: 'success',
                        })
                    );
                    handleCancel();
                    handleRefresh();
                } else {
                    dispatch(
                        showToast({
                            description: `Something went wrong, please try again later`,
                            variant: 'error',
                        })
                    );
                }
            }}
            validationSchema={internalAccountsSchema}
            initialValues={{
                accounts: [],
            }}
        >
            <Flex vertical className="w-full">
                <Form layout="vertical">
                    <SelectInput
                        name="accounts"
                        label="Internal Accounts"
                        placeholder="Type a username or name"
                        isRequired
                        classes="rounded-sm"
                        options={options}
                        showSearch
                        mode="multiple"
                        onSearch={setSearchText}
                        filterOption={false}
                        loading={isLoading}
                        notFoundContent={notFoundContent}
                    />
                </Form>
            </Flex>
        </CustomModalWithForm>
    );
};

export default InternalAccountsModal;
