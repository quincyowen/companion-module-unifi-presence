import { combineRgb, splitRgb } from '@companion-module/base';
export const WHITE = combineRgb(255, 255, 255);
export const GREEN = combineRgb(0, 150, 0);
export const RED = combineRgb(190, 0, 0);
export const GREY = combineRgb(70, 70, 70);
export const AMBER = combineRgb(220, 140, 0);
export function personField(self) {
    const choices = self.people.map((p) => ({ id: String(p.slot), label: `${p.slot}. ${p.name}` }));
    return { type: 'dropdown', id: 'person', label: 'Person', choices, default: choices[0]?.id ?? '1' };
}
/** RGBA frame of `thickness` px around a w x h image, transparent inside. */
export function frameBuffer(w, h, thickness, color) {
    const { r, g, b } = splitRgb(color);
    const buf = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (x < thickness || y < thickness || x >= w - thickness || y >= h - thickness) {
                const i = (y * w + x) * 4;
                buf[i] = r;
                buf[i + 1] = g;
                buf[i + 2] = b;
                buf[i + 3] = 255;
            }
        }
    }
    return buf;
}
export function getFeedbacks(self) {
    const stateFeedback = (state, name, bgcolor, description) => ({
        type: 'boolean',
        name,
        description,
        defaultStyle: { bgcolor, color: WHITE },
        options: [personField(self)],
        callback: (fb) => self.statusOf(Number(fb.options.person)).state === state,
    });
    return {
        person_onsite: stateFeedback('onsite', 'Person is on site', GREEN, 'One of their devices is connected (or was within the off-site delay).'),
        person_offsite: stateFeedback('offsite', 'Person is off site', RED, 'None of their devices has been connected for longer than the off-site delay.'),
        person_unknown: stateFeedback('unknown', 'Person status unknown', GREY, 'The UniFi console cannot be reached, so presence is not known.'),
        person_frame: {
            type: 'advanced',
            name: 'Colored frame around photo',
            description: 'Draws a green / red / grey frame over the button, for buttons that show a full-size photo.',
            options: [
                personField(self),
                { type: 'number', id: 'thickness', label: 'Frame thickness (px at 72 px button size)', default: 7, min: 1, max: 30 },
                { type: 'colorpicker', id: 'on', label: 'On site color', default: GREEN },
                { type: 'colorpicker', id: 'off', label: 'Off site color', default: RED },
                { type: 'colorpicker', id: 'unknown', label: 'Unknown color', default: GREY },
            ],
            callback: (fb) => {
                const state = self.statusOf(Number(fb.options.person)).state;
                const color = Number(state === 'onsite' ? fb.options.on : state === 'offsite' ? fb.options.off : fb.options.unknown);
                const w = fb.image?.width ?? 72;
                const h = fb.image?.height ?? 72;
                const t = Math.max(1, Math.round((Number(fb.options.thickness) || 7) * (Math.min(w, h) / 72)));
                return {
                    imageBuffer: frameBuffer(w, h, t, color),
                    imageBufferEncoding: { pixelFormat: 'RGBA' },
                    imageBufferPosition: { x: 0, y: 0, width: w, height: h },
                };
            },
        },
        people_count: {
            type: 'boolean',
            name: 'How many people are on site',
            description: 'For summary buttons. Always false while the UniFi console cannot be reached.',
            defaultStyle: { bgcolor: GREEN, color: WHITE },
            options: [
                {
                    type: 'dropdown',
                    id: 'when',
                    label: 'When',
                    default: 'any',
                    choices: [
                        { id: 'any', label: 'Anyone is on site' },
                        { id: 'all', label: 'Everyone is on site' },
                        { id: 'none', label: 'Nobody is on site' },
                        { id: 'atleast', label: 'At least this many are on site' },
                    ],
                },
                { type: 'number', id: 'count', label: 'Number of people', default: 2, min: 1, max: 24, isVisibleExpression: `$(options:when) == 'atleast'` },
            ],
            callback: (fb) => {
                const states = self.people.map((p) => self.statusOf(p.slot).state);
                if (!states.length || states.includes('unknown'))
                    return false;
                const n = states.filter((s) => s === 'onsite').length;
                switch (fb.options.when) {
                    case 'all':
                        return n === states.length;
                    case 'none':
                        return n === 0;
                    case 'atleast':
                        return n >= (Number(fb.options.count) || 1);
                    default:
                        return n > 0;
                }
            },
        },
        console_ok: {
            type: 'boolean',
            name: 'UniFi console reachable',
            defaultStyle: { bgcolor: GREEN, color: WHITE },
            options: [],
            callback: () => self.connected,
        },
    };
}
//# sourceMappingURL=feedbacks.js.map