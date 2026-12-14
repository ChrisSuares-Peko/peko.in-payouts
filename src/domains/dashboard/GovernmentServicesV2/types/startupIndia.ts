export interface StartupIndiaFormValues {
    // Form 1
    businessApplicationId: string;
    // From the selected business; not shown, but drives constitution proof and goes in the payload.
    entityType: string;
    salutation: string;
    authorizedPersonId: string;
    authorizedPerson: string;
    emailId: string;
    mobileNumber: string;
    stage: string;
    numberOfEmployees: string;
    industry: string;
    sector: string;
    categories: string[];
    aboutCompany: string;
    websiteLink: string;
    // Form 2
    whoWeAre: string;
    problemStatement: string;
    solution: string;
    uniqueness: string;
    revenueGrowth: string;
}
