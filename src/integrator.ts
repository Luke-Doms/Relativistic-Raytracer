import { rk4, geodesicEquation, r_s } from './utils';
import milkywayUrl from './assets/Milkyway.jpg';

let milkywayData: ImageData | null = null;

const milkywayImage = new Image();
milkywayImage.src = milkywayUrl;
export const milkywayReady: Promise<void> = new Promise((resolve, reject) => {
    milkywayImage.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = milkywayImage.width;
        canvas.height = milkywayImage.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(milkywayImage, 0, 0);
        milkywayData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        resolve();
    };
    milkywayImage.onerror = () => reject(new Error(`Failed to load ${milkywayUrl}`));
});

function wrapAngle(angle: number, period: number): number {
    return ((angle % period) + period) % period;
}

// theta in [0, pi] maps to v, phi wraps around [0, 2*pi) and maps to u
export function sampleMilkyway(theta: number, phi: number): { r: number; g: number; b: number } {
    if (!milkywayData) {
        return { r: 0, g: 0, b: 0 };
    }

    const u = wrapAngle(phi, 2 * Math.PI) / (2 * Math.PI);
    const v = Math.min(Math.PI, Math.max(0, theta)) / Math.PI;

    const x = Math.min(milkywayData.width - 1, Math.floor(u * milkywayData.width));
    const y = Math.min(milkywayData.height - 1, Math.floor(v * milkywayData.height));
    //console.log(x, y);

    const index = 4 * (y * milkywayData.width + x);
    return {
        r: milkywayData.data[index],
        g: milkywayData.data[index + 1],
        b: milkywayData.data[index + 2],
    };
}

/*
const flatMetric = [
    [-1, 0,  0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1]
];

function schwarzschildMetric(p) {
    return ([
        [-(1 - r_s/p[1]), 0,  0, 0],
        [0, (1 - r_s/p[1]) ** (-1), 0, 0],
        [0, 0, p[1] ** 2, 0],
        [0, 0, 0, (p[1] * Math.sin(p[2])) ** 2]
    ]);
}
*/

const EPSILON = 0.1;

export class Integrator{
    currentPoint: number[];
    currentVelocity: number[];
    step: number;

    constructor(iPoint: number[], iVelocity: number[], step: number) {
        this.currentPoint = iPoint;
        this.currentVelocity = iVelocity;
        this.step = step;
    }

    trace(): { r: number; g: number, b: number } {
        while (this.currentPoint[1] < 100 && this.currentPoint[1] > r_s + EPSILON) {
            const p = rk4(this.step, geodesicEquation, this.currentPoint, this.currentVelocity);
            this.currentPoint = [p[0], p[1], p[2], p[3]];
            this.currentVelocity = [p[4], p[5], p[6], p[7]];
        }
        if (this.currentPoint[1] < r_s + EPSILON) {
            return {
                r: 0,
                g: 0,
                b: 0,
            }
        }
        const [, , theta, phi] = this.currentPoint;
        return sampleMilkyway(theta, phi);
    }
}