import { Button, Flex, Skeleton, Typography } from 'antd';

import { DscPersonSnapshot } from '../../types/dsc';
import { IdentityPath, missingPersonFields } from '../../utils/dscForm';

const { Text } = Typography;

interface DscPersonCardProps {
    person: DscPersonSnapshot;
    pan: string;
    path: IdentityPath;
    isLoading: boolean;
    onAddPerson: () => void;
    onRefresh: () => void;
}

const Line = ({ label, value }: { label: string; value: string }) => (
    <Flex gap={12}>
        <Text className="!text-[13px] !text-[#8c8c8c] w-[110px] shrink-0">{label}</Text>
        <Text className="!text-[13px] !text-[#1e293b] break-words">{value || '—'}</Text>
    </Flex>
);

// DSC Individual doc §7.1 — the form is bound to one person, found by the PAN given before payment
// (no picker, so the certificate can't go to anyone else). Identity is read-only here; it lives on
// the people profile (§7.2), so gaps are fixed there and picked up with Refresh.
const DscPersonCard = ({ person, pan, path, isLoading, onAddPerson, onRefresh }: DscPersonCardProps) => {
    if (isLoading) return <Skeleton active paragraph={{ rows: 3 }} />;

    if (!person.peopleId) {
        return (
            <Flex vertical gap={8} className="rounded-[10px] border border-[#ffccc7] bg-[#fff2f0] p-4">
                <Text strong>Applicant not found</Text>
                <Text className="!text-[13px]">
                    No person with PAN {pan || '—'} is on this business yet. Add them, then refresh.
                </Text>
                <Flex gap={8}>
                    <Button danger onClick={onAddPerson}>
                        Add Person
                    </Button>
                    <Button onClick={onRefresh}>Refresh</Button>
                </Flex>
            </Flex>
        );
    }

    const missing = missingPersonFields(person, path);
    return (
        <Flex vertical gap={6} className="rounded-[10px] border border-[#f0f0f0] p-4">
            <Text strong>Applicant</Text>
            <Line label="Name" value={[person.salutation, person.fullName].filter(Boolean).join(' ')} />
            {path === 'non-indian' ? <Line label="Passport" value={person.passportNumber} /> : <Line label="PAN" value={person.pan} />}
            <Line label="Date of Birth" value={person.dateOfBirth} />
            <Line label="Mobile Number" value={person.mobile} />
            <Line label="Email" value={person.email} />
            {missing.length > 0 && (
                <Flex justify="space-between" align="center" gap={8}>
                    <Text type="danger" className="!text-[13px]">
                        Missing on the profile: {missing.join(', ')}. Ask your relationship manager to update it, then refresh.
                    </Text>
                    <Button size="small" onClick={onRefresh}>
                        Refresh
                    </Button>
                </Flex>
            )}
        </Flex>
    );
};

export default DscPersonCard;
