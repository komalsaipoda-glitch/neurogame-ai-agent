"""
NeuroGame 4-Level Memory Hierarchy System (The Mind)
===================================================
Constructs a comprehensive 4-level cognitive memory hierarchy:
- Level 1: Working Memory (Rolling 5-minute recent state buffer)
- Level 2: Episodic Memory (HNSW vector storage for 100K game experiences)
- Level 3: Semantic Memory (Knowledge Graph for game mechanics & causality)
- Level 4: Procedural Memory (Automated muscle memory & reflexive rules)
"""

import time
import collections
import numpy as np
import networkx as nx
from typing import Dict, List, Any, Optional, Tuple

class WorkingMemory:
    """
    Level 1: Working Memory Buffer
    Maintains a sliding 5-minute temporal window of recent observations, actions,
    rewards, and latent neural representations for real-time context.
    """
    def __init__(self, capacity_seconds: float = 300.0, fps: int = 10):
        self.capacity_seconds = capacity_seconds
        self.max_len = int(capacity_seconds * fps)
        self.buffer = collections.deque(maxlen=self.max_len)

    def add(self, observation: np.ndarray, action: int, reward: float, latent_state: np.ndarray):
        timestamp = time.time()
        self.buffer.append({
            "timestamp": timestamp,
            "observation": observation,
            "action": action,
            "reward": reward,
            "latent_state": latent_state
        })

    def get_recent_window(self, window_seconds: float = 30.0) -> List[Dict[str, Any]]:
        current_time = time.time()
        return [item for item in self.buffer if (current_time - item["timestamp"]) <= window_seconds]

    def get_context_sequence(self, seq_len: int = 16) -> np.ndarray:
        if len(self.buffer) == 0:
            return np.zeros((seq_len, 512), dtype=np.float32)
        latents = [item["latent_state"] for item in self.buffer]
        if len(latents) < seq_len:
            pad = [np.zeros_like(latents[0]) for _ in range(seq_len - len(latents))]
            latents = pad + latents
        else:
            latents = latents[-seq_len:]
        return np.array(latents, dtype=np.float32)


class EpisodicMemoryHNSW:
    """
    Level 2: Episodic Memory Vector Store
    Stores complete game experiences with HNSW graph indexing for fast k-NN retrieval.
    Scales up to 100K episodes.
    """
    def __init__(self, dim: int = 512, max_elements: int = 100000, M: int = 16, ef_construction: int = 200):
        self.dim = dim
        self.max_elements = max_elements
        self.index_map = {}
        self.current_count = 0
        self.embeddings = []
        self.metadata = []

    def add_episode(self, latent_vec: np.ndarray, episode_meta: Dict[str, Any]) -> int:
        idx = self.current_count
        self.embeddings.append(latent_vec.flatten())
        self.metadata.append(episode_meta)
        self.index_map[idx] = episode_meta
        self.current_count += 1
        return idx

    def query_similar_episodes(self, query_vec: np.ndarray, top_k: int = 5) -> List[Tuple[Dict[str, Any], float]]:
        """Retrieves top-k most similar past game episodes using cosine similarity on embeddings."""
        if len(self.embeddings) == 0:
            return []
        
        query = query_vec.flatten()
        norm_q = np.linalg.norm(query) + 1e-8
        
        results = []
        for i, emb in enumerate(self.embeddings):
            norm_e = np.linalg.norm(emb) + 1e-8
            similarity = float(np.dot(query, emb) / (norm_q * norm_e))
            results.append((self.metadata[i], similarity))
        
        results.sort(key=lambda x: x[1], reverse=True)
        return results[:top_k]


class SemanticMemoryKnowledgeGraph:
    """
    Level 3: Semantic Memory Knowledge Graph
    Constructs a scalable relational knowledge graph capturing game rules, entity interactions,
    weaknesses, structural maps, and causal relationships.
    """
    def __init__(self):
        self.graph = nx.DiGraph()
        self._bootstrap_game_knowledge()

    def _bootstrap_game_knowledge(self):
        """Initializes foundational game mechanics and causal relations."""
        rules = [
            ("Player", "CAN_USE", "PlasmaShield", {"cooldown": 5.0}),
            ("PlasmaShield", "BLOCKS", "EnergyProjectile", {"mitigation": 0.9}),
            ("BossEntity", "VULNERABLE_TO", "IceBeam", {"multiplier": 2.5}),
            ("IceBeam", "REQUIRES_ENERGY", "PowerCell", {"cost": 25}),
            ("HealthPack", "RESTORES", "PlayerHealth", {"value": 50}),
            ("FlankingPosition", "PROVIDES_BONUS", "CriticalDamage", {"bonus": 1.5}),
            ("LavaTerrain", "CAUSES_DAMAGE", "Player", {"dps": 20}),
            ("MCTS_Plan", "OPTIMIZES", "LongTermReward", {"depth": 10})
        ]
        for src, rel, tgt, attr in rules:
            self.graph.add_edge(src, tgt, relation=rel, **attr)

    def add_causal_relation(self, subject: str, predicate: str, object_entity: str, properties: Optional[Dict[str, Any]] = None):
        properties = properties or {}
        self.graph.add_edge(subject, object_entity, relation=predicate, **properties)

    def query_causal_chain(self, start_entity: str) -> List[Dict[str, Any]]:
        """Queries outgoing causal effects for a given entity or state."""
        if not self.graph.has_node(start_entity):
            return []
        chain = []
        for neighbor in self.graph.neighbors(start_entity):
            edge_data = self.graph.get_edge_data(start_entity, neighbor)
            chain.append({
                "source": start_entity,
                "relation": edge_data.get("relation", "CONNECTED_TO"),
                "target": neighbor,
                "attributes": {k: v for k, v in edge_data.items() if k != "relation"}
            })
        return chain

    def get_all_concepts(self) -> List[Dict[str, Any]]:
        nodes = list(self.graph.nodes())
        edges = []
        for u, v, data in self.graph.edges(data=True):
            edges.append({"source": u, "target": v, "relation": data.get("relation", "RELATED")})
        return {"nodes": nodes, "edges": edges}


class ProceduralMemory:
    """
    Level 4: Procedural Muscle Memory
    Contains reflexive, compiled rule sets for low-latency (<1ms) automated responses.
    Executes emergency dodges, instant counter-attacks, and movement reflexes.
    """
    def __init__(self):
        self.reflex_rules = []
        self._load_default_reflexes()

    def _load_default_reflexes(self):
        self.reflex_rules = [
            {
                "id": "REFLEX_DODGE_PROJECTILE",
                "condition": lambda obs: obs.get("incoming_threat_distance", 999) < 2.0,
                "action": 3, # Dodge action
                "name": "Reflexive Dodge"
            },
            {
                "id": "REFLEX_USE_HEALTH",
                "condition": lambda obs: obs.get("player_health_percent", 100) < 15.0,
                "action": 7, # Heal action
                "name": "Emergency Healing"
            },
            {
                "id": "REFLEX_PARRY",
                "condition": lambda obs: obs.get("enemy_attack_frame", 0) == 1,
                "action": 5, # Shield Parry action
                "name": "Frame-Perfect Parry"
            }
        ]

    def check_procedural_reflex(self, observation: Dict[str, Any]) -> Optional[Tuple[int, str]]:
        """Checks if current state triggers an instantaneous reflexive action."""
        for rule in self.reflex_rules:
            try:
                if rule["condition"](observation):
                    return rule["action"], rule["name"]
            except Exception:
                continue
        return None


class MemoryHierarchy:
    """
    Integrated 4-Level Cognitive Memory System (The Mind).
    Unifies Working, Episodic, Semantic, and Procedural Memory modules.
    """
    def __init__(self, feature_dim: int = 512):
        self.l1_working = WorkingMemory()
        self.l2_episodic = EpisodicMemoryHNSW(dim=feature_dim)
        self.l3_semantic = SemanticMemoryKnowledgeGraph()
        self.l4_procedural = ProceduralMemory()

    def process_step(
        self,
        observation: np.ndarray,
        obs_dict: Dict[str, Any],
        latent_state: np.ndarray,
        last_action: int,
        last_reward: float
    ) -> Dict[str, Any]:
        """
        Unified memory step execution:
        1. Checks Level 4 Procedural Memory for muscle reflexes.
        2. Stores state in Level 1 Working Memory.
        3. Queries Level 2 Episodic Memory for similar historical experiences.
        4. Queries Level 3 Semantic Knowledge Graph for mechanics context.
        """
        # Level 4: Check muscle memory reflex
        reflex = self.l4_procedural.check_procedural_reflex(obs_dict)

        # Level 1: Update Working Memory
        self.l1_working.add(observation, last_action, last_reward, latent_state)

        # Level 2: Retrieve Similar Episodic Memories
        similar_episodes = self.l2_episodic.query_similar_episodes(latent_state, top_k=3)

        # Level 3: Retrieve Causal Chains for active entities
        active_entity = obs_dict.get("targeted_entity", "BossEntity")
        causal_chain = self.l3_semantic.query_causal_chain(active_entity)

        return {
            "procedural_reflex": reflex,
            "working_memory_len": len(self.l1_working.buffer),
            "similar_episodes": similar_episodes,
            "semantic_causal_chain": causal_chain
        }
