import { AMBER, GREEN, GREY, RED, WHITE } from './feedbacks.js';
export function getPresets(self) {
    const presets = {};
    const refresh = [{ down: [{ actionId: 'refresh', options: {} }], up: [] }];
    for (const p of self.people) {
        const options = { person: String(p.slot) };
        // Background color: best with a photo that has a transparent background, or no photo.
        presets[`bg_${p.slot}`] = {
            type: 'button',
            category: 'Staff: colored background',
            name: `${p.name} (background)`,
            style: { text: `$(${self.label}:p${p.slot}_name)`, size: '14', alignment: 'center:bottom', pngalignment: 'center:top', color: WHITE, bgcolor: RED },
            steps: refresh,
            feedbacks: [
                { feedbackId: 'person_onsite', options, style: { bgcolor: GREEN, color: WHITE } },
                { feedbackId: 'person_unknown', options, style: { bgcolor: GREY, color: WHITE } },
            ],
        };
        // Frame: for a full-size photo that covers the whole button.
        presets[`frame_${p.slot}`] = {
            type: 'button',
            category: 'Staff: colored frame around photo',
            name: `${p.name} (frame)`,
            style: { text: `$(${self.label}:p${p.slot}_name)`, size: '14', alignment: 'center:bottom', pngalignment: 'center:center', color: WHITE, bgcolor: 0 },
            steps: refresh,
            feedbacks: [{ feedbackId: 'person_frame', options: { ...options, thickness: 7, on: GREEN, off: RED, unknown: GREY } }],
        };
    }
    // Summary buttons are grey while the console cannot be reached (the count feedbacks are all false then).
    const count = `ON SITE\n$(${self.label}:onsite_count) / $(${self.label}:people_count)`;
    const when = (w, bgcolor) => ({ feedbackId: 'people_count', options: { when: w, count: 2 }, style: { bgcolor, color: WHITE } });
    presets.summary = {
        type: 'button',
        category: 'Summary',
        name: 'Number on site: green if anyone is there',
        style: { text: count, size: '18', color: WHITE, bgcolor: GREY },
        steps: refresh,
        feedbacks: [when('none', RED), when('any', GREEN)],
    };
    presets.summary_all = {
        type: 'button',
        category: 'Summary',
        name: 'Number on site: green only if everyone is there',
        style: { text: count, size: '18', color: WHITE, bgcolor: GREY },
        steps: refresh,
        feedbacks: [when('none', RED), when('any', AMBER), when('all', GREEN)],
    };
    presets.summary_names = {
        type: 'button',
        category: 'Summary',
        name: 'Names of people on site',
        style: { text: `$(${self.label}:onsite_names)`, size: 'auto', color: WHITE, bgcolor: GREY },
        steps: refresh,
        feedbacks: [when('none', RED), when('any', GREEN)],
    };
    return presets;
}
//# sourceMappingURL=presets.js.map