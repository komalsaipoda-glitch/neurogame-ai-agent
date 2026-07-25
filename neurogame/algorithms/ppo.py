"""
PPO (Proximal Policy Optimization) Algorithm Implementation
============================================================
Featuring Generalized Advantage Estimation (GAE), Adaptive KL Penalty,
and Clipped Surrogate Policy Objective.
"""

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, Tuple, List, Any

class ActorCriticNetwork(nn.Module):
    """Actor-Critic network for PPO policy and value estimation."""
    def __init__(self, state_dim: int = 512, action_dim: int = 18):
        super().__init__()
        self.actor = nn.Sequential(
            nn.Linear(state_dim, 256),
            nn.Tanh(),
            nn.Linear(256, 128),
            nn.Tanh(),
            nn.Linear(128, action_dim)
        )
        self.critic = nn.Sequential(
            nn.Linear(state_dim, 256),
            nn.Tanh(),
            nn.Linear(256, 128),
            nn.Tanh(),
            nn.Linear(128, 1)
        )

    def forward(self, state: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        logits = self.actor(state)
        value = self.critic(state)
        return logits, value


class PPOAgent:
    """PPO Agent with GAE, Adaptive KL, and Clipped Surrogate."""
    def __init__(
        self,
        state_dim: int = 512,
        action_dim: int = 18,
        lr: float = 3e-4,
        clip_ratio: float = 0.2,
        gamma: float = 0.99,
        gae_lambda: float = 0.95,
        target_kl: float = 0.015
    ):
        self.clip_ratio = clip_ratio
        self.gamma = gamma
        self.gae_lambda = gae_lambda
        self.target_kl = target_kl
        self.kl_coef = 0.2

        self.ac = ActorCriticNetwork(state_dim, action_dim)
        self.optimizer = torch.optim.Adam(self.ac.parameters(), lr=lr)

    def compute_gae(
        self,
        rewards: np.ndarray,
        values: np.ndarray,
        dones: np.ndarray,
        next_value: float
    ) -> Tuple[np.ndarray, np.ndarray]:
        """Calculates Generalized Advantage Estimation (GAE)."""
        num_steps = len(rewards)
        advantages = np.zeros(num_steps, dtype=np.float32)
        last_gae = 0.0

        for t in reversed(range(num_steps)):
            v_next = next_value if t == num_steps - 1 else values[t + 1]
            non_terminal = 1.0 - dones[t]
            delta = rewards[t] + self.gamma * v_next * non_terminal - values[t]
            advantages[t] = last_gae = delta + self.gamma * self.gae_lambda * non_terminal * last_gae

        returns = advantages + values
        return advantages, returns

    def update(
        self,
        states: torch.Tensor,
        actions: torch.Tensor,
        old_log_probs: torch.Tensor,
        returns: torch.Tensor,
        advantages: torch.Tensor,
        epochs: int = 4
    ) -> Dict[str, float]:
        """Performs PPO policy and value network update epoch step."""
        advantages = (advantages - advantages.mean()) / (advantages.std() + 1e-8)

        total_policy_loss = 0.0
        total_value_loss = 0.0
        total_kl = 0.0

        for _ in range(epochs):
            logits, values = self.ac(states)
            probs = F.softmax(logits, dim=-1)
            dist = torch.distributions.Categorical(probs)

            new_log_probs = dist.log_prob(actions)
            ratios = torch.exp(new_log_probs - old_log_probs)

            # Clipped Surrogate Objective
            surr1 = ratios * advantages
            surr2 = torch.clamp(ratios, 1.0 - self.clip_ratio, 1.0 + self.clip_ratio) * advantages
            policy_loss = -torch.min(surr1, surr2).mean()

            # Value Loss
            value_loss = F.mse_loss(values.squeeze(-1), returns)

            # Approximate KL Divergence
            kl_div = (old_log_probs - new_log_probs).mean()

            # Adaptive KL Penalty
            loss = policy_loss + 0.5 * value_loss + self.kl_coef * kl_div

            self.optimizer.zero_grad()
            loss.backward()
            self.optimizer.step()

            total_policy_loss += float(policy_loss.item())
            total_value_loss += float(value_loss.item())
            total_kl += float(kl_div.item())

        avg_kl = total_kl / epochs
        # Adjust KL coefficient dynamically
        if avg_kl > 1.5 * self.target_kl:
            self.kl_coef *= 1.5
        elif avg_kl < 0.5 * self.target_kl:
            self.kl_coef /= 1.5

        return {
            "policy_loss": total_policy_loss / epochs,
            "value_loss": total_value_loss / epochs,
            "kl_divergence": avg_kl,
            "kl_coef": self.kl_coef
        }
