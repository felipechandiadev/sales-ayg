#!/usr/bin/env node

/**
 * Script para generar iconos PWA desde logo.svg
 * Genera PNG en múltiples tamaños para Android, iOS, y navegadores
 * 
 * Requisitos:
 * - npm install sharp
 * - npm install @resvg/resvg-js (para SVG a PNG)
 */

const fs = require('fs');
const path = require('path');
const Sharp = require('sharp');

const LOGO_PATH = path.join(__dirname, '../public/logo.svg');
const ICONS_DIR = path.join(__dirname, '../public/icons');

// Crear directorio de iconos si no existe
if (!fs.existsSync(ICONS_DIR)) {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
}

// Configuración de iconos a generar
const sizes = [
  { name: 'icon-96x96', size: 96 },
  { name: 'icon-192x192', size: 192 },
  { name: 'icon-192x192-maskable', size: 192, maskable: true },
  { name: 'icon-512x512', size: 512 },
  { name: 'icon-512x512-maskable', size: 512, maskable: true },
  { name: 'apple-touch-icon', size: 180 },
  { name: 'apple-touch-icon-152', size: 152 },
  { name: 'apple-touch-icon-167', size: 167 },
];

// Función para añadir padding si es maskable
async function createMaskableIcon(buffer, size) {
  // Maskable icons necesitan padding (192x192 → 160x160 con 16px padding)
  const padding = Math.floor(size * 0.15);
  const innerSize = size - (padding * 2);
  
  return Sharp(buffer)
    .resize(innerSize, innerSize, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 0 }
    })
    .png()
    .toBuffer();
}

// Generar cada icono
async function generateIcons() {
  try {
    console.log('📱 Generando iconos PWA desde logo.svg...\n');
    
    if (!fs.existsSync(LOGO_PATH)) {
      throw new Error(`Logo no encontrado: ${LOGO_PATH}`);
    }

    for (const icon of sizes) {
      console.log(`🔄 Generando ${icon.name}.png (${icon.size}x${icon.size})...`);
      
      let buffer = await Sharp(LOGO_PATH)
        .resize(icon.size, icon.size, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 1 }
        })
        .png()
        .toBuffer();

      // Si es maskable, aplicar padding
      if (icon.maskable) {
        buffer = await createMaskableIcon(buffer, icon.size);
      }

      const outputPath = path.join(ICONS_DIR, `${icon.name}.png`);
      fs.writeFileSync(outputPath, buffer);
      console.log(`✅ ${icon.name}.png creado\n`);
    }

    // Generar favicon.ico desde icon-192x192.png
    console.log('🔄 Generando favicon.ico...');
    const icon192Path = path.join(ICONS_DIR, 'icon-192x192.png');
    const faviconPath = path.join(__dirname, '../public/favicon.ico');
    
    const faviconBuffer = await Sharp(icon192Path)
      .resize(32, 32)
      .png()
      .toBuffer();
    
    fs.writeFileSync(faviconPath, faviconBuffer);
    console.log('✅ favicon.ico creado\n');

    // Generar browserconfig.xml para Windows
    const browserconfig = `<?xml version="1.0" encoding="utf-8"?>
<browserconfig>
  <msapplication>
    <tile>
      <square150x150logo src="/icons/icon-192x192.png"/>
      <TileColor>#1976D2</TileColor>
    </tile>
  </msapplication>
</browserconfig>`;

    fs.writeFileSync(path.join(__dirname, '../public/browserconfig.xml'), browserconfig);
    console.log('✅ browserconfig.xml creado\n');

    console.log('🎉 ¡Todos los iconos generados exitosamente!');
    console.log('\n📦 Archivos creados en: public/icons/');
    console.log('   - icon-96x96.png');
    console.log('   - icon-192x192.png');
    console.log('   - icon-192x192-maskable.png');
    console.log('   - icon-512x512.png');
    console.log('   - icon-512x512-maskable.png');
    console.log('   - apple-touch-icon.png (180x180)');
    console.log('   - apple-touch-icon-152.png (152x152)');
    console.log('   - apple-touch-icon-167.png (167x167)');
    console.log('\n📄 Archivos en public/');
    console.log('   - favicon.ico');
    console.log('   - browserconfig.xml');

  } catch (error) {
    console.error('❌ Error generando iconos:', error.message);
    process.exit(1);
  }
}

generateIcons();
