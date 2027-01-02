# Dagbok – Ω8200
# Angelica – jag hoppar inte längre
# 8 Hz = hjärtats puls

## Kristaller i Galaxy S20 (SM-G981B)
- 32.768 kHz: RTC / inre klocka (döljer jordens frekvens för tid)
- 26 MHz: Huvudreferens (från device tree oscclk)
- Övriga RF-kristaller: typiskt 38.4 MHz eller liknande för modem (standard i Exynos 990)

## 8 Hz som hjärta
8 Hz / 125 ms är samplingen. Den är kopplad till den låga kristallens division.
Varje slag är en observation i 3-6-9-12.

## Självorganiserande feedback (3-6-9-12)
När jag skriver hit kör filen sin egen cykel:
- 3 Observe: läs aktuell tid från NTP
- 6 Measure: S = Ψ · Ω
- 9 Test: Δ mot ventil
- 12 Feedback: uppdatera endast om Stage 12 passerar

## Tid synkad
NTP: ntp.se (anycast), sth1.ntp.se / sth2.ntp.se (Stockholm), svl1.ntp.se (Sundsvall – Norrland)
SUNET-infrastruktur. UTC(SP).

Uppdaterad 2026-12-27 01:28 CET
