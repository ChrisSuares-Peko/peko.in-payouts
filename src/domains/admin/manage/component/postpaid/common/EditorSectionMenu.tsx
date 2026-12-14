import { ReactNode } from 'react';

import { Badge, Flex, Menu, Tag, Typography } from 'antd';

const { Text } = Typography;

export type EditorSectionItem<K extends string> = {
    key: K;
    label: string;
    hint: string;
    icon?: ReactNode;
    count?: number;
};

type EditorSectionMenuProps<K extends string> = {
    items: EditorSectionItem<K>[];
    active: K;
    invalid: K[];
    dirty: boolean;
    onChange: (section: K) => void;
};

const EditorSectionMenu = <K extends string>({
    items,
    active,
    invalid,
    dirty,
    onChange,
}: EditorSectionMenuProps<K>) => (
    <Flex vertical className="rounded-2xl border border-borderCard bg-white p-2">
        <Menu
            mode="inline"
            selectedKeys={[active]}
            onClick={({ key }) => onChange(key as K)}
            className="border-none [&_.ant-menu-item]:!h-auto [&_.ant-menu-item]:!py-1.5"
            items={items.map(item => ({
                key: item.key,
                label: (
                    <Flex align="center" gap={10}>
                        {item.icon && (
                            <Flex
                                align="center"
                                justify="center"
                                className={`size-8 shrink-0 rounded-lg text-base ${
                                    item.key === active
                                        ? 'bg-brandColor text-white'
                                        : 'bg-bgIconCard text-brandColor'
                                }`}
                            >
                                {item.icon}
                            </Flex>
                        )}
                        <Flex vertical gap={0} className="min-w-0 flex-1 leading-tight">
                            <Text className="text-sm font-medium text-textHeadings">
                                {item.label}
                            </Text>
                            <Text className="text-xs text-textGreyLight">{item.hint}</Text>
                        </Flex>
                        {invalid.includes(item.key) ? (
                            <Badge status="error" />
                        ) : (
                            item.count !== undefined && (
                                <Tag className="m-0 rounded-full border-0 bg-bgLightGray px-2 text-xs text-textGreyColor">
                                    {item.count}
                                </Tag>
                            )
                        )}
                    </Flex>
                ),
            }))}
        />
        {dirty && (
            <Text className="px-4 pb-2 pt-1 text-xs text-textGreyLight">
                Unsaved changes. Save the draft before testing or publishing.
            </Text>
        )}
    </Flex>
);

export default EditorSectionMenu;
