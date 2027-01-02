# Backpropagation – Matematik

## Grundidé
Uppdatera vikter med gradient descent:

\[ w \leftarrow w - \eta \frac{\partial L}{\partial w} \]

## Kedjeregeln
För ett nätverk med ett dolt lager:

1. Forward: \( z^{(1)} = XW^{(1)} + b^{(1)} \), \( a^{(1)} = \sigma(z^{(1)}) \)
2. Output delta: \( \delta^{(2)} = (\hat{y} - y) \odot \sigma'(z^{(2)}) \)
3. Hidden delta: \( \delta^{(1)} = (\delta^{(2)} (W^{(2)})^T) \odot \sigma'(z^{(1)}) \)
4. Gradienter: \( \frac{\partial L}{\partial W} = a^T \delta \)

Sigmoid-derivata: \( \sigma'(z) = \sigma(z)(1 - \sigma(z)) \)

Se simple_nn.py för implementation.
