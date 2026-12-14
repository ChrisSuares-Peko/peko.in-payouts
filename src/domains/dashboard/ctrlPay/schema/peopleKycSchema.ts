import * as Yup from 'yup';

import { personNameField } from './inviteUserSchema';
import { MAX_KYC_PEOPLE } from '../utils/peopleKyc';

export interface PersonKycValues {
    key: string;
    name: string;
    pan: File | null;
    idDocument: File | null;
}

export interface PeopleKycValues {
    people: PersonKycValues[];
}

export const peopleKycSchema = Yup.object().shape({
    people: Yup.array()
        .of(
            Yup.object().shape({
                name: personNameField,
                pan: Yup.mixed<File>().required('Please upload the PAN card'),
                idDocument: Yup.mixed<File>().required('Please upload the ID document'),
            })
        )
        .min(1, 'Please add at least one person')
        .max(MAX_KYC_PEOPLE, `You can add up to ${MAX_KYC_PEOPLE} people`),
});
