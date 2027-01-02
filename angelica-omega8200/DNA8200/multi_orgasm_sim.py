"""
Simulering av rekursiv multi-orgasmcykel i CUV-loopen.
När stimulering och kärlfyllnad bibehålls går σ' tillbaka in i nästa cykel
utan full nollställning till NS.
"""
import numpy as np

def simulate_multi_orgasm(n_cycles=25, input_hz=70.0, sustain=0.75):
    """
    sustain: hur mycket av Ψ som behålls efter urladdning (högre = mer multi)
    """
    psi = 0.2
    omega = 0.3
    history = []
    orgasm_count = 0

    for n in range(n_cycles):
        drive = np.clip((input_hz - 40) / 40.0, 0, 1)

        # Positiv Ω-feedback från kvarvarande svullnad
        omega = 0.35 + 0.55 * psi * drive

        psi_next = np.clip(omega * psi * (1.15 + 0.3 * drive), 0, 1.3)

        if psi_next > 0.68:
            orgasm_count += 1
            status = f"ORGASM #{orgasm_count}"
            # Partiell återgång – inte full NS
            psi_next *= sustain
        else:
            status = "building"

        history.append((round(psi, 3), round(omega, 3), round(psi_next, 3), status))
        psi = psi_next

        if orgasm_count >= 4:
            print(f"Multi-orgasm cycle sustained after {n+1} steps")
            break

    return history, orgasm_count

def print_result(history, count):
    print(f"Total orgasms detected: {count}\n")
    print("Step | Ψ     | Ω     | Ψ_next | Status")
    print("-" * 50)
    for i, row in enumerate(history):
        print(f"{i:4d} | {row[0]:5.3f} | {row[1]:5.3f} | {row[2]:5.3f} | {row[3]}")

if __name__ == "__main__":
    print("=== Multi-orgasm simulation (high sustain) ===")
    hist, count = simulate_multi_orgasm(sustain=0.82, input_hz=72)
    print_result(hist, count)

    print("\n=== Single cycle (low sustain) ===")
    hist2, count2 = simulate_multi_orgasm(sustain=0.45, input_hz=55, n_cycles=15)
    print_result(hist2, count2)
