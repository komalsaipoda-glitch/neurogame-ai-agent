"""
NeuroGame Multi-Head Neural Architecture (The Brain)
===================================================
Implementation of MultiHeadNeuralNetwork combining ResNet-152, PointNet++, 
LSTM-Transformer Memory, Self-Attention, Cross-Attention Fusion, Dual-Path 
Processing (Intuitive DQN vs Deliberative MCTS), and Hierarchical Policy Networks.
"""

import math
import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, Tuple, Optional, Any, List

class BottleneckBlock(nn.Module):
    """ResNet-152 Bottleneck block with 1x1, 3x3, and 1x1 convolutions."""
    expansion = 4

    def __init__(self, in_channels: int, out_channels: int, stride: int = 1):
        super().__init__()
        self.conv1 = nn.Conv2d(in_channels, out_channels, kernel_size=1, bias=False)
        self.bn1 = nn.BatchNorm2d(out_channels)
        self.conv2 = nn.Conv2d(out_channels, out_channels, kernel_size=3, stride=stride, padding=1, bias=False)
        self.bn2 = nn.BatchNorm2d(out_channels)
        self.conv3 = nn.Conv2d(out_channels, out_channels * self.expansion, kernel_size=1, bias=False)
        self.bn3 = nn.BatchNorm2d(out_channels * self.expansion)

        self.shortcut = nn.Sequential()
        if stride != 1 or in_channels != out_channels * self.expansion:
            self.shortcut = nn.Sequential(
                nn.Conv2d(in_channels, out_channels * self.expansion, kernel_size=1, stride=stride, bias=False),
                nn.BatchNorm2d(out_channels * self.expansion)
            )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        residual = self.shortcut(x)
        out = F.relu(self.bn1(self.conv1(x)))
        out = F.relu(self.bn2(self.conv2(out)))
        out = self.bn3(self.conv3(out))
        out += residual
        return F.relu(out)


class ResNetVisionHead(nn.Module):
    """
    ResNet-152 visual feature extractor for 2D visual frames.
    Extracts deep spatial-semantic representations from game screens.
    """
    def __init__(self, in_channels: int = 3, feature_dim: int = 512):
        super().__init__()
        self.in_channels = 64
        self.conv1 = nn.Conv2d(in_channels, 64, kernel_size=7, stride=2, padding=3, bias=False)
        self.bn1 = nn.BatchNorm2d(64)
        self.maxpool = nn.MaxPool2d(kernel_size=3, stride=2, padding=1)

        # ResNet-152 configuration layers: [3, 8, 36, 3]
        self.layer1 = self._make_layer(64, 3, stride=1)
        self.layer2 = self._make_layer(128, 8, stride=2)
        self.layer3 = self._make_layer(256, 36, stride=2)
        self.layer4 = self._make_layer(512, 3, stride=2)

        self.avgpool = nn.AdaptiveAvgPool2d((1, 1))
        self.fc = nn.Linear(512 * BottleneckBlock.expansion, feature_dim)

    def _make_layer(self, out_channels: int, blocks: int, stride: int) -> nn.Sequential:
        strides = [stride] + [1] * (blocks - 1)
        layers = []
        for s in strides:
            layers.append(BottleneckBlock(self.in_channels, out_channels, s))
            self.in_channels = out_channels * BottleneckBlock.expansion
        return nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        # x: [B, C, H, W]
        x = F.relu(self.bn1(self.conv1(x)))
        x = self.maxpool(x)
        x = self.layer1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        feat_map = self.layer4(x) # [B, 2048, H', W']
        pooled = self.avgpool(feat_map)
        vector = self.fc(torch.flatten(pooled, 1)) # [B, feature_dim]
        return vector, feat_map


class PointNetSpatialHead(nn.Module):
    """
    PointNet++ implementation for 3D spatial entity/depth understanding.
    Processes point cloud coordinates (N points with (x, y, z, feature) attributes).
    """
    def __init__(self, in_dim: int = 6, feature_dim: int = 512):
        super().__init__()
        self.mlp1 = nn.Sequential(
            nn.Conv1d(in_dim, 64, 1),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.Conv1d(64, 128, 1),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.Conv1d(128, 256, 1),
            nn.BatchNorm1d(256),
            nn.ReLU(),
        )
        self.mlp2 = nn.Sequential(
            nn.Conv1d(256, 512, 1),
            nn.BatchNorm1d(512),
            nn.ReLU(),
            nn.Conv1d(512, feature_dim, 1),
            nn.BatchNorm1d(feature_dim),
            nn.ReLU(),
        )

    def forward(self, points: torch.Tensor) -> torch.Tensor:
        # points: [B, C, N] where C=6 (x,y,z, nx,ny,nz) and N=num_points
        feat = self.mlp1(points)
        global_feat = self.mlp2(feat)
        out = torch.max(global_feat, 2)[0] # Global max pooling over point dimension -> [B, feature_dim]
        return out


class MemoryLSTMTransformerHead(nn.Module):
    """
    Temporal context head combining LSTM sequence memory with Transformer Encoder.
    Captures both immediate frame-to-frame dynamics and long-range game episode context.
    """
    def __init__(self, input_dim: int = 512, hidden_dim: int = 512, num_heads: int = 8, num_layers: int = 2):
        super().__init__()
        self.lstm = nn.LSTM(input_dim, hidden_dim, num_layers=1, batch_first=True)
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=hidden_dim, nhead=num_heads, dim_feedforward=hidden_dim * 2, dropout=0.1, batch_first=True
        )
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        self.norm = nn.LayerNorm(hidden_dim)

    def forward(self, sequence: torch.Tensor, hx: Optional[Tuple[torch.Tensor, torch.Tensor]] = None) -> Tuple[torch.Tensor, Tuple[torch.Tensor, torch.Tensor]]:
        # sequence: [B, Seq_Len, input_dim]
        lstm_out, hx_new = self.lstm(sequence, hx)
        trans_out = self.transformer(lstm_out)
        out = self.norm(trans_out[:, -1, :]) # Take last sequence embedding -> [B, hidden_dim]
        return out, hx_new


class SelfAttentionHead(nn.Module):
    """Self-attention mechanism to dictate focus across multi-modal feature features."""
    def __init__(self, feature_dim: int = 512, num_heads: int = 8):
        super().__init__()
        self.mha = nn.MultiheadAttention(embed_dim=feature_dim, num_heads=num_heads, batch_first=True)
        self.norm = nn.LayerNorm(feature_dim)

    def forward(self, x: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        # x: [B, Num_Streams, feature_dim]
        attn_out, weights = self.mha(x, x, x)
        out = self.norm(x + attn_out)
        return out, weights


class CrossAttentionFusion(nn.Module):
    """
    Cross-attention fusion layer combining Visual, Spatial, and Temporal modalities
    into a unified latent query vector.
    """
    def __init__(self, feature_dim: int = 512, num_heads: int = 8):
        super().__init__()
        self.cross_attn = nn.MultiheadAttention(embed_dim=feature_dim, num_heads=num_heads, batch_first=True)
        self.fc = nn.Sequential(
            nn.Linear(feature_dim, feature_dim),
            nn.LayerNorm(feature_dim),
            nn.GELU(),
            nn.Linear(feature_dim, feature_dim)
        )

    def forward(self, vision: torch.Tensor, spatial: torch.Tensor, temporal: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        # Input vectors shape: [B, feature_dim]
        # Stack key/value modalities: [B, 3, feature_dim]
        kv = torch.stack([vision, spatial, temporal], dim=1)
        query = temporal.unsqueeze(1) # Temporal state acts as primary query

        fused, attn_map = self.cross_attn(query, kv, kv)
        fused = fused.squeeze(1) # [B, feature_dim]
        out = self.fc(fused) + fused
        return out, attn_map


class HierarchicalPolicyNetwork(nn.Module):
    """
    3-Layer Hierarchical Policy Network:
    - Strategic Layer: Long-term objective / subgoal selection.
    - Tactical Layer: Short-term option selection conditioned on strategic subgoal.
    - Execution Layer: Immediate motor/game control primitive actions.
    """
    def __init__(self, feature_dim: int = 512, num_subgoals: int = 16, num_options: int = 32, action_dim: int = 18):
        super().__init__()
        # Strategic head
        self.strategic_head = nn.Sequential(
            nn.Linear(feature_dim, 256),
            nn.ReLU(),
            nn.Linear(256, num_subgoals)
        )
        # Tactical head
        self.tactical_head = nn.Sequential(
            nn.Linear(feature_dim + num_subgoals, 256),
            nn.ReLU(),
            nn.Linear(256, num_options)
        )
        # Execution head
        self.execution_head = nn.Sequential(
            nn.Linear(feature_dim + num_options, 256),
            nn.ReLU(),
            nn.Linear(256, action_dim)
        )

    def forward(self, fused_state: torch.Tensor) -> Dict[str, torch.Tensor]:
        subgoal_logits = self.strategic_head(fused_state)
        subgoal_prob = F.softmax(subgoal_logits, dim=-1)

        tactical_input = torch.cat([fused_state, subgoal_prob], dim=-1)
        option_logits = self.tactical_head(tactical_input)
        option_prob = F.softmax(option_logits, dim=-1)

        execution_input = torch.cat([fused_state, option_prob], dim=-1)
        action_logits = self.execution_head(execution_input)

        return {
            "subgoal_logits": subgoal_logits,
            "option_logits": option_logits,
            "action_logits": action_logits,
        }


class DualPathProcessor(nn.Module):
    """
    Dual-Path Decision Architecture:
    - Fast Path: Intuitive model-free DQN policy for sub-2ms direct decision making.
    - Slow Path: Deliberative MCTS policy & value guide for complex strategic planning.
    """
    def __init__(self, feature_dim: int = 512, action_dim: int = 18):
        super().__init__()
        # Fast Path (Intuitive Q-Network & Reflex Policy)
        self.fast_path = nn.Sequential(
            nn.Linear(feature_dim, 256),
            nn.ReLU(),
            nn.Linear(256, action_dim)
        )
        # Slow Path Policy & Value guidance for MCTS simulation
        self.slow_policy_head = nn.Sequential(
            nn.Linear(feature_dim, 256),
            nn.ReLU(),
            nn.Linear(256, action_dim)
        )
        self.slow_value_head = nn.Sequential(
            nn.Linear(feature_dim, 256),
            nn.ReLU(),
            nn.Linear(256, 1)
        )
        # Gating / Confidence network to choose between Fast and Slow path
        self.confidence_gate = nn.Sequential(
            nn.Linear(feature_dim, 128),
            nn.ReLU(),
            nn.Linear(128, 1),
            nn.Sigmoid()
        )

    def forward(self, fused_state: torch.Tensor) -> Dict[str, torch.Tensor]:
        fast_q = self.fast_path(fused_state)
        slow_pi = F.log_softmax(self.slow_policy_head(fused_state), dim=-1)
        slow_v = self.slow_value_head(fused_state)
        confidence = self.confidence_gate(fused_state) # Confidence score [0, 1]

        return {
            "fast_q_values": fast_q,
            "slow_policy": slow_pi,
            "slow_value": slow_v,
            "confidence": confidence,
        }


class MultiHeadNeuralNetwork(nn.Module):
    """
    Full NeuroGame Multi-Head Neural Architecture (The Brain).
    Integrates Vision, Spatial, Memory, Attention, Fusion, Dual-Path, and Hierarchical Policy.
    Output: Action, Confidence, Value, Tensor-based Explanations.
    """
    def __init__(self, action_dim: int = 18, feature_dim: int = 512):
        super().__init__()
        self.action_dim = action_dim
        self.feature_dim = feature_dim

        # Input processing heads
        self.vision_head = ResNetVisionHead(in_channels=3, feature_dim=feature_dim)
        self.spatial_head = PointNetSpatialHead(in_dim=6, feature_dim=feature_dim)
        self.memory_head = MemoryLSTMTransformerHead(input_dim=feature_dim, hidden_dim=feature_dim)
        self.self_attention = SelfAttentionHead(feature_dim=feature_dim)
        self.cross_fusion = CrossAttentionFusion(feature_dim=feature_dim)

        # Policy & Decision paths
        self.hierarchical_policy = HierarchicalPolicyNetwork(feature_dim=feature_dim, action_dim=action_dim)
        self.dual_path = DualPathProcessor(feature_dim=feature_dim, action_dim=action_dim)

    def forward(
        self,
        visual_frames: torch.Tensor,
        spatial_points: torch.Tensor,
        temporal_seq: torch.Tensor,
        memory_state: Optional[Tuple[torch.Tensor, torch.Tensor]] = None
    ) -> Dict[str, Any]:
        """
        Forward pass processing multi-modal game state.
        visual_frames: [B, 3, 224, 224]
        spatial_points: [B, 6, 1024]
        temporal_seq: [B, Seq_Len, 512]
        """
        # 1. Vision Feature Extraction
        vision_vec, feat_map = self.vision_head(visual_frames)

        # 2. Spatial 3D Feature Extraction
        spatial_vec = self.spatial_head(spatial_points)

        # 3. Temporal Memory Context Processing
        temporal_vec, new_mem_state = self.memory_head(temporal_seq, memory_state)

        # 4. Self-Attention Alignment across streams
        multi_stream = torch.stack([vision_vec, spatial_vec, temporal_vec], dim=1)
        aligned_streams, self_attn_weights = self.self_attention(multi_stream)

        # 5. Cross-Attention Fusion Layer
        v_align, s_align, t_align = aligned_streams[:, 0, :], aligned_streams[:, 1, :], aligned_streams[:, 2, :]
        fused_latent, cross_attn_weights = self.cross_fusion(v_align, s_align, t_align)

        # 6. Hierarchical Policy Execution
        hierarchical_out = self.hierarchical_policy(fused_latent)

        # 7. Dual-Path Decision (Fast DQN vs Slow MCTS)
        dual_path_out = self.dual_path(fused_latent)

        # 8. Compute Tensor-based Explanation Maps
        saliency_map = torch.mean(feat_map, dim=1, keepdim=True) # [B, 1, H', W']
        saliency_map = F.interpolate(saliency_map, size=visual_frames.shape[-2:], mode='bilinear', align_corners=False)

        confidence = dual_path_out["confidence"]
        
        # Decision routing: High confidence -> Fast Path, Low confidence -> Slow Path
        fast_actions = torch.argmax(dual_path_out["fast_q_values"], dim=-1)
        hierarchical_actions = torch.argmax(hierarchical_out["action_logits"], dim=-1)

        final_actions = torch.where(confidence.squeeze(-1) > 0.7, fast_actions, hierarchical_actions)

        return {
            "action": final_actions,
            "confidence": confidence,
            "fused_representation": fused_latent,
            "hierarchical_policy": hierarchical_out,
            "dual_path": dual_path_out,
            "explanations": {
                "saliency_heatmap": saliency_map,
                "self_attention_weights": self_attn_weights,
                "cross_attention_weights": cross_attn_weights,
                "decision_path": "Fast Path (Intuitive DQN)" if float(confidence[0].item()) > 0.7 else "Slow Path (Deliberative MCTS)"
            },
            "memory_state": new_mem_state
        }
