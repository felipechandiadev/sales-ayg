import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import TurndownService from 'turndown';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Leer config de vivliostyle
import config from './vivliostyle.config.js';

const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
});

// Configurar reglas personalizadas
turndownService.addRule('skipCoverPage', {
  filter: ['section'],
  replacement: function(content, node) {
    if (node.classList.contains('cover')) {
      return ''; // Saltar portada
    }
    return content;
  }
});

async function buildMarkdown() {
  try {
    console.log('🔄 Iniciando conversión de HTMLs a Markdown...\n');
    
    let markdownContent = '';
    let fileCount = 0;

    // Procesar cada archivo HTML de entrada
    for (const file of config.entry) {
      const filePath = path.join(__dirname, file);
      
      if (!fs.existsSync(filePath)) {
        console.warn(`⚠️  Archivo no encontrado: ${filePath}`);
        continue;
      }

      console.log(`📄 Procesando: ${path.basename(file)}`);
      
      const htmlContent = fs.readFileSync(filePath, 'utf-8');
      const markdown = turndownService.turndown(htmlContent);
      
      // Agregar salto de página y contenido
      if (fileCount > 0) {
        markdownContent += '\n\n---\n\n'; // Separador de secciones
      }
      
      markdownContent += markdown;
      fileCount++;
    }

    // Limpiar contenido
    markdownContent = markdownContent
      .replace(/\n{4,}/g, '\n\n') // Reducir espacios en blanco excesivos
      .trim();

    // Escribir archivo de salida
    const outputPath = path.join(__dirname, 'output.md');
    fs.writeFileSync(outputPath, markdownContent, 'utf-8');
    
    console.log(`\n✅ Markdown generado exitosamente!`);
    console.log(`📍 Ubicación: ${outputPath}`);
    console.log(`📊 Estadísticas:`);
    console.log(`   - Archivos procesados: ${fileCount}`);
    console.log(`   - Líneas generadas: ${markdownContent.split('\n').length}`);
    console.log(`   - Tamaño: ${(markdownContent.length / 1024).toFixed(2)} KB`);

  } catch (error) {
    console.error('❌ Error durante la conversión:', error.message);
    process.exit(1);
  }
}

buildMarkdown();
