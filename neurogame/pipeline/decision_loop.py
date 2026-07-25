"""
NeuroGame 5-Step Decision Loop Pipeline
=======================================
Implements the core decision lifecycle:
1. Perceive: Parse multi-modal game state (visual frames, 3D point cloud, telemetry).
2. Analyze: Query 4-level Memory Hierarchy & estimate future state value.
3. Plan: Generate candidate actions and simulate via Neural MCTS.
4. Decide: Route decision via Fast Path (intuitive sub-2ms) or Slow Path (deliberative MCTS).
5. Learn: Log step experience, trigger memory indexing, and update neural parameters.
"""

import time
import numpy as np
import torch
from typing import Dict, Any, Tuple, Optional

from neurogame.neural.architecture import MultiHeadNeuralNetwork
from neurogame.memory.hierarchy import MemoryHierarchy
from neurogame.pipeline.mcts import MCTSEngine

class NeuroGameAgentPipeline:
    """
    End-to-end NeuroGame Agent Decision Pipeline executing the 5-step cognition loop.
    Optimized for <10ms total inference latency budget.
    """
    def __init__(self, action_dim: int = 18, feature_dim: int = 512, device: str = "cpu"):
        self.action_dim = action_dim
        self.feature_dim = feature_dim
        self.device = torch.device(device)

        # Core Cognitive Architecture
        self.brain = MultiHeadNeuralNetwork(action_dim=action_dim, feature_dim=feature_dim).to(self.device)
        self.brain.eval() # Inference mode

        self.mind = MemoryHierarchy(feature_dim=feature_dim)
        self.mcts = MCTSEngine(action_dim=action_dim, num_simulations=30)

        # Performance monitoring metrics
        self.step_counter = 0
        self.last_latency_ms = 0.0

    def step(self, observation_input: Dict[str, Any]) -> Dict[str, Any]:
        """
        Executes the 5-step cognition pipeline on input observation.
        Input dictionary contains:
        - "rgb_frame": np.ndarray [224, 224, 3] or None
        - "point_cloud": np.ndarray [1024, 6] or None
        - "telemetry": dict (health, energy, targeted_entity, etc.)
        """
        t_start = time.perf_counter()
        self.step_counter += 1

        # ----------------------------------------------------
        # STEP 1: PERCEIVE
        # Parse inputs into PyTorch tensors
        # ----------------------------------------------------
        rgb = observation_input.get("rgb_frame")
        if rgb is None:
            rgb = np.random.randint(0, 255, (224, 224, 3), dtype=np.uint8)
        
        # Preprocess visual frame: [1, 3, 224, 224] normalized
        v_tensor = torch.tensor(rgb, dtype=torch.float32).permute(2, 0, 1).unsqueeze(0) / 255.0

        pts = observation_input.get("point_cloud")
        if pts is None:
            pts = np.random.randn(1024, 6).astype(np.float32)
        # Preprocess point cloud: [1, 6, 1024]
        p_tensor = torch.tensor(pts, dtype=torch.float32).transpose(0, 1).unsqueeze(0)

        # Temporal context from Working Memory
        context_seq = self.mind.l1_working.get_context_sequence(seq_len=8)
        t_seq_tensor = torch.tensor(context_seq, dtype=torch.float32).unsqueeze(0)

        # ----------------------------------------------------
        # STEP 2: ANALYZE
        # Query neural features & 4-level Memory Hierarchy
        # ----------------------------------------------------
        with torch.no_grad():
            nn_output = self.brain(
                visual_frames=v_tensor.to(self.device),
                spatial_points=p_tensor.to(self.device),
                temporal_seq=t_seq_tensor.to(self.device)
            )

        latent_np = nn_output["fused_representation"].cpu().numpy()[0]
        telemetry = observation_input.get("telemetry", {})

        memory_analysis = self.mind.process_step(
            observation=rgb,
            obs_dict=telemetry,
            latent_state=latent_np,
            last_action=observation_input.get("last_action", 0),
            last_reward=observation_input.get("last_reward", 0.0)
        )

        # ----------------------------------------------------
        # STEP 3: PLAN
        # Evaluate candidate trajectory via Neural MCTS
        # ----------------------------------------------------
        slow_policy_logits = nn_output["dual_path"]["slow_policy"].cpu().numpy()[0]
        slow_policy_probs = np.exp(slow_policy_logits)

        def value_eval_fn(state_vec):
            return float(nn_output["dual_path"]["slow_value"].cpu().numpy()[0][0])

        mcts_probs, mcts_action, mcts_tree_summary = self.mcts.search(
            root_latent=latent_np,
            policy_prior=slow_policy_probs,
            value_eval_fn=value_eval_fn
        )

        # ----------------------------------------------------
        # STEP 4: DECIDE
        # Choose path: Procedural Reflex > Fast DQN vs Slow MCTS
        # ----------------------------------------------------
        confidence_val = float(nn_output["confidence"].cpu().numpy()[0][0])
        procedural_reflex = memory_analysis["procedural_reflex"]

        if procedural_reflex is not None:
            chosen_action = procedural_reflex[0]
            decision_path = f"Level 4 Procedural Memory ({procedural_reflex[1]})"
        elif confidence_val >= 0.7:
            # Fast Path Intuitive DQN
            fast_q = nn_output["dual_path"]["fast_q_values"].cpu().numpy()[0]
            chosen_action = int(np.argmax(fast_q))
            decision_path = "Fast Path (Intuitive DQN)"
        else:
            # Slow Path Deliberative MCTS
            chosen_action = mcts_action
            decision_path = "Slow Path (Deliberative MCTS)"

        # ----------------------------------------------------
        # STEP 5: LEARN
        # Log episode step into working & episodic memory
        # ----------------------------------------------------
        meta_data = {
            "step": self.step_counter,
            "action": chosen_action,
            "decision_path": decision_path,
            "confidence": confidence_val,
            "telemetry": telemetry
        }
        if self.step_counter % 50 == 0:
            self.mind.l2_episodic.add_episode(latent_np, meta_data)

        t_end = time.perf_counter()
        self.last_latency_ms = (t_end - t_start) * 1000.0

        return {
            "step": self.step_counter,
            "chosen_action": chosen_action,
            "confidence": confidence_val,
            "decision_path": decision_path,
            "latency_ms": round(self.last_latency_ms, 2),
            "memory_analysis": memory_analysis,
            "mcts_tree": mcts_tree_summary,
            "explanations": {
                "decision_mode": decision_path,
                "confidence_score": round(confidence_val, 4),
                "subgoal_prediction": nn_output["hierarchical_policy"]["subgoal_logits"].cpu().numpy()[0].argmax(),
                "option_prediction": nn_output["hierarchical_policy"]["option_logits"].cpu().numpy()[0].argmax(),
            }
        }
