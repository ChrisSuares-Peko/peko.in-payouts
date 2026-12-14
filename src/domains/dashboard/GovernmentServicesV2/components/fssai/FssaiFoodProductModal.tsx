import { useEffect, useState } from 'react';

import { Button, Checkbox, Flex, Input, Modal, Spin, Typography } from 'antd';

import { FssaiFoodProduct } from '../../apis/fssai';

const { Text } = Typography;

interface FssaiFoodProductModalProps {
    open: boolean;
    selectedProducts: FssaiFoodProduct[];
    searchResults: FssaiFoodProduct[];
    isSearching: boolean;
    onSearch: (query: string) => void;
    onClose: () => void;
    onConfirm: (products: FssaiFoodProduct[]) => void;
}

// Doc §5 Step 4 (Figure 1's "Search Food Products") — the product catalogue is the shared,
// hundreds-strong list, so this searches rather than hardcoding rows (unlike Kind of Business).
// Search itself is owned by the parent hook (same "parent fetches, modal just renders" split
// SimilarTrademarksModal already uses); selected products stay pinned at the top (doc §5 Step 4).
const FssaiFoodProductModal = ({
    open,
    selectedProducts,
    searchResults,
    isSearching,
    onSearch,
    onClose,
    onConfirm,
}: FssaiFoodProductModalProps) => {
    const [search, setSearch] = useState('');
    const [picked, setPicked] = useState<FssaiFoodProduct[]>(selectedProducts);
    // searchResults/isSearching are parent state that still holds the PREVIOUS open's results the
    // instant this one opens (the fresh search only starts after the 300ms debounce below) — without
    // this, the rows effect below would render that stale list immediately, then flash to a spinner
    // once the new search actually kicks in, then to the real list. Staying true until the parent
    // reports isSearching keeps the spinner up for that whole gap instead.
    const [readyForThisOpen, setReadyForThisOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        setPicked(selectedProducts);
        setSearch('');
        setReadyForThisOpen(false);
    }, [open, selectedProducts]);

    useEffect(() => {
        if (!open) return undefined;
        const timer = setTimeout(() => onSearch(search), 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search, open]);

    useEffect(() => {
        if (open && isSearching) setReadyForThisOpen(true);
    }, [open, isSearching]);

    // Row ORDER is frozen to the last confirmed selection + search results — recomputed only when
    // the modal (re)opens or a new search lands, never by toggling a checkbox (toggling only
    // updates `picked`, read live below for each checkbox's own checked state). Reordering AND
    // toggling together on every click meant the list reflowed under the cursor mid-click, so a
    // click could land on whichever different row slid into place instead of the one actually
    // clicked — freezing order here means a toggle only ever changes that one row's own checkmark.
    const [rows, setRows] = useState<FssaiFoodProduct[]>([]);
    useEffect(() => {
        if (!open) return;
        const pickedIds = new Set(selectedProducts.map((p) => p.id));
        setRows([...selectedProducts, ...searchResults.filter((r) => !pickedIds.has(r.id))]);
    }, [open, selectedProducts, searchResults]);

    let listContent: JSX.Element;
    if (isSearching || !readyForThisOpen) {
        listContent = (
            <Flex justify="center" className="py-6">
                <Spin />
            </Flex>
        );
    } else if (rows.length === 0) {
        listContent = <Text type="secondary">No matches found</Text>;
    } else {
        listContent = (
            <>
                {rows.map((product) => (
                    <Flex key={product.id} className="border border-[#e4e4e7] rounded-[12px] p-3">
                        <Checkbox checked={picked.some((p) => p.id === product.id)} onChange={() => toggle(product)}>
                            <Flex vertical gap={2}>
                                <Text className="!font-medium">{product.name}</Text>
                                <Text className="!text-[12px] !text-[#6a7282]">
                                    {product.foodSubCategory} · {product.foodCategoryGroup} · FSSR {product.fssrNumber}
                                </Text>
                            </Flex>
                        </Checkbox>
                    </Flex>
                ))}
            </>
        );
    }

    const toggle = (product: FssaiFoodProduct) => {
        setPicked((prev) =>
            prev.some((p) => p.id === product.id) ? prev.filter((p) => p.id !== product.id) : [...prev, product]
        );
    };

    return (
        <Modal
            open={open}
            onCancel={() => {
                setPicked(selectedProducts);
                onClose();
            }}
            title={null}
            width={640}
            footer={null}
        >
            <Flex vertical gap={16}>
                <Text className="!text-[16px] !font-semibold">Choose every product covered under this license.</Text>
                <Input
                    placeholder="Search by product name, sub-category, category, or FSSR number"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    allowClear
                />

                <div className="max-h-[420px] overflow-y-auto flex flex-col gap-2">{listContent}</div>

                <Flex justify="space-between" align="center">
                    <Text type="secondary">{picked.length} selected</Text>
                    <Flex gap={8}>
                        <Button onClick={() => setPicked([])}>Clear</Button>
                        <Button
                            type="primary"
                            danger
                            onClick={() => {
                                onConfirm(picked);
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

export default FssaiFoodProductModal;
