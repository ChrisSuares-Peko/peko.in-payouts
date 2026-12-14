import { Document, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer';

import palette from '@src/whitelabel/palette';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import { CompanyProfile, Statement } from '../../types';
import { formatDate } from '../../utils/format';
import { statementDescription, statementReference } from '../../utils/transactions';

const styles = StyleSheet.create({
    page: {
        paddingTop: 32,
        paddingHorizontal: 32,
        paddingBottom: 48,
        fontSize: 9,
        fontFamily: 'Helvetica',
        color: palette.ink,
    },
    title: { fontSize: 16, fontFamily: 'Helvetica-Bold', marginBottom: 6 },
    muted: { color: palette.muted },
    summary: {
        flexDirection: 'row',
        marginVertical: 14,
        borderWidth: 1,
        borderColor: palette.borderCard,
        borderRadius: 4,
    },
    summaryCell: { flex: 1, padding: 8 },
    summaryLabel: { color: palette.muted, marginBottom: 3 },
    summaryValue: { fontFamily: 'Helvetica-Bold', fontSize: 10 },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: palette.surfaceGray,
        borderBottomWidth: 1,
        borderColor: palette.borderCard,
        paddingVertical: 5,
        fontFamily: 'Helvetica-Bold',
    },
    row: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: palette.borderDivider,
        paddingVertical: 5,
    },
    date: { width: '12%', paddingHorizontal: 4 },
    description: { width: '32%', paddingHorizontal: 4 },
    amount: { width: '13%', paddingHorizontal: 4, textAlign: 'right' },
    reference: { width: '17%', paddingHorizontal: 4 },
    footer: {
        position: 'absolute',
        bottom: 20,
        left: 32,
        right: 32,
        flexDirection: 'row',
        justifyContent: 'space-between',
        color: palette.muted,
        fontSize: 8,
    },
});

const inr = (amount: number): string => `INR ${formatNumberWithLocalString(amount)}`;

export interface StatementPdfInput {
    statement: Statement;
    company: CompanyProfile;
    vpa: string | null;
}

const StatementDocument = ({ statement, company, vpa }: StatementPdfInput) => {
    const summary: [string, number][] = [
        ['Opening balance', statement.openingBalance],
        ['Money in', statement.moneyIn],
        ['Money out', statement.moneyOut],
        ['Closing balance', statement.closingBalance],
    ];

    return (
        <Document title="CTRLPay wallet statement" author="Peko">
            <Page size="A4" style={styles.page}>
                <Text style={styles.title}>CTRLPay wallet statement</Text>
                <Text>{company.businessName}</Text>
                <Text style={styles.muted}>
                    Wallet UPI ID {vpa ?? '—'} · {formatDate(statement.from)} to{' '}
                    {formatDate(statement.to)}
                </Text>

                <View style={styles.summary}>
                    {summary.map(([label, value]) => (
                        <View key={label} style={styles.summaryCell}>
                            <Text style={styles.summaryLabel}>{label}</Text>
                            <Text style={styles.summaryValue}>{inr(value)}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.tableHeader}>
                    <Text style={styles.date}>Date</Text>
                    <Text style={styles.description}>Description</Text>
                    <Text style={styles.amount}>Debit</Text>
                    <Text style={styles.amount}>Credit</Text>
                    <Text style={styles.amount}>Balance</Text>
                    <Text style={styles.reference}>Reference</Text>
                </View>
                {statement.rows.map(row => (
                    <View key={row.id} style={styles.row} wrap={false}>
                        <Text style={styles.date}>{formatDate(row.createdAt)}</Text>
                        <Text style={styles.description}>
                            {statementDescription(row)}
                            {row.note ? `\n${row.note}` : ''}
                        </Text>
                        <Text style={styles.amount}>
                            {row.kind === 'Spend' ? inr(row.amount) : '-'}
                        </Text>
                        <Text style={styles.amount}>
                            {row.kind === 'Load' ? inr(row.amount) : '-'}
                        </Text>
                        <Text style={styles.amount}>
                            {row.balanceAfter === null ? '-' : inr(row.balanceAfter)}
                        </Text>
                        <Text style={styles.reference}>{statementReference(row)}</Text>
                    </View>
                ))}
                {statement.rows.length === 0 && (
                    <Text style={[styles.muted, { marginTop: 8 }]}>
                        No transactions in this period.
                    </Text>
                )}

                <View style={styles.footer} fixed>
                    <Text>
                        Issued by Mswipe · Generated on {formatDate(new Date().toISOString())}
                    </Text>
                    <Text
                        render={({ pageNumber, totalPages }) =>
                            `Page ${pageNumber} of ${totalPages}`
                        }
                    />
                </View>
            </Page>
        </Document>
    );
};

export const buildStatementPdf = (input: StatementPdfInput): Promise<Blob> =>
    pdf(<StatementDocument {...input} />).toBlob();
