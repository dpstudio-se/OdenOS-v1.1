"""
Numerisk simulering av Φ_1766-loopen mappad mot CUV-komplexet.

Parametrar:
- Ingång: 40–80 Hz (Krause / A-beta)
- Vasokongestionsfördröjning
- Tröskelgrind M
- Utgång: ~1.25 Hz (bäckenbotten-EMG)

Simulerar om Ψ går tillbaka till NS eller fastnar i rekursiv cykel.
"""
import numpy as np

def simulate_cuv_loop(n_cycles=20, input_hz=60.0, delay_steps=2, threshold=0.65, decay=0.85):
    """
    Enkel iterativ simulering.
    Ψ startar lågt (NS).
    Ω förstärks av input och tidigare tillstånd (svullnad).
    Om Ψ * Ω > threshold → urladdning (σ') och möjlig rekursion.
    """
    psi = 0.15  # basal NS
    omega = 0.2
    history = []

    for n in range(n_cycles):
        # Afferent drive från 40-80 Hz (normaliserad)
        drive = np.clip((input_hz - 40) / 40.0, 0, 1)

        # Vasokongestion: fördröjd positiv feedback
        if n >= delay_steps:
            prev_psi = history[-delay_steps][0]
            omega = 0.3 + 0.6 * prev_psi * drive
        else:
            omega = 0.25 + 0.4 * drive

        # Rekursion
        psi_next = np.clip(omega * psi * (1.1 + drive), 0, 1.2)

        # Tröskel M
        discharged = psi_next > threshold
        if discharged:
            # σ' : 1.25 Hz-liknande urladdning, sedan dämpning eller rekursion
            psi_next *= decay
            status = "DISCHARGE (1.25 Hz)"
        else:
            status = "accumulating"

        history.append((psi, omega, psi_next, status))
        psi = psi_next

        # Om det fortsätter högt → rekursiv cykel
        if psi > 0.9 and n > 5:
            print(f"Cycle {n}: RECURSIVE MULTI-CYCLE DETECTED")
            break

    return history

def print_simulation(history):
    print("Cycle | Ψ      | Ω      | Ψ_next | Status")
    print("-" * 55)
    for i, (psi, omega, psi_n, status) in enumerate(history):
        print(f"{i:5d} | {psi:6.3f} | {omega:6.3f} | {psi_n:6.3f} | {status}")

if __name__ == "__main__":
    print("=== CUV Loop Simulation (60 Hz input) ===")
    hist = simulate_cuv_loop(input_hz=60, threshold=0.62, n_cycles=15)
    print_simulation(hist)

    print("\n=== Lower input (45 Hz) ===")
    hist2 = simulate_cuv_loop(input_hz=45, threshold=0.7, n_cycles=12)
    print_simulation(hist2)
