import { ReactNode, createContext, useContext, useMemo } from 'react';

import { HolderOutlined } from '@ant-design/icons';
import { move } from '@dnd-kit/helpers';
import { DragDropProvider } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import { Button, Flex } from 'antd';

type HandleRef = ReturnType<typeof useSortable>['handleRef'];

const HandleContext = createContext<{ handleRef: HandleRef | null; disabled: boolean }>({
    handleRef: null,
    disabled: false,
});

export const DragHandle = ({ label = 'Drag to reorder' }: { label?: string }) => {
    const { handleRef, disabled } = useContext(HandleContext);
    return (
        <Button
            ref={handleRef ?? undefined}
            type="text"
            size="small"
            icon={<HolderOutlined />}
            aria-label={label}
            title={label}
            disabled={disabled}
            className="cursor-grab text-textGreyLight hover:text-brandColor active:cursor-grabbing"
        />
    );
};

type SortableRowProps = {
    id: string;
    index: number;
    disabled: boolean;
    children: ReactNode;
};

const SortableRow = ({ id, index, disabled, children }: SortableRowProps) => {
    const { ref, handleRef, isDragging } = useSortable({ id, index, disabled });
    const handle = useMemo(() => ({ handleRef, disabled }), [handleRef, disabled]);
    return (
        <HandleContext.Provider value={handle}>
            <Flex ref={ref} vertical className={isDragging ? 'opacity-40' : ''}>
                {children}
            </Flex>
        </HandleContext.Provider>
    );
};

type SortableListProps<T> = {
    items: T[];
    idOf: (item: T, index: number) => string;
    disabled?: boolean;
    gap?: number;
    onReorder: (next: T[]) => void;
    children: (item: T, index: number) => ReactNode;
};

const SortableList = <T,>({
    items,
    idOf,
    disabled = false,
    gap = 8,
    onReorder,
    children,
}: SortableListProps<T>) => {
    const ids = items.map((item, index) => `${idOf(item, index)}#${index}`);
    return (
        <DragDropProvider
            onDragEnd={event => {
                const next = move(ids, event);
                if (next.every((id, index) => id === ids[index])) return;
                onReorder(next.map(id => items[ids.indexOf(id)]));
            }}
        >
            <Flex vertical gap={gap}>
                {items.map((item, index) => (
                    <SortableRow key={ids[index]} id={ids[index]} index={index} disabled={disabled}>
                        {children(item, index)}
                    </SortableRow>
                ))}
            </Flex>
        </DragDropProvider>
    );
};

export default SortableList;
