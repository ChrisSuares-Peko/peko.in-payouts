import * as Yup from 'yup';

import { MAX_CATEGORIES } from '../utils/startupIndiaForm';

const mobileRegex = /^[6-9]\d{9}$/;
const websiteRegex = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i;

// Same "Please enter the …" message for empty and spaces-only, as the other govt-service schemas do.
const requiredText = (message: string) =>
    Yup.string()
        .required(message)
        .test('not-only-spaces', message, (value) => !value || value.trim().length > 0);

export const startupIndiaForm1Schema = Yup.object().shape({
    businessApplicationId: Yup.string().required('Please select the business'),
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPersonId: Yup.string().required('Please select the authorized person'),
    emailId: Yup.string().email('Please enter a valid email address').required('Please enter the email'),
    mobileNumber: Yup.string()
        .matches(mobileRegex, 'Please enter a valid 10-digit mobile number starting with 6–9')
        .required('Please enter the mobile number'),
    stage: Yup.string().required('Please select the stage'),
    numberOfEmployees: Yup.string()
        .required('Please enter the number of employees')
        .test('positive-headcount', 'Please enter a valid number of employees', (value) => !value || Number(value) > 0),
    industry: Yup.string().required('Please select the industry'),
    sector: Yup.string().required('Please select the sector'),
    categories: Yup.array()
        .min(1, 'Please select at least one category')
        .max(MAX_CATEGORIES, `Maximum ${MAX_CATEGORIES} categories are allowed`),
    aboutCompany: requiredText('Please enter about the company'),
    websiteLink: Yup.string().matches(websiteRegex, { message: 'Please enter a valid website link', excludeEmptyString: true }),
});

export const startupIndiaForm2Schema = Yup.object().shape({
    whoWeAre: requiredText('Please enter who we are'),
    problemStatement: requiredText('Please enter the problem statement'),
    solution: requiredText('Please enter the solution'),
    uniqueness: requiredText('Please enter the uniqueness'),
    revenueGrowth: requiredText('Please enter the revenue / growth'),
});

export const startupIndiaFullSchema = startupIndiaForm1Schema.concat(startupIndiaForm2Schema);
