import matter from 'gray-matter';
import fs from 'fs-extra';

export interface DefiSpec {
  // frontmatter
  spec: string;
  project: {
    name: string;
    symbol: string;
    version: string;
    category: string[];
    status: string;
  };
  chains: {
    primary: string;
    supported: string[];
  };
  tokens: {
    deposit: { symbol: string; decimals: number }[];
    rewards: { symbol: string; decimals: number }[];
  };
  receipt_token: { symbol: string };
  standards: { vault: string };
  compiler: {
    language: string;
    framework: string[];
    generate: string[];
  };
  // parsed sections
  modules: Record<string, { enabled: boolean }>;
  vault?: Record<string, unknown>;
  strategy?: Record<string, unknown>;
  rewards?: Record<string, unknown>;
  lottery?: Record<string, unknown>;
  automation?: Record<string, unknown>;
  security?: Record<string, unknown>;
  // raw markdown
  rawContent: string;
}

/**
 * Parse a defi.md file into a structured spec object.
 * Handles multiple YAML frontmatter blocks separated by ---
 */
export async function parseDefiMd(filePath: string): Promise<DefiSpec> {
  const raw = await fs.readFile(filePath, 'utf-8');

  // Split on triple-dash separators to get multiple YAML blocks
  const sections = raw.split(/^---$/m).map(s => s.trim()).filter(Boolean);

  // First block is the main frontmatter
  const mainMatter = matter(`---\n${sections[0]}\n---`);
  const spec = mainMatter.data as Partial<DefiSpec>;

  // Parse remaining YAML blocks (modules, vault, strategy, etc.)
  for (let i = 1; i < sections.length; i++) {
    const block = sections[i];
    // Find section key by first line comment or key
    const keyMatch = block.match(/^#\s*(\w+)/m) || block.match(/^(\w+):/m);
    if (!keyMatch) continue;

    const key = keyMatch[1].toLowerCase();
    const parsed = matter(`---\n${block.replace(/^#[^\n]+\n/, '')}\n---`);

    if (key === 'modules' && parsed.data.modules) {
      spec.modules = parsed.data.modules;
    } else if (key === 'vault' && parsed.data.vault) {
      spec.vault = parsed.data.vault;
    } else if (key === 'strategy' && parsed.data.strategy) {
      spec.strategy = parsed.data.strategy;
    } else if (key === 'rewards' && parsed.data.rewards) {
      spec.rewards = parsed.data.rewards;
    } else if (key === 'lottery' && parsed.data.lottery) {
      spec.lottery = parsed.data.lottery;
    } else if (key === 'automation' && parsed.data.automation) {
      spec.automation = parsed.data.automation;
    } else if (key === 'security' && parsed.data.security) {
      spec.security = parsed.data.security;
    }
  }

  spec.rawContent = raw;
  return spec as DefiSpec;
}

/**
 * Returns a keccak256-like hash of the spec content for registry fingerprinting.
 * Uses a simple SHA-256 via Web Crypto.
 */
export async function hashSpec(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
