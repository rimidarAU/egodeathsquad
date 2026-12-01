"""Channel vocoder: espeak-ng speech (modulator) imposed on a slowly moving chord pad (carrier)."""
import numpy as np, subprocess, wave, sys, os
from scipy.signal import butter, sosfilt, fftconvolve

SR = 22050
NB = 32
EDGES = np.geomspace(90, 10000, NB + 1)

def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
        assert w.getframerate() == SR, w.getframerate()
    return x

def write_wav(p, x):
    x = np.clip(x, -1, 1)
    with wave.open(p, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())

def tts(text, path, speed=88, pitch=28, voice="en-us+m3"):
    subprocess.run(["espeak-ng", "-v", voice, "-s", str(speed), "-p", str(pitch), "-g", "4", "-w", path, text], check=True)

# chords (Hz) – open, modal; progression shifts per paragraph
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
CHORDS = [
    [38, 45, 50, 57, 62, 66],   # D  (D2 A2 D3 A3 D4 F#4)
    [35, 42, 47, 54, 59, 62],   # Bm
    [43, 50, 55, 59, 62, 66],   # G / D
    [40, 47, 52, 59, 64, 67],   # Em
    [38, 45, 50, 57, 64, 69],   # Dsus2-ish
    [33, 40, 45, 52, 57, 61],   # A
]

def pad(n, chord, seed):
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for note in chord:
        f0 = mtof(note)
        for det in (-0.07, 0.0, 0.07):          # slight ensemble detune, in %
            f = f0 * (1 + det / 100 * 3)
            vib = 1 + 0.0025 * np.sin(2 * np.pi * (0.18 + 0.05 * rng.random()) * t + rng.random() * 6)
            ph = 2 * np.pi * np.cumsum(f * vib) / SR + rng.random() * 6
            nh = int(min(40, (SR / 2 - 200) / f))
            for h in range(1, nh + 1):
                out += np.sin(h * ph) / h ** 1.1
    return out / np.max(np.abs(out))

def vocode(mod, chord, seed=0):
    n = len(mod)
    car_tonal = pad(n, chord, seed)
    car_noise = np.random.default_rng(seed + 1).standard_normal(n)
    out = np.zeros(n)
    env_lp = butter(2, 35, "low", fs=SR, output="sos")
    # pre-emphasis lifts consonants so they register in the upper bands
    mod = np.append(mod[0], mod[1:] - 0.93 * mod[:-1])
    for i in range(NB):
        lo, hi = EDGES[i], min(EDGES[i + 1], SR / 2 * 0.97)
        sos = butter(3, [lo, hi], "band", fs=SR, output="sos")
        m = sosfilt(sos, mod)
        env = sosfilt(env_lp, np.abs(m)) * 1.8
        env = np.maximum(env, 0)
        noisy = lo > 3800
        c = sosfilt(sos, car_noise if noisy else car_tonal)
        c /= (np.std(c) + 1e-9)
        out += c * env * (0.7 if noisy else 1.0)
    out /= (np.max(np.abs(out)) + 1e-9)
    return out

def make_ir(sec=5.0, seed=7):
    rng = np.random.default_rng(seed)
    n = int(sec * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / 1.3)
    ir = sosfilt(butter(2, 5500, "low", fs=SR, output="sos"), ir)
    ir[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
    return ir / np.sqrt(np.sum(ir ** 2))

IR = make_ir()

def render(text, out_path, idx):
    tmp = out_path + ".raw.wav"
    # espeak writes at 22050 Hz by default
    tts(text, tmp)
    mod = read_wav(tmp); os.remove(tmp)
    mod = np.concatenate([mod, np.zeros(int(0.6 * SR))])
    mod /= np.max(np.abs(mod)) + 1e-9
    voc = vocode(mod, CHORDS[idx % len(CHORDS)], seed=idx)
    # keep a trace of the raw voice (formant clarity) far under the vocoded sound
    dry = voc * 0.9 + mod * 0.07
    wet = fftconvolve(dry, IR)[: len(dry) + int(2.5 * SR)]
    dry = np.concatenate([dry, np.zeros(len(wet) - len(dry))])
    y = dry * 0.75 + wet * 0.55
    # fade in/out
    fi, fo = int(0.15 * SR), int(1.2 * SR)
    y[:fi] *= np.linspace(0, 1, fi); y[-fo:] *= np.linspace(1, 0, fo)
    y = y / np.max(np.abs(y)) * 0.85
    write_wav(out_path, y)
    return len(y) / SR

if __name__ == "__main__":
    d = render(sys.argv[2], sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 0)
    print("duration", round(d, 1))
