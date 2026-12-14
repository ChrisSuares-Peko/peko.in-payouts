import React, { useMemo, useState } from 'react';

import { PlusOutlined } from '@ant-design/icons';
import { Button, Flex, Form, Input, Modal, Select, Typography } from 'antd';
import { useField } from 'formik';

import { useGetLocations } from '../../hooks/employeeHooks/useGetLocations';
import {
    filterLocations,
    findLocation,
    locationNameError,
    normalizeLocationName,
    sortLocations,
} from '../../utils/location';

const ADD_OPTION = '__add_location__';
const MESSAGE_OPTION = '__location_message__';

type Props = {
    name: string;
    label?: string;
    classes?: string;
};

/**
 * The employee's Location (optional): "Remote" first, then the company's locations A to Z,
 * with an add row at the end. A location added here is only kept in this form; the server
 * adds it to the company's list when the employee is saved, so text typed and left, or a
 * form closed without saving, adds nothing.
 */
const LocationSelectInput = ({ name, label = 'Location', classes }: Props) => {
    const [field, meta, helpers] = useField<string | null | undefined>(name);
    const { locations, isLoading } = useGetLocations();
    const [added, setAdded] = useState<string[]>([]);
    const [search, setSearch] = useState('');
    const [addBoxOpen, setAddBoxOpen] = useState(false);
    const [newName, setNewName] = useState('');

    const value = normalizeLocationName(field.value);
    const list = useMemo(
        // The current value is listed too (e.g. a new location from a bulk upload row), unless
        // it breaks the rules — then it shows in the box with its error, but can't be picked.
        () => sortLocations([...locations, ...added, ...(value && !locationNameError(value) ? [value] : [])]),
        [locations, added, value]
    );

    const typed = normalizeLocationName(search);
    const typedError = locationNameError(typed);
    const exactMatch = findLocation(list, typed);
    // While typing, the same name (any letter case) comes first so Enter picks it.
    const matches = filterLocations(list, typed).sort((a, b) =>
        Number(b === exactMatch) - Number(a === exactMatch)
    );

    const options: { value: string; label: React.ReactNode; disabled?: boolean }[] = matches.map(
        location => ({ value: location, label: location })
    );
    if (!typed) {
        options.push({
            value: ADD_OPTION,
            label: (
                <Typography.Text className="font-medium text-iconRed">
                    <PlusOutlined /> Add location
                </Typography.Text>
            ),
        });
    } else if (typedError) {
        options.push({
            value: MESSAGE_OPTION,
            disabled: true,
            label: (
                <Typography.Text type="danger" className="whitespace-normal">
                    {typedError}
                </Typography.Text>
            ),
        });
    } else if (!exactMatch) {
        options.push({
            value: ADD_OPTION,
            label: (
                <Typography.Text className="font-medium text-iconRed">
                    <PlusOutlined /> Add &quot;{typed}&quot;
                </Typography.Text>
            ),
        });
    }

    const choose = (location: string) => {
        helpers.setValue(location, true);
        helpers.setTouched(true, false);
        setSearch('');
    };

    // Adds a new name to this form's list and selects it; an existing name (any letter case)
    // is selected in its existing spelling instead.
    const addLocation = (raw: string) => {
        const location = normalizeLocationName(raw);
        if (!location || locationNameError(location)) return;
        const existing = findLocation(list, location);
        if (!existing) setAdded(previous => [...previous, location]);
        choose(existing ?? location);
    };

    const newNameError = locationNameError(newName);
    const canAddNewName = Boolean(normalizeLocationName(newName)) && !newNameError;
    const closeAddBox = () => {
        setAddBoxOpen(false);
        setNewName('');
    };

    return (
        <>
            <Form.Item
                label={label && <span title="">{label}</span>}
                validateStatus={meta.touched && meta.error ? 'error' : ''}
                help={meta.touched && meta.error ? meta.error : undefined}
            >
                <Select
                    id={name}
                    data-testid="location-select"
                    className={classes}
                    placeholder="Select location"
                    value={value || undefined}
                    options={options}
                    loading={isLoading}
                    showSearch
                    filterOption={false}
                    searchValue={search}
                    onSearch={setSearch}
                    allowClear
                    onChange={(selected?: string) => {
                        if (selected === ADD_OPTION) {
                            if (typed) addLocation(typed);
                            else {
                                setSearch('');
                                setAddBoxOpen(true);
                            }
                            return;
                        }
                        if (selected === MESSAGE_OPTION) return;
                        // undefined: the cross cleared the field.
                        choose(selected ?? '');
                    }}
                    // Text typed and left (click away, Escape) is not saved.
                    onOpenChange={open => {
                        if (!open) setSearch('');
                    }}
                    onBlur={() => {
                        setSearch('');
                        helpers.setTouched(true);
                    }}
                />
            </Form.Item>
            <Modal
                title="Add location"
                open={addBoxOpen}
                onCancel={closeAddBox}
                destroyOnHidden
                width={420}
                footer={
                    <Flex justify="flex-end" gap={10}>
                        <Button onClick={closeAddBox}>Cancel</Button>
                        <Button
                            type="primary"
                            danger
                            disabled={!canAddNewName}
                            onClick={() => {
                                addLocation(newName);
                                closeAddBox();
                            }}
                        >
                            Add
                        </Button>
                    </Flex>
                }
            >
                <Form.Item
                    className="!mb-0"
                    validateStatus={newNameError ? 'error' : ''}
                    help={newNameError ?? undefined}
                >
                    <Input
                        autoFocus
                        aria-label="Location name"
                        placeholder="Enter location"
                        value={newName}
                        onChange={event => setNewName(event.target.value)}
                        onPressEnter={() => {
                            if (!canAddNewName) return;
                            addLocation(newName);
                            closeAddBox();
                        }}
                    />
                </Form.Item>
            </Modal>
        </>
    );
};

export default LocationSelectInput;
