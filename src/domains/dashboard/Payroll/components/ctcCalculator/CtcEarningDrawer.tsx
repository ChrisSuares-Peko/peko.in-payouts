import { Flex, Radio, Typography } from 'antd';
import { useFormikContext } from 'formik';
import * as Yup from 'yup';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';
import { formatNumberWithLocalStringWithoutDecimalPoint, roundMoney } from '@utils/priceFormat';

import { companyBasisLabel, companyBasisSuffix } from '../../utils/ctcCalculator/companyBasicRule';
import {
    CompanyBasicRule,
    CtcBreakdown,
    CtcEarningComponent,
} from '../../utils/ctcCalculator/types';

interface CtcEarningDrawerProps {
    open: boolean;
    onClose: () => void;
    onSave: (earning: CtcEarningComponent) => void;
    selectedEarning?: CtcEarningComponent | null;
    allowBalancing: boolean;
    breakdown: CtcBreakdown;
    // The company's Basic rule (HR Settings). When given, Basic Salary offers only a
    // percentage on the company basis or a fixed amount — never a basis switch.
    companyBasicRule?: CompanyBasicRule | null;
}

const baseCalculationTypeOptions = [
    { label: 'Fixed', value: 'FIXED' },
    { label: 'Percentage', value: 'PERCENTAGE' },
];

const calculationBasisOptions = [
    { label: '% of Basic Salary', value: 'BASIC_SALARY' },
    { label: '% of Gross Salary', value: 'GROSS_SALARY' },
    { label: '% of CTC', value: 'CTC' },
];

const percentageBaseFor = (breakdown: CtcBreakdown, basis?: string) => {
    if (basis === 'CTC') return breakdown.annualCTC / 12;
    return basis === 'GROSS_SALARY' ? breakdown.grossSalary : breakdown.basicSalary;
};

// Basic Salary can only be a percentage of Gross or CTC (not of itself, not of a specific
// component) — mirrors the same restriction on the HR Settings Salary Components form.
const basicSalaryBasisOptions = [
    { label: '% of Gross Salary', value: 'GROSS_SALARY' },
    { label: '% of CTC', value: 'CTC' },
];

const fmtWhole = (amount: number) =>
    formatNumberWithLocalStringWithoutDecimalPoint(roundMoney(amount));

// How much of Gross is still unclaimed by every OTHER earning — what the Balancing
// component (e.g. Other Allowance) would absorb if this component were removed entirely.
// Editing an existing component excludes its OWN current amount from "everything else",
// so re-entering the same value it already has never falsely reports as "doesn't fit".
const getAvailableAmount = (
    breakdown: CtcBreakdown,
    selectedEarning?: CtcEarningComponent | null
) => {
    const balancing = breakdown.earnings.find(e => e.calculationType === 'BALANCING');
    if (!balancing) return null;
    const existing =
        selectedEarning && selectedEarning.calculationType !== 'BALANCING'
            ? selectedEarning.calculatedAmount
            : 0;
    return balancing.calculatedAmount + existing;
};

const buildSchema = (breakdown: CtcBreakdown, selectedEarning?: CtcEarningComponent | null) =>
    Yup.object().shape({
        componentName: Yup.string().required('Please enter the component name'),
        calculationType: Yup.string().required('Please select the calculation type'),
        calculationBasis: Yup.string().when('calculationType', {
            is: 'PERCENTAGE',
            then: s => s.required('Please select the calculation basis'),
            otherwise: s => s.notRequired(),
        }),
        amountPercentage: Yup.number()
            .transform((value, originalValue) => (originalValue === '' ? undefined : value))
            .typeError('Please enter a valid number')
            .when('calculationType', {
                is: (value: string) => value === 'BALANCING',
                then: s => s.notRequired(),
                otherwise: s =>
                    s
                        .required('Please enter a value')
                        .moreThan(0, 'Must be greater than 0')
                        .when('calculationType', {
                            is: 'PERCENTAGE',
                            then: p => p.max(100, 'Percentage cannot be more than 100'),
                        })
                        .test('fits-available-ctc', function fitsAvailableCtc(value) {
                            if (value === undefined || value === null) return true;
                            // Over 100% is already reported by the max(100) rule above — skip here
                            // so Formik shows that clearer message instead of this one.
                            if (this.parent.calculationType === 'PERCENTAGE' && Number(value) > 100)
                                return true;
                            // Basic Salary changes the basis every %-of-Gross/%-of-Basic component
                            // resolves from, not just its own slice of the remainder — a
                            // fundamentally different check than "does this fit what's left",
                            // so it's excluded here (same as elsewhere in this file).
                            if (selectedEarning?.componentName === 'Basic Salary') return true;
                            const available = getAvailableAmount(breakdown, selectedEarning);
                            if (available === null) return true; // No Balancing component configured — nothing to protect.

                            const { calculationType, calculationBasis } = this.parent;
                            const enteredAmount =
                                calculationType === 'PERCENTAGE'
                                    ? (Number(value) / 100) *
                                      percentageBaseFor(breakdown, calculationBasis)
                                    : Number(value);

                            if (enteredAmount > available + 0.01) {
                                return this.createError({
                                    message: `This doesn't fit: after Basic, HRA and the other components, only ₹${fmtWhole(
                                        available
                                    )} / month of this CTC is left. Enter a smaller amount.`,
                                });
                            }
                            return true;
                        }),
            }),
    });

// Basic Salary against the company rule: the company basis as fixed text with an editable
// percentage (or the company's fixed amount), or a fixed amount for this employee.
const BasicSalaryRuleFields = ({
    companyRule,
    basicSalary,
}: {
    companyRule: CompanyBasicRule;
    basicSalary: number;
}) => {
    const { values, setFieldValue } = useFormikContext<any>();
    const companyIsPercentage = companyRule.calculationType === 'PERCENTAGE';

    const chooseOption = (option: 'COMPANY' | 'FIXED') => {
        setFieldValue('basicOption', option);
        if (option === 'COMPANY') {
            setFieldValue('calculationType', companyRule.calculationType);
            setFieldValue('calculationBasis', companyRule.calculationBasis);
            setFieldValue('amountPercentage', companyRule.amountPercentage);
        } else {
            setFieldValue('calculationType', 'FIXED');
            setFieldValue('amountPercentage', basicSalary ? Math.round(basicSalary) : '');
        }
    };

    return (
        <Flex vertical gap={8} className="mb-4">
            <Radio.Group value={values.basicOption} onChange={e => chooseOption(e.target.value)}>
                <Radio value="COMPANY">{companyBasisLabel(companyRule)}</Radio>
                <Radio value="FIXED">Fixed amount</Radio>
            </Radio.Group>
            {values.basicOption === 'COMPANY' && companyIsPercentage && (
                <TextInput
                    name="amountPercentage"
                    type="text"
                    placeholder="Enter percentage"
                    label={`Percentage (${companyBasisSuffix(companyRule)})`}
                    allowTwoDecimalsOnly
                    isRequired
                    maxLength={7}
                />
            )}
            {values.basicOption === 'COMPANY' && !companyIsPercentage && (
                <Typography.Text className="text-sm">
                    ₹ {fmtWhole(companyRule.amountPercentage)} / month, set in HR Settings
                </Typography.Text>
            )}
            {values.basicOption === 'FIXED' && (
                <TextInput
                    name="amountPercentage"
                    type="text"
                    placeholder="Enter amount"
                    label="Amount"
                    allowTwoDecimalsOnly
                    isRequired
                    maxLength={7}
                />
            )}
        </Flex>
    );
};

// Which option a Basic Salary earning opens on: a percentage (on the company basis) or the
// company's own fixed amount is the company option; any other fixed amount is the employee's.
const initialBasicOption = (
    earning: CtcEarningComponent | null | undefined,
    companyRule: CompanyBasicRule
): 'COMPANY' | 'FIXED' => {
    if (!earning || earning.calculationType === 'PERCENTAGE') return 'COMPANY';
    return companyRule.calculationType === 'FIXED' &&
        Number(earning.amountPercentage) === companyRule.amountPercentage
        ? 'COMPANY'
        : 'FIXED';
};

interface CtcEarningFormFieldsProps {
    typeOptions: { label: string; value: string }[];
    basisOptions: { label: string; value: string }[];
    isBasicSalary: boolean;
    companyBasicRule?: CompanyBasicRule | null;
    basicSalary: number;
}

const CtcEarningFormFields = ({
    typeOptions,
    basisOptions,
    isBasicSalary,
    companyBasicRule,
    basicSalary,
}: CtcEarningFormFieldsProps) => {
    const { values, setFieldValue } = useFormikContext<any>();
    if (isBasicSalary && companyBasicRule) {
        return (
            <>
                <TextInput
                    name="componentName"
                    type="text"
                    placeholder="Enter component name"
                    label="Component Name"
                    isRequired
                    isDisabled
                />
                <BasicSalaryRuleFields companyRule={companyBasicRule} basicSalary={basicSalary} />
            </>
        );
    }
    return (
        <>
            <TextInput
                name="componentName"
                type="text"
                placeholder="Enter component name"
                label="Component Name"
                isRequired
                isDisabled={isBasicSalary}
            />
            <SelectInput
                name="calculationType"
                options={typeOptions}
                placeholder="Select calculation type"
                label="Calculation Type"
                isRequired
            />
            {values.calculationType === 'PERCENTAGE' && (
                <>
                    <TextInput
                        name="amountPercentage"
                        type="text"
                        placeholder="Enter percentage"
                        label="Percentage"
                        allowTwoDecimalsOnly
                        isRequired
                        maxLength={7}
                    />
                    <SelectInput
                        name="calculationBasis"
                        options={basisOptions}
                        placeholder="Select calculation basis"
                        label="Calculation Basis"
                        isRequired
                    />
                </>
            )}
            {values.calculationType === 'FIXED' && (
                <TextInput
                    name="amountPercentage"
                    type="text"
                    placeholder="Enter amount"
                    label="Amount"
                    allowTwoDecimalsOnly
                    isRequired
                    maxLength={7}
                />
            )}
            {!isBasicSalary && values.calculationType !== 'BALANCING' && (
                <Flex vertical className="mt-2">
                    <CheckboxInput
                        name="isPartOfGross"
                        checked={values.isPartOfGross !== false}
                        onChange={(e: any) => setFieldValue('isPartOfGross', e.target.checked)}
                    >
                        <Typography.Text className="text-sm">Part of Gross Salary</Typography.Text>
                    </CheckboxInput>
                    <Typography.Text type="secondary" className="text-xs">
                        Untick for a company-paid benefit that counts toward CTC but isn&apos;t part
                        of monthly Gross pay — it won&apos;t be included in ESI wages, monthly TDS,
                        or the monthly payout.
                    </Typography.Text>
                </Flex>
            )}
        </>
    );
};

// Only 'BASIC_SALARY'/'GROSS_SALARY'/'CTC' are valid selections in this drawer — a stored
// component may carry the schema's 'COMPONENT' default (set even on FIXED components)
// or an id-based basis from HR Settings, neither of which is a real option here.
const asValidBasis = (basis?: string) =>
    basis === 'BASIC_SALARY' || basis === 'GROSS_SALARY' || basis === 'CTC' ? basis : undefined;

const CtcEarningDrawer = ({
    open,
    onClose,
    onSave,
    selectedEarning,
    allowBalancing,
    breakdown,
    companyBasicRule,
}: CtcEarningDrawerProps) => {
    const isBasicSalary = selectedEarning?.componentName === 'Basic Salary';
    // Basic Salary's basis is the company's — a percentage is always on that basis.
    const basicFollowsCompanyBasis = isBasicSalary && !!companyBasicRule;

    const typeOptions =
        !isBasicSalary && allowBalancing
            ? [...baseCalculationTypeOptions, { label: 'Balancing', value: 'BALANCING' }]
            : baseCalculationTypeOptions;
    const basisOptions = isBasicSalary ? basicSalaryBasisOptions : calculationBasisOptions;
    const basicSalaryBasis = selectedEarning?.calculationBasis === 'CTC' ? 'CTC' : 'GROSS_SALARY';

    return (
        <CustomModalWithForm
            modalTitle={selectedEarning ? 'Edit Component' : 'Add New Component'}
            open={open}
            handleCancel={onClose}
            reinitialise
            initialValues={{
                componentName: selectedEarning?.componentName || '',
                calculationType: selectedEarning?.calculationType || '',
                calculationBasis: isBasicSalary
                    ? companyBasicRule?.calculationBasis || basicSalaryBasis
                    : asValidBasis(selectedEarning?.calculationBasis) || 'BASIC_SALARY',
                amountPercentage: selectedEarning?.amountPercentage ?? '',
                isPartOfGross: selectedEarning?.isPartOfGross ?? true,
                basicOption: basicFollowsCompanyBasis
                    ? initialBasicOption(selectedEarning, companyBasicRule as CompanyBasicRule)
                    : undefined,
            }}
            validationSchema={buildSchema(breakdown, selectedEarning)}
            handleFormSubmit={values => {
                onSave({
                    id: selectedEarning?.id || `local-${Date.now()}-${values.componentName}`,
                    componentName: values.componentName,
                    calculationType: values.calculationType,
                    calculationBasis:
                        values.calculationType === 'PERCENTAGE'
                            ? (basicFollowsCompanyBasis && companyBasicRule?.calculationBasis) ||
                              values.calculationBasis
                            : undefined,
                    amountPercentage:
                        values.calculationType === 'BALANCING'
                            ? undefined
                            : Number(values.amountPercentage),
                    calculatedAmount: 0,
                    isGlobal: selectedEarning?.isGlobal,
                    // Basic Salary and the Balancing component (the checkbox is hidden for
                    // both) must always count toward Gross — only a regular earning can be
                    // marked a company-paid benefit that sits outside it.
                    isPartOfGross: values.isPartOfGross !== false,
                    // "Counts as PF wages" is the company's choice (HR Settings) — an edit
                    // here keeps the earning's existing tick; Basic always counts, a new
                    // employee-only earning and the Balancing component never do.
                    countsAsPfWages:
                        values.componentName?.trim() === 'Basic Salary' ||
                        (values.calculationType !== 'BALANCING' &&
                            selectedEarning?.countsAsPfWages === true),
                });
                onClose();
            }}
        >
            <CtcEarningFormFields
                typeOptions={typeOptions}
                basisOptions={basisOptions}
                isBasicSalary={isBasicSalary}
                companyBasicRule={companyBasicRule}
                basicSalary={breakdown.basicSalary}
            />
        </CustomModalWithForm>
    );
};

export default CtcEarningDrawer;
