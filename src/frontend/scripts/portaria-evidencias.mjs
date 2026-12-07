/** Evidência de interface com a fixture local da Portaria. Nunca executar em produção. */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const output = path.join(root, 'docs/img/portaria');
const camera = process.env.PORTARIA_CAMERA_VIDEO;
if (!camera) throw new Error('Informe PORTARIA_CAMERA_VIDEO com um vídeo Y4M do QR da fixture.');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PORTARIA_BROWSER_PATH ? { executablePath: process.env.PORTARIA_BROWSER_PATH } : {}),
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${camera}`],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['camera'], recordVideo: { dir: output, size: { width: 1440, height: 1000 } } });
const page = await context.newPage();
const video = page.video();
const results = [];
const pause = (ms) => new Promise(resolve => setTimeout(resolve, ms));
try {
  page.on('response', async response => {
    if (response.url().endsWith('/tickets/validate')) results.push({ status: response.status(), result: await response.json() });
  });
  await page.goto('http://127.0.0.1:3103/portaria');
  await page.waitForURL('**/painel/portaria');
  await page.getByLabel('Evento', { exact: true }).selectOption('660000000000000000000002');
  await pause(2500);
  await page.getByRole('button', { name: 'Ativar câmera', exact: true }).click();
  await page.getByRole('heading', { name: 'Entrada liberada', exact: true }).waitFor();
  await pause(5500);
  await page.getByRole('button', { name: 'Digitar código', exact: true }).click();
  for (const [code, title] of [
    ['a7c3e910b4d85f2069ab13ce4072d861', 'Ingresso já utilizado'],
    ['c9e5a132d6f07b4281cd35ea6294f083', 'Ingresso cancelado'],
    ['daf6b243e7018c5392de46fb7305a194', 'Ingresso de outro evento'],
    ['00000000000000000000000000000000', 'Ingresso não encontrado'],
  ]) {
    await page.getByRole('button', { name: 'Próxima leitura', exact: true }).click();
    await page.getByLabel('Código do ingresso', { exact: true }).fill(code);
    await pause(1200);
    await page.getByRole('button', { name: 'Validar ingresso', exact: true }).click();
    await page.getByRole('heading', { name: title, exact: true }).waitFor();
    await pause(4500);
  }
  await pause(3000);
  await fs.writeFile(path.join(output, 'video-identidade-resultados.json'), JSON.stringify({ ambiente: 'API e câmera simuladas; sem MongoDB', resultados: results }, null, 2));
  if (results.length !== 5 || results.some(response => response.status !== 200)) throw new Error('A gravação não completou os cinco cenários.');
} finally {
  await context.close();
  await video.saveAs(path.join(output, 'video-identidade.webm'));
  await browser.close();
}
