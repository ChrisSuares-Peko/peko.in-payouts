import React, { useState } from 'react';

import { Button, Col, Flex, Row, Typography } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

import DeductionCompModal from './DeductionCompModal';
import StatutoryDeductionModal from './StatutoryDeductionModal';
import { useDeductionActions } from '../../../hooks/OrganizationSettings/useDeductionComponentApi';
import { useGetAllDeductions } from '../../../hooks/OrganizationSettings/useGetDeductionComponentApi';
import useStatutoryDeductionsApi from '../../../hooks/OrganizationSettings/useStatutoryDeductionsApi';
import { deductionCompColumn } from '../../../utils/orgSettings/data';
import {
    buildStatutoryDeductionRows,
    isSwitchKey,
    StatutoryDeductionRow,
} from '../../../utils/orgSettings/statutoryDeductionRows';

const DeductionCompTable: React.FC = () => {
    const [openDeductionCompModal, setOpenDeductionCompModal] = useState(false);
    const [openConfirmationModal, setOpenConfirmationModal] = useState(false);
    const [selectedRecordData, setSelectedRecordData] = useState<any | null>(null);
    const [reloadTable, setReloadTable] = useState(false);
    const [selectedStatutoryRow, setSelectedStatutoryRow] = useState<StatutoryDeductionRow | null>(null);

    // A company only ever has a handful of deduction components, so there's no
    // pagination/search here — fetch everything in one page, same pattern already used by
    // CtcCalculatorPage/SalaryInfo/NewHireSteps/BulkUploadCreateModal. Provident Fund stays
    // hidden here (includePf=false) since it's driven by Compliance Settings, not this tab.
    const { data, tableLoading } = useGetAllDeductions(1, 100, '', reloadTable, false);

    // EPF, ESI, Professional Tax, LWF and Income Tax (TDS) are listed first as built-in rows
    // with their company-wide status — computed by payroll, not created here.
    const {
        statutoryStatus,
        loading: statutoryLoading,
        updating: statutoryUpdating,
        updateStatus,
    } = useStatutoryDeductionsApi();
    const statutoryRows = buildStatutoryDeductionRows(statutoryStatus);

    const { deleteDeductionAction, isLoading: deleteLoader } = useDeductionActions(() =>
        setOpenConfirmationModal(false)
    );

    const handleEdit = async (selectedRowData: any) => {
        if (selectedRowData?.isStatutory) {
            setSelectedStatutoryRow(selectedRowData);
            return;
        }
        setSelectedRecordData(selectedRowData);
        setOpenDeductionCompModal(true);
    };

    const handleDelete = (selectedRowData: any) => {
        setSelectedRecordData(selectedRowData);
        setOpenConfirmationModal(true);
    };

    const handleDeleteDeductionComp = async () => {
        await deleteDeductionAction(selectedRecordData?.id!);
        setSelectedRecordData(null);
        setReloadTable(p => !p);
    };

    return (
        <Row>
            <Col span={24}>
                <Flex justify="space-between" align="center" className="mb-4">
                    <Typography.Text className="font-medium text-[1.25rem]">Deductions</Typography.Text>
                    <Button
                        type="primary"
                        danger
                        onClick={() => {
                            setOpenDeductionCompModal(true);
                            setSelectedRecordData(null);
                        }}
                    >
                        Add Deduction
                    </Button>
                </Flex>
                <GenericTable
                    rowKey={record => record.id}
                    columns={deductionCompColumn(handleEdit, handleDelete)}
                    dataSource={[...statutoryRows, ...(data || [])]}
                    loading={tableLoading || statutoryLoading}
                    pagination={false}
                />
                {openDeductionCompModal && (
                    <DeductionCompModal
                        open={openDeductionCompModal}
                        handleCancel={() => setOpenDeductionCompModal(false)}
                        selectedRecordData={selectedRecordData}
                        reloadTable={setReloadTable}
                        isEmployeeSpecific={false}
                    />
                )}
                {selectedStatutoryRow && (
                    <StatutoryDeductionModal
                        open={!!selectedStatutoryRow}
                        row={selectedStatutoryRow}
                        statutoryStatus={statutoryStatus}
                        updating={statutoryUpdating}
                        handleCancel={() => setSelectedStatutoryRow(null)}
                        onConfirmStatus={isApplicable =>
                            isSwitchKey(selectedStatutoryRow.statutoryKey)
                                ? updateStatus(selectedStatutoryRow.statutoryKey, isApplicable)
                                : Promise.resolve(false)
                        }
                    />
                )}
                <ConfirmationModal
                    isOpen={openConfirmationModal}
                    handleCancel={() => setOpenConfirmationModal(false)}
                    title="Are you sure you want to delete this deduction component?"
                    handleSubmit={handleDeleteDeductionComp}
                    isLoading={deleteLoader}
                />
            </Col>
        </Row>
    );
};

export default DeductionCompTable;
