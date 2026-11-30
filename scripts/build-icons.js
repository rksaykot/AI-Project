const sharp = require('sharp');
const fs = require('fs');

const svg = `
<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="128" fill="#080b16"/>
  <rect x="6" y="6" width="500" height="500" rx="124" stroke="rgba(255,255,255,0.12)" stroke-width="3"/>
  
  <defs>
    <radialGradient id="ambient" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#6366f1" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#080b16" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="grad" x1="80" y1="80" x2="432" y2="432" gradientUnits="userSpaceOnUse">
      <stop stop-color="#818cf8"/>
      <stop offset="0.5" stop-color="#38bdf8"/>
      <stop offset="1" stop-color="#c084fc"/>
    </linearGradient>
  </defs>

  <circle cx="256" cy="256" r="200" fill="url(#ambient)"/>

  <!-- Single Modern AI Star Core -->
  <path d="M256 64 C256 169.96 169.96 256 64 256 C169.96 256 256 342.04 256 448 C256 342.04 342.04 256 448 256 C342.04 256 256 169.96 256 64 Z" fill="url(#grad)"/>
  <circle cx="256" cy="256" r="44" fill="#ffffff"/>
</svg>
`;

async function buildCleanIcons() {
  const svgBuffer = Buffer.from(svg);
  
  // 1. 512x512 app-icon.png
  await sharp(svgBuffer).resize(512, 512).png().toFile('public/app-icon.png');
  
  // 2. 180x180 apple-touch-icon.png
  await sharp(svgBuffer).resize(180, 180).png().toFile('public/apple-touch-icon.png');

  // 3. 32x32 favicon
  await sharp(svgBuffer).resize(32, 32).png().toFile('public/favicon-32x32.png');

  // 4. 16x16 favicon
  await sharp(svgBuffer).resize(16, 16).png().toFile('public/favicon-16x16.png');

  // 5. OpenGraph Card 1200x630
  const icon360 = await sharp(svgBuffer).resize(360, 360).png().toBuffer();
  const bg = await sharp({
    create: {
      width: 1200,
      height: 630,
      channels: 4,
      background: { r: 8, g: 11, b: 22, alpha: 1 }
    }
  }).png().toBuffer();

  await sharp(bg)
    .composite([
      { input: icon360, top: 135, left: 120 }
    ])
    .png()
    .toFile('public/og-card.png');

  fs.copyFileSync('public/og-card.png', 'src/app/opengraph-image.png');
  console.log('Clean single-border icons rendered successfully!');
}

buildCleanIcons().catch(console.error);
