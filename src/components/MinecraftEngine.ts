// Minecraft AI NPC Simulation Engine & Pathfinding Logic

export type BlockType =
  | 'GRASS'
  | 'DIRT'
  | 'STONE'
  | 'WOOD'
  | 'LEAVES'
  | 'WATER'
  | 'IRON_ORE'
  | 'DIAMOND_ORE'
  | 'CRAFTING_TABLE'
  | 'FURNACE'
  | 'CHEST'
  | 'BED'
  | 'AIR';

export interface VoxelCell {
  x: number;
  y: number;
  block: BlockType;
  durability: number; // Max hits to mine
}

export type EntityType = 'NPC' | 'CREEPER' | 'ZOMBIE' | 'COW';

export interface Entity {
  id: string;
  type: EntityType;
  name: string;
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  color: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  icon: string;
  count: number;
  category: 'resource' | 'tool' | 'food';
}

export interface GoalStep {
  id: string;
  task: string;
  status: 'pending' | 'in_progress' | 'completed';
  targetPos?: { x: number; y: number };
}

export interface NPCState {
  x: number;
  y: number;
  health: number; // 0..10
  hunger: number; // 0..10
  equippedItem: string;
  currentGoal: string;
  planTree: GoalStep[];
  thoughtMonologue: string;
  inventory: Record<string, number>;
  actionStatus: string;
}

export const BLOCK_METADATA: Record<BlockType, { name: string; color: string; icon: string; hardness: number; drops: string }> = {
  GRASS: { name: 'Grass Block', color: '#4ade80', icon: '🟩', hardness: 1, drops: 'DIRT' },
  DIRT: { name: 'Dirt Block', color: '#854d0e', icon: '🟫', hardness: 1, drops: 'DIRT' },
  STONE: { name: 'Cobblestone', color: '#64748b', icon: '🪨', hardness: 2, drops: 'Cobblestone' },
  WOOD: { name: 'Oak Wood Log', color: '#a16207', icon: '🪵', hardness: 2, drops: 'Wood Log' },
  LEAVES: { name: 'Oak Leaves', color: '#15803d', icon: '🍃', hardness: 1, drops: 'Apple' },
  WATER: { name: 'Water Source', color: '#0284c7', icon: '🌊', hardness: 999, drops: '' },
  IRON_ORE: { name: 'Iron Ore', color: '#94a3b8', icon: '⛏️', hardness: 3, drops: 'Iron Ore' },
  DIAMOND_ORE: { name: 'Diamond Ore', color: '#06b6d4', icon: '💎', hardness: 4, drops: 'Diamond' },
  CRAFTING_TABLE: { name: 'Crafting Table', color: '#d97706', icon: '🧱', hardness: 2, drops: 'Crafting Table' },
  FURNACE: { name: 'Furnace', color: '#475569', icon: '🔥', hardness: 2, drops: 'Furnace' },
  CHEST: { name: 'Wooden Chest', color: '#b45309', icon: '📦', hardness: 2, drops: 'Chest' },
  BED: { name: 'Red Bed', color: '#ef4444', icon: '🛏️', hardness: 1, drops: 'Bed' },
  AIR: { name: 'Air', color: 'transparent', icon: '', hardness: 0, drops: '' }
};

// Generate default 10x10 Minecraft terrain grid
export function generateDefaultWorld(size: number = 10): VoxelCell[][] {
  const grid: VoxelCell[][] = [];

  for (let r = 0; r < size; r++) {
    const row: VoxelCell[] = [];
    for (let c = 0; c < size; c++) {
      let block: BlockType = 'GRASS';

      // Place natural structures
      if ((r === 1 && c === 2) || (r === 2 && c === 2) || (r === 1 && c === 3)) {
        block = 'WOOD';
      } else if (r === 1 && c === 1) {
        block = 'LEAVES';
      } else if (r === 7 && (c === 1 || c === 2)) {
        block = 'WATER';
      } else if ((r === 8 && c === 8) || (r === 8 && c === 9) || (r === 9 && c === 8)) {
        block = 'STONE';
      } else if (r === 5 && c === 8) {
        block = 'IRON_ORE';
      } else if (r === 8 && c === 3) {
        block = 'DIAMOND_ORE';
      } else if (r === 3 && c === 3) {
        block = 'CRAFTING_TABLE';
      } else if (r === 4 && c === 3) {
        block = 'FURNACE';
      }

      row.push({
        x: c,
        y: r,
        block,
        durability: BLOCK_METADATA[block]?.hardness || 1
      });
    }
    grid.push(row);
  }

  return grid;
}

// Initial default entities
export function generateDefaultEntities(): Entity[] {
  return [
    { id: 'npc-1', type: 'NPC', name: 'Steve AI (Agent)', x: 4, y: 5, health: 10, maxHealth: 10, color: '#3b82f6' },
    { id: 'creeper-1', type: 'CREEPER', name: 'Creeper', x: 2, y: 8, health: 6, maxHealth: 6, color: '#22c55e' },
    { id: 'zombie-1', type: 'ZOMBIE', name: 'Zombie', x: 8, y: 2, health: 8, maxHealth: 8, color: '#15803d' },
    { id: 'cow-1', type: 'COW', name: 'Cow', x: 6, y: 2, health: 4, maxHealth: 4, color: '#78350f' }
  ];
}

// A* Pathfinding implementation for 2D Voxel Grid
export function findAStarPath(
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  grid: VoxelCell[][]
): { x: number; y: number }[] {
  const size = grid.length;
  if (targetX < 0 || targetX >= size || targetY < 0 || targetY >= size) return [];

  interface Node {
    x: number;
    y: number;
    g: number;
    h: number;
    f: number;
    parent: Node | null;
  }

  const openList: Node[] = [];
  const closedSet = new Set<string>();

  const startNode: Node = {
    x: startX,
    y: startY,
    g: 0,
    h: Math.abs(targetX - startX) + Math.abs(targetY - startY),
    f: 0,
    parent: null
  };
  startNode.f = startNode.g + startNode.h;
  openList.push(startNode);

  while (openList.length > 0) {
    // Get node with lowest F score
    openList.sort((a, b) => a.f - b.f);
    const current = openList.shift()!;
    const key = `${current.x},${current.y}`;

    if (current.x === targetX && current.y === targetY) {
      // Reconstruct path
      const path: { x: number; y: number }[] = [];
      let temp: Node | null = current;
      while (temp) {
        path.push({ x: temp.x, y: temp.y });
        temp = temp.parent;
      }
      return path.reverse();
    }

    closedSet.add(key);

    // Neighbors (Up, Down, Left, Right)
    const neighbors = [
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 }
    ];

    for (const n of neighbors) {
      if (n.x < 0 || n.x >= size || n.y < 0 || n.y >= size) continue;

      const nKey = `${n.x},${n.y}`;
      if (closedSet.has(nKey)) continue;

      const cell = grid[n.y][n.x];
      // Water is non-walkable unless necessary
      if (cell.block === 'WATER') continue;

      const gScore = current.g + 1;
      let existing = openList.find(node => node.x === n.x && node.y === n.y);

      if (!existing) {
        const hScore = Math.abs(targetX - n.x) + Math.abs(targetY - n.y);
        const newNode: Node = {
          x: n.x,
          y: n.y,
          g: gScore,
          h: hScore,
          f: gScore + hScore,
          parent: current
        };
        openList.push(newNode);
      } else if (gScore < existing.g) {
        existing.g = gScore;
        existing.f = existing.g + existing.h;
        existing.parent = current;
      }
    }
  }

  return [];
}

// Generate Autonomous LLM Goal Breakdown for Minecraft
export function generateGoalPlan(userPrompt: string): GoalStep[] {
  const clean = userPrompt.toLowerCase();

  if (clean.includes('diamond')) {
    return [
      { id: '1', task: 'Scan terrain for Wood Log & mine 2 Wood', status: 'pending' },
      { id: '2', task: 'Craft Wooden Pickaxe at Crafting Table', status: 'pending' },
      { id: '3', task: 'Mine 3 Cobblestone blocks', status: 'pending' },
      { id: '4', task: 'Craft Stone Pickaxe & Mine Iron Ore', status: 'pending' },
      { id: '5', task: 'Pathfind to Diamond Ore (x:3, y:8)', status: 'pending' },
      { id: '6', task: 'Harvest Diamond & store in Inventory', status: 'pending' }
    ];
  }

  if (clean.includes('creeper') || clean.includes('attack') || clean.includes('zombie')) {
    return [
      { id: '1', task: 'Scan 360° Perception Array for hostile mob', status: 'pending' },
      { id: '2', task: 'Equip Iron Sword from Inventory', status: 'pending' },
      { id: '3', task: 'Approach Creeper at safe tactical distance', status: 'pending' },
      { id: '4', task: 'Execute critical strike attack', status: 'pending' },
      { id: '5', task: 'Backstep to evade explosion radius', status: 'pending' }
    ];
  }

  if (clean.includes('food') || clean.includes('eat') || clean.includes('cow') || clean.includes('shelter')) {
    return [
      { id: '1', task: 'Locate Cow entity at (x:6, y:2)', status: 'pending' },
      { id: '2', task: 'Harvest raw beef food source', status: 'pending' },
      { id: '3', task: 'Navigate to Furnace at (x:3, y:4)', status: 'pending' },
      { id: '4', task: 'Cook porkchop and consume to restore Hunger', status: 'pending' }
    ];
  }

  // Default Exploration Goal
  return [
    { id: '1', task: 'Explore 10x10 Minecraft Voxel Grid', status: 'pending' },
    { id: '2', task: 'Collect Wood Logs from Oak Tree', status: 'pending' },
    { id: '3', task: 'Craft Workbench & Tools', status: 'pending' },
    { id: '4', task: 'Mine Iron & Diamond Ores', status: 'pending' }
  ];
}
