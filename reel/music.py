# temp track for the draft reel: 120 bpm, 64 beats = 32 s, synthesized (nothing licensed).
# sections (beats): intro 0-8, build 8-24 (riser 20-23.5, gap 23.5-24), drop 24-44, hold 44-56, end 56-64.
# swap for a real track later: the cut list is in beats, so only BPM/offset change.
import numpy as np, wave, sys
SR = 48000; BPM = 120; B = 60 / BPM; N = int(64 * B * SR) + SR
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
def at(beat): return int(beat * B * SR)
def add(sig, beat, gain=1.0, pan=0.0):
    i = at(beat); n = min(len(sig), N - i)
    L[i:i+n] += sig[:n] * gain * (1 - max(pan, 0)); R[i:i+n] += sig[:n] * gain * (1 + min(pan, 0))
t = lambda s: np.arange(int(s * SR)) / SR
def kick(): x = t(0.45); f = 48 + 110 * np.exp(-x / 0.03); return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-x/0.16) * np.minimum(1, x/0.002)
def hat(open_=False):
    x = t(0.18 if open_ else 0.05); n = rng.uniform(-1, 1, len(x)); n = np.diff(n, prepend=0)  # crude high-pass
    return n * np.exp(-x / (0.06 if open_ else 0.012))
def clap():
    x = t(0.25); n = rng.uniform(-1, 1, len(x)); env = sum(np.exp(-np.maximum(x-d, 0)/0.012)*(x >= d) for d in (0, .011, .022)) + 0.6*np.exp(-x/0.09)
    lp = np.convolve(n, np.ones(6)/6, 'same'); return (n - lp) * env * 0.7
def bass(freq, dur):
    x = t(dur); ph = 2*np.pi*freq*x; s = np.sign(np.sin(ph)) * 0.5 + np.sin(ph)
    k = np.ones(40)/40; s = np.convolve(s, k, 'same'); return s * np.minimum(1, x/0.005) * np.exp(-x/(dur*0.8))
def stab(freqs, dur=0.22):
    x = t(dur); s = sum(np.sign(np.sin(2*np.pi*f*x)) + np.sin(2*np.pi*f*1.005*x) for f in freqs)
    s = np.convolve(s, np.ones(18)/18, 'same'); return s * np.exp(-x/0.07) * np.minimum(1, x/0.003) / len(freqs)
def pad(freqs, dur):
    x = t(dur); s = sum(np.sin(2*np.pi*f*x) + 0.5*np.sin(2*np.pi*f*1.003*x) + 0.3*np.sin(2*np.pi*2*f*x) for f in freqs)
    env = np.minimum(1, x/1.2) * np.minimum(1, (dur - x)/1.5); return s * env / len(freqs)
def riser(dur):
    x = t(dur); u = x / dur; n = rng.uniform(-1, 1, len(x)); out = np.zeros_like(x); lp = 0.0
    a = 1 - np.exp(-2*np.pi*(300*20**u)/SR)
    for i in range(len(x)): lp += a[i]*(n[i]-lp); out[i] = n[i]-lp
    tone = np.sin(2*np.pi*np.cumsum(110*8**(u**1.3))/SR)
    return (out*0.8 + tone*0.4) * (np.exp(3.2*u)-1)/(np.exp(3.2)-1)
def impact():
    x = t(1.6); sub = np.sin(2*np.pi*np.cumsum(30+60*np.exp(-x/0.08))/SR)*np.exp(-x/0.5)
    n = rng.uniform(-1, 1, len(x))*np.exp(-x/0.12); return sub + 0.5*n
A, C, D, E, F, G = 55.0, 65.41, 73.42, 82.41, 87.31, 98.0
line = [A, A, C, A, D, A, E, G]  # bass ostinato, 8ths
K = kick(); HC = hat(); HO = hat(True); CL = clap(); IMP = impact()
for b in range(64):
    intro, build, drop, hold, end = b < 8, 8 <= b < 24, 24 <= b < 44, 44 <= b < 56, b >= 56
    if (intro and b >= 4) or (build and b < 23) or drop or (hold and b < 52): add(K, b, 0.9)
    if intro:
        for s in range(4): add(HC, b + s/4, 0.10 + 0.05*(b >= 4), 0.3)
    if build and b < 23:
        add(HO, b + 0.5, 0.18, -0.2)
        if b >= 16 and b % 2 == 1: add(CL, b, 0.45)
        for e in range(2): add(bass(line[(b*2+e) % 8], B/2), b + e/2, 0.35)
        if b >= 20:  # snare roll into the drop
            for s in range(2 if b < 22 else 4): add(CL, b + s/(2 if b < 22 else 4), 0.18 + 0.05*(b-20))
    if drop:
        for s in range(4): add(HC, b + s/4, 0.13 if s % 2 else 0.08, 0.25)
        add(HO, b + 0.5, 0.2, -0.2)
        if b % 2 == 1: add(CL, b, 0.55)
        for e in range(2): add(bass(line[(b*2+e) % 8]*(2 if b % 8 >= 6 else 1), B/2), b + e/2, 0.42)
        add(stab([220, 261.6, 329.6] if (b//4) % 2 == 0 else [196, 246.9, 293.7]), b + 0.5, 0.22, 0.15 if b % 2 else -0.15)
    if hold and b < 52 and b % 2 == 1: add(CL, b, 0.3)
add(riser(3.5*B), 20, 0.35); add(IMP, 24, 0.7); add(IMP, 56, 0.55)
add(pad([110, 130.8, 164.8], 12*B), 44, 0.22); add(pad([110, 130.8, 164.8, 196], 8*B + 1), 56, 0.25)
mix = np.stack([L, R], 1); mix /= np.max(np.abs(mix)) * 1.12
mix = np.tanh(mix * 1.6) / np.tanh(1.6)  # glue
out = sys.argv[1] if len(sys.argv) > 1 else 'audio/temp.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32000).astype('<i2').tobytes())
print(out, round(len(mix)/SR, 2), 's')
