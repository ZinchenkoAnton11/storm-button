# Звуки с нуля: python tools/make-assets.py, нужны numpy и ffmpeg
import subprocess, wave, os
import numpy as np
SR = 44100

def reson(x, f, bw):
    r = np.exp(-np.pi * bw / SR); a1 = 2 * r * np.cos(2 * np.pi * f / SR); a2 = -r * r
    y = np.zeros_like(x); p = q = 0.0
    for i, v in enumerate(x):
        s = (1 - r) * v + a1 * p + a2 * q
        y[i] = s; q, p = p, s
    return y / (np.abs(y).max() + 1e-9)

def make(name, dur, pitch, flutter, seed, gaps=()):
    """pitch: точки (доля времени, Гц). flutter: насколько рвано хлопает"""
    rng = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / n
    f = np.interp(t, *zip(*pitch))
    src = np.zeros(n); pos = 0.0
    while pos < n - 1:
        i = int(pos); period = SR / f[i] * (1 + rng.normal(0, flutter))
        period = max(period, SR / 400); open_ = int(period * rng.uniform(.35, .6))
        m = min(open_, n - i); ph = np.arange(m) / open_
        # каждый хлопок: резкий выхлоп воздуха с шумом внутри
        src[i:i+m] += rng.uniform(.55, 1) * np.sin(np.pi * ph) ** .6 * np.exp(-3 * ph) * (1 + .5 * rng.normal(size=m))
        pos += period
    src = np.diff(src, prepend=0) * .6 + src * .4
    y = .9*reson(src, 240, 130) + .8*reson(src, 520, 200) + .5*reson(src, 1050, 350) + .25*reson(src, 2300, 700)
    env = np.minimum(1, t * dur / .025) * np.minimum(1, (1 - t) * dur / .12)
    for a, b in gaps:
        env *= 1 - np.clip(np.minimum((t - a), (b - t)) * dur / .012, 0, 1)
    y = np.tanh(2.2 * y / np.abs(y).max()) * env
    y = np.concatenate([y / np.abs(y).max() * .92, np.zeros(SR // 10)])
    with wave.open('tmp.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'tmp.wav', '-c:a', 'pcm_s16le', name + '.caf'], check=True)
    os.remove('tmp.wav')

make('breeze', .9, [(0, 150), (.3, 185), (1, 260)], .06, 3)
make('storm', 2.3, [(0, 120), (.2, 88), (.6, 105), (.85, 75), (1, 130)], .13, 7, [(.62, .66), (.78, .81)])
make('evac', 4.6, [(0, 95), (.15, 70), (.45, 92), (.6, 58), (.85, 48), (1, 38)], .2, 11,
     [(.3, .325), (.52, .56), (.72, .74), (.8, .83), (.89, .92)])

