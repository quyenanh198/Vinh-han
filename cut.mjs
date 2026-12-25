// Cut the mage out of the reference picture onto a plain background, without the magic effects (input for image-to-3D).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.HOME + '/macmini-hub/apps/ntvv/package.json')('playwright');
const P = '360,24 400,32 440,64 468,112 484,170 498,232 496,262 480,290 455,312 432,326 446,340 458,366 468,392 496,412 517,428 517,440 508,446 526,458 542,476 540,482 530,478 528,488 516,486 504,476 503,520 494,540 478,549 462,540 456,524 468,566 470,580 456,596 444,614 424,612 418,622 420,644 426,664 424,674 386,676 382,662 386,622 372,600 357,606 338,596 334,626 336,664 334,674 296,676 293,662 300,640 298,614 288,612 262,614 246,582 256,540 262,520 250,536 238,546 222,540 212,522 210,476 200,484 192,492 188,484 180,480 178,472 192,456 208,446 200,436 202,424 222,408 250,388 262,350 272,334 288,328 250,314 228,292 219,262 222,220 234,162 252,104 280,62 318,34';
const img = 'data:image/webp;base64,' + readFileSync('out/ref.webp').toString('base64');
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1400, height: 1400 } });
await p.setContent(`<body style="margin:0;background:transparent"><svg width="1400" height="1400" viewBox="0 0 700 700"><defs><clipPath id="c"><polygon points="${P}"/></clipPath></defs><image href="${img}" width="700" height="700" clip-path="url(#c)"/></svg>`);
await p.waitForTimeout(400);
await p.screenshot({ path: 'out/trellis_in.png', omitBackground: true });
await b.close();
