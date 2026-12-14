import { Table } from 'antd';

import { VendorDirector } from '../../apis';
import { directorDisplayName, directorOptionValue } from '../../utils/vendorDirector';
import { isWitnessRole } from '../../utils/virtualOfficeForm';

const dash = (value?: string | null) => (value && value !== '0' && value !== '0000-00-00' ? value : '—');

// Doc §8 promoters table, loaded from the business's people — never typed. A row with no usable
// name, date or id is left out; witnesses aren't promoters.
const VirtualOfficePromotersTable = ({ directors }: { directors: VendorDirector[] }) => {
    const rows = directors
        .map((director, index) => ({
            key: directorOptionValue(director, index),
            name: [director.salutation, directorDisplayName(director)].filter(Boolean).join(' '),
            dob: director.dob ?? director.date_of_birth,
            din: director.din,
            pan: director.pan,
            dsc: director.dsc_expiry,
            relationship: director.relationship,
        }))
        .filter((row) => !isWitnessRole(row.relationship) && (row.name || row.dob || row.din || row.pan));

    return (
        <Table
            size="small"
            pagination={false}
            dataSource={rows}
            scroll={{ x: true }}
            locale={{ emptyText: 'No promoters on this business' }}
            columns={[
                { title: 'Name', dataIndex: 'name', render: dash },
                { title: 'Date of Birth', dataIndex: 'dob', render: dash },
                { title: 'DIN', dataIndex: 'din', render: dash },
                { title: 'PAN', dataIndex: 'pan', render: dash },
                { title: 'DSC', dataIndex: 'dsc', render: dash },
            ]}
        />
    );
};

export default VirtualOfficePromotersTable;
