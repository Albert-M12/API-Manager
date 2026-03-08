# API Key Manager

A secure, local-first API key management tool built with Tauri, React, and TypeScript.

## Features

- **Secure Storage**: AES-256-GCM encryption for all API keys
- **Master Password Protection**: Argon2 password hashing
- **Local-First**: All data stored locally in SQLite database
- **Categories**: Organize keys by category (LLM, Proxy, Bot, Cloud, Developer, Custom)
- **Search & Filter**: Quickly find keys by name, provider, tags, or usage target
- **Clipboard Integration**: One-click copy with auto-clear functionality
- **Import/Export**: Backup and restore keys in JSON format
- **Dark/Light Theme**: Toggle between themes
- **Auto-Lock**: Automatically lock after inactivity

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS
- **Backend**: Tauri 2, Rust
- **Database**: SQLite (via tauri-plugin-sql)
- **State Management**: Zustand
- **Icons**: Lucide React

## Prerequisites

- Node.js 18+ and npm
- Rust toolchain
- Tauri CLI
- System dependencies (macOS):
  ```bash
  brew install openssl sqlite3
  ```

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Setup Tauri CLI (if not already installed):
   ```bash
   npm install -g @tauri-apps/cli
   ```

## Development

Run the development server:
```bash
npm run tauri:dev
```

## Building

Build the application:
```bash
npm run tauri:build
```

The built application will be in the `src-tauri/target/release/bundle/` directory.

## Usage

1. **First Launch**: Create a master password to secure your vault
2. **Add Keys**: Click the "+" button to add new API keys
3. **Copy Keys**: Click the copy button on any key card to copy to clipboard
4. **Search**: Use the search bar to filter keys
5. **Categories**: Navigate using the sidebar to filter by category
6. **Settings**: Configure auto-lock time and clipboard clear duration

## Security

- All API keys are encrypted with AES-256-GCM
- Master password is never stored, only a hashed version is kept
- Keys are masked by default, with optional reveal (10 seconds)
- Clipboard is automatically cleared after 30 seconds (configurable)

## Data Location

Database and settings are stored in:
- macOS: `~/.api-key-manager/`
- Windows: `%APPDATA%\.api-key-manager\`
- Linux: `~/.local/share/.api-key-manager/`

## License

MIT
