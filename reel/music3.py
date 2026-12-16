# temp track v3: v2 with drums from beat 0 (retention: nothing idle up front).
# temp track v2: darker. 90 bpm half-time (snare on 3), F phrygian, 808 slides, hat rolls, FM bell, drone. 48 beats = 32 s.
# sections (beats): intro 0-8 (drone + bell, filtered), build 8-16 (hats + 808), full 16-40, tail 40-48 (808 + bell out).
import numpy as np, wave, sys
SR = 48000; BPM = 90; B = 60 / BPM; NB = 48; N = int(NB * B * SR) + 2 * SR
rng = np.random.default_rng(11)
L = np.zeros(N); R = np.zeros(N)
at = lambda beat: int(beat * B * SR)
T = lambda s: np.arange(int(s * SR)) / SR
def add(sig, beat, g=1.0, pan=0.0):
    i = at(beat); n = min(len(sig), N - i)
    if n <= 0: return
    L[i:i+n] += sig[:n] * g * (1 - max(pan, 0)); R[i:i+n] += sig[:n] * g * (1 + min(pan, 0))
def lp(x, fc):  # one-pole low-pass, fc may be an array
    a = 1 - np.exp(-2*np.pi*np.broadcast_to(fc, x.shape)/SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a[i]*(x[i]-s); y[i] = s
    return y
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)
F1 = 29  # F1 = 43.65 Hz
def kick():
    x = T(0.5); f = 42 + 140*np.exp(-x/0.025); return np.tanh(2.2*np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-x/0.22)) * np.minimum(1, x/0.001)
def snare():
    x = T(0.35); n = rng.uniform(-1, 1, len(x)); body = np.sin(2*np.pi*np.cumsum(185+60*np.exp(-x/0.02))/SR)*np.exp(-x/0.06)
    noise = (n - lp(n, 1800)) * np.exp(-x/0.11); return 0.55*body + 0.9*noise
def clap():
    x = T(0.3); n = rng.uniform(-1, 1, len(x)); env = sum(np.exp(-np.maximum(x-d, 0)/0.01)*(x >= d) for d in (0, .009, .019)) + 0.7*np.exp(-x/0.1)
    return (n - lp(n, 1200)) * env * 0.5
def hat(dec=0.025):
    x = T(dec*4); n = rng.uniform(-1, 1, len(x)); n = n - lp(n, 7000); return n * np.exp(-x/dec)
def b808(notes, dur):
    # notes: [(t_rel_beats, midi)], glides 60 ms between them
    x = T(dur); f = np.full(len(x), hz(notes[0][1]))
    for k in range(1, len(notes)):
        i = int(notes[k][0]*B*SR); f0 = f[i-1] if i > 0 else hz(notes[k][1]); f1 = hz(notes[k][1]); g = int(0.06*SR)
        ramp = np.linspace(f0, f1, min(g, len(x)-i)) if i < len(x) else []
        f[i:i+len(ramp)] = ramp; f[i+len(ramp):] = f1
    ph = 2*np.pi*np.cumsum(f)/SR; s = np.sin(ph) + 0.15*np.sin(2*ph)
    env = np.minimum(1, x/0.004) * np.exp(-x/0.55) * np.minimum(1, (dur-x)/0.03)
    click = np.sin(2*np.pi*np.cumsum(f*2.0+300*np.exp(-x/0.01))/SR)*np.exp(-x/0.012)
    return np.tanh(1.8*(s*env + 0.25*click))
def bell(midi, dur=1.6):
    x = T(dur); f = hz(midi); mod = np.sin(2*np.pi*f*3.5*x) * 3.2 * np.exp(-x/0.35)
    return np.sin(2*np.pi*f*x + mod) * np.exp(-x/0.55) * np.minimum(1, x/0.002)
def drone(midis, dur):
    x = T(dur); s = sum(np.sign(np.sin(2*np.pi*hz(m)*(1+d)*x))*0.5 for m in midis for d in (-0.004, 0, 0.005))
    s = lp(s, 380 + 160*np.sin(2*np.pi*0.11*x)); env = np.minimum(1, x/2.5) * np.minimum(1, (dur-x)/2.0)
    return s * env / (len(midis)*3)
def swell(dur):
    x = T(dur); n = rng.uniform(-1, 1, len(x)); u = x/dur; y = lp(n, 200*30**u) * (u**2.5)
    return y - lp(y, 120)
# bell motif in F phrygian: F Ab Gb F, C Db C Bb (octave 5)
MOT = [(0, 65), (1.5, 68), (2.5, 66), (3, 65), (4, 72), (5.5, 73), (6.5, 72), (7, 70)]
for b0 in range(0, 48, 8):
    g = 0.17 if b0 < 40 else 0.2
    for t, m in MOT:
        if b0 >= 40 and t > 4: continue
        add(bell(m), b0 + t, g, 0.25 if m > 68 else -0.2)
add(drone([F1+12, F1+19, F1+24], 48*B + 1.5), 0, 0.5)
add(swell(2*B), 6, 0.4)
def impact():
    x = T(1.4); sub = np.sin(2*np.pi*np.cumsum(28+70*np.exp(-x/0.07))/SR)*np.exp(-x/0.45); n = rng.uniform(-1, 1, len(x))*np.exp(-x/0.09)
    return np.tanh(1.5*(sub + 0.4*n))
add(impact(), 0, 0.6); add(impact(), 8, 0.7); add(impact(), 40, 0.5)
# 808 line per 2 bars (8 beats): F . . Ab~Gb . F . | F . . Db~C . . Eb
L808 = [[(0, 29), (2.5, 32), (2.75, 30)], [(4, 29)], [(0, 29), (2.5, 25), (2.75, 24)], [(3.5, 27)]]
def bar_808(b):
    bar = (b // 4) % 4; seq = L808[bar]; return seq
K = kick(); S = snare(); C = clap()
for bar in range(12):
    b = bar * 4
    full = 8 <= b < 40; build = 0 <= b < 8
    if build or full:
        # 808 hits locked to the kick pattern; the last one in odd bars slides down a semitone
        hits = [(0, 29, None), (1.75, 29 if bar % 2 == 0 else 32, None)] if full else [(0, 29, None)]
        hits += [(3.5, 25, 24)] if (full and bar % 2 == 1) else ([(2.5, 32, 30)] if full else [])
        for t, m, m2 in hits:
            add(b808([(0, m)] + ([(0.25, m2)] if m2 else []), 1.1), b + t, 0.42)
        add(K, b, 0.8)
        if full:
            add(K, b + 1.75, 0.6)
            if bar % 2 == 1: add(K, b + 3.5, 0.5)
        if full or b == 4: add(S, b + 2, 0.55); add(C, b + 2, 0.35)
        # hats: 8ths, with rolls on the last beat of every other bar
        step = 0.5 if build else 0.25
        k = 0.0
        while k < 4:
            if full and bar % 2 == 1 and k >= 3:
                for r in range(6): add(hat(0.012), b + 3 + r/6, 0.10 + 0.02*r, 0.3)  # triplet-16th roll
                break
            add(hat(0.02 if k % 1 else 0.03), b + k, 0.16 if k % 1 == 0 else 0.1, 0.3); k += step
    if b == 40: add(b808([(0, 29)], 3.0), b, 0.42)  # tail: one 808
add(K, 40, 0.7)
mix = np.stack([L, R], 1)
# tape-ish glue: soft clip, tiny stereo widening on the top end
mix /= np.max(np.abs(mix)) * 1.05; mix = np.tanh(mix * 1.4) / np.tanh(1.4)
out = sys.argv[1] if len(sys.argv) > 1 else 'audio/temp3.wav'
mix = mix[: int(NB * B * SR + 1.5 * SR)]
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32000).astype('<i2').tobytes())
print(out, round(len(mix) / SR, 2), 's')
