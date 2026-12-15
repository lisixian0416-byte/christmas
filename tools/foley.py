"""Render original winter Foley for the reindeer ride.

Optional asset build from project root: python3 tools/foley.py
Uses NumPy and SciPy. The resulting WAV is bundled with the static site.
Eight 0.45 s hoof contacts on packed snow.
"""
from pathlib import Path
from math import pi
import numpy as np
from scipy import signal
from scipy.io.wavfile import write

SR = 44100
rng = np.random.default_rng(1224)
uniform = rng.uniform
TAU = 2 * pi


def clock(seconds):
    return np.arange(round(SR * seconds)) / SR


def damped(t, attack, decay):
    return (1 - np.exp(-t / attack)) * np.exp(-t / decay)


def material(t, low, high):
    filt = signal.butter(2, [low, high], 'bandpass', fs=SR, output='sos')
    raw = signal.sosfilt(filt, rng.normal(size=len(t)))
    return raw / np.std(raw)


def mix_at(target, source, delay):
    start = round(SR * delay)
    length = min(len(source), len(target) - start)
    if length > 0:
        target[start:start + length] += source[:length]


def finish(y):
    # Soften impulses and fade the ends so adjacent clips are silent at the cut.
    y = signal.sosfilt(signal.butter(2, 45, 'high', fs=SR, output='sos'), y)
    y = np.tanh(y / np.quantile(np.abs(y), .999) * 1.03)
    y[-1000:] *= np.linspace(1, 0, 1000)
    return y / np.max(np.abs(y)) * .94


def contact(i):
    y = np.zeros_like(clock(.45))
    t = clock(.29)
    pitch = uniform(.93, 1.06) * (1.035 if i % 2 else .975)
    # The heavy compressive thud underneath the two edges of the hoof.
    impact = .62 * material(t, 63, 209) * damped(t, .0025, .039)
    impact += 1.12 * np.sin(TAU * pitch * (77*t + .68*(1-np.exp(-t/.016)))) * damped(t, .002, .032)
    mix_at(y, impact, .009)
    for delay, amp in [(0.004, 1), (uniform(.018, .034), uniform(.52, .86))]:
        knock = .62 * material(t, 320, 1950) * damped(t, .00024, .0067)
        for f, a, decay in [(261,.73,.021),(414,.56,.015),(716,.41,.011),
                            (1064,.37,.008),(1712,.24,.006),(2481,.14,.0037)]:
            freq = f * pitch * uniform(.935, 1.07)
            phase = TAU * (freq*t + .16*(1-np.exp(-t/.004)))
            knock += a * np.sin(phase) * damped(t, .00033, decay)
        mix_at(y, amp * knock, delay)
    # Snow compresses, crackles, then scrapes as the hoof leaves the ground.
    mid = material(t, 280, 1300)
    snow = material(t, 1700, 5700)
    chunks = .55 + .4 * np.abs(material(t, 23, 75))
    crunch = chunks * (.305*mid + .138*snow) * damped(t, .0032, uniform(.058, .092))
    mix_at(y, crunch, .001)
    mix_at(y, .23*crunch, uniform(.111, .154))
    for _ in range(135):
        start = rng.exponential(.04) + .005
        f = uniform(950, 6700)
        t1 = clock(.009)
        grain = np.sin(TAU*f*t1)*damped(t1,.00007,uniform(.00025,.0012))
        mix_at(y, grain*uniform(.035,.275),start)
    mix_at(y, .061*y.copy(), .047)
    return finish(y)


def main():
    takes = [contact(i) for i in range(8)]
    path = Path(__file__).resolve().parents[1] / 'docs' / 'audio' / 'winter.wav'
    write(path, SR, np.int16(np.concatenate(takes) * 32767))


if __name__ == '__main__':
    main()
