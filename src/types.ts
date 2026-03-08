export type Category =
  | 'llm_api'
  | 'proxy'
  | 'bot_token'
  | 'cloud'
  | 'developer'
  | 'custom';

export interface ApiKey {
  id: string;
  name: string;
  provider: string;
  category: Category;
  api_key_enc: string;
  base_url?: string;
  models?: string[];
  tags?: string[];
  notes?: string;
  usage_target?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_copied_at?: string;
}

export interface CategoryInfo {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
  is_default: boolean;
}

export const CATEGORIES: Record<Category, { name: string; icon: string }> = {
  llm_api: { name: 'LLM API Key', icon: '🤖' },
  proxy: { name: '中转站 / Proxy', icon: '🔀' },
  bot_token: { name: 'Bot Token', icon: '🤖' },
  cloud: { name: 'Cloud Service', icon: '☁️' },
  developer: { name: 'Developer Token', icon: '🔧' },
  custom: { name: 'Custom', icon: '📦' },
};

export const CATEGORY_OPTIONS: { value: Category; label: string; icon: string }[] = [
  { value: 'llm_api', label: 'LLM API Key', icon: '🤖' },
  { value: 'proxy', label: '中转站 / Proxy', icon: '🔀' },
  { value: 'bot_token', label: 'Bot Token', icon: '🤖' },
  { value: 'cloud', label: 'Cloud Service', icon: '☁️' },
  { value: 'developer', label: 'Developer Token', icon: '🔧' },
  { value: 'custom', label: 'Custom', icon: '📦' },
];

export const DEFAULT_PROVIDERS = [
  'OpenAI',
  'Anthropic',
  'Google',
  'DeepSeek',
  'Azure OpenAI',
  '自建中转站',
  'Custom',
];

export type SearchFilters = {
  query?: string;
  category?: Category | 'all';
  provider?: string;
  tags?: string[];
  is_active?: boolean;
};

export type SortOption = 'name' | 'created_at' | 'last_copied_at' | 'sort_order';
export type SortDirection = 'asc' | 'desc';

export interface ApiKeyFormData {
  name: string;
  provider: string;
  category: Category;
  api_key: string;
  base_url?: string;
  models?: string[];
  tags?: string[];
  notes?: string;
  usage_target?: string;
}

export interface ExportData {
  version: string;
  exported_at: string;
  encrypted: boolean;
  keys: ApiKey[];
}
