import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import GuideModal from '../../../accountingExport/components/common/GuideModal';

const frameOf = (element: HTMLElement) => element.parentElement as HTMLElement;

const expectClippedFrame = (player: HTMLElement) => {
    const frame = frameOf(player);
    expect(frame.className).toEqual(expect.stringContaining('overflow-hidden'));
    expect(frame.className).toEqual(expect.stringContaining('rounded-3xl'));
    expect(frame.className).toEqual(expect.stringContaining('isolate'));
    expect(frame.className).toEqual(expect.stringContaining('aspect-video'));
    expect(player.className).not.toMatch(/rounded|bg-black/);
    expect(player.className.split(' ')).toEqual(
        expect.arrayContaining(['-left-px', '-top-px', 'w-[calc(100%+2px)]', 'h-[calc(100%+2px)]', 'max-w-none'])
    );
};


describe('GuideModal video', () => {
    it('clips the YouTube player inside one rounded frame so no background shows at the corners', () => {
        render(<GuideModal open onClose={vi.fn()} videoUrl="https://youtu.be/yqbsDDGdkh8" />);

        const player = screen.getByTitle('Accounting Export demo');
        expect(player.tagName).toBe('IFRAME');
        expect(player.getAttribute('src')).toBe('https://www.youtube.com/embed/yqbsDDGdkh8');
        expectClippedFrame(player);
    });

    it('clips an uploaded video file the same way', () => {
        const { baseElement } = render(
            <GuideModal open onClose={vi.fn()} videoUrl="https://cdn.example.com/demo.mp4" />
        );

        expectClippedFrame(baseElement.querySelector('video') as HTMLElement);
    });
});
