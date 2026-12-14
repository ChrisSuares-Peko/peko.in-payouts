import { Form, Select } from 'antd';
import { useField } from 'formik';

import { Label } from './SettingsFieldParts';
import useLedgerAccounts from '../../../hooks/postpaid/useLedgerAccounts';
import { LedgerAccountChoice } from '../../../types/postpaid/settings';

type LedgerAccountSelectProps = {
    isDisabled: boolean;
};

const LedgerAccountSelect = ({ isDisabled }: LedgerAccountSelectProps) => {
    const [field, , helpers] = useField<LedgerAccountChoice | null>('bankLedgerAccount');
    const { accounts, isLoading } = useLedgerAccounts();
    const chosen = field.value;
    const options = accounts.map(account => ({ value: account.id, label: account.name }));
    if (chosen && !accounts.some(account => account.id === chosen.id)) {
        options.unshift({ value: chosen.id, label: chosen.name || chosen.id });
    }

    return (
        <Form.Item label={<Label name="bankLedgerAccount" />}>
            <Select
                id="bankLedgerAccount"
                aria-label="Ledger account"
                placeholder="Pick the bank account in the Chart of Accounts"
                value={chosen ? chosen.id : undefined}
                options={options}
                loading={isLoading}
                disabled={isDisabled}
                showSearch
                optionFilterProp="label"
                allowClear
                notFoundContent={
                    isLoading ? 'Loading accounts…' : 'No bank account in the Chart of Accounts'
                }
                onChange={(value: string | undefined, option) => {
                    const picked = Array.isArray(option) ? option[0] : option;
                    helpers.setValue(
                        value ? { id: value, name: String(picked?.label ?? value) } : null
                    );
                }}
            />
        </Form.Item>
    );
};

export default LedgerAccountSelect;
