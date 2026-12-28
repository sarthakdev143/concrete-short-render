#!/usr/bin/env python3
"""All voice + sound compute runs on the GitHub Actions runner (never on the user's laptop).
Synthesizes the narration with edge-tts, extracts WordBoundary timings, builds a
subtle underscored + SFX mix at -14 LUFS, and writes words.json / meta.json for Remotion.
"""
import asyncio
import json
import math
import os
import re
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
FPS = 30
VOICE = "en-US-GuyNeural"
RATE = "+4%"
TAIL = 1.15  # seconds of held final frame after the last word


async def synth(text: str, mp3: Path):
    comm = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
    words = []
    with mp3.open("wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                t = chunk["text"].strip()
                if t:
                    words.append({
                        "w": t,
                        "s": round(chunk["offset"] / 1e7, 3),
                        "e": round((chunk["offset"] + chunk["duration"]) / 1e7, 3),
                    })
    return words


def decode_mp3(mp3: Path) -> np.ndarray:
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(mp3), "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"
    ])
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def env(n: int) -> np.ndarray:
    a = np.ones(n, dtype=np.float32)
    r = min(240, n // 4)
    if r > 0:
        a[:r] *= np.linspace(0, 1, r, dtype=np.float32)
        a[-r:] *= np.linspace(1, 0, r, dtype=np.float32)
    return a


def sfx_burst(kind: str) -> np.ndarray:
    rng = np.random.default_rng(1337)
    if kind == "whoosh":
        n = int(0.42 * SR)
        t = np.arange(n, dtype=np.float32) / SR
        noise = rng.standard_normal(n).astype(np.float32)
        # simple moving-average lowpass sweep
        k = 24
        smooth = np.convolve(noise, np.ones(k, dtype=np.float32) / k, mode="same")
        body = smooth * (np.sin(np.pi * t / 0.42) ** 1.6)
        return body * 0.13
    if kind == "splash":
        n = int(0.85 * SR)
        t = np.arange(n, dtype=np.float32) / SR
        noise = rng.standard_normal(n).astype(np.float32)
        k = 8
        hiss = np.convolve(noise, np.ones(k, dtype=np.float32) / k, mode="same")
        thump = np.sin(2 * np.pi * (95 - 45 * t) * t) * np.exp(-t * 7)
        return (hiss * np.exp(-t * 4.2) * 0.12 + thump * 0.22).astype(np.float32)
    if kind == "chime":
        n = int(1.1 * SR)
        t = np.arange(n, dtype=np.float32) / SR
        out = np.zeros(n, dtype=np.float32)
        for hz, amp in [(523.25, 0.14), (659.25, 0.11), (783.99, 0.09), (1046.5, 0.06)]:
            out += amp * np.sin(2 * np.pi * hz * t) * np.exp(-t * 3.6)
        return out
    if kind == "stamp":
        n = int(0.35 * SR)
        t = np.arange(n, dtype=np.float32) / SR
        noise = rng.standard_normal(n).astype(np.float32)
        return (np.sin(2 * np.pi * (115 - 70 * t) * t) * np.exp(-t * 14) * 0.32
                + noise * np.exp(-t * 30) * 0.10).astype(np.float32)
    raise ValueError(kind)


def bed(n: int) -> np.ndarray:
    """Understated playful marimba/bass pulse: stays ~-28 dB under the voice."""
    t = np.arange(n, dtype=np.float32) / SR
    out = np.zeros(n, dtype=np.float32)
    beat = 0.42  # ~143 bpm
    notes = [130.81, 164.81, 196.00, 164.81, 146.83, 174.61, 220.00, 174.61]
    for i in range(int(t[-1] / beat) + 1):
        s0 = int(i * beat * SR)
        if s0 >= n:
            break
        hz = notes[i % len(notes)]
        d = min(int(0.38 * SR), n - s0)
        tt = np.arange(d, dtype=np.float32) / SR
        pluck = (np.sin(2 * np.pi * hz * tt) + 0.22 * np.sin(2 * np.pi * hz * 2 * tt)) * np.exp(-tt * 8.5)
        # low warm pulse on every other beat
        bass = (0.5 * np.sin(2 * np.pi * (hz / 2) * tt) * np.exp(-tt * 5.5)) if i % 2 == 0 else 0
        out[s0:s0 + d] += 0.018 * (pluck + bass)
    # gentle pad so the gaps don't feel empty
    pad = 0.006 * (np.sin(2 * np.pi * 261.63 * t) + np.sin(2 * np.pi * 329.63 * t))
    mono = (out + pad).astype(np.float32)
    return np.stack([mono, mono], axis=1)


def add_mono(buf: np.ndarray, sig: np.ndarray, at: float, gain: float = 1.0):
    s0 = int(at * SR)
    if s0 < 0 or s0 >= len(buf):
        return
    d = min(len(sig), len(buf) - s0)
    s = sig[:d] * gain
    buf[s0:s0 + d, 0] += s
    buf[s0:s0 + d, 1] += s


def main():
    text = (ROOT / "script.txt").read_text(encoding="utf-8").strip()
    expected = len(text.split())
    mp3 = ROOT / "audio" / "voice.mp3"
    mp3.parent.mkdir(parents=True, exist_ok=True)
    words = asyncio.run(synth(text, mp3))
    print(f"voice words: {len(words)} (script: {expected})")
    assert len(words) >= expected - 6, f"TTS dropped words: {len(words)} vs {expected}"

    # close caption gaps to the next word onset
    for i, w in enumerate(words):
        nxt = words[i + 1]["s"] if i + 1 < len(words) else None
        if nxt is not None and nxt > w["e"]:
            w["e"] = nxt
        else:
            w["e"] = max(w["e"], w["s"] + 0.09)
    words[-1]["e"] = words[-1]["s"] + 0.35

    voice = decode_mp3(mp3)
    voice_dur = len(voice) / SR
    total_frames = math.ceil((max(voice_dur, words[-1]["e"]) + TAIL) * FPS)
    total_sec = total_frames / FPS
    print(f"voice {voice_dur:.3f}s, last word {words[-1]['e']:.3f}s, TOTAL {total_frames}f ({total_sec:.3f}s)")

    n = round(total_sec * SR)
    mix = bed(n)
    # voice sits slightly forward, centered, with gentle presence
    d = min(len(voice), n)
    mix[:d] += voice[:d] * 1.0

    def onset(term: str, nth: int = 0) -> float:
        term = term.lower()
        hits = [w["s"] for w in words if term in re.sub(r"[^a-z0-9]", "", w["w"].lower())]
        assert len(hits) > nth, f"missing word '{term}' #{nth} in {[w['w'] for w in words]}"
        return hits[nth]
    print("words tail:", [w["w"] for w in words[-12:]])

    add_mono(mix, sfx_burst("whoosh"), onset("dropped") - 0.08, 0.9)
    add_mono(mix, sfx_burst("splash"), onset("catfish") - 0.15, 1.0)
    add_mono(mix, sfx_burst("chime"), onset("First"), 0.85)
    add_mono(mix, sfx_burst("stamp"), onset("license"), 1.0)

    # gentle master fade edges
    mix *= env(n)[:, None]
    peak = float(np.max(np.abs(mix)))
    if peak > 0.92:
        mix *= 0.92 / peak

    raw = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
    wav = ROOT / "audio" / "mix_raw.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(raw.tobytes())

    # loudness master to -14 LUFS (loudnorm internally upsamples, so trim/pad to exact frame count after)
    out = ROOT / "audio" / "mix.wav"
    norm = ROOT / "audio" / "mix_norm.wav"
    subprocess.check_call([
        "ffmpeg", "-y", "-v", "error", "-i", str(wav),
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=9",
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(norm),
    ])
    with wave.open(str(norm), "rb") as w:
        pcm = w.readframes(w.getnframes())
    pcm = pcm[: n * 4] + b"\x00" * max(0, n * 4 - len(pcm))
    with wave.open(str(out), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
    wav.unlink(missing_ok=True); norm.unlink(missing_ok=True)
    with wave.open(str(out), "rb") as w:
        assert w.getnframes() == n, f"mix length {w.getnframes()} != {n}"

    src = ROOT / "src" / "videos" / "concrete"
    (src / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1), encoding="utf-8")
    (src / "meta.json").write_text(json.dumps({
        "total_frames": total_frames,
        "total_sec": total_sec,
        "voice_sec": voice_dur,
    }, indent=1), encoding="utf-8")
    print("PREPARE_OK")


if __name__ == "__main__":
    main()
