import { useMemo, useRef, useState } from 'react';

import { Button, Checkbox, Flex, Input, Modal, Tag, Typography } from 'antd';

import { FssaiKindOfBusinessRow } from '../../apis/fssai';

const { Text } = Typography;

interface FssaiKindOfBusinessModalProps {
    open: boolean;
    selectedIds: string[];
    // Doc "Dropdowns API" (service_id=152/operation=fssai_search) — fetched live by
    // useFssaiApplicationData.ts, falling back to the static KIND_OF_BUSINESS_CATALOGUE on failure.
    rows: FssaiKindOfBusinessRow[];
    onClose: () => void;
    onConfirm: (ids: string[]) => void;
}

// Doc §2/§5 Step 3 (Figure 2) — multi-select search over the Registration-only catalogue in
// Section 6.3. Confirm selection replaces the stored ids; closing without Confirm (or Cancel)
// leaves the previous selection unchanged, per doc's own rule.
const FssaiKindOfBusinessModal = ({ open, selectedIds, rows: allRows, onClose, onConfirm }: FssaiKindOfBusinessModalProps) => {
    const [search, setSearch] = useState('');
    const [picked, setPicked] = useState<string[]>(selectedIds);
    // Snapshot of what was picked when the modal opened, used only to decide sort order — frozen
    // for the life of this session (destroyOnClose remounts fresh on every reopen, so this never
    // goes stale) so ticking/unticking a row never reshuffles the list out from under the user:
    // re-sorting live off `picked` made every click move checked rows to the top, which looked
    // like unchecking one row silently unchecked a different one.
    const initiallyPicked = useRef(selectedIds).current;

    const rows = useMemo(() => {
        const query = search.trim().toLowerCase();
        const filtered = query ? allRows.filter((row) => row.category.toLowerCase().includes(query)) : allRows;
        // Previously ticked rows stay first on reopen (doc §14 edge case) — sorted once per open,
        // not on every toggle.
        return [...filtered].sort(
            (a, b) => Number(initiallyPicked.includes(b.id)) - Number(initiallyPicked.includes(a.id))
        );
    }, [allRows, search, initiallyPicked]);

    const toggle = (id: string) => {
        setPicked((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
    };

    return (
        <Modal
            open={open}
            onCancel={() => {
                setPicked(selectedIds);
                setSearch('');
                onClose();
            }}
            title={null}
            width={640}
            footer={null}
        >
            <Flex vertical gap={16}>
                <Text className="!text-[16px] !font-semibold">Choose every category that matches how your business operates.</Text>
                <Input placeholder="Search …" value={search} onChange={(e) => setSearch(e.target.value)} allowClear />

                <div className="max-h-[420px] overflow-y-auto flex flex-col gap-2">
                    {rows.length === 0 ? (
                        <Text type="secondary">No matches found</Text>
                    ) : (
                        rows.map((row) => (
                            <Flex
                                key={row.id}
                                justify="space-between"
                                align="center"
                                className="border border-[#e4e4e7] rounded-[12px] p-3"
                            >
                                <Checkbox checked={picked.includes(row.id)} onChange={() => toggle(row.id)}>
                                    <Flex vertical gap={2}>
                                        <Text className="!font-medium">{row.category}</Text>
                                        <Text className="!text-[12px] !text-[#6a7282]">Fssai Registration</Text>
                                        <Text className="!text-[12px] !text-[#6a7282]">{row.tier}</Text>
                                    </Flex>
                                </Checkbox>
                                <Tag color="blue">{row.type}</Tag>
                            </Flex>
                        ))
                    )}
                </div>

                <Flex justify="space-between" align="center">
                    <Text type="secondary">{picked.length} selected</Text>
                    <Flex gap={8}>
                        <Button onClick={() => setPicked([])}>Clear</Button>
                        <Button
                            type="primary"
                            danger
                            onClick={() => {
                                onConfirm(picked);
                                setSearch('');
                                onClose();
                            }}
                        >
                            Confirm selection
                        </Button>
                    </Flex>
                </Flex>
            </Flex>
        </Modal>
    );
};

export default FssaiKindOfBusinessModal;
