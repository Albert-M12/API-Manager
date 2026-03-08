use aes_gcm::{
  aead::{Aead, AeadCore, KeyInit},
  Aes256Gcm, Nonce,
};
use argon2::{
  password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
  Argon2, Params,
};
use rand::Rng;
use serde::{Deserialize, Serialize};
use thiserror::Error;

const DB_PATH: &str = "sqlite:.api-key-manager/vault.db";

#[derive(Error, Debug)]
pub enum CryptoError {
  #[error("Encryption error: {0}")]
  Encryption(String),
  #[error("Decryption error: {0}")]
  Decryption(String),
  #[error("Password hash error: {0}")]
  PasswordHash(String),
  #[error("Invalid password")]
  InvalidPassword,
  #[error("Vault not setup")]
  VaultNotSetup,
  #[error("IO error: {0}")]
  Io(#[from] std::io::Error),
}

pub type Result<T> = std::result::Result<T, CryptoError>;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EncryptedData {
  pub ciphertext: String,
  pub nonce: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MasterPasswordHash {
  pub hash: String,
  pub salt: String,
}

// Global encryption key (in-memory only, never stored)
thread_local! {
  static ENCRYPTION_KEY: std::cell::RefCell<Option<[u8; 32]>> = std::cell::RefCell::new(None);
}

pub fn set_encryption_key(key: [u8; 32]) {
  ENCRYPTION_KEY.with(|k| *k.borrow_mut() = Some(key));
}

pub fn clear_encryption_key() {
  ENCRYPTION_KEY.with(|k| *k.borrow_mut() = None);
}

pub fn get_encryption_key() -> Result<[u8; 32]> {
  ENCRYPTION_KEY
    .with(|k| k.borrow().as_ref().copied())
    .ok_or(CryptoError::InvalidPassword)
}

/// Derive a 256-bit key from a password using Argon2id
pub fn derive_key_from_password(password: &str, salt: &[u8; 16]) -> [u8; 32] {
  let params = Params::new(65536, 2, 3, None).expect("Invalid Argon2 params");
  let argon2 = Argon2::new(params, argon2::Algorithm::Argon2id, argon2::Version::V0x13);

  let mut key = [0u8; 32];
  argon2
    .hash_password_into(password.as_bytes(), salt, &mut key)
    .expect("Failed to hash password");

  key
}

/// Hash a master password for verification (store only the hash)
pub fn hash_master_password(password: &str) -> Result<MasterPasswordHash> {
  let salt = SaltString::generate(&mut OsRng);
  let argon2 = Argon2::default();

  let password_hash = argon2
    .hash_password(password.as_bytes(), &salt)
    .map_err(|e| CryptoError::PasswordHash(e.to_string()))?;

  Ok(MasterPasswordHash {
    hash: password_hash.to_string(),
    salt: salt.to_string(),
  })
}

/// Verify a password against a stored hash
pub fn verify_master_password(password: &str, stored_hash: &str) -> Result<bool> {
  let parsed_hash = PasswordHash::new(stored_hash)
    .map_err(|e| CryptoError::PasswordHash(e.to_string()))?;

  let argon2 = Argon2::default();

  match argon2.verify_password(password.as_bytes(), &parsed_hash) {
    Ok(()) => Ok(true),
    Err(_) => Ok(false),
  }
}

/// Encrypt text using AES-256-GCM
pub fn encrypt_text(plaintext: &str) -> Result<EncryptedData> {
  let key = get_encryption_key()?;

  let cipher = Aes256Gcm::new(&key.into());
  let nonce = Aes256Gcm::generate_nonce(&mut OsRng);

  let ciphertext = cipher
    .encrypt(&nonce, plaintext.as_bytes())
    .map_err(|e| CryptoError::Encryption(e.to_string()))?;

  Ok(EncryptedData {
    ciphertext: hex::encode(ciphertext),
    nonce: hex::encode(nonce),
  })
}

/// Decrypt text using AES-256-GCM
pub fn decrypt_text(encrypted: &EncryptedData) -> Result<String> {
  let key = get_encryption_key()?;
  let cipher = Aes256Gcm::new(&key.into());

  let ciphertext = hex::decode(&encrypted.ciphertext)
    .map_err(|e| CryptoError::Decryption(e.to_string()))?;
  let nonce_bytes = hex::decode(&encrypted.nonce)
    .map_err(|e| CryptoError::Decryption(e.to_string()))?;

  let nonce = Nonce::from_slice(&nonce_bytes);

  let plaintext = cipher
    .decrypt(nonce, ciphertext.as_ref())
    .map_err(|e| CryptoError::Decryption(e.to_string()))?;

  String::from_utf8(plaintext)
    .map_err(|e| CryptoError::Decryption(e.to_string()))
}

/// Generate a random API key (for testing)
pub fn generate_random_key() -> String {
  let mut rng = rand::thread_rng();
  let mut key = String::from("sk-");
  let chars: Vec<char> = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    .chars()
    .collect();

  for _ in 0..48 {
    key.push(chars[rng.gen_range(0..chars.len())]);
  }

  key
}

/// Mask an API key for display
pub fn mask_api_key(key: &str, visible_chars: usize) -> String {
  if key.len() <= visible_chars * 2 {
    return key.chars().map(|_| '*').collect();
  }

  let prefix: String = key.chars().take(visible_chars).collect();
  let suffix: String = key.chars().rev().take(visible_chars).collect::<String>().chars().rev().collect();
  let masked_len = key.len() - visible_chars * 2;

  format!("{}{}{}", prefix, "*".repeat(masked_len.min(16)), suffix)
}
