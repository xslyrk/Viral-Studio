import fs from 'fs';
import path from 'path';
import '../studio/server/src/utils/env.js';
import { loadOpusPrompts } from '../studio/server/src/services/promptsService.js';
import {
  getStyleBlueprints,
  optimizeTemplateStyle,
  upsertStyleBlueprint,
  selectCuratedOpusBatch,
  extractTemplateKeyframesForBatch
} from '../studio/server/src/services/styleBlueprintService.js';

function parseArgs(argv) {
  const args = {
    limit: Infinity,
    offset: 0,
    force: false,
    concurrency: 3,
    frames: 4,
    curated: false,
    extractOnly: false,
    outDir: '',
    applyJson: ''
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--limit' && argv[i + 1]) {
      args.limit = Math.max(1, Number(argv[++i]) || 1);
    } else if (a === '--offset' && argv[i + 1]) {
      args.offset = Math.max(0, Number(argv[++i]) || 0);
    } else if (a === '--concurrency' && argv[i + 1]) {
      args.concurrency = Math.min(8, Math.max(1, Number(argv[++i]) || 3));
    } else if (a === '--frames' && argv[i + 1]) {
      args.frames = Math.min(8, Math.max(1, Number(argv[++i]) || 4));
    } else if (a === '--out-dir' && argv[i + 1]) {
      args.outDir = path.resolve(argv[++i]);
    } else if (a === '--apply-json' && argv[i + 1]) {
      args.applyJson = path.resolve(argv[++i]);
    } else if (a === '--force') {
      args.force = true;
    } else if (a === '--curated') {
      args.curated = true;
    } else if (a === '--extract-only') {
      args.extractOnly = true;
    }
  }
  return args;
}

async function applyPreAnalyzedJson(jsonPath) {
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`No existe archivo JSON: ${jsonPath}`);
  }
  const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  const entries = Array.isArray(parsed)
    ? parsed.map((bp) => [bp.slug, bp])
    : Object.entries(parsed || {});

  let savedCount = 0;
  for (const [slug, bp] of entries) {
    if (!slug || !bp) continue;
    await upsertStyleBlueprint(slug, {
      ...bp,
      slug,
      optimizedAt: bp.optimizedAt || new Date().toISOString()
    });
    savedCount++;
  }
  console.log(`Guardados ${savedCount} blueprints en Referencias/Prompts/style_blueprints.json.`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.applyJson) {
    await applyPreAnalyzedJson(args.applyJson);
    return;
  }

  const all = loadOpusPrompts();
  const existing = getStyleBlueprints();

  let pending;
  if (args.curated) {
    const curatedPool = selectCuratedOpusBatch(all, existing, {
      limit: Number.isFinite(args.limit) ? args.offset + args.limit : all.length,
      force: args.force
    });
    pending = curatedPool.slice(args.offset, Number.isFinite(args.limit) ? args.offset + args.limit : undefined);
  } else {
    pending = all
      .filter((item) => args.force || !existing[item.slug])
      .slice(args.offset, Number.isFinite(args.limit) ? args.offset + args.limit : undefined);
  }

  console.log(`Total de plantillas en Opus-Videos: ${all.length}`);
  console.log(`Ya optimizadas en checkpoint: ${Object.keys(existing).length}`);
  console.log(`Seleccionadas en este lote (curated=${args.curated}, offset=${args.offset}): ${pending.length}`);

  if (pending.length === 0) {
    console.log('No hay plantillas pendientes para los parámetros indicados.');
    return;
  }

  if (args.extractOnly) {
    const targetDir = args.outDir || path.resolve('Referencias/Prompts/keyframes');
    fs.mkdirSync(targetDir, { recursive: true });
    const manifestPath = path.join(targetDir, 'manifest.json');
    const existingManifest = fs.existsSync(manifestPath)
      ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
      : [];
    const manifestMap = new Map(existingManifest.map((m) => [m.slug, m]));
    const extractedAll = [];

    for (let i = 0; i < pending.length; i += args.concurrency) {
      const batch = pending.slice(i, i + args.concurrency);
      const extracted = await Promise.all(
        batch.map((item) =>
          extractTemplateKeyframesForBatch(item, { maxFrames: args.frames, outDir: targetDir })
        )
      );
      for (const entry of extracted) {
        manifestMap.set(entry.slug, entry);
        extractedAll.push(entry);
      }
      console.log(`[Extract ${extractedAll.length}/${pending.length}] Última: ${batch[batch.length - 1].slug}`);
    }

    fs.writeFileSync(manifestPath, JSON.stringify(Array.from(manifestMap.values()), null, 2), 'utf-8');
    console.log(`Manifest permanente actualizado en: ${manifestPath}`);
    return;
  }

  const hasApiKey = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  console.log(
    `Modo Gemini Vision: ${hasApiKey ? `ACTIVO (${args.frames} frames/plantilla)` : 'OFFLINE (sanitizador determinista)'}`
  );

  let processed = 0;
  let estInputTokens = 0;
  let estOutputTokens = 0;

  for (let i = 0; i < pending.length; i += args.concurrency) {
    const batch = pending.slice(i, i + args.concurrency);
    const results = await Promise.all(
      batch.map(async (item) => {
        const bp = await optimizeTemplateStyle(item, {
          force: args.force,
          maxFrames: args.frames
        });
        return { item, bp };
      })
    );

    for (const { item, bp } of results) {
      processed++;
      const textTokens = Math.ceil((item.prompt || '').length / 4) + 300;
      const visionTokens = (bp.frameCoverage?.count || 1) * 258;
      estInputTokens += textTokens + visionTokens;
      estOutputTokens += Math.ceil((bp.style_prompt || '').length / 4);
    }

    console.log(
      `[${processed}/${pending.length}] Última: ${batch[batch.length - 1].slug} (${results[results.length - 1].bp.source}) | Tokens est.: in=${estInputTokens}, out=${estOutputTokens}`
    );
  }

  console.log('\nProceso completado con guardado concurrente seguro en Referencias/Prompts/style_blueprints.json.');
}

main().catch((err) => {
  console.error('Error en optimización por lotes:', err);
  process.exit(1);
});
