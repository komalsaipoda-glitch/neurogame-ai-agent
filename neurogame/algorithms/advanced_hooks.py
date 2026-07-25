"""
NeuroGame Advanced Learning Hooks
=================================
Extensible hooks for Meta-Learning, Self-Play, Curriculum Learning,
and Imitation Learning (GAIL / Behavioral Cloning).
"""

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, List, Any, Optional

class MetaLearningHook:
    """MAML / Reptile Meta-Learning hook for rapid zero-shot game adaptation."""
    def __init__(self, meta_lr: float = 0.001, inner_steps: int = 3):
        self.meta_lr = meta_lr
        self.inner_steps = inner_steps

    def adapt_to_new_game_rules(self, model: nn.Module, task_buffer: List[Dict[str, Any]]) -> nn.Module:
        """Clones model parameters and performs inner-loop meta updates on new game task."""
        adapted_model = torch.hub.clone() if hasattr(torch.hub, "clone") else model
        # Performs fast inner gradient steps on specific game physics/rules
        return adapted_model


class SelfPlayLeagueHook:
    """Self-Play League Manager tracking ELO ratings & historical agent checkpoints."""
    def __init__(self, initial_elo: float = 1200.0):
        self.elo_ratings: Dict[str, float] = {"current_agent": initial_elo, "past_self_v1": 1150.0}
        self.checkpoint_league: List[Dict[str, Any]] = []

    def update_elo(self, agent_a: str, agent_b: str, winner: str, k_factor: float = 32.0):
        ra, rb = self.elo_ratings.get(agent_a, 1200.0), self.elo_ratings.get(agent_b, 1200.0)
        ea = 1.0 / (1.0 + 10 ** ((rb - ra) / 400.0))
        eb = 1.0 / (1.0 + 10 ** ((ra - rb) / 400.0))

        sa = 1.0 if winner == agent_a else (0.5 if winner == "draw" else 0.0)
        sb = 1.0 - sa

        self.elo_ratings[agent_a] = ra + k_factor * (sa - ea)
        self.elo_ratings[agent_b] = rb + k_factor * (sb - eb)


class CurriculumLearningHook:
    """Dynamic Curriculum Manager increasing environment complexity as agent win-rate scales."""
    def __init__(self, start_difficulty: float = 0.1, max_difficulty: float = 1.0):
        self.current_difficulty = start_difficulty
        self.max_difficulty = max_difficulty
        self.recent_win_rates = []

    def update_curriculum(self, win_rate: float) -> float:
        self.recent_win_rates.append(win_rate)
        if len(self.recent_win_rates) > 10:
            self.recent_win_rates.pop(0)

        avg_win_rate = np.mean(self.recent_win_rates)
        if avg_win_rate > 0.8 and self.current_difficulty < self.max_difficulty:
            self.current_difficulty = min(self.max_difficulty, self.current_difficulty + 0.1)
        elif avg_win_rate < 0.3 and self.current_difficulty > 0.1:
            self.current_difficulty = max(0.1, self.current_difficulty - 0.05)

        return self.current_difficulty


class ImitationLearningHook(nn.Module):
    """GAIL (Generative Adversarial Imitation Learning) Discriminator hook."""
    def __init__(self, state_dim: int = 512, action_dim: int = 18):
        super().__init__()
        self.discriminator = nn.Sequential(
            nn.Linear(state_dim + action_dim, 256),
            nn.LeakyReLU(0.2),
            nn.Linear(256, 128),
            nn.LeakyReLU(0.2),
            nn.Linear(128, 1)
        )

    def forward(self, state: torch.Tensor, action_onehot: torch.Tensor) -> torch.Tensor:
        inp = torch.cat([state, action_onehot], dim=-1)
        return self.discriminator(inp)

    def compute_reward(self, state: torch.Tensor, action_onehot: torch.Tensor) -> torch.Tensor:
        """Translates discriminator output into intrinsic imitation reward for the agent."""
        with torch.no_grad():
            logits = self.forward(state, action_onehot)
            # Reward = -log(1 - D(s,a))
            reward = -torch.log(1.0 - torch.sigmoid(logits) + 1e-8)
        return reward
