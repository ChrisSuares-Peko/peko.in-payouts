import { useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { VendorDirector } from '../../apis';
import { UdyamDirectorKit } from '../../hooks/useUdyamApplicationData';
import { directorDisplayName, directorOptionValue } from '../../utils/vendorDirector';
import AddVendorDirectorModal from '../vendorDirector/AddVendorDirectorModal';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

interface UdyamAuthorisedPersonFieldProps {
    kit: UdyamDirectorKit;
    userId: number;
    role: string;
    onSelect: (directorId: string) => void;
    // Selects the person just added — they only appear in kit.directors once the refetch lands.
    onAdded: (director: VendorDirector, directorId: string) => void;
    isDisabled: boolean;
}

// Authorized Person through the shared director flow every service uses, wired as IEC wires it.
// Doc §7: any person on the business may be the signatory.
const UdyamAuthorisedPersonField = ({ kit, userId, role, onSelect, onAdded, isDisabled }: UdyamAuthorisedPersonFieldProps) => {
    const dispatch = useAppDispatch();
    const [isAddOpen, setIsAddOpen] = useState(false);

    const options = kit.directors.map((director, index) => ({
        label: directorDisplayName(director),
        value: directorOptionValue(director, index),
    }));

    const handleAdd = () => {
        if (!kit.canAdd) {
            dispatch(showToast({ description: 'No business is linked to this application yet.', variant: 'warning' }));
            return;
        }
        setIsAddOpen(true);
    };

    const handleSave = async (director: VendorDirector) => {
        const saved = await kit.save(director);
        // The interceptor has already shown the vendor's reason — keep the form open to fix it.
        if (!saved) return;
        setIsAddOpen(false);
        if (saved.peopleId) {
            dispatch(showToast({ description: 'Person added successfully.', variant: 'success' }));
            onAdded(director, saved.peopleId);
        } else {
            dispatch(showToast({ description: 'Person added. Select them from the list.', variant: 'info' }));
        }
    };

    return (
        <>
            <VendorDirectorSelect
                name="authorisedPersonId"
                options={options}
                placeholder={kit.isLoading ? 'Loading people…' : 'Select the authorised person'}
                isDisabled={isDisabled || kit.isLoading}
                onSelectDirector={onSelect}
                onAddDirector={handleAdd}
            />
            <AddVendorDirectorModal
                isOpen={isAddOpen}
                isSaving={kit.isSaving}
                relationshipOptions={kit.relationshipOptions}
                userId={userId}
                role={role}
                // Udyam is Aadhaar-based, so the authorised person can't be a passport-only foreign national.
                indianOnly
                onCancel={() => setIsAddOpen(false)}
                onSave={handleSave}
            />
        </>
    );
};

export default UdyamAuthorisedPersonField;
