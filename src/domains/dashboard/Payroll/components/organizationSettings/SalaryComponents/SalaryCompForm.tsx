import React from 'react';

import { Alert, Checkbox, Form } from 'antd';
import { useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { useGetSalaryComponent } from '../../../hooks/OrganizationSettings/useGetCurrentSalaryCompApi';
import { isDearnessAllowanceName } from '../../../utils/ctcCalculator/pfWages';
import {
    basicSalaryCalculationBasis,
    salaryAmountCategories,
    salaryCalculationBasis,
    salaryCompStatus,
} from '../../../utils/orgSettings/data';

interface SalaryComponent {
    id: string;
    componentName: string;
    calculationType: 'FIXED' | 'PERCENTAGE' | 'BALANCING';
    calculationBasis?: 'COMPONENT' | 'BASIC_SALARY' | 'GROSS_SALARY' | 'CTC';
    calculationBasedOn?: string;
    amountPercentage?: string | number;
    status: string;
    isGlobal?: boolean;
    countsAsPfWages?: boolean;
}

interface SalaryCompFormProps {
    selectedRecordData?: SalaryComponent | null;
    // "Counts as PF wages" is a company-wide choice — shown only on the org's own earnings.
    showPfWages?: boolean;
}

const SalaryCompForm = ({ selectedRecordData, showPfWages = true }: SalaryCompFormProps) => {
    const { values, setFieldValue, setFieldTouched, validateField } = useFormikContext<any>();

    // Add Earning: a name like "DA" / "Dearness Allowance" starts ticked, any other name
    // unticked — until HR touches the checkbox; after that, retyping the name leaves it.
    const pfWagesTouchedByHr = React.useRef(false);
    const isAdding = !selectedRecordData;
    React.useEffect(() => {
        if (!showPfWages || !isAdding || pfWagesTouchedByHr.current) return;
        const shouldTick = isDearnessAllowanceName(values.componentName);
        if (Boolean(values.countsAsPfWages) !== shouldTick) setFieldValue('countsAsPfWages', shouldTick);
    }, [values.componentName, values.countsAsPfWages, isAdding, showPfWages, setFieldValue]);
    const prevCalcType = React.useRef(values.calculationType);

    React.useEffect(() => {
        // Only reset if calculationType actually changed
        if (prevCalcType.current && prevCalcType.current !== values.calculationType) {
            setFieldValue('amountPercentage', '');
            setFieldTouched('amountPercentage', true, false);
            validateField('amountPercentage');

            if (values.calculationType !== 'PERCENTAGE') {
                setFieldValue('calculationBasedOn', '');
                setFieldValue('calculationBasis', '');
            } else {
                const isBasic = values.componentName?.trim().toLowerCase() === 'basic salary';
                setFieldValue('calculationBasis', isBasic ? 'GROSS_SALARY' : 'COMPONENT');
            }
        }

        prevCalcType.current = values.calculationType;
    }, [
        values.calculationType,
        setFieldValue,
        setFieldTouched,
        validateField,
        values.componentName,
    ]);

    const prevCalcBasis = React.useRef(values.calculationBasis);
    React.useEffect(() => {
        if (prevCalcBasis.current && prevCalcBasis.current !== values.calculationBasis) {
            if (values.calculationBasis !== 'COMPONENT') {
                setFieldValue('calculationBasedOn', '');
            }
        }
        prevCalcBasis.current = values.calculationBasis;
    }, [values.calculationBasis, setFieldValue]);

    const { data, generateSalaryCompDropdown } = useGetSalaryComponent();
    const filteredCalculationBasisOptions = React.useMemo(() => {
        const options = generateSalaryCompDropdown(data) || [];

        if (!selectedRecordData?.componentName) {
            return options;
        }

        const selectedName = selectedRecordData.componentName.toLowerCase();

        return options.filter(option => {
            const optionValue = option.label?.toLowerCase();

            const isMatch = optionValue === selectedName;

            return !isMatch;
        });
    }, [data, selectedRecordData, generateSalaryCompDropdown]);

    const isBasicSalary = values.componentName?.trim().toLowerCase() === 'basic salary';
    // Basic always counts as PF wages (ticked, locked); the Balancing component never does,
    // so it gets no checkbox at all.
    const showPfWagesCheckbox = showPfWages && values.calculationType !== 'BALANCING';
    const pfWagesChecked = isBasicSalary || values.countsAsPfWages === true;
    // A Balancing component absorbs whatever remains of Gross — every org needs exactly
    // one, but only one. Once it exists, it's never something a user adds again, and never
    // something an existing FIXED/PERCENTAGE component converts into — so 'Balancing' drops
    // out of the options once the org already has one, unless this very row IS that
    // component (kept, but locked below — the only thing editable there is its name). An
    // org with no Balancing component yet (e.g. still being set up) still needs to be able
    // to add its first one.
    const hasBalancingComponent = (data || []).some(
        component => component.calculationType === 'BALANCING'
    );
    const isEditingBalancing = selectedRecordData?.calculationType === 'BALANCING';
    const calculationTypeOptions =
        isEditingBalancing || !hasBalancingComponent
            ? salaryAmountCategories
            : (salaryAmountCategories || []).filter(option => option.value !== 'BALANCING');
    // Below 50% is a compliance concern, not something to block saving over. For "% of
    // Gross" the check is direct. For "% of CTC" it's a conservative nudge: Gross sits a few
    // percent under CTC (employer PF/ESI), so under 50% of CTC almost always lands under
    // 50% of Gross too — the CTC Calculator/Revise Salary preview (calculateCtcBreakdown.ts)
    // still checks the actual resolved amounts per employee.
    const belowFloorMessage =
        values.calculationBasis === 'CTC'
            ? 'The Basic Salary is below 50% of CTC, so it will likely be below 50% of Gross. You may not be compliant as per the labor codes. Please double check before proceeding.'
            : 'The Basic Salary is below 50% of Gross. You may not be compliant as per the labor codes. Please double check before proceeding.';
    const belowFloorWarning =
        isBasicSalary &&
        values.calculationType === 'PERCENTAGE' &&
        Number(values.amountPercentage) > 0 &&
        Number(values.amountPercentage) < 50
            ? belowFloorMessage
            : null;
    return (
        <Form layout="vertical">
            <TextInput
                name="componentName"
                type="text"
                placeholder="Enter component name"
                label="Component Name"
                allowAlphabetsAndSpecialCharacters={['(', ')', '/', '-', '_', '&']}
                maxLength={50}
                isRequired
                isDisabled={isBasicSalary}
            />

            <SelectInput
                name="calculationType"
                options={calculationTypeOptions}
                placeholder="Select calculation type"
                label="Calculation Type"
                isRequired
                isDisabled={isEditingBalancing}
            />
            {values.calculationType === 'FIXED' && (
                <TextInput
                    name="amountPercentage"
                    type="text"
                    placeholder="Enter amount "
                    label="Amount"
                    allowTwoDecimalsOnly
                    isRequired
                    maxLength={7}
                />
            )}
            {values.calculationType === 'PERCENTAGE' && (
                <TextInput
                    name="amountPercentage"
                    type="text"
                    placeholder="Enter percentage "
                    label="Percentage"
                    allowTwoDecimalsOnly
                    isRequired
                    maxLength={7}
                />
            )}
            {values.calculationType === 'PERCENTAGE' && (
                <SelectInput
                    name="calculationBasis"
                    options={
                        (isBasicSalary ? basicSalaryCalculationBasis : salaryCalculationBasis) || []
                    }
                    placeholder="Select calculation basis"
                    label="Calculation Basis"
                    isRequired
                />
            )}
            {values.calculationType === 'PERCENTAGE' &&
                (values.calculationBasis === 'COMPONENT' || !values.calculationBasis) && (
                    <SelectInput
                        name="calculationBasedOn"
                        options={filteredCalculationBasisOptions}
                        placeholder="Select specific component"
                        label="Specific Component"
                        isRequired
                    />
                )}

            <SelectInput
                name="status"
                options={salaryCompStatus || []}
                placeholder="Select status"
                label="Status"
                isRequired
                isDisabled={values.componentName === 'Basic Salary'}
            />

            {showPfWagesCheckbox && (
                <>
                    <Form.Item className="mb-3">
                        <Checkbox
                            checked={pfWagesChecked}
                            disabled={isBasicSalary}
                            onChange={e => {
                                pfWagesTouchedByHr.current = true;
                                setFieldValue('countsAsPfWages', e.target.checked);
                            }}
                        >
                            Counts as PF wages
                        </Checkbox>
                    </Form.Item>
                    {pfWagesChecked && (
                        <Alert
                            type="info"
                            showIcon
                            message="PF is calculated on every earning that counts as PF wages."
                            className="mb-4"
                        />
                    )}
                </>
            )}

            {belowFloorWarning && (
                <Alert type="warning" showIcon message={belowFloorWarning} className="mb-4" />
            )}
        </Form>
    );
};

export default SalaryCompForm;
