#!/usr/bin/env node
/**
 * MG reproducible metrics.
 *
 *   node scripts/mg-metrics.mjs
 *
 * Measures the three claims MG actually makes, on this machine, in this run:
 *   1. determinism  - the same project rendered N times must be byte-identical
 *   2. throughput   - wall-clock per frame at 1920x1080
 *   3. catalog size - how much the LLM has to know to emit a valid project
 * Plus the hand-line fidelity audit and the browser bundle size.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const APP = path.join(ROOT, 'app');
const CLI = path.join(APP, 'bin', 'mg.mjs');
const TMP = path.join(os.tmpdir(), `mg-metrics-${process.pid}`);
mkdirSync(TMP, { recursive: true });

const sha256 = (file) => crypto.createHash('sha256').update(readFileSync(file)).digest('hex');
const mb = (b) => Math.round((b / 1048576) * 100) / 100;

const mg = (args) =>
  execFileSync('node', [CLI, ...args], { cwd: APP, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// ---- 1 + 2. determinism and per-frame throughput -------------------------
const project = path.join(TMP, 'bench.mgproj');
mg(['preset', '--out', project]);

const RUNS = 3;
const TIMES = [1.5, 30.0];
const frames = [];
for (const t of TIMES) {
  const digests = [];
  const started = performance.now();
  for (let i = 0; i < RUNS; i++) {
    const out = path.join(TMP, `t${t}-${i}.png`);
    mg(['frame', '-i', project, '-o', out, '--t', String(t), '--width', '1920', '--height', '1080']);
    digests.push(sha256(out));
  }
  const elapsedMs = Math.round(performance.now() - started);
  frames.push({
    atSecond: t,
    runs: RUNS,
    distinctDigests: new Set(digests).size,
    identical: new Set(digests).size === 1,
    sha256: digests[0],
    bytes: statSync(path.join(TMP, `t${t}-0.png`)).size,
    avgFrameMs: Math.round(elapsedMs / RUNS),
  });
}

const validate = JSON.parse(mg(['validate', '-i', project, '--json']));

// ---- 3. catalog: the surface an LLM must target --------------------------
const catalogPath = path.join(TMP, 'catalog.json');
mg(['catalog', '-o', catalogPath]);
const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));

// ---- hand-line fidelity audit --------------------------------------------
const auditPath = path.join(ROOT, 'scripts', 'audit_handline.json');
const audit = existsSync(auditPath) ? JSON.parse(readFileSync(auditPath, 'utf8')) : null;
if (audit) execFileSync('node', ['scripts/audit_handline.mjs'], { cwd: ROOT, stdio: 'pipe' });
const auditAfter = existsSync(auditPath) ? JSON.parse(readFileSync(auditPath, 'utf8')) : null;

// ---- browser bundle ------------------------------------------------------
const rendererDir = path.join(APP, 'dist', 'renderer');
const bundle = ['renderer.js', 'renderer.css', 'fonts.css']
  .filter((f) => existsSync(path.join(rendererDir, f)))
  .map((f) => {
    const buf = readFileSync(path.join(rendererDir, f));
    return { file: f, rawBytes: buf.length, rawMB: mb(buf.length), gzipMB: mb(zlib.gzipSync(buf, { level: 9 }).length) };
  });

const metrics = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  environment: {
    platform: `${os.type()} ${os.release()} (${os.arch()})`,
    node: process.version,
    cpus: os.cpus().length,
    cpuModel: (os.cpus()[0]?.model || '').trim(),
    memoryGB: Math.round((os.totalmem() / 1024 ** 3) * 10) / 10,
  },
  command: 'node scripts/mg-metrics.mjs',
  render: {
    fixture: 'mg preset (generated, not committed)',
    resolution: '1920x1080',
    runsPerTimestamp: RUNS,
    frames,
    deterministic: frames.every((f) => f.identical),
  },
  validation: { ok: validate.ok, warnings: (validate.issues ?? []).length },
  catalog: {
    effects: (catalog.effects ?? []).length,
    nodeTypes: (catalog.nodeTypes ?? []).length,
    effectKinds: (catalog.effectKinds ?? []).length,
    colors: Object.keys(catalog.colors ?? {}).length,
    fonts: Object.keys(catalog.fonts ?? {}).length,
  },
  handline: auditAfter && {
    samples: auditAfter.fixed?.sampleCount ?? null,
    rmsFixed: auditAfter.fixed?.rms ?? null,
    rmsLegacyScale1080: auditAfter.old_buggy_scale1080?.rms ?? null,
    straightnessFixed: auditAfter.fixed?.straightness ?? null,
    passesJitterFloor: auditAfter.fixed?.pass_floor ?? null,
  },
  browserBundle: bundle,
};

const outDir = path.join(ROOT, 'docs');
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, 'metrics.json'), `${JSON.stringify(metrics, null, 2)}\n`);
console.log(JSON.stringify(metrics, null, 2));
