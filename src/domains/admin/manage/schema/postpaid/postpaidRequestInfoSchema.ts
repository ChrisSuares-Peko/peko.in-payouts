import * as Yup from 'yup';

import {
    REMARKS_MAX,
    REQUEST_DESCRIPTION_MAX,
    REQUEST_TITLE_MAX,
    REQUESTS_MAX,
} from '../../component/postpaid/applications/statusMeta';

const postpaidRequestInfoSchema = Yup.object({
    remarks: Yup.string().trim().max(REMARKS_MAX, `Keep the note under ${REMARKS_MAX} characters`),
    requests: Yup.array()
        .of(
            Yup.object({
                documentType: Yup.string().required('Pick the document'),
                title: Yup.string()
                    .trim()
                    .required('Say what you need')
                    .max(REQUEST_TITLE_MAX, `Keep the title under ${REQUEST_TITLE_MAX} characters`),
                description: Yup.string()
                    .trim()
                    .max(
                        REQUEST_DESCRIPTION_MAX,
                        `Keep the details under ${REQUEST_DESCRIPTION_MAX} characters`
                    ),
            })
        )
        .min(1, 'Add at least one request')
        .max(REQUESTS_MAX, `At most ${REQUESTS_MAX} requests at a time`)
        .required(),
});

export default postpaidRequestInfoSchema;
