"""
Enkel och tydlig implementation av backpropagation
för ett feedforward-nätverk med ett dolt lager.
"""
import numpy as np

class BackpropNN:
    def __init__(self, layer_sizes, lr=0.1):
        """
        layer_sizes: lista, t.ex. [2, 4, 1] för input-hidden-output
        """
        self.lr = lr
        self.weights = []
        self.biases = []
        for i in range(len(layer_sizes) - 1):
            w = np.random.randn(layer_sizes[i], layer_sizes[i+1]) * 0.1
            b = np.zeros((1, layer_sizes[i+1]))
            self.weights.append(w)
            self.biases.append(b)

    def sigmoid(self, z):
        return 1 / (1 + np.exp(-np.clip(z, -500, 500)))

    def sigmoid_deriv(self, a):
        return a * (1 - a)

    def forward(self, X):
        activations = [X]
        for w, b in zip(self.weights, self.biases):
            z = np.dot(activations[-1], w) + b
            a = self.sigmoid(z)
            activations.append(a)
        return activations

    def backward(self, activations, y):
        m = y.shape[0]
        deltas = [None] * len(self.weights)
        # Output delta
        deltas[-1] = (activations[-1] - y) * self.sigmoid_deriv(activations[-1])
        # Hidden deltas
        for l in range(len(deltas) - 2, -1, -1):
            deltas[l] = np.dot(deltas[l+1], self.weights[l+1].T) * self.sigmoid_deriv(activations[l+1])
        # Gradienter och uppdatering
        for l in range(len(self.weights)):
            dW = np.dot(activations[l].T, deltas[l]) / m
            db = np.sum(deltas[l], axis=0, keepdims=True) / m
            self.weights[l] -= self.lr * dW
            self.biases[l] -= self.lr * db

    def train(self, X, y, epochs=1000, print_every=200):
        for epoch in range(epochs):
            activations = self.forward(X)
            self.backward(activations, y)
            if epoch % print_every == 0:
                loss = np.mean((activations[-1] - y) ** 2)
                print(f"Epoch {epoch:4d} | Loss: {loss:.6f}")

    def predict(self, X):
        return self.forward(X)[-1]

# Exempel: XOR
if __name__ == "__main__":
    X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
    y = np.array([[0], [1], [1], [0]], dtype=float)

    nn = BackpropNN([2, 4, 1], lr=0.5)
    nn.train(X, y, epochs=3000)

    print("\nPredictions:")
    print(np.round(nn.predict(X), 3))
