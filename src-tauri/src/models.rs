use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ApiKey {
  pub id: String,
  pub name: String,
  pub provider: String,
  pub category: String,
  pub api_key_enc: String, // JSON string of EncryptedData
  pub base_url: Option<String>,
  pub models: Option<String>, // JSON array string
  pub tags: Option<String>, // JSON array string
  pub notes: Option<String>,
  pub usage_target: Option<String>,
  pub sort_order: i64,
  pub is_active: i64, // SQLite doesn't have boolean, use 0/1
  pub created_at: String,
  pub updated_at: String,
  pub last_copied_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ApiKeyInput {
  pub name: String,
  pub provider: String,
  pub category: String,
  pub api_key: String,
  pub base_url: Option<String>,
  pub models: Option<Vec<String>>,
  pub tags: Option<Vec<String>>,
  pub notes: Option<String>,
  pub usage_target: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ApiKeyUpdate {
  pub id: String,
  pub name: Option<String>,
  pub provider: Option<String>,
  pub category: Option<String>,
  pub api_key: Option<String>,
  pub base_url: Option<Option<String>>,
  pub models: Option<Option<Vec<String>>>,
  pub tags: Option<Option<Vec<String>>>,
  pub notes: Option<Option<String>>,
  pub usage_target: Option<Option<String>>,
  pub is_active: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
  pub id: String,
  pub name: String,
  pub icon: String,
  pub sort_order: i64,
  pub is_default: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultSettings {
  pub master_password_hash: Option<String>,
  pub master_password_salt: Option<String>,
  pub created_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyStats {
  pub total_keys: i64,
  pub active_keys: i64,
  pub keys_by_category: std::collections::HashMap<String, i64>,
  pub most_used_keys: Vec<(String, i64)>, // (name, copy_count)
}
