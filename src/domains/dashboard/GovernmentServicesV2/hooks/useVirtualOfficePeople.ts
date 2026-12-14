import { useState } from 'react';

import { useFormikContext } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { VirtualOfficeApplicationData } from './useVirtualOfficeApplicationData';
import { VendorBusiness, VendorDirector } from '../apis';
import { VirtualOfficeFormValues } from '../types/virtualOffice';
import { SALUTATION_OPTIONS, directorDisplayName, directorOptionValue } from '../utils/vendorDirector';
import { SAME_WITNESS, WITNESS_AS_AUTHORIZED_ROLE, isWitnessRole } from '../utils/virtualOfficeForm';

export type PersonSlot = 'authorized' | 'witness1' | 'witness2';

const SLOT_FIELDS: Record<PersonSlot, { id: keyof VirtualOfficeFormValues; name: keyof VirtualOfficeFormValues; salutation: keyof VirtualOfficeFormValues }> = {
    authorized: { id: 'authorizedPersonId', name: 'authorizedPerson', salutation: 'salutation' },
    witness1: { id: 'witness1Id', name: 'witness1', salutation: 'witness1Salutation' },
    witness2: { id: 'witness2Id', name: 'witness2', salutation: 'witness2Salutation' },
};

// Doc §7 picker rules. A rejected pick keeps no name and clears that slot's salutation.
export default function useVirtualOfficePeople(data: VirtualOfficeApplicationData) {
    const dispatch = useAppDispatch();
    const { values, setFieldValue } = useFormikContext<VirtualOfficeFormValues>();
    const [modalSlot, setModalSlot] = useState<PersonSlot | null>(null);

    const toast = (description: string, variant: 'success' | 'error' | 'warning') => dispatch(showToast({ description, variant }));

    // IndiaFilings (14-12 reply): the authorised person may also sign as a witness, so only the
    // role rule and the two-witnesses rule remain.
    const rejection = (slot: PersonSlot, peopleId: string, director?: VendorDirector): string | null => {
        if (slot === 'authorized') return isWitnessRole(director?.relationship) ? WITNESS_AS_AUTHORIZED_ROLE : null;
        const other = slot === 'witness1' ? values.witness2Id : values.witness1Id;
        return peopleId === other ? SAME_WITNESS : null;
    };

    const assign = (slot: PersonSlot, peopleId: string, director?: VendorDirector) => {
        const fields = SLOT_FIELDS[slot];
        const reason = rejection(slot, peopleId, director);
        if (reason) {
            setFieldValue(fields.id, '');
            setFieldValue(fields.name, '');
            setFieldValue(fields.salutation, '');
            toast(reason, 'error');
            return;
        }
        setFieldValue(fields.id, peopleId);
        setFieldValue(fields.name, director ? directorDisplayName(director) : '');
        if (director?.salutation && SALUTATION_OPTIONS.some((option) => option.value === director.salutation)) {
            setFieldValue(fields.salutation, director.salutation);
        }
    };

    const onSelectPerson = (slot: PersonSlot, peopleId: string) =>
        assign(slot, peopleId, data.directors.find((d, i) => directorOptionValue(d, i) === peopleId));

    const onSelectBusiness = (business: VendorBusiness | undefined) => {
        if (!business) return;
        setFieldValue('entityType', business.constitution ?? '');
        (Object.keys(SLOT_FIELDS) as PersonSlot[]).forEach((slot) => {
            setFieldValue(SLOT_FIELDS[slot].id, '');
            setFieldValue(SLOT_FIELDS[slot].name, '');
        });
        data.setBusinessName(business.business_name ?? '');
        data.loadDirectors(business.application_id);
    };

    const handleSaveDirector = async (director: VendorDirector) => {
        if (!data.gid || !values.businessApplicationId) {
            toast('Please select a business first.', 'warning');
            return;
        }
        const saved = await data.addDirector(director, data.gid, values.businessApplicationId);
        if (!saved) {
            toast('Unable to add the director. Please try again.', 'error');
            return;
        }
        toast('Director added successfully.', 'success');
        const slot = modalSlot;
        setModalSlot(null);
        if (slot && saved.peopleId) assign(slot, saved.peopleId, director);
    };

    return { onSelectPerson, onSelectBusiness, handleSaveDirector, modalSlot, setModalSlot };
}
