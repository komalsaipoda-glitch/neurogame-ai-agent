"""
Hierarchical Reinforcement Learning (HRL)
=========================================
Implements Option Discovery, Subgoal Generation, and Temporal Abstraction.
"""

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, Tuple, List, Optional

class SubgoalGenerator(nn.Module):
    """Generates high-level latent subgoals given macro game context."""
    def __init__(self, state_dim: int = 512, subgoal_dim: int = 64):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(state_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Linear(128, subgoal_dim)
        )

    def forward(self, state: torch.Tensor) -> torch.Tensor:
        # Returns normalized latent subgoal vector
        raw_subgoal = self.net(state)
        return F.normalize(raw_subgoal, p=2, dim=-1)


class OptionPolicy(nn.Module):
    """
    Executes a specific Option (skill) conditioned on current state and active subgoal,
    and predicts option termination probability beta(s).
    """
    def __init__(self, state_dim: int = 512, subgoal_dim: int = 64, action_dim: int = 18):
        super().__init__()
        self.policy = nn.Sequential(
            nn.Linear(state_dim + subgoal_dim, 256),
            nn.ReLU(),
            nn.Linear(256, action_dim)
        )
        self.termination_head = nn.Sequential(
            nn.Linear(state_dim + subgoal_dim, 128),
            nn.ReLU(),
            nn.Linear(128, 1),
            nn.Sigmoid()
        )

    def forward(self, state: torch.Tensor, subgoal: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        inp = torch.cat([state, subgoal], dim=-1)
        action_logits = self.policy(inp)
        termination_prob = self.termination_head(inp)
        return action_logits, termination_prob


class HierarchicalRLAgent:
    """Manager for Option Discovery & Subgoal-based Hierarchical Execution."""
    def __init__(self, state_dim: int = 512, subgoal_dim: int = 64, action_dim: int = 18):
        self.subgoal_dim = subgoal_dim
        self.subgoal_gen = SubgoalGenerator(state_dim, subgoal_dim)
        self.option_policy = OptionPolicy(state_dim, subgoal_dim, action_dim)

        self.current_subgoal: Optional[torch.Tensor] = None
        self.option_step_count = 0
        self.max_option_steps = 10

    def step(self, state: torch.Tensor) -> Tuple[int, torch.Tensor, float, bool]:
        """
        Executes one hierarchical step:
        If option terminated or max steps reached, sample new subgoal.
        Select low-level primitive action and return termination probability.
        """
        if self.current_subgoal is None or self.option_step_count >= self.max_option_steps:
            with torch.no_grad():
                self.current_subgoal = self.subgoal_gen(state)
            self.option_step_count = 0

        with torch.no_grad():
            action_logits, term_prob = self.option_policy(state, self.current_subgoal)
            action = int(action_logits.argmax(dim=-1).item())
            term_val = float(term_prob.squeeze().item())

        self.option_step_count += 1
        terminated = term_val > 0.5 or self.option_step_count >= self.max_option_steps

        if terminated:
            self.current_subgoal = None

        return action, self.current_subgoal, term_val, terminated
