import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Progress, Row, Typography } from 'antd';
import { FieldArray } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { FormFieldType } from '@components/molecular/postpaidForm/types';
import whitelabel from '@src/whitelabel';

import CheckValueInputs from './CheckValueInputs';
import { LevelFormValues, LinkableField } from '../../../types/postpaid/ruleEngines';
import { OP_OPTIONS, emptyLevel } from '../../../utils/postpaid/ruleEngineForm';
import FieldArrayError from '../common/FieldArrayError';

type LevelsTableProps = {
    name: string;
    rows: LevelFormValues[];
    fieldType: FormFieldType | '';
    field: LinkableField | null;
    itemMax: number;
    isDisabled: boolean;
};

export const worthOf = (points: string, maxPoints: number, itemMax: number) =>
    maxPoints > 0 && points !== ''
        ? Math.round((Number(points) / maxPoints) * itemMax * 100) / 100
        : 0;

const LevelsTable = ({ name, rows, fieldType, field, itemMax, isDisabled }: LevelsTableProps) => {
    const maxPoints = rows.reduce((max, row) => Math.max(max, Number(row.points) || 0), 0);
    const hasOptions = fieldType === 'consent' || Boolean(field?.options?.length);
    return (
        <FieldArray name={name}>
            {({ push, remove }) => (
                <Flex vertical gap={4}>
                    <Row gutter={8} className="hidden md:flex">
                        <Col md={12}>
                            <Typography.Text className="text-xs text-muted">
                                When the answer is
                            </Typography.Text>
                        </Col>
                        <Col md={4}>
                            <Typography.Text className="text-xs text-muted">Points</Typography.Text>
                        </Col>
                        <Col md={6}>
                            <Typography.Text className="text-xs text-muted">Worth</Typography.Text>
                        </Col>
                    </Row>
                    {rows.map((row, index) => {
                        const worth = worthOf(row.points, maxPoints, itemMax);
                        return (
                            <Row key={index} gutter={8} align="top">
                                <Col xs={24} md={12}>
                                    <Row gutter={8}>
                                        {!hasOptions && (
                                            <Col span={9}>
                                                <SelectInput
                                                    name={`${name}[${index}].op`}
                                                    placeholder="Check"
                                                    options={OP_OPTIONS}
                                                    isDisabled={isDisabled}
                                                    formItemClass="mb-1"
                                                />
                                            </Col>
                                        )}
                                        <Col span={hasOptions ? 24 : 15}>
                                            <CheckValueInputs
                                                name={`${name}[${index}]`}
                                                op={hasOptions ? 'equals' : row.op}
                                                fieldType={fieldType}
                                                field={field}
                                                isDisabled={isDisabled}
                                            />
                                        </Col>
                                    </Row>
                                </Col>
                                <Col xs={10} md={4}>
                                    <TextInput
                                        name={`${name}[${index}].points`}
                                        type="text"
                                        placeholder="Points"
                                        isDisabled={isDisabled}
                                        allowNumbersOnly
                                        formItemClass="mb-1"
                                    />
                                </Col>
                                <Col xs={11} md={6}>
                                    <Flex vertical gap={2} className="pt-2">
                                        <Typography.Text className="text-sm font-medium text-textHeadings">
                                            {worth.toFixed(2)}
                                        </Typography.Text>
                                        <Progress
                                            percent={itemMax ? (worth / itemMax) * 100 : 0}
                                            size="small"
                                            showInfo={false}
                                            strokeColor={whitelabel.colors.primary}
                                            className="!mb-0"
                                        />
                                    </Flex>
                                </Col>
                                <Col xs={3} md={2}>
                                    <Button
                                        type="text"
                                        danger
                                        icon={<DeleteOutlined />}
                                        aria-label="Remove answer"
                                        disabled={isDisabled}
                                        onClick={() => remove(index)}
                                    />
                                </Col>
                            </Row>
                        );
                    })}
                    <FieldArrayError name={name} />
                    <Flex align="center" justify="space-between" gap={8} wrap>
                        <Button
                            type="dashed"
                            size="small"
                            icon={<PlusOutlined />}
                            disabled={isDisabled}
                            onClick={() => push(emptyLevel())}
                        >
                            Add answer
                        </Button>
                        <Typography.Text className="text-xs text-muted">
                            The answer with the most points gets the full {itemMax}. Others get a
                            share.
                        </Typography.Text>
                    </Flex>
                </Flex>
            )}
        </FieldArray>
    );
};

export default LevelsTable;
