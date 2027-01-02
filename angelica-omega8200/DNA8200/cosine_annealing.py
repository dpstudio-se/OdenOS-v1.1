"""
Cosine Annealing learning rate schedule
+ exempel med enkelt nätverk.
"""
import numpy as np

def cosine_annealing_lr(epoch, total_epochs, lr_max, lr_min=0.0):
    """
    Cosine annealing:
    lr = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(pi * epoch / total_epochs))
    """
    return lr_min + 0.5 * (lr_max - lr_min) * (1 + np.cos(np.pi * epoch / total_epochs))

class CosineNN:
    def __init__(self, layer_sizes, lr_max=0.1, lr_min=0.001):
        self.lr_max = lr_max
        self.lr_min = lr_min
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
        acts = [X]
        for w, b in zip(self.weights, self.biases):
            z = np.dot(acts[-1], w) + b
            acts.append(self.sigmoid(z))
        return acts

    def train(self, X, y, epochs=2000):
        for epoch in range(epochs):
            # Aktuell learning rate via cosine annealing
            lr = cosine_annealing_lr(epoch, epochs, self.lr_max, self.lr_min)

            acts = self.forward(X)
            m = y.shape[0]
            deltas = [None] * len(self.weights)
            deltas[-1] = (acts[-1] - y) * self.sigmoid_deriv(acts[-1])
            for l in range(len(deltas)-2, -1, -1):
                deltas[l] = np.dot(deltas[l+1], self.weights[l+1].T) * self.sigmoid_deriv(acts[l+1])

            for l in range(len(self.weights)):
                dW = np.dot(acts[l].T, deltas[l]) / m
                db = np.sum(deltas[l], axis=0, keepdims=True) / m
                self.weights[l] -= lr * dW
                self.biases[l] -= lr * db

            if epoch % 400 == 0:
                loss = np.mean((acts[-1] - y)**2)
                print(f"Epoch {epoch:4d} | LR: {lr:.5f} | Loss: {loss:.6f}")

    def predict(self, X):
        return self.forward(X)[-1]

if __name__ == "__main__":
    X = np.array([[0,0],[0,1],[1,0],[1,1]], dtype=float)
    y = np.array([[0],[1],[1],[0]], dtype=float)

    nn = CosineNN([2, 6, 1], lr_max=0.5, lr_min=0.01)
    nn.train(X, y, epochs=2000)
    print("\nFinal predictions:")
    print(np.round(nn.predict(X), 3))
