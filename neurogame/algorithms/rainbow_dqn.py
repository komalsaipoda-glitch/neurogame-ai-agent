"""
Rainbow DQN Algorithm Implementation
====================================
Integrates Double Q-Learning, Dueling Network Architecture, 
and Prioritized Experience Replay (PER) for value-based RL.
"""

import math
import random
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import List, Tuple, Dict, Any

class PrioritizedReplayBuffer:
    """Prioritized Experience Replay (PER) buffer with proportional sampling."""
    def __init__(self, capacity: int = 100000, alpha: float = 0.6, beta: float = 0.4):
        self.capacity = capacity
        self.alpha = alpha
        self.beta = beta
        self.buffer = []
        self.priorities = np.zeros((capacity,), dtype=np.float32)
        self.pos = 0

    def add(self, state, action, reward, next_state, done):
        max_prio = self.priorities.max() if self.buffer else 1.0
        if len(self.buffer) < self.capacity:
            self.buffer.append((state, action, reward, next_state, done))
        else:
            self.buffer[self.pos] = (state, action, reward, next_state, done)
        self.priorities[self.pos] = max_prio
        self.pos = (self.pos + 1) % self.capacity

    def sample(self, batch_size: int = 64) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor, np.ndarray]:
        if len(self.buffer) == self.capacity:
            prios = self.priorities
        else:
            prios = self.priorities[:self.pos]

        probs = prios ** self.alpha
        probs /= probs.sum()

        indices = np.random.choice(len(self.buffer), batch_size, p=probs)
        samples = [self.buffer[idx] for idx in indices]

        total = len(self.buffer)
        weights = (total * probs[indices]) ** (-self.beta)
        weights /= weights.max()
        weights = torch.tensor(weights, dtype=torch.float32)

        states, actions, rewards, next_states, dones = zip(*samples)
        return (
            torch.tensor(np.array(states), dtype=torch.float32),
            torch.tensor(np.array(actions), dtype=torch.long),
            torch.tensor(np.array(rewards), dtype=torch.float32),
            torch.tensor(np.array(next_states), dtype=torch.float32),
            torch.tensor(np.array(dones), dtype=torch.float32),
            weights,
            indices
        )

    def update_priorities(self, batch_indices: np.ndarray, batch_priorities: np.ndarray):
        for idx, prio in zip(batch_indices, batch_priorities):
            self.priorities[idx] = prio + 1e-5


class DuelingQNetwork(nn.Module):
    """Dueling Neural Network splitting Value V(s) and Advantage A(s, a)."""
    def __init__(self, state_dim: int = 512, action_dim: int = 18):
        super().__init__()
        self.feature_net = nn.Sequential(
            nn.Linear(state_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 256),
            nn.ReLU()
        )
        self.value_stream = nn.Sequential(
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Linear(128, 1)
        )
        self.advantage_stream = nn.Sequential(
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Linear(128, action_dim)
        )

    def forward(self, state: torch.Tensor) -> torch.Tensor:
        feat = self.feature_net(state)
        value = self.value_stream(feat)
        advantage = self.advantage_stream(feat)
        q_values = value + (advantage - advantage.mean(dim=-1, keepdim=True))
        return q_values


class RainbowDQN:
    """Rainbow DQN Engine combining Double Q, Dueling, and PER."""
    def __init__(self, state_dim: int = 512, action_dim: int = 18, lr: float = 1e-4, gamma: float = 0.99):
        self.action_dim = action_dim
        self.gamma = gamma
        self.online_net = DuelingQNetwork(state_dim, action_dim)
        self.target_net = DuelingQNetwork(state_dim, action_dim)
        self.target_net.load_state_dict(self.online_net.state_dict())

        self.optimizer = torch.optim.Adam(self.online_net.parameters(), lr=lr)
        self.replay_buffer = PrioritizedReplayBuffer()

    def select_action(self, state: np.ndarray, epsilon: float = 0.05) -> int:
        if random.random() < epsilon:
            return random.randint(0, self.action_dim - 1)
        with torch.no_grad():
            st_t = torch.tensor(state, dtype=torch.float32).unsqueeze(0)
            q_values = self.online_net(st_t)
            return int(q_values.argmax(dim=-1).item())

    def update_step(self, batch_size: int = 64) -> Dict[str, float]:
        if len(self.replay_buffer.buffer) < batch_size:
            return {"loss": 0.0, "mean_q": 0.0}

        states, actions, rewards, next_states, dones, weights, indices = self.replay_buffer.sample(batch_size)

        # Double Q Target Calculation
        with torch.no_grad():
            next_actions = self.online_net(next_states).argmax(dim=-1, keepdim=True)
            next_q_target = self.target_net(next_states).gather(-1, next_actions).squeeze(-1)
            target_q = rewards + self.gamma * next_q_target * (1.0 - dones)

        current_q = self.online_net(states).gather(-1, actions.unsqueeze(-1)).squeeze(-1)

        td_errors = torch.abs(current_q - target_q).detach().numpy()
        self.replay_buffer.update_priorities(indices, td_errors)

        loss = (weights * F.mse_loss(current_q, target_q, reduction='none')).mean()

        self.optimizer.zero_grad()
        loss.backward()
        self.optimizer.step()

        return {"loss": float(loss.item()), "mean_q": float(current_q.mean().item())}

    def sync_target_network(self):
        self.target_net.load_state_dict(self.online_net.state_dict())
