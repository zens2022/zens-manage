# Zens Manage - Personal Cloud Asset Management System (Serverless & E2EE Edition)

A privacy-first, serverless personal asset tracking system built with **Angular 21**, **Angular Material**, and **Apache ECharts**. It authenticates via **Google Identity Services (OAuth 2.0)** and uses your personal **Google Drive** as the cloud storage backend.

All asset records—both locally in `localStorage` and in Google Drive—are protected with **End-to-End Encryption (AES-GCM 256-bit)**. Only your authenticated Google account can derive the key and decrypt your data.

🌐 **Live Application**: [https://zens2022.github.io/zens-manage/](https://zens2022.github.io/zens-manage/)

---

## 📋 Table of Contents
- [🧭 Core Philosophy & How to Use](#-core-philosophy--how-to-use)
- [🌟 Key Features](#-key-features)
- [🛠️ Architecture & Tech Stack](#️-architecture--tech-stack)
- [🔐 End-to-End Encryption & Security](#-end-to-end-encryption--security)
- [🚀 Quick Start](#-quick-start)
- [⚙️ Google Cloud Console Configuration](#️-google-cloud-console-configuration)
- [🚢 Deployment](#-deployment)
- [📁 Project Structure](#-project-structure)
- [📄 License](#-license)

---

## 🧭 Core Philosophy & How to Use

Zens Manage is intentionally designed **not** as a daily expense tracker or a real-time stock portfolio monitor, but as a calm, sustainable **personal balance-sheet checkpoint system**. To get the most value out of it, follow these three core principles:

### 1. Track Investment Cost Basis, Not Market Value
* **How**: Under the **Investment** category, record your **total invested capital (cost basis)** rather than the fluctuating market value of your stocks, ETFs, or funds.
* **Why**: Short-term market swings are outside your control. Mixing unrealized paper gains and losses into your net worth chart adds noise, distorts your real savings rate, and can trigger emotional reactions. By recording cost basis instead, every upward slope reflects **controllable cash flow and disciplined capital accumulation**—your true financial progress.

### 2. Periodic Checkpoints Over Daily Expense Tracking
* **How**: Take a snapshot on a regular cadence (e.g., **once a month** on a fixed day such as the 10th) by opening **`Asset Detail`** and clicking **`New Asset Record`**. Previous item names and categories carry over automatically, so updating takes only a few minutes.
* **Why**: Logging every daily meal or receipt creates high friction and usually leads to burnout. Periodic snapshots keep the habit effortless for years while giving you the macro visibility that actually matters: long-term net worth progression, category allocation trends, and quarter-end growth.

### 3. Explain Variance with Period Notes
* **How**: Use **Period Notes & Highlights** (with optional signed amounts in `NT$`) to log **non-routine, meaningful events** that happened since the previous checkpoint—such as bonuses, travel, taxes, major purchases, or lump-sum transfers.
* **Why**: Months or quarters later, when you notice a sudden dip or jump on the chart (marked with a **solid dot**), the Period Notes and their automatic **Subtotal** immediately explain *why* the balance moved—without needing a granular ledger of everyday spending.

---

## 🌟 Key Features

* 📊 **Interactive ECharts Dashboard**:
  * **Asset Trend**: Plots your total net worth over time with period-over-period delta and percentage change in tooltips. Checkpoints with period notes are highlighted with **solid dots** (vs. hollow dots).
  * **Category Trend**: Tracks accumulation, deltas, and percentage share across **Cash**, **Investment**, **Other**, and **Uncategorized** with interactive legend filtering.
  * **Quarter-End Net Worth**: Summarizes each quarter's closing balance alongside a **QoQ %** trend line (calculated strictly from quarter-end balances) and intra-quarter high/low range.
  * Clicking any data point or quarter bar automatically opens **`Asset Detail`** and scrolls to, expands, and highlights the corresponding checkpoint.
* 🗂️ **Extensible Floating Sidebar (`Asset Detail`)**:
  * Keeps the main dashboard focused on charts while tucking detailed history into a resizable left-side overlay drawer (width persisted in `localStorage`).
  * Pinned top controls bar (**`New Asset Record`**, sort direction, smart `Expand All` / `Collapse All`) and pinned bottom paginator, with only the timeline list scrolling cleanly along the right edge.
  * Adapts smoothly across narrow and wide sidebar widths via CSS `@container` queries.
* 📝 **Period Notes & Unified Create/Edit Dialog**:
  * Supports itemized period notes with optional signed amounts and automatic per-checkpoint subtotals.
  * Carries over prior item names/categories and shows a `Prev` comparison column with one-click fill.
* 🔒 **End-to-End Encryption & Local-First Sync**:
  * AES-GCM 256-bit encryption via Web Crypto API (`PBKDF2`, 100,000 iterations) for both `localStorage` and Google Drive (`zens_assets_v1.json`).
  * Enforced login with automatic memory/storage wipe on logout or token expiration.
  * Instant local reads/writes, 3.5s debounced cloud auto-sync, anti-wipe guard on empty local state, offline queueing, and decrypted JSON backup export/import.

---

## 🛠️ Architecture & Tech Stack

| Domain | Technology / Tool | Description |
| :--- | :--- | :--- |
| **Frontend** | Angular 21 (Signals, Standalone Components) | Modern reactive state and modular UI |
| **UI Library** | Angular Material (MDC) | Responsive Material Design components |
| **Charts** | Apache ECharts | Interactive trend, category, and quarterly charts |
| **Cryptography** | Web Crypto API (`crypto.subtle`) | Native AES-GCM 256-bit + PBKDF2 (SHA-256) |
| **Auth & Storage** | Google Identity Services + Drive API v3 | Passwordless OAuth 2.0 & least-privilege `drive.file` storage |
| **Deployment** | GitHub Actions / GitHub Pages / Docker (Nginx) | Automated CI/CD and lightweight static container |

---

## 🔐 End-to-End Encryption & Security

```
[Google OAuth Login]
       │
       ▼
User identity (sub + email) ──► PBKDF2 (100,000 iterations) ──► AES-GCM 256-bit Key
                                                                        │
       ┌────────────────────────────────────────────────────────────────┴────────────────────────────┐
       ▼                                                                                             ▼
LocalStorage (Encrypted JSON)                                                           Google Drive (Encrypted JSON)
{ "zensEncrypted": true, "version": 1, "iv": "<Base64>", "ciphertext": "<Base64>" }
```

* **Cross-Device Sync**: Signing in with the same Google account on any device derives the identical key to unlock your cloud data.
* **In-Memory Keys**: Derived keys live only in browser memory and are never transmitted or persisted in plaintext.

---

## 🚀 Quick Start

### Requirements
* **Node.js**: `v20.x` or `v22.x`+ (LTS)
* **npm**: `v10.x` or `v11.x`

### Local Development
```bash
git clone https://github.com/zens2022/zens-manage.git
cd zens-manage
npm install
npm start
```
Open `http://localhost:4200` in your browser.

### Production Build
```bash
npm run build -- --base-href /zens-manage/
```
Output is generated under `dist/zens-manage/browser/`.

---

## ⚙️ Google Cloud Console Configuration

To configure your own Google OAuth login and Google Drive sync:

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/) and enable the **Google Drive API**.
2. Configure the **OAuth Consent Screen** (External):
   * Add your domain to **Authorized Domains** (e.g. `zens2022.github.io`, without protocol or path).
   * Add scopes: `https://www.googleapis.com/auth/drive.file`, `.../userinfo.profile`, `.../userinfo.email`.
   * Add your Google email under **Test Users** *(Testing mode requires no Google verification)*.
3. Under **Credentials**, create an **OAuth 2.0 Client ID** (Web application) and add **Authorized JavaScript origins**:
   * Local: `http://localhost:4200` (and `http://localhost:3000` for Docker)
   * Production: `https://zens2022.github.io`
4. Paste the Client ID into `googleClientId` in `src/environments/environment.ts` and `src/environments/environment.prod.ts`.

---

## 🚢 Deployment

### GitHub Pages (Automated CI/CD)
Go to **Settings > Pages**, set **Source** to **`GitHub Actions`**, and push to `main`. The workflow ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) builds and publishes automatically.

### Local Docker Container
```bash
# Build and start (http://localhost:3000)
docker compose -f docker/docker-compose.yml up --build -d

# Stop
docker compose -f docker/docker-compose.yml down
```

---

## 📁 Project Structure

```
zens-manage/
├── .github/workflows/deploy.yml          # GitHub Pages CI/CD workflow
├── docker/                               # Multi-stage Dockerfile, nginx.conf, docker-compose.yml
└── src/app/
    ├── core/                             # Core services (auth, crypto, network, storage, sync)
    ├── features/assets/
    │   ├── components/
    │   │   ├── asset-chart/              # Asset Trend chart (ECharts)
    │   │   ├── asset-category-chart/     # Category Trend chart (ECharts)
    │   │   ├── asset-quarterly-chart/    # Quarter-End Net Worth & QoQ % chart (ECharts)
    │   │   ├── asset-timeline/           # Container-responsive timeline in Asset Detail
    │   │   ├── asset-dialog/             # Unified create/edit record & period notes dialog
    │   │   └── auth-lock/                # Unauthenticated lock screen
    │   └── asset-page.component.*        # Main chart dashboard & floating sidebar host
    ├── models/                           # Asset & period note models and helpers
    └── shared/components/
        ├── floating-sidebar/             # Reusable resizable floating sidebar & panel directive
        └── header/                       # Sticky navigation bar & sync status indicator
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
