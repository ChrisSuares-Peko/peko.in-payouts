import { Fragment, ReactNode } from 'react';

import { Typography } from 'antd';

const { Paragraph, Link } = Typography;

const INLINE_TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
const BOLD = /^\*\*([^*]+)\*\*$/;
const LINK = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/;

export const toPlainMarkdown = (text: string): string =>
    text
        .replace(/\r\n?/g, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/?[a-z][^>]*>/gi, '');

const renderInline = (text: string): ReactNode[] =>
    text
        .split(INLINE_TOKEN)
        .filter(Boolean)
        .map((part, index) => {
            const bold = BOLD.exec(part);
            if (bold) return <strong key={index}>{bold[1]}</strong>;
            const link = LINK.exec(part);
            if (link) {
                return (
                    <Link
                        key={index}
                        href={link[2]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="!text-textLightRed hover:underline"
                    >
                        {link[1]}
                    </Link>
                );
            }
            return <Fragment key={index}>{part}</Fragment>;
        });

const renderLines = (paragraph: string): ReactNode[] =>
    paragraph
        .split('\n')
        .flatMap((line, index) => [
            ...(index > 0 ? [<br key={`break-${index}`} />] : []),
            <Fragment key={`line-${index}`}>{renderInline(line)}</Fragment>,
        ]);

const ConsentText = ({ text }: { text: string }) => (
    <div className="flex max-h-40 flex-col gap-2 overflow-y-auto rounded-xl bg-listBg px-4 py-3">
        {toPlainMarkdown(text)
            .split(/\n{2,}/)
            .map(paragraph => paragraph.trim())
            .filter(Boolean)
            .map((paragraph, index) => (
                <Paragraph key={index} className="text-xs leading-relaxed text-textBody sm:text-sm">
                    {renderLines(paragraph)}
                </Paragraph>
            ))}
    </div>
);

export default ConsentText;
