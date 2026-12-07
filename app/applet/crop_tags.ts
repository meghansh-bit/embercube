import { Jimp } from 'jimp';

async function processImage() {
  const imagePath = 'public/assets/aistudio/Screenshot_2026-12-06_at_6.11.43_PM_11a0ac4c.png';
  try {
    const image = await Jimp.read(imagePath);
    console.log(`Image loaded successfully. Width: ${image.width}, Height: ${image.height}`);

    // Let's inspect or save crops.
    // Since we want to crop the rank tags (Primal, Titan, Champion, etc.), let's see where they are located.
    // We can save the whole image resized or inspect color regions, or let's crop sections.
    // Let's write out some test crops or analyze.
  } catch (err) {
    console.error('Error loading image:', err);
  }
}

processImage();
