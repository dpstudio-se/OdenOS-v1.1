"""
Jämförelse mellan SGD, RMSprop och Adam på XOR.
"""
import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-np.clip(z, -500, 500)))

def sigmoid_deriv(a):
    return a * (1 - a)

class OptimizerNN:
    def __init__(self, layer_sizes, optimizer="sgd", lr=0.1):
        self.optimizer = optimizer
        self.lr = lr
        self.weights = []
        self.biases = []
        self.cache_w = []
        self.cache_b = []
        self.m_w = []
        self.v_w = []
        self.m_b = []
        self.v_b = []
        self.t = 0

        for i in range(len(layer_sizes)-1):
            w = np.random.randn(layer_sizes[i], layer_sizes[i+1]) * 0.1
            b = np.zeros((1, layer_sizes[i+1]))
            self.weights.append(w)
            self.biases.append(b)
            self.cache_w.append(np.zeros_like(w))
            self.cache_b.append(np.zeros_like(b))
            self.m_w.append(np.zeros_like(w))
            self.v_w.append(np.zeros_like(w))
            self.m_b.append(np.zeros_like(b))
            self.v_b.append(np.zeros_like(b))

    def forward(self, X):
        acts = [X]
        for w, b in zip(self.weights, self.biases):
            z = np.dot(acts[-1], w) + b
            acts.append(sigmoid(z))
        return acts

    def update(self, activations, y):
        m = y.shape[0]
        deltas = [None] * len(self.weights)
        deltas[-1] = (activations[-1] - y) * sigmoid_deriv(activations[-1])
        for l in range(len(deltas)-2, -1, -1):
            deltas[l] = np.dot(deltas[l+1], self.weights[l+1].T) * sigmoid_deriv(activations[l+1])

        self.t += 1
        beta1, beta2, eps = 0.9, 0.999, 1e-8
        decay = 0.9  # för RMSprop

        for l in range(len(self.weights)):
            dW = np.dot(activations[l].T, deltas[l]) / m
            db = np.sum(deltas[l], axis=0, keepdims=True) / m

            if self.optimizer == "sgd":
                self.weights[l] -= self.lr * dW
                self.biases[l] -= self.lr * db

            elif self.optimizer == "rmsprop":
                self.cache_w[l] = decay * self.cache_w[l] + (1 - decay) * (dW ** 2)
                self.cache_b[l] = decay * self.cache_b[l] + (1 - decay) * (db ** 2)
                self.weights[l] -= self.lr * dW / (np.sqrt(self.cache_w[l]) + eps)
                self.biases[l] -= self.lr * db / (np.sqrt(self.cache_b[l]) + eps)

            elif self.optimizer == "adam":
                self.m_w[l] = beta1 * self.m_w[l] + (1 - beta1) * dW
                self.v_w[l] = beta2 * self.v_w[l] + (1 - beta2) * (dW ** 2)
                m_hat = self.m_w[l] / (1 - beta1 ** self.t)
                v_hat = self.v_w[l] / (1 - beta2 ** self.t)
                self.weights[l] -= self.lr * m_hat / (np.sqrt(v_hat) + eps)

                self.m_b[l] = beta1 * self.m_b[l] + (1 - beta1) * db
                self.v_b[l] = beta2 * self.v_b[l] + (1 - beta2) * (db ** 2)
                m_hat_b = self.m_b[l] / (1 - beta1 ** self.t)
                v_hat_b = self.v_b[l] / (1 - beta2 ** self.t)
                self.biases[l] -= self.lr * m_hat_b / (np.sqrt(v_hat_b) + eps)

    def train(self, X, y, epochs=1500):
        losses = []
        for epoch in range(epochs):
            acts = self.forward(X)
            self.update(acts, y)
            if epoch % 100 == 0:
                loss = np.mean((acts[-1] - y)**2)
                losses.append((epoch, loss))
        return losses

if __name__ == "__main__":
    X = np.array([[0,0],[0,1],[1,0],[1,1]], dtype=float)
    y = np.array([[0],[1],[1],[0]], dtype=float)

    results = {}
    for opt in ["sgd", "rmsprop", "adam"]:
        nn = OptimizerNN([2, 6, 1], optimizer=opt, lr=0.05 if opt != "sgd" else 0.5)
        losses = nn.train(X, y, epochs=2000)
        final_pred = np.round(nn.forward(X)[-1], 3)
        results[opt] = {"final_loss": losses[-1][1], "predictions": final_pred.flatten()}
        print(f"{opt.upper():8} | Final loss: {losses[-1][1]:.6f} | Pred: {final_pred.flatten()}")

    print("\nJämförelse klar.")
