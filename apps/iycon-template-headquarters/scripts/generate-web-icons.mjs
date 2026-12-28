import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const source = 'public/iycon-icon.svg';
await mkdir('public', { recursive: true });
await Promise.all([
  sharp(source).resize(512, 512).png().toFile('public/iycon-icon.png'),
  sharp(source).resize(180, 180).png().toFile('public/apple-touch-icon.png')
]);
console.log('Generated web and iPhone home-screen icons.');
