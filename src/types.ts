export interface StepResult {
  step: number;
  chosen_action: string;
  action_id: number;
  confidence: number;
  decision_path: string;
  latency_breakdown: {
    perception_ms: number;
    memory_analysis_ms: number;
    mcts_planning_ms: number;
    decision_routing_ms: number;
    total_latency_ms: number;
    meets_budget: boolean;
  };
  hierarchical_state: {
    strategic_subgoal: string;
    tactical_option: string;
    execution_primitive: string;
  };
  tensor_explanations: {
    vision_saliency_focus: string;
    spatial_pointcloud_clusters: number;
    temporal_context_window: string;
    cross_attention_entropy: number;
  };
  mcts_summary: Array<{
    action: number;
    visits: number;
    q_value: number;
    prior: number;
  }>;
}

export interface MemoryData {
  level_1_working: {
    capacity_window_sec: number;
    current_buffered_frames: number;
    recent_average_reward: number;
    fps_sampling: number;
  };
  level_2_episodic: {
    total_indexed_episodes: number;
    max_capacity: number;
    indexing_type: string;
    hnsw_m_neighbors: number;
    top_k_recall_ms: number;
  };
  level_3_semantic: {
    nodes: Array<{ id: string; type: string; group: number }>;
    edges: Array<{ source: string; target: string; relation: string }>;
  };
  level_4_procedural: Array<{
    id: string;
    name: string;
    trigger: string;
    action: string;
    latency: string;
  }>;
}

export interface ArchitectureHead {
  name: string;
  backbone: string;
  input: string;
  output: string;
}

export interface CodeFile {
  path: string;
  content: string;
}
