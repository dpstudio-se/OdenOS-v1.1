# AdamW jämförelse

## Vad är AdamW?
AdamW är Adam med **decoupled weight decay**.

I vanlig Adam (eller Adam + L2) läggs weight decay in i gradienten:
\[ \tilde{g} = g + \lambda w \]

I AdamW appliceras weight decay direkt på vikterna, separat från den adaptiva uppdateringen:
\[ w \leftarrow w - \eta \left( \frac{\hat{m}}{\sqrt{\hat{v}} + \epsilon} + \lambda w \right) \]

## Skillnad mot Adam
- Adam + L2: weight decay skalas av den adaptiva learning raten.
- AdamW: weight decay är konstant och oberoende av moment-estimaten.
- AdamW ger ofta bättre generalisering, särskilt i stora modeller.

## Jämförelse (typiskt beteende på XOR / små nät)
| Optimizer   | Weight decay | Adaptiv lr | Vanlig användning      |
|-------------|--------------|------------|-------------------------|
| SGD         | Nej          | Nej        | Enkel baslinje          |
| RMSprop     | Nej          | Ja (andra moment) | RNNs, vissa vision |
| Adam        | Via L2       | Ja         | Standard i många fall   |
| AdamW       | Decoupled    | Ja         | Transformers, stora modeller |

## När använda AdamW?
- När du vill ha weight decay som inte störs av Adam-adaptionen.
- I djupa nätverk där överanpassning är ett problem.
- Nästan alltid att föredra framför vanlig Adam + L2 idag.

Se även rmsprop_comparison.py för praktisk jämförelse av de andra.
