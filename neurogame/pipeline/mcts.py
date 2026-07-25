"""
Monte Carlo Tree Search (MCTS) Engine
======================================
Neural-guided MCTS simulation engine for deliberative planning (Slow Path).
"""

import math
import numpy as np
import torch
from typing import Dict, List, Optional, Tuple

class MCTSNode:
    """MCTS Node storing visit counts N(s,a), total action values Q(s,a), and prior policy P(s,a)."""
    def __init__(self, state_latent: np.ndarray, prior: float = 1.0):
        self.state_latent = state_latent
        self.prior = prior
        self.visit_count = 0
        self.total_value = 0.0
        self.children: Dict[int, MCTSNode] = {}
        self.is_expanded = False

    @property
    def value(self) -> float:
        if self.visit_count == 0:
            return 0.0
        return self.total_value / self.visit_count


class MCTSEngine:
    """Neural MCTS search guided by policy prior P(s,a) and value evaluator V(s)."""
    def __init__(self, action_dim: int = 18, c_puct: float = 1.41, num_simulations: int = 50):
        self.action_dim = action_dim
        self.c_puct = c_puct
        self.num_simulations = num_simulations

    def search(
        self,
        root_latent: np.ndarray,
        policy_prior: np.ndarray,
        value_eval_fn
    ) -> Tuple[np.ndarray, int, List[Dict[str, Any]]]:
        """
        Executes MCTS simulations from root state.
        Returns search visit distribution pi, recommended action, and tree visualization tree data.
        """
        root = MCTSNode(root_latent, prior=1.0)
        
        # Expand root
        for a in range(self.action_dim):
            prior_p = float(policy_prior[a])
            root.children[a] = MCTSNode(root_latent, prior=prior_p)
        root.is_expanded = True

        for sim in range(self.num_simulations):
            node = root
            search_path = [node]
            action_history = []

            # 1. Selection using PUCT formula
            while node.is_expanded and len(node.children) > 0:
                best_action = None
                best_puct = -1e9

                total_visits = sum(child.visit_count for child in node.children.values())
                sqrt_total = math.sqrt(max(1, total_visits))

                for action, child in node.children.items():
                    # PUCT = Q + c_puct * P * sqrt(N_parent) / (1 + N_child)
                    puct_score = child.value + self.c_puct * child.prior * sqrt_total / (1 + child.visit_count)
                    if puct_score > best_puct:
                        best_puct = puct_score
                        best_action = action

                action_history.append(best_action)
                node = node.children[best_action]
                search_path.append(node)

            # 2. Expansion & Neural Value Evaluation
            v_estimate = value_eval_fn(node.state_latent)

            # 3. Backpropagation
            for path_node in search_path:
                path_node.visit_count += 1
                path_node.total_value += v_estimate

        # Action probability distribution proportional to visit count
        visits = np.array([root.children[a].visit_count for a in range(self.action_dim)], dtype=np.float32)
        if visits.sum() > 0:
            action_probs = visits / visits.sum()
        else:
            action_probs = np.ones(self.action_dim, dtype=np.float32) / self.action_dim

        chosen_action = int(np.argmax(action_probs))

        # Build tree summary metadata for visualization
        tree_summary = []
        for a in range(min(5, self.action_dim)):
            child = root.children[a]
            tree_summary.append({
                "action": a,
                "visits": child.visit_count,
                "q_value": float(child.value),
                "prior": float(child.prior)
            })

        return action_probs, chosen_action, tree_summary
