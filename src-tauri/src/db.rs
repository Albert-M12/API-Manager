use crate::crypto;
use crate::models::{ApiKey, ApiKeyInput, ApiKeyUpdate, Category, KeyStats, VaultSettings};
use tauri::{AppHandle, Manager};
use tauri_plugin_sql::SqlitePool;
use thiserror::Error;

const DB_PATH: &str = "sqlite:.api-key-manager/vault.db";

#[derive(Error, Debug)]
pub enum DbError {
  #[error("Database error: {0}")]
  Sql(String),
  #[error("Crypto error: {0}")]
  Crypto(#[from] crypto::CryptoError),
  #[error("Serialization error: {0}")]
  Serialization(String),
  #[error("Not found")]
  NotFound,
}

pub type Result<T> = std::result::Result<T, DbError>;

pub async fn init_db(handle: &AppHandle) -> Result<()> {
  let pool = handle
    .state::<SqlitePool>()
    .inner()
    .clone();

  // Create tables
  pool.execute(
    r#"
    CREATE TABLE IF NOT EXISTS keys (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'custom',
      api_key_enc TEXT NOT NULL,
      base_url TEXT,
      models TEXT,
      tags TEXT,
      notes TEXT,
      usage_target TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      last_copied_at TEXT
    )
    "#,
  )
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  pool.execute(
    r#"
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT,
      sort_order INTEGER DEFAULT 0,
      is_default INTEGER DEFAULT 0
    )
    "#,
  )
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  pool.execute(
    r#"
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
    "#,
  )
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  // Insert default categories
  pool.execute(
    r#"
    INSERT OR IGNORE INTO categories (id, name, icon, sort_order, is_default)
    VALUES
      ('llm_api', 'LLM API Key', '🤖', 1, 1),
      ('proxy', '中转站 / Proxy', '🔀', 2, 1),
      ('bot_token', 'Bot Token', '🤖', 3, 1),
      ('cloud', 'Cloud Service', '☁️', 4, 1),
      ('developer', 'Developer Token', '🔧', 5, 1),
      ('custom', 'Custom', '📦', 6, 1)
    "#,
  )
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  // Create indexes for better performance
  pool.execute(
    "CREATE INDEX IF NOT EXISTS idx_keys_category ON keys(category)"
  )
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  pool.execute(
    "CREATE INDEX IF NOT EXISTS idx_keys_is_active ON keys(is_active)"
  )
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  Ok(())
}

pub async fn get_pool(handle: &AppHandle) -> SqlitePool {
  handle.state::<SqlitePool>().inner().clone()
}

// Vault setup functions
pub async fn is_vault_setup(handle: &AppHandle) -> Result<bool> {
  let pool = get_pool(handle).await;

  let result: Vec<String> = pool
    .select("SELECT value FROM settings WHERE key = 'master_password_hash'")
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;

  Ok(!result.is_empty())
}

pub async fn setup_master_password(
  handle: &AppHandle,
  password_hash: &str,
  password_salt: &str,
) -> Result<()> {
  let pool = get_pool(handle).await;

  pool.execute(&format!(
    "INSERT OR REPLACE INTO settings (key, value) VALUES ('master_password_hash', '{}')",
    password_hash
  ))
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  pool.execute(&format!(
    "INSERT OR REPLACE INTO settings (key, value) VALUES ('master_password_salt', '{}')",
    password_salt
  ))
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  pool.execute(&format!(
    "INSERT OR REPLACE INTO settings (key, value) VALUES ('created_at', '{}')",
    chrono::Utc::now().to_rfc3339()
  ))
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  Ok(())
}

pub async fn verify_master_password(handle: &AppHandle, password: &str) -> Result<bool> {
  let pool = get_pool(handle).await;

  let hash_result: Vec<String> = pool
    .select("SELECT value FROM settings WHERE key = 'master_password_hash'")
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;

  if hash_result.is_empty() {
    return Ok(false);
  }

  let stored_hash = &hash_result[0];
  crypto::verify_master_password(password, stored_hash)
}

// API Key functions
pub async fn get_keys(handle: &AppHandle) -> Result<Vec<ApiKey>> {
  let pool = get_pool(handle).await;

  let result: Vec<ApiKey> = pool
    .select("SELECT * FROM keys ORDER BY sort_order ASC, name ASC")
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;

  Ok(result)
}

pub async fn get_key_by_id(handle: &AppHandle, id: &str) -> Result<ApiKey> {
  let pool = get_pool(handle).await;

  let mut result: Vec<ApiKey> = pool
    .select(&format!(
      "SELECT * FROM keys WHERE id = '{}' LIMIT 1",
      sql_escape(id)
    ))
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;

  result
    .pop()
    .ok_or_else(|| DbError::NotFound)
}

pub async fn create_key(handle: &AppHandle, input: ApiKeyInput) -> Result<ApiKey> {
  let pool = get_pool(handle).await;

  // Encrypt the API key
  let encrypted = crypto::encrypt_text(&input.api_key)?;
  let encrypted_json = serde_json::to_string(&encrypted)
    .map_err(|e| DbError::Serialization(e.to_string()))?;

  let models_json = input
    .models
    .map(|m| serde_json::to_string(&m))
    .transpose()
    .map_err(|e| DbError::Serialization(e.to_string()))?;

  let tags_json = input
    .tags
    .map(|t| serde_json::to_string(&t))
    .transpose()
    .map_err(|e| DbError::Serialization(e.to_string()))?;

  let id = format!("{:016x}", rand::random::<u64>());

  pool.execute(&format!(
    r#"
    INSERT INTO keys (id, name, provider, category, api_key_enc, base_url, models, tags, notes, usage_target, sort_order, is_active)
    VALUES ('{}', '{}', '{}', '{}', '{}', {}, {}, {}, {}, {}, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM keys), 1)
    "#,
    sql_escape(&id),
    sql_escape(&input.name),
    sql_escape(&input.provider),
    sql_escape(&input.category),
    sql_escape(&encrypted_json),
    input
      .base_url
      .as_ref()
      .map(|u| format!("'{}'", sql_escape(u)))
      .unwrap_or_else(|| "NULL".to_string()),
    models_json
      .as_ref()
      .map(|j| format!("'{}'", sql_escape(j)))
      .unwrap_or_else(|| "NULL".to_string()),
    tags_json
      .as_ref()
      .map(|j| format!("'{}'", sql_escape(j)))
      .unwrap_or_else(|| "NULL".to_string()),
    input
      .notes
      .as_ref()
      .map(|n| format!("'{}'", sql_escape(n)))
      .unwrap_or_else(|| "NULL".to_string()),
    input
      .usage_target
      .as_ref()
      .map(|u| format!("'{}'", sql_escape(u)))
      .unwrap_or_else(|| "NULL".to_string()),
  ))
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  get_key_by_id(handle, &id).await
}

pub async fn update_key(handle: &AppHandle, update: ApiKeyUpdate) -> Result<ApiKey> {
  let pool = get_pool(handle).await;

  let mut updates = vec![];
  let current = get_key_by_id(handle, &update.id).await?;

  if let Some(name) = update.name {
    updates.push(format!("name = '{}'", sql_escape(&name)));
  }

  if let Some(provider) = update.provider {
    updates.push(format!("provider = '{}'", sql_escape(&provider)));
  }

  if let Some(category) = update.category {
    updates.push(format!("category = '{}'", sql_escape(&category)));
  }

  if let Some(api_key) = update.api_key {
    let encrypted = crypto::encrypt_text(&api_key)?;
    let encrypted_json = serde_json::to_string(&encrypted)
      .map_err(|e| DbError::Serialization(e.to_string()))?;
    updates.push(format!("api_key_enc = '{}'", sql_escape(&encrypted_json)));
  }

  if let Some(base_url) = update.base_url {
    updates.push(match base_url {
      Some(u) => format!("base_url = '{}'", sql_escape(&u)),
      None => "base_url = NULL".to_string(),
    });
  }

  if let Some(models) = update.models {
    updates.push(match models {
      Some(m) => {
        let json = serde_json::to_string(&m)
          .map_err(|e| DbError::Serialization(e.to_string()))?;
        format!("models = '{}'", sql_escape(&json))
      }
      None => "models = NULL".to_string(),
    });
  }

  if let Some(tags) = update.tags {
    updates.push(match tags {
      Some(t) => {
        let json = serde_json::to_string(&t)
          .map_err(|e| DbError::Serialization(e.to_string()))?;
        format!("tags = '{}'", sql_escape(&json))
      }
      None => "tags = NULL".to_string(),
    });
  }

  if let Some(notes) = update.notes {
    updates.push(match notes {
      Some(n) => format!("notes = '{}'", sql_escape(&n)),
      None => "notes = NULL".to_string(),
    });
  }

  if let Some(usage_target) = update.usage_target {
    updates.push(match usage_target {
      Some(u) => format!("usage_target = '{}'", sql_escape(&u)),
      None => "usage_target = NULL".to_string(),
    });
  }

  if let Some(is_active) = update.is_active {
    updates.push(format!("is_active = {}", if is_active { 1 } else { 0 }));
  }

  updates.push("updated_at = datetime('now')".to_string());

  pool.execute(&format!(
    "UPDATE keys SET {} WHERE id = '{}'",
    updates.join(", "),
    sql_escape(&update.id)
  ))
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  get_key_by_id(handle, &update.id).await
}

pub async fn delete_key(handle: &AppHandle, id: &str) -> Result<()> {
  let pool = get_pool(handle).await;

  pool.execute(&format!("DELETE FROM keys WHERE id = '{}'", sql_escape(id)))
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;

  Ok(())
}

pub async fn update_last_copied(handle: &AppHandle, id: &str) -> Result<()> {
  let pool = get_pool(handle).await;

  pool.execute(&format!(
    "UPDATE keys SET last_copied_at = datetime('now') WHERE id = '{}'",
    sql_escape(id)
  ))
  .await
  .map_err(|e| DbError::Sql(e.to_string()))?;

  Ok(())
}

// Category functions
pub async fn get_categories(handle: &AppHandle) -> Result<Vec<Category>> {
  let pool = get_pool(handle).await;

  let result: Vec<Category> = pool
    .select("SELECT * FROM categories ORDER BY sort_order ASC")
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;

  Ok(result)
}

// Statistics
pub async fn get_stats(handle: &AppHandle) -> Result<KeyStats> {
  let pool = get_pool(handle).await;

  let total: Vec<String> = pool
    .select("SELECT COUNT(*) FROM keys")
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;
  let total_keys: i64 = total[0].parse().unwrap_or(0);

  let active: Vec<String> = pool
    .select("SELECT COUNT(*) FROM keys WHERE is_active = 1")
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;
  let active_keys: i64 = active[0].parse().unwrap_or(0);

  let by_category: Vec<(String, String)> = pool
    .select("SELECT category, COUNT(*) FROM keys GROUP BY category")
    .await
    .map_err(|e| DbError::Sql(e.to_string()))?;
  let keys_by_category = by_category
    .into_iter()
    .map(|(cat, count)| {
      let count: i64 = count.parse().unwrap_or(0);
      (cat, count)
    })
    .collect();

  let most_used: Vec<(String, i64)> = vec![]; // Placeholder, implement copy counting later

  Ok(KeyStats {
    total_keys,
    active_keys,
    keys_by_category,
    most_used_keys: most_used,
  })
}

// Helper function to escape SQL strings
fn sql_escape(s: &str) -> String {
  s.replace('\'', "''")
}
