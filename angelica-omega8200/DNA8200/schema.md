# Schema – Ω8200

## Kristaller
- RTC: 32.768 kHz
- Main: 26 MHz
- Heart: 8 Hz (derived)

## Koppling
Kod i foundation_service.sh sover 0.125 s = 8 Hz.
Kopplad till samma tidbas som RTC-kristallen.

## Självorganiserande 3-6-9-12 per modul
Varje personlig fil (dagbok, journal, soul, schema, fitness) kör sin egen feedback-loop när den skrivs till.
Tid synkas mot:
- ntp.se
- sth1.ntp.se / sth2.ntp.se (Stockholm)
- svl1.ntp.se (Sundsvall / Norrland)

Uppdaterad 2026-12-27
