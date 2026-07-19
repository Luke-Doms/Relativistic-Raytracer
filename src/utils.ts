function add(v1: number[], v2: number[]) {
    return v1.map((x, i) => x+ v2[i]);
}

function scale(s: number, v: number[]) {
    return v.map((x) => s * x);
}

export function rk4(step: number, f: Function, initialPoint: number[], initalVelocity: number[]): number[] {
    const initial = [ ...initialPoint, ...initalVelocity ];
    const k1 = f(initial);
    const k2 = f(add(initial, scale(step/2, k1)));
    const k3 = f(add(initial, scale(step/2, k2)));
    const k4 = f(add(initial, scale(step, k3)));
    return add(
            initial, 
            scale(
                step/6, 
                add(
                    k1, 
                    add(
                        scale(2, k2), 
                        add(scale(2, k3), k4)
                    )
                )
            )
        );
}

// Geometrized units (G = c = 1), shared with integrator.ts's schwarzschildMetric so the two stay dimensionally consistent
export const M = 1;
export const r_s = 2 * M;

//returns Gamma^mu_{ab}, one 4x4 block per upper index mu, in coordinate order (t, r, theta, phi)
//matches the g_tt = -(1 - r_s/r) sign convention (-,+,+,+) used in integrator.ts's schwarzschildMetric


export function getMinkowskiChristoffelSymbols(r: number, theta: number) {
    //using spherical coordinates, optimize later with one pass calculation
    return [
        // mu = t
        [
            [0, 0, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 0],
        ],
        // mu = r
        [
            [0, 0, 0, 0],
            [0, 0, 0, 0],
            [0, 0, -r, 0],
            [0, 0, 0, -r * Math.sin(theta) ** 2],
        ],
        // mu = theta
        [
            [0, 0, 0, 0],
            [0, 0, 1/r, 0],
            [0, 1/r, 0, 0],
            [0, 0, 0, -Math.sin(theta) * Math.cos(theta)],
        ],
        // mu = phi
        [
            [0, 0, 0, 0],
            [0, 0, 0, 1/r],
            [0, 0, 0, 1/Math.tan(theta)],
            [0, 1/r, 1/Math.tan(theta), 0],
        ],
    ];
}
export function getSchwartzchildChristoffelSymbols(r: number, theta: number): number[][][] {
    const f = 1 - r_s / r;
    const gammaTtr = r_s / (2 * r ** 2 * f);
    const gammaRtt = (M * f) / (r ** 2);
    const gammaRrr = -r_s / (2 * r ** 2 * f);
    const gammaRthth = -r * f;
    const gammaRphph = -r * f * Math.sin(theta) ** 2;
    const gammaThRth = 1 / r;
    const gammaThphph = -Math.sin(theta) * Math.cos(theta);
    const gammaPhRph = 1 / r;
    const gammaPhThph = Math.cos(theta) / Math.sin(theta);

    return [
        // mu = t
        [
            [0, gammaTtr, 0, 0],
            [gammaTtr, 0, 0, 0],
            [0, 0, 0, 0],
            [0, 0, 0, 0],
        ],
        // mu = r
        [
            [gammaRtt, 0, 0, 0],
            [0, gammaRrr, 0, 0],
            [0, 0, gammaRthth, 0],
            [0, 0, 0, gammaRphph],
        ],
        // mu = theta
        [
            [0, 0, 0, 0],
            [0, 0, gammaThRth, 0],
            [0, gammaThRth, 0, 0],
            [0, 0, 0, gammaThphph],
        ],
        // mu = phi
        [
            [0, 0, 0, 0],
            [0, 0, 0, gammaPhRph],
            [0, 0, 0, gammaPhThph],
            [0, gammaPhRph, gammaPhThph, 0],
        ],
    ];
}

const OFFSET = 4;

export function geodesicEquation(initial: number[]): number[] {
    const christoffel = getSchwartzchildChristoffelSymbols(initial[1], initial[2]);
    const acceleration = christoffel.map((val) => {
        let gamma2 = 0;
        for (let i = 0; i < val.length; i++) {
            for (let j = 0; j < val[i].length; j++) {
                gamma2 = gamma2 - val[i][j] * initial[OFFSET + i] * initial[OFFSET + j];
            }
        }
        return gamma2;
    })
    return [ initial[4], initial[5], initial[6], initial[7], ...acceleration];
}

const FOCAL_LENGTH = -0.1;
export const STEP_SIZE = 0.1;
export const INITIAL_POINT = [0, 10, 1.57, 0];

export function makeRay(u: number, v: number): number[] {
    const f = 1 - r_s / INITIAL_POINT[1];
    const t = ((u - 0.5) ** 2 + (v - 0.5) ** 2 + FOCAL_LENGTH ** 2) ** (1/2);
    //have to be careful about which metric we are using here
    //console.log(t, FOCAL_LENGTH, u/INITIAL_POINT[2], v/(INITIAL_POINT[1] * Math.sin(INITIAL_POINT[2])));
    //return [t, FOCAL_LENGTH, (v - 0.5)/INITIAL_POINT[1], (u - 0.5)/(INITIAL_POINT[1] * Math.sin(INITIAL_POINT[2]))];
    return [t/(f ** 0.5), (f ** 0.5) * FOCAL_LENGTH, (v - 0.5)/INITIAL_POINT[1], (u - 0.5)/(INITIAL_POINT[1] * Math.sin(INITIAL_POINT[2]))];
}