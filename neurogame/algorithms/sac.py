"""
SAC (Soft Actor-Critic) Algorithm Implementation
================================================
Maximum Entropy Reinforcement Learning with Automatic Temperature Tuning
and Twin Q-Networks.
"""

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, Tuple

class SoftQNetwork(nn.Module):
    """Twin Q-Network for Soft Actor-Critic."""
    def __init__(self, state_dim: int = 512, action_dim: int = 18):
        super().__init__()
        # Q1
        self.q1 = nn.Sequential(
            nn.Linear(state_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 256),
            nn.ReLU(),
            nn.Linear(256, action_dim)
        )
        # Q2
        self.q2 = nn.Sequential(
            nn.Linear(state_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 256),
            nn.ReLU(),
            nn.Linear(256, action_dim)
        )

    def forward(self, state: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        return self.q1(state), self.q2(state)


class SACAgent:
    """Soft Actor-Critic Agent with Automatic Entropy Temperature Tuning."""
    def __init__(self, state_dim: int = 512, action_dim: int = 18, lr: float = 3e-4, gamma: float = 0.99):
        self.action_dim = action_dim
        self.gamma = gamma

        # Actor Policy Network
        self.actor = nn.Sequential(
            nn.Linear(state_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 256),
            nn.ReLU(),
            nn.Linear(256, action_dim)
        )

        # Twin Q-Networks & Target Twin Q-Networks
        self.critic = SoftQNetwork(state_dim, action_dim)
        self.critic_target = SoftQNetwork(state_dim, action_dim)
        self.critic_target.load_state_dict(self.critic.state_dict())

        # Automatic Temperature Tuning Initialization
        self.target_entropy = -0.98 * np.log(1.0 / action_dim)
        self.log_alpha = torch.zeros(1, requires_grad=True)
        self.alpha_optimizer = torch.optim.Adam([self.log_alpha], lr=lr)

        self.actor_optimizer = torch.optim.Adam(self.actor.parameters(), lr=lr)
        self.critic_optimizer = torch.optim.Adam(self.critic.parameters(), lr=lr)

    @property
    def alpha(self) -> torch.Tensor:
        return self.log_alpha.exp()

    def get_action_probs(self, state: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        logits = self.actor(state)
        probs = F.softmax(logits, dim=-1)
        z = (probs == 0).float() * 1e-8
        log_probs = torch.log(probs + z)
        return probs, log_probs

    def update(
        self,
        states: torch.Tensor,
        actions: torch.Tensor,
        rewards: torch.Tensor,
        next_states: torch.Tensor,
        dones: torch.Tensor
    ) -> Dict[str, float]:
        """Performs one step of Soft Actor-Critic update with entropy tuning."""
        # 1. Update Critic (Twin Q-Networks)
        with torch.no_grad():
            next_probs, next_log_probs = self.get_action_probs(next_states)
            q1_target, q2_target = self.critic_target(next_states)
            min_q_target = torch.min(q1_target, q2_target)
            soft_state_value = (next_probs * (min_q_target - self.alpha * next_log_probs)).sum(dim=-1)
            target_q = rewards + self.gamma * soft_state_value * (1.0 - dones)

        q1, q2 = self.critic(states)
        q1_a = q1.gather(-1, actions.unsqueeze(-1)).squeeze(-1)
        q2_a = q2.gather(-1, actions.unsqueeze(-1)).squeeze(-1)

        critic_loss = F.mse_loss(q1_a, target_q) + F.mse_loss(q2_a, target_q)

        self.critic_optimizer.zero_grad()
        critic_loss.backward()
        self.critic_optimizer.step()

        # 2. Update Actor Policy
        probs, log_probs = self.get_action_probs(states)
        q1_new, q2_new = self.critic(states)
        min_q_new = torch.min(q1_new, q2_new)

        actor_loss = (probs * (self.alpha.detach() * log_probs - min_q_new)).sum(dim=-1).mean()

        self.actor_optimizer.zero_grad()
        actor_loss.backward()
        self.actor_optimizer.step()

        # 3. Automatic Temperature Alpha Tuning
        alpha_loss = -(self.log_alpha * (log_probs.detach() + self.target_entropy)).mean()

        self.alpha_optimizer.zero_grad()
        alpha_loss.backward()
        self.alpha_optimizer.step()

        # Polyak Soft Update of Target Network
        for param, target_param in zip(self.critic.parameters(), self.critic_target.parameters()):
            target_param.data.copy_(0.005 * param.data + 0.995 * target_param.data)

        return {
            "critic_loss": float(critic_loss.item()),
            "actor_loss": float(actor_loss.item()),
            "alpha_loss": float(alpha_loss.item()),
            "temperature_alpha": float(self.alpha.item())
        }
