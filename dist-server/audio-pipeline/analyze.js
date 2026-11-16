// audio-pipeline/analyze.ts — 音波分析 → beat 标记（确定性：同音频同参数 → 同结果）。
// 管线：WAV 解码 → STFT(1024/512) → spectral flux → 自适应阈值 onset → BPM 自相关 → beat 网格。
// 当前支持 WAV（PCM 16/32f）；mp3 需系统 ffmpeg 转码（检测到无 ffmpeg 时如实报错）。
import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { readProject, mutate } from "../server/src/store.js";
const FFT_SIZE = 1024;
const HOP = 512;
const ANALYSIS_VERSION = "audio-analyze@1";
const FRAME_RATE = 60; // beat 标记落在项目帧率网格上
// ---------- WAV 解码 ----------
function decodeWav(buf) {
    if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE")
        return null;
    let pos = 12;
    let sampleRate = 0;
    let channels = 0;
    let bits = 0;
    let fmt = 1;
    let data = null;
    while (pos + 8 <= buf.length) {
        const id = buf.toString("ascii", pos, pos + 4);
        const size = buf.readUInt32LE(pos + 4);
        if (id === "fmt ") {
            fmt = buf.readUInt16LE(pos + 8);
            channels = buf.readUInt16LE(pos + 10);
            sampleRate = buf.readUInt32LE(pos + 12);
            bits = buf.readUInt16LE(pos + 22);
        }
        else if (id === "data") {
            data = buf.subarray(pos + 8, pos + 8 + size);
        }
        pos += 8 + size + (size % 2);
    }
    if (!data || !sampleRate || !channels)
        return null;
    const bytesPer = bits / 8;
    const n = Math.floor(data.length / (bytesPer * channels));
    const samples = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let c = 0; c < channels; c++) {
            const off = (i * channels + c) * bytesPer;
            sum += bits === 16 ? data.readInt16LE(off) / 32768 : data.readFloatLE(off);
        }
        samples[i] = sum / channels;
    }
    return { sampleRate, channels, samples };
}
// ---------- radix-2 FFT（迭代） ----------
function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1)
            j ^= bit;
        j ^= bit;
        if (i < j) {
            [re[i], re[j]] = [re[j], re[i]];
            [im[i], im[j]] = [im[j], im[i]];
        }
    }
    for (let len = 2; len <= n; len <<= 1) {
        const ang = (-2 * Math.PI) / len;
        const wr = Math.cos(ang);
        const wi = Math.sin(ang);
        for (let i = 0; i < n; i += len) {
            let cr = 1;
            let ci = 0;
            for (let k = 0; k < len / 2; k++) {
                const ur = re[i + k];
                const ui = im[i + k];
                const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
                const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
                re[i + k] = ur + vr;
                im[i + k] = ui + vi;
                re[i + k + len / 2] = ur - vr;
                im[i + k + len / 2] = ui - vi;
                const ncr = cr * wr - ci * wi;
                ci = cr * wi + ci * wr;
                cr = ncr;
            }
        }
    }
}
/** 主分析：输入 PCM samples → onset/BPM/beat 网格（帧号，60fps 基准）。 */
export function detectBeats(samples, sampleRate, fps = FRAME_RATE) {
    const nFrames = Math.max(1, Math.floor((samples.length - FFT_SIZE) / HOP));
    const flux = new Float64Array(nFrames);
    let prevMag = new Float64Array(FFT_SIZE / 2);
    const win = new Float64Array(FFT_SIZE);
    for (let i = 0; i < FFT_SIZE; i++)
        win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1)); // Hann
    for (let t = 0; t < nFrames; t++) {
        const re = new Float64Array(FFT_SIZE);
        const im = new Float64Array(FFT_SIZE);
        const off = t * HOP;
        for (let i = 0; i < FFT_SIZE; i++)
            re[i] = (samples[off + i] ?? 0) * win[i];
        fft(re, im);
        const mag = new Float64Array(FFT_SIZE / 2);
        for (let k = 0; k < FFT_SIZE / 2; k++)
            mag[k] = Math.hypot(re[k], im[k]);
        let s = 0;
        for (let k = 1; k < FFT_SIZE / 2; k++) {
            const d = mag[k] - prevMag[k];
            if (d > 0)
                s += d;
        }
        flux[t] = s;
        prevMag = mag;
    }
    // 自适应阈值：局部中值 × 1.4，峰值挑选（最小间隔 5 帧）
    const hopDur = HOP / sampleRate;
    const minGap = Math.max(2, Math.round(0.06 / hopDur));
    const half = 20;
    const onsets = [];
    let lastPeak = -minGap;
    for (let t = 1; t < nFrames - 1; t++) {
        const winArr = [];
        for (let k = Math.max(0, t - half); k <= Math.min(nFrames - 1, t + half); k++)
            winArr.push(flux[k]);
        winArr.sort((a, b) => a - b);
        const median = winArr[Math.floor(winArr.length / 2)];
        if (flux[t] > median * 1.4 && flux[t] >= flux[t - 1] && flux[t] > flux[t + 1] && t - lastPeak >= minGap) {
            onsets.push(t);
            lastPeak = t;
        }
    }
    // BPM：onset 包络自相关（60~200 BPM），倍频歧义优选高倍频（score 接近时）
    const onsetEnv = new Float64Array(nFrames);
    for (const o of onsets)
        onsetEnv[o] = 1;
    const fpsEnv = 1 / hopDur;
    let bestBpm = 120;
    let bestScore = -1;
    const scoreAt = (bpm) => {
        const lag = Math.round(fpsEnv * 60 / bpm);
        if (lag < 2 || lag >= nFrames)
            return -1;
        let score = 0;
        for (let t = 0; t + lag < nFrames; t++)
            score += onsetEnv[t] * onsetEnv[t + lag];
        return score;
    };
    for (let bpm = 60; bpm <= 200; bpm += 0.5) {
        const score = scoreAt(bpm);
        if (score > bestScore) {
            bestScore = score;
            bestBpm = bpm;
        }
    }
    // 倍频消歧：2× BPM 的 score 若 ≥80%，取高倍频（打点音乐每拍都有 onset 时低倍频必胜）
    const dbl = bestBpm * 2;
    if (dbl <= 200) {
        const s2 = scoreAt(dbl);
        if (s2 >= bestScore * 0.8)
            bestBpm = dbl;
    }
    // beat 网格：从首个强 onset 起，按 BPM 间隔展开到片尾
    const beatHop = Math.round(fpsEnv * 60 / bestBpm);
    const firstStrong = onsets.find((o) => flux[o] > flux.reduce((a, b) => a + b, 0) / nFrames * 1.2) ?? onsets[0] ?? 0;
    const beatFrames = [];
    for (let o = firstStrong;; o += beatHop) {
        const frame = Math.round((o * hopDur) * fps);
        if (frame > (samples.length / sampleRate) * fps)
            break;
        beatFrames.push(frame);
    }
    const beatOffsetFrame = Math.round(firstStrong * hopDur * fps);
    return { bpm: bestBpm, beatOffsetFrame, beatFrames, onsets };
}
// ---------- 轨道分析入口 ----------
export function analyzeTrack(projectDir, trackId) {
    const project = readProject(projectDir);
    const trackIdx = project.meta.audio.findIndex((a) => a.id === trackId);
    if (trackIdx < 0)
        return { ok: false, errors: [`音轨不存在：${trackId}`] };
    const track = project.meta.audio[trackIdx];
    const srcAbs = path.join(projectDir, track.src);
    if (!fs.existsSync(srcAbs))
        return { ok: false, errors: [`音频文件不存在：${track.src}`] };
    const buf = fs.readFileSync(srcAbs);
    const decoded = decodeWav(buf);
    if (!decoded) {
        return { ok: false, errors: ["仅支持 WAV（PCM16/32f）。mp3 请先转码：ffmpeg -i in.mp3 -ar 44100 out.wav"] };
    }
    const { bpm, beatOffsetFrame, beatFrames } = detectBeats(decoded.samples, decoded.sampleRate, project.meta.fps);
    const hash = crypto.createHash("sha1").update(JSON.stringify({ v: ANALYSIS_VERSION, src: track.src })).digest("hex").slice(0, 10);
    const relFile = path.join("audio", `${trackId}-${hash}.json`).replace(/\\/g, "/");
    const absFile = path.join(projectDir, relFile);
    fs.mkdirSync(path.dirname(absFile), { recursive: true });
    fs.writeFileSync(absFile, JSON.stringify({ version: ANALYSIS_VERSION, sampleRate: decoded.sampleRate, bpm, beatOffsetFrame, beatFrames }), "utf-8");
    const mut = mutate(projectDir, project.revision, [
        { op: "set", path: `meta.audio.${trackIdx}.analysis`, value: { bpm, beatOffsetFrame, file: relFile } },
    ]);
    if (!mut.ok)
        return { ok: false, errors: mut.errors };
    return { ok: true, bpm, beatOffsetFrame, beats: beatFrames.length, file: relFile, errors: [] };
}
