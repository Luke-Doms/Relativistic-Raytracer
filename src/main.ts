import { Integrator, milkywayReady, sampleMilkyway } from "./integrator";
import { makeRay, STEP_SIZE, INITIAL_POINT } from "./utils";

const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const startButton = document.getElementById("start") as HTMLButtonElement;
const counter = document.getElementById("counter")!;

const totalPixels = canvas.width * canvas.height;

startButton.disabled = true;
counter.textContent = `loading texture... / ${totalPixels}`;
await milkywayReady;
startButton.disabled = false;
counter.textContent = `0 / ${totalPixels}`;

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

async function render() {
  startButton.disabled = true;

  const image = ctx.createImageData(canvas.width, canvas.height);
  const pixels = image.data;
  let traced = 0;

  for (let x = 0; x < canvas.width; x++) {
    for (let y = 0; y < canvas.height; y++) {
      const u = (x + 0.5) / canvas.width;
      const v = (y + 0.5) / canvas.height;

      const ray = makeRay(u, v);
      const geodesic = new Integrator(INITIAL_POINT, ray, STEP_SIZE);
      const color = geodesic.trace();

      /*
      const phi = 2 * Math.PI * u;
      const theta = Math.PI * v;
      const color = sampleMilkyway(theta, phi);
      */

      const index = 4 * (y * canvas.width + x);

      pixels[index] = color.r;
      pixels[index + 1] = color.g;
      pixels[index + 2] = color.b;
      pixels[index + 3] = 255;

      traced++;
      counter.textContent = `${traced} / ${totalPixels}`;
    }

    ctx.putImageData(image, 0, 0);
    await nextFrame();
  }

  startButton.disabled = false;
}

startButton.addEventListener("click", () => {
  render();
});