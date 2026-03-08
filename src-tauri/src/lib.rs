// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod crypto;
mod db;
mod models;
mod commands;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_sql::Builder::default().build())
    .plugin(tauri_plugin_shell::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      // Initialize database
      let handle = app.handle().clone();
      tauri::async_runtime::spawn(async move {
        if let Err(e) = db::init_db(&handle).await {
          eprintln!("Failed to initialize database: {}", e);
        }
      });

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      commands::setup_master_password,
      commands::unlock_vault,
      commands::lock_vault,
      commands::is_vault_setup,
      commands::get_keys,
      commands::get_key_by_id,
      commands::create_key,
      commands::update_key,
      commands::delete_key,
      commands::copy_key,
      commands::get_categories,
      commands::export_keys,
      commands::import_keys,
      commands::get_stats,
      commands::encrypt_text,
      commands::decrypt_text,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
