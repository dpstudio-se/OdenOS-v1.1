"""
Simulering av bäckenbottens orgasmiska EMG-rytm (~1.25 Hz).
"""
import numpy as np
import matplotlib.pyplot as plt

def simulate_125hz_rhythm(duration=10.0, fs=100, base_freq=1.25, burst_width=0.15, amplitude=1.0):
    """
    Simulerar rytmiska EMG-bursts vid ca 1.25 Hz.
    duration: sekunder
    fs: samplingsfrekvens
    base_freq: grundfrekvens (Hz)
    burst_width: bredd på varje kontraktion (sekunder)
    """
    t = np.linspace(0, duration, int(duration * fs))
    signal = np.zeros_like(t)

    # Intervall mellan kontraktioner
    interval = 1.0 / base_freq
    n_bursts = int(duration / interval)

    for i in range(n_bursts):
        center = i * interval + 0.3  # liten offset
        if center >= duration:
            break
        # Gaussisk burst
        burst = amplitude * np.exp(-0.5 * ((t - center) / (burst_width / 2.5))**2)
        signal += burst

    # Lite basbrus
    signal += 0.05 * np.random.randn(len(t))
    return t, signal

def main():
    t, emg = simulate_125hz_rhythm(duration=8.0, base_freq=1.25)

    print("Simulerad 1.25 Hz EMG-rytm")
    print(f"Antal detekterade toppar (ungefär): {int(8 * 1.25)}")
    print(f"Medelintervall: {1/1.25:.3f} s")

    # Enkel textbaserad visualisering
    print("\nText-plot (förenklad):")
    step = len(t) // 60
    for i in range(0, len(t), step):
        height = int(emg[i] * 20)
        print(f"{t[i]:5.2f}s | {'#' * max(0, height)}")

if __name__ == "__main__":
    main()
