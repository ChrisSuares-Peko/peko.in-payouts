import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VendorDirector } from '../../../apis';
import UdyamAuthorisedPersonField from '../../../components/udyam/UdyamAuthorisedPersonField';
import { UdyamDirectorKit } from '../../../hooks/useUdyamApplicationData';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../../components/vendorDirector/VendorDirectorSelect', () => ({
    default: (props: {
        options: { label: string; value: string }[];
        isDisabled: boolean;
        onSelectDirector: (id: string) => void;
        onAddDirector: () => void;
    }) => (
        <div>
            <span>options:{props.options.map((o) => `${o.label}=${o.value}`).join('|')}</span>
            <span>disabled:{String(props.isDisabled)}</span>
            <button type="button" onClick={() => props.onSelectDirector('P-1')}>
                select
            </button>
            <button type="button" onClick={props.onAddDirector}>
                add
            </button>
        </div>
    ),
}));

vi.mock('../../../components/vendorDirector/AddVendorDirectorModal', () => ({
    default: (props: { isOpen: boolean; onSave: (d: VendorDirector) => void }) => (
        <div>
            <span>open:{String(props.isOpen)}</span>
            <button type="button" onClick={() => props.onSave({ first_name: 'Asha' })}>
                save
            </button>
        </div>
    ),
}));

const USER_ROLE = 'corporate';
const onSelect = vi.fn();
const onAdded = vi.fn();

const makeKit = (overrides: Partial<UdyamDirectorKit> = {}): UdyamDirectorKit => ({
    directors: [{ people_id: 'P-1', first_name: 'John', last_name: 'Doe' }, { fullname: 'Mr. Ravi Kumar' }],
    isLoading: false,
    isSaving: false,
    canAdd: true,
    relationshipOptions: [],
    save: vi.fn().mockResolvedValue({ peopleId: 'P-9' }),
    ...overrides,
});

const renderField = (kit: UdyamDirectorKit, isDisabled = false) =>
    render(<UdyamAuthorisedPersonField kit={kit} userId={1} role={USER_ROLE} onSelect={onSelect} onAdded={onAdded} isDisabled={isDisabled} />);

const toast = (description: string, variant: string) => ({ type: 'api/showToast', payload: { description, variant } });

describe('UdyamAuthorisedPersonField', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('lists people by display name with an index fallback id', () => {
        renderField(makeKit());
        expect(screen.getByText('options:John Doe=P-1|Ravi Kumar=director-1')).toBeInTheDocument();
    });

    it.each([
        [{ isLoading: true }, false],
        [{}, true],
    ])('disables the picker while loading or disabled (%o)', (kitOverrides, isDisabled) => {
        renderField(makeKit(kitOverrides), isDisabled);
        expect(screen.getByText('disabled:true')).toBeInTheDocument();
    });

    it('passes a selection straight through', () => {
        renderField(makeKit());
        fireEvent.click(screen.getByRole('button', { name: 'select' }));
        expect(onSelect).toHaveBeenCalledWith('P-1');
    });

    it('warns instead of opening the modal when no business is linked', () => {
        renderField(makeKit({ canAdd: false }));

        fireEvent.click(screen.getByRole('button', { name: 'add' }));

        expect(mockDispatch).toHaveBeenCalledWith(toast('No business is linked to this application yet.', 'warning'));
        expect(screen.getByText('open:false')).toBeInTheDocument();
    });

    it('selects the new person when the vendor returns an id', async () => {
        const kit = makeKit();
        renderField(kit);
        fireEvent.click(screen.getByRole('button', { name: 'add' }));

        fireEvent.click(screen.getByRole('button', { name: 'save' }));

        await waitFor(() => expect(onAdded).toHaveBeenCalledWith({ first_name: 'Asha' }, 'P-9'));
        expect(mockDispatch).toHaveBeenCalledWith(toast('Person added successfully.', 'success'));
        expect(screen.getByText('open:false')).toBeInTheDocument();
    });

    it('asks the user to pick the person when no id comes back', async () => {
        renderField(makeKit({ save: vi.fn().mockResolvedValue({ peopleId: null }) }));
        fireEvent.click(screen.getByRole('button', { name: 'add' }));

        fireEvent.click(screen.getByRole('button', { name: 'save' }));

        await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith(toast('Person added. Select them from the list.', 'info')));
        expect(onAdded).not.toHaveBeenCalled();
        expect(screen.getByText('open:false')).toBeInTheDocument();
    });

    it('keeps the modal open when saving fails', async () => {
        const save = vi.fn().mockResolvedValue(null);
        renderField(makeKit({ save }));
        fireEvent.click(screen.getByRole('button', { name: 'add' }));

        fireEvent.click(screen.getByRole('button', { name: 'save' }));

        await waitFor(() => expect(save).toHaveBeenCalled());
        expect(mockDispatch).not.toHaveBeenCalled();
        expect(screen.getByText('open:true')).toBeInTheDocument();
    });
});
