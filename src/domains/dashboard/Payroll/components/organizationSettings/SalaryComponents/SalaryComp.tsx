import React from 'react';

import { Alert, Col, Row } from 'antd';
import { Content } from 'antd/es/layout/layout';

import SalaryCompTable from './SalaryCompTable';
import DeductionCompTable from '../DeductionComponents/DeductionCompTable';

const SalaryComp: React.FC = () => (
    <Content>
        <Row>
            <Col span={24} className="mb-5 mt-5">
                <Alert
                    type="info"
                    showIcon
                    message="Let's set up your salary components here."
                    description={
                        <>
                            <div>
                                Earnings such as Basic Salary, HRA, and allowances contribute to gross salary, while
                                deductions such as canteen, transport, or insurance charges reduce take-home pay without
                                affecting CTC.
                            </div>
                            <div>
                                EPF, ESI, Professional Tax, LWF and Income Tax (TDS) are listed under Deductions. Payroll
                                computes them for each employee from salary, work state and tax regime. Switch one off to
                                stop it for every employee; an exception for one employee is set on that employee&apos;s
                                Statutory Components tab. They cannot be added again, renamed or deleted.
                            </div>
                        </>
                    }
                />
            </Col>
            <Col xs={24} className="mb-8">
                <SalaryCompTable />
            </Col>
            <Col xs={24}>
                <DeductionCompTable />
            </Col>
        </Row>
    </Content>
);

export default SalaryComp;
