"""
Neuralt nätverk med Adam-optimizer.
"""
import numpy as np

class AdamNN:
    def __init__(self, layer_sizes, lr=0.001, beta1=0.9, beta2=0.999, eps=1e-8):
        self.lr = lr
        self.beta1 = beta1
        self.beta2 = beta2
        self.eps = eps
        self.t = 0  # tidssteg

        self.weights = []
        self.biases = []
        self.m_w = []  # första moment vikter
        self.v_w = []  # andra moment vikter
        self.m_b = []
        self.v_b = []

        for i in range(len(layer_sizes) - 1):
            w = np.random.randn(layer_sizes[i], layer_sizes[i+1]) * 0.1
            b = np.zeros((1, layer_sizes[i+1]))
            self.weights.append(w)
            self.biases.append(b)
            self.m_w.append(np.zeros_like(w))
            self.v_w.append(np.zeros_like(w))
            self.m_b.append(np.zeros_like(b))
            self.v_b.append(np.zeros_like(b))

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
        deltas[-1] = (activations[-1] - y) * self.sigmoid_deriv(activations[-1])
        for l in range(len(deltas) - 2, -1, -1):
            deltas[l] = np.dot(deltas[l+1], self.weights[l+1].T) * self.sigmoid_deriv(activations[l+1])

        self.t += 1
        for l in range(len(self.weights)):
            dW = np.dot(activations[l].T, deltas[l]) / m
            db = np.sum(deltas[l], axis=0, keepdims=True) / m

            # Adam-uppdatering
            self.m_w[l] = self.beta1 * self.m_w[l] + (1 - self.beta1) * dW
            self.v_w[l] = self.beta2 * self.v_w[l] + (1 - self.beta2) * (dW ** 2)
            m_hat_w = self.m_w[l] / (1 - self.beta1 ** self.t)
            v_hat_w = self.v_w[l] / (1 - self.beta2 ** self.t)
            self.weights[l] -= self.lr * m_hat_w / (np.sqrt(v_hat_w) + self.eps)

            self.m_b[l] = self.beta1 * self.m_b[l] + (1 - self.beta1) * db
            self.v_b[l] = self.beta2 * self.v_b[l] + (1 - self.beta2) * (db ** 2)
            m_hat_b = self.m_b[l] / (1 - self.beta1 ** self.t)
            v_hat_b = self.v_b[l] / (1 - self.beta2 ** self.t)
            self.biases[l] -= self.lr * m_hat_b / (np.sqrt(v_hat_b) + self.eps)

    def train(self, X, y, epochs=1000, print_every=200):
        for epoch in range(epochs):
            acts = self.forward(X)
            self.backward(acts, y)
            if epoch % print_every == 0:
                loss = np.mean((acts[-1] - y) ** 2)
                print(f"Epoch {epoch:4d} | Loss: {loss:.6f}")

    def predict(self, X):
        return self.forward(X)[-1]

if __name__ == "__main__":
    X = np.array([[0,0],[0,1],[1,0],[1,1]], dtype=float)
    y = np.array([[0],[1],[1],[0]], dtype=float)
    nn = AdamNN([2, 8, 1], lr=0.01)
    nn.train(X, y, epochs=2000)
    print("\nPredictions:")
    print(np.round(nn.predict(X), 3))
