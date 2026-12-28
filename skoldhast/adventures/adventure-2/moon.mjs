// Alva traces the big star. Nine smaller ones answer it. The same ten go home on the paper.
// Offsets in radii of Mira's moon. The shooting star starts at the first one.
export const ALVA_STARS = [
    [-2.32, 0.26, 1.48], [-3.32, -0.44, 0.74], [-2.23, -0.94, 0.86],
    [-1.34, -0.54, 0.65], [-1.33, 0.92, 0.88], [-0.46, 1.61, 0.62],
    [0.63, 1.38, 0.81], [1.71, 0.81, 0.7], [2.4, -0.03, 0.99], [1.45, -0.7, 1.03]
];

export function starPoints(cx, cy, radius) {
    return Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? radius * 0.42 : radius;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
}

// The playable surface can change while the pencil is down. Keep the centre beside
// the moon, leaving room for the translated instructions and buttons on short screens.
export function moonGuide(kind, moon, width, height, area = { top: 0, bottom: height }) {
    const star = kind === 'starsDraw';
    const target = star ? Math.max(moon.r * 0.95, Math.min(70, width * 0.17, height * 0.145)) : moon.r;
    const r = Math.min(target, Math.max(15, (area.bottom - area.top) / 2 - 20));
    const x = star ? moon.x - moon.r - r - 18 : moon.x;
    const y = Math.max(area.top + 20 + r, Math.min(area.bottom - 20 - r, moon.y + (star ? moon.r * 0.3 : 0)));
    if (star) {
        const anchors = starPoints(x, y, r);
        return { anchors: [...anchors, anchors[0]] };
    }
    const circle = n => Array.from({ length: n + 1 }, (_, i) => {
        const a = -Math.PI / 2 + i / n * Math.PI * 2;
        return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    });
    return { anchors: circle(12), guide: circle(64) };
}
