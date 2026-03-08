use crate::crypto;
use crate::db;
use crate::models::{ApiKeyInput, ApiKeyUpdate, EncryptedData};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};

#[derive(Debug, Serialize, Deserialize)]
pub struct ErrorResponse {
  pub error: String,
}

#[tauri::command]
pub async fn setup_master_password(
  app: AppHandle,
  password: String,
) -> Result<(), String> {
  let hash = crypto::hash_master_password(&password)
    .map_err(|e| e.to_string())?;

  db::setup_master_password(&app, &hash.hash, &hash.salt)
    .await
    .map_err(|e| e.to_string())?;

  Ok(())
}

#[tauri::command]
pub async fn is_vault_setup(app: AppHandle) -> Result<bool, String> {
  db::is_vault_setup(&app)
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn unlock_vault(
  app: AppHandle,
  password: String,
) -> Result<bool, String> {
  let is_valid = db::verify_master_password(&app, &password)
    .await
    .map_err(|e| e.to_string())?;

  if is_valid {
    // Derive encryption key from password
    let salt_bytes = hex::decode(crypto::hash_master_password(&password)
      .map_err(|e| e.to_string())?
      .salt)
      .map_err(|e| format!("Failed to decode salt: {}", e))?;
    let salt_array: [u8; 16] = salt_bytes.try_into()
      .map_err(|_| "Invalid salt length".to_string())?;
    let key = crypto::derive_key_from_password(&password, &salt_array);
    crypto::set_encryption_key(key);
  }

  Ok(is_valid)
}

#[tauri::command]
pub fn lock_vault() -> Result<(), String> {
  crypto::clear_encryption_key();
  Ok(())
}

#[tauri::command]
pub async fn get_keys(app: AppHandle) -> Result<Vec<serde_json::Value>, String> {
  let keys = db::get_keys(&app)
    .await
    .map_err(|e| e.to_string())?;

  Ok(keys.into_iter().map(|k| serde_json::to_value(k).unwrap()).collect())
}

#[tauri::command]
pub async fn get_key_by_id(
  app: AppHandle,
  id: String,
) -> Result<serde_json::Value, String> {
  let key = db::get_key_by_id(&app, &id)
    .await
    .map_err(|e| e.to_string())?;

  Ok(serde_json::to_value(key).unwrap())
}

#[tauri::command]
pub async fn create_key(
  app: AppHandle,
  input: ApiKeyInput,
) -> Result<serde_json::Value, String> {
  let key = db::create_key(&app, input)
    .await
    .map_err(|e| e.to_string())?;

  Ok(serde_json::to_value(key).unwrap())
}

#[tauri::command]
pub async fn update_key(
  app: AppHandle,
  update: ApiKeyUpdate,
) -> Result<serde_json::Value, String> {
  let key = db::update_key(&app, update)
    .await
    .map_err(|e| e.to_string())?;

  Ok(serde_json::to_value(key).unwrap())
}

#[tauri::command]
pub async fn delete_key(
  app: AppHandle,
  id: String,
) -> Result<(), String> {
  db::delete_key(&app, &id)
    .await
    .map_err(|e| e.to_string())?;

  Ok(())
}

#[tauri::command]
pub async fn copy_key(
  app: AppHandle,
  id: String,
) -> Result<String, String> {
  // Get the key
  let key_data = db::get_key_by_id(&app, &id)
    .await
    .map_err(|e| e.to_string())?;

  // Decrypt the API key
  let encrypted: EncryptedData = serde_json::from_str(&key_data.api_key_enc)
    .map_err(|e| format!("Failed to parse encrypted data: {}", e))?;
  let decrypted = crypto::decrypt_text(&encrypted)
    .map_err(|e| e.to_string())?;

  // Update last copied timestamp
  db::update_last_copied(&app, &id)
    .await
    .map_err(|e| e.to_string())?;

  Ok(decrypted)
}

#[tauri::command]
pub async fn get_categories(app: AppHandle) -> Result<Vec<serde_json::Value>, String> {
  let categories = db::get_categories(&app)
    .await
    .map_err(|e| e.to_string())?;

  Ok(categories.into_iter().map(|c| serde_json::to_value(c).unwrap()).collect())
}

#[tauri::command]
pub async fn export_keys(app: AppHandle, encrypted: bool) -> Result<String, String> {
  let keys = db::get_keys(&app)
    .await
    .map_err(|e| e.to_string())?;

  let export_data = if encrypted {
    // Export with encrypted keys
    keys
  } else {
    // Export with decrypted keys (for backup without master password)
    keys
      .into_iter()
      .map(|mut k| {
        if let Ok(encrypted) = serde_json::from_str::<EncryptedData>(&k.api_key_enc) {
          if let Ok(decrypted) = crypto::decrypt_text(&encrypted) {
            k.api_key_enc = decrypted;
          }
        }
        k
      })
      .collect()
  };

  let json = serde_json::to_string_pretty(&export_data)
    .map_err(|e| e.to_string())?;

  Ok(json)
}

#[tauri::command]
pub async fn import_keys(
  app: AppHandle,
  json_data: String,
  encrypted: bool,
) -> Result<usize, String> {
  let keys: Vec<ApiKeyInput> = serde_json::from_str(&json_data)
    .map_err(|e| format!("Failed to parse import data: {}", e))?;

  let mut count = 0;
  for key in keys {
    db::create_key(&app, key)
      .await
      .map_err(|e| format!("Failed to import key: {}", e))?;
    count += 1;
  }

  Ok(count)
}

#[tauri::command]
pub async fn get_stats(app: AppHandle) -> Result<serde_json::Value, String> {
  let stats = db::get_stats(&app)
    .await
    .map_err(|e| e.to_string())?;

  Ok(serde_json::to_value(stats).unwrap())
}

#[tauri::command]
pub fn encrypt_text(text: String) -> Result<EncryptedData, String> {
  crypto::encrypt_text(&text)
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn decrypt_text(encrypted: EncryptedData) -> Result<String, String> {
  crypto::decrypt_text(&encrypted)
    .map_err(|e| e.to_string())
}
