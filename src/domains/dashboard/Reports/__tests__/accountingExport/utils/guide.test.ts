import { describe, expect, it } from 'vitest';

import { DEMO_VIDEO_URL, GUIDE_FAQ, toEmbed } from '../../../accountingExport/utils/guide';

describe('demo video', () => {
    it('plays the Accounting Export walkthrough from YouTube inside the guide', () => {
        expect(toEmbed(DEMO_VIDEO_URL)).toEqual({
            kind: 'iframe',
            src: 'https://www.youtube.com/embed/yqbsDDGdkh8',
        });
    });
});


describe('toEmbed', () => {
    it('turns YouTube and Vimeo links into player embeds', () => {
        expect(toEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
            kind: 'iframe',
            src: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        });
        expect(toEmbed('https://youtu.be/dQw4w9WgXcQ?t=10')).toEqual({
            kind: 'iframe',
            src: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        });
        expect(toEmbed('https://vimeo.com/123456')).toEqual({
            kind: 'iframe',
            src: 'https://player.vimeo.com/video/123456',
        });
    });

    it('plays video files directly, embeds anything else and ignores a blank url', () => {
        expect(toEmbed('https://cdn.example.com/demo.mp4?x=1')).toEqual({
            kind: 'video',
            src: 'https://cdn.example.com/demo.mp4?x=1',
        });
        expect(toEmbed('https://www.loom.com/embed/abc')).toEqual({
            kind: 'iframe',
            src: 'https://www.loom.com/embed/abc',
        });
        expect(toEmbed('')).toBeNull();
        expect(toEmbed(undefined)).toBeNull();
    });
});

describe('GUIDE_FAQ', () => {
    it('has unique keys and plain answers for every question', () => {
        expect(new Set(GUIDE_FAQ.map(faq => faq.key)).size).toBe(GUIDE_FAQ.length);
        GUIDE_FAQ.forEach(faq => {
            expect(faq.question.length).toBeGreaterThan(8);
            expect(faq.answer.length).toBeGreaterThan(40);
        });
    });
});
