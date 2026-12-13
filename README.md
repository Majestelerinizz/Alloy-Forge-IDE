<div align="center">

<img src="assets/icon.png" width="92" alt="Alloy Forge IDE Logo" />

# ALLOY FORGE IDE

### Multi-AI Masaüstü IDE · Otonom Ajan Döngüsü · Synapse Model Studio · Web Agents Hub

**ChatGPT 6.3 Astra, Claude Fable 5.2 / Opus 5.5 / Sonnet 5.5, Gemini 4 Carbon / Neon, Grok 4.7, Perplexity, DeepSeek V4, Qwen 3.8, Kimi ve GLM** modellerini tek abonelikte veya kendi API anahtarınla birleştiren **yerel Electron Masaüstü IDE** ve **Web Portal** ekosistemi.

<br />

![Electron](https://img.shields.io/badge/Electron-35.1-161513?style=for-the-badge&logo=electron&logoColor=FF542E)
![React](https://img.shields.io/badge/React-19-161513?style=for-the-badge&logo=react&logoColor=F59E0B)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-161513?style=for-the-badge&logo=typescript&logoColor=10B981)
![Monaco Editor](https://img.shields.io/badge/Monaco_Editor-0.52-FF542E?style=for-the-badge)
![Native Engines](https://img.shields.io/badge/Yerleşik_Motorlar-16%2F16_Aktif-10B981?style=for-the-badge)
![AI Gateway](https://img.shields.io/badge/AI_Sağlayıcı-9_%2B_OpenRouter-F59E0B?style=for-the-badge)
![Repo Visibility](https://img.shields.io/badge/Repo-Private-E11D48?style=for-the-badge)

</div>

---

## Neden Alloy Forge IDE?

Alloy Forge IDE; **Cursor**'ın çoklu ajan ve worktree deneyimini, **Google Antigravity**'nin otonom doğrulama yaklaşımını ve **VS Code / OpenVSX** eklenti ekosistemini **tek bir yerel Electron + Monaco çalışma ortamında** birleştirir.

| Özellik | Alloy Forge IDE | Standart AI Editörler |
| --- | --- | --- |
| **9 AI Sağlayıcı + OpenRouter Tek Kasa** | OpenAI, Anthropic, Google, xAI, Perplexity, DeepSeek, Qwen, Kimi, GLM | Tek sağlayıcı veya kısıtlı model havuzu |
| **Masaüstü IDE (`.exe`) + Web `/agents` Hub** | İkisi birlikte tam senkron | Çoğunlukla tek yüzey |
| **Otonom Çok Adımlı Agent Döngüsü** | Diskten okuma, arama, düzenleme, terminalde build/test çalıştırıp hatayı kendi düzeltme | Manuel kopyala-yapıştır veya tek adım |
| **4-AI Pipeline & Yan Yana Arena Yarışı** | Mimari -> Kodlama -> Güvenlik -> Optimizasyon zinciri & canlı model yarışı | Yok |
| **Synapse Model Studio** | Özel system prompt, sıcaklık, araç yetkileriyle kendi ajan modelini tasarlama | Yok |
| **Git Worktrees + Shadow Checkpoints** | Her düzenleme öncesi otomatik anlık yedek & tek tık rollback | Kısıtlı geri alma |
| **16 Yerleşik Motor + Antigravity Sync** | Docker, Jupyter `.ipynb`, PDF, Rainbow CSV, Error Lens, TODO Tree, Prettier/ESLint, HTML Suite | Harici kurulum gerektirir |
| **Ticari Fiyatlandırma & Birim Ekonomi Lab** | `$0 / $20 / $100 / $200` (Aylık/Yıllık) + `$35/koltuk` Enterprise + canlı kâr marjı simülatörü | Sabit paketler |

---

## Sistem Mimarisi

```mermaid
flowchart LR
    U["Geliştirici / Ekip"] --> D["Alloy Desktop IDE (Electron + React 19 + Monaco + xterm.js)"]
    U --> W["Alloy Web Portal (/ · /agents · /pricing · /enterprise)"]

    D <-->|"IPC Preload Bridge"| E["Electron Main Services"]
    D -->|"SSE / REST"| G["Alloy Cloud Gateway (:3001 Express)"]
    W -->|"SSE / REST"| G

    subgraph E["Yerel İşletim Sistemi & Eklenti Motorları"]
        FS["fs & chokidar + Binary Base64"]
        GIT["Git CLI + Worktrees + Blame + Shadow Checkpoints"]
        LSP["LSP & Linter Bridge (tsc + eslint + pyrefly + ruff + dart + php)"]
        DOC["Docker & Containers CLI"]
        DEV["Python Kernel + Prettier CLI + Actions Scanner"]
        AG["Antigravity Sync & OpenVSX .vsix Runtime"]
    end

    subgraph G["AI Orkestrasyon & Proxy"]
        OR["OpenRouter Tek Anahtar Yönlendirici"]
        P9["9 Doğrudan AI Sağlayıcı + Sandbox Motoru"]
        AS["Otonom Agent Step (/api/ai/agent-step)"]
        PA["4-AI Pipeline & Arena Yarışı"]
        VSX["OpenVSX Proxy & .env API Kasası"]
    end
```

---

## Öne Çıkan Yetenekler

### 1. Tam Teçhizatlı Masaüstü Workbench
- **8 Menülü Üst Çubuk (`TitleBar`):** `File`, `Edit`, `Selection`, `View`, `Go`, `Run`, `Terminal`, `Help` menülerinin tamamı gerçek Electron/Monaco aksiyonlarına bağlıdır.
- **Alloy Forge Light & Dark Temaları + Harici `.vsix` Temalar:** Mor/mavi karmaşasından arındırılmış yüksek kontrastlı Obsidian (`#111110`) & Fildişi (`#FAFAF7`) Forge tasarımı; ayrıca kurulu `.vsix` renk temalarını anında editöre uygulama.
- **Zengin Editör Deneyimi:**
  - `Ctrl+K` **Inline AI Düzenleme** ve yan yana **AI Diff Review** (`Kabul Et & Diske Yaz` / `Reddet`)
  - `Ctrl+Shift+P` / `Ctrl+P` **Command Palette**, **Breadcrumbs**, **Split Editor**, **Word Wrap**, **Minimap** ve **Auto Save**
  - Sol Gezgin altında canlı **Outline** (sembollere atlama), **Timeline** (yerel kayıt geçmişi + Shadow Checkpoints) ve **TODO Tree** (`TODO` / `FIXME` tarayıcı)
  - Çapraz dosya **`F12` Go-to-Definition** ve **Hover** öngörüsü
- **Çift Modlu Gerçek Terminal & Problems Paneli:** `node-pty` (ConPTY) ve etkileşimli **ConShell** fallback; `Problems` sekmesinde **`Proje Analizi (LSP / TSC)`** ve her hata satırı için tek tık **"AI ile Düzelt"** butonu.

### 2. Otonom AI Agent Döngüsü, Pipeline, Arena & Synapse Studio
- **Otonom Agent (`Otonom: Açık`):** Ajan görev aldığında sırayla `list_files`, `read_file`, `search_code`, `edit_file`, `run_command` ve `finish` adımlarını otonom olarak yürütür. İlk dosya değişikliğinden önce otomatik **Shadow Checkpoint** alır.
- **4-AI Pipeline:** Birden fazla modeli (ör. `Claude Fable 5.2` mimar -> `GPT 6.3 Astra` kodlayıcı -> `DeepSeek V4` denetleyici -> `Gemini 4 Carbon` testçi) sıralı üretim hattında çalıştırır.
- **Model Arena:** Aynı prompt'u seçtiğin modellerde eşzamanlı yarıştırıp hız, token, kalite ve kod çıktısını yan yana kıyaslar.
- **Synapse Model Studio:** Sistem istemi, sıcaklık, maksimum token ve dosya/web yetkilerini tanımlayıp kendi özel AI model profilini oluştur.

### 3. 16 Yerleşik Çekirdek Motor + OpenVSX & Antigravity PC Senkronizasyonu

Alloy Forge IDE, harici eklentilere bağımlı kalmadan **16 yerleşik yerel motor** ile gelir ve `~/.antigravity-ide/extensions` altındaki aktif eklentileri tek tıkla tarayıp tema, snippet, dil ve yerel motorlara bağlar:

| Yerleşik Motor | Güç Verdiği Yetenek |
| --- | --- |
| `alloy.docker` | Sol **Docker & Containers** paneli (`docker ps -a`, `docker images`, Start/Stop/Restart/Logs, Image Build, Compose Up/Down) |
| `alloy.jupyter` | İnteraktif **`.ipynb` Notebook Editörü** (Python/Markdown hücreleri, Cell Tags, Slideshow ve yerel Python kernel çalıştırma) |
| `alloy.pdf-viewer` | IDE sekmesi içinde yerel **`.pdf` Belge Görüntüleyici** ve indirme |
| `alloy.rainbow-csv` | **`.csv` / `.tsv` Renkli Tablo Editörü** (filtreleme, sütun sıralama, satır ekleme, hücre içi düzenleme) |
| `alloy.html-suite` | Canlı **HTML Validator** (Monaco hata çizgileri), **`HTML ↔ MD` dönüştürücü**, Blade/HTML formatter ve `.env`/`.icss`/`.blade.php` renklendirmesi |
| `alloy.error-lens` | Kod satırının hemen sağında **satır içi hata ve uyarı vurguları** (`Error Lens`) |
| `alloy.todo-tree` | Explorer altında canlı **`TODO` / `FIXME` Ağaç Tarayıcısı** ve satıra atlama |
| `alloy.formatter` | Workspace'te varsa gerçek **Prettier CLI** (`--stdin-filepath`), yoksa yerleşik çok dilli biçimlendirici |
| `alloy.diagnostics` | **`tsc` + `ESLint` JSON**, `Pyrefly`, `Ruff`, `dart analyze`, `php -l`, `cargo check`, `go vet` taraması |
| `alloy.python-tools` | Workspace `.venv` ve sistem Python ortamlarını algılama, seçme ve aktif `.py` çalıştırma |
| `alloy.github-actions` | `.github/workflows/*.yml` dosyalarını tetikleyici ve job özetiyle tarama |
| `alloy.polyglot-runners` | PHP/Laravel, Dart/Flutter, Go, Rust, Ruby, Gradle, PowerShell ve C/C++ (`clangd`) proje çalıştırıcıları |
| `alloy.git-blame` | Breadcrumbs üzerinde aktif dosya için son Git commit yazarı ve zamanı |
| `alloy.rest-client` | IDE içi `GET / POST / PUT / DELETE` HTTP endpoint test istemcisi |
| `alloy.markdown-preview` | `.md` dosyaları için yan yana canlı Markdown önizleme |
| `alloy.snippets-pack` | React, TypeScript, Python, Go, Flutter, Laravel/Blade ve GitHub Actions kod şablonları |

### 4. API Anahtar Kasası & Ticari Fiyatlandırma Laboratuvarı
- **`API Key Kasası` (`GatewayModal`):** Tek bir `OPENROUTER_API_KEY` veya her sağlayıcı için doğrudan anahtarları doğrudan IDE içinden `.env` dosyasına güvenli şekilde kaydet (`POST /api/studio/save-env` yalnızca localhost loopback üzerinden ve beyaz listeli anahtarlarla çalışır).
- **Maliyet & Kâr Marjı Simülatörü:** Aylık ajan istek sayısı, ekonomik model yönlendirme oranı ve prompt caching isabet oranına göre `$20 Pro / $100 Super / $200 Ultra` paketlerinin net birim ekonomisini canlı hesapla.

---

## Hızlı Başlangıç

### Gereksinimler
- **Node.js 20+** (Önerilen: `v22+`)
- **Git** (Git Worktrees ve kaynak kontrol özellikleri için)
- *(İsteğe bağlı)* Python, Docker Desktop, TypeScript/ESLint/Prettier (ilgili paneller için)

### 1. Kurulum

```bash
git clone https://github.com/Majestelerinizz/Alloy-Forge-IDE.git
cd Alloy-Forge-IDE
npm install
```

### 2. Ortam Değişkenlerini (`.env`) Ayarlama

```bash
cp .env.example .env
```

`.env` dosyanı açıp **tek anahtar (OpenRouter)** veya doğrudan sağlayıcı anahtarlarını ekle *(anahtar girmezsen dahili Sandbox motoru yine çalışır)*:

```env
PORT=3001
JWT_SECRET=alloy_dev_secret_change_in_production_2026

# Önerilen Tek Kasa (Tüm modelleri tek anahtarla çalıştırır)
OPENROUTER_API_KEY=

# Veya Doğrudan Sağlayıcı Anahtarları
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
XAI_API_KEY=
PERPLEXITY_API_KEY=
DEEPSEEK_API_KEY=
QWEN_API_KEY=
KIMI_API_KEY=
GLM_API_KEY=
```

### 3. Çalıştırma Komutları

| Amaç | Komut | Açıklama |
| --- | --- | --- |
| **Masaüstü IDE (Önerilen)** | `npm run dev:desktop` | Cloud Gateway (`:3001`) + Vite (`:5173`) + Electron Masaüstü IDE penceresini başlatır |
| **Web Portal + `/agents` Hub** | `npm run dev` | Tarayıcıdan `http://localhost:5173` üzerinde Web portalı ve Web IDE'yi açar |
| **Tam Üretim Derlemesi** | `npm run build` | Client (`tsc + vite`), Server (`tsc`) ve Electron (`tsc`) derlemelerini üretir |
| **Windows `.exe` Kurulum Paketi** | `npm run dist:win` | `release/` klasörüne imzasız/NSIS `.exe` kurulum dosyası üretir |
| **Gateway Üretim Sunucusu** | `npm start` | Derlenmiş Express sunucusunu (`dist-server/server/index.js`) başlatır |

---

## Klavye Kısayolları

| Kısayol | İşlev |
| --- | --- |
| `Ctrl + K` | Editör içi **Inline AI** komut çubuğunu açar |
| `Ctrl + Shift + P` / `Ctrl + P` | **Command Palette** & Dosyaya Git |
| `Ctrl + N` / `Ctrl + S` | Yeni dosya / Aktif dosyayı diske kaydet |
| `Ctrl + Shift + E` | Dosya Gezgini (`Explorer`, `Outline`, `Timeline`, `TODO Tree`) |
| `Ctrl + Shift + F` | Tüm projede Ara & Değiştir (`Find & Replace`) |
| `Ctrl + Shift + G` | Kaynak Kontrolü (`Git Worktrees` & `Shadow Checkpoints`) |
| `Ctrl + Shift + X` | Eklentiler (`PC`, `Motor (16)`, `OpenVSX`, `.vsix` kurulum) |
| `Ctrl + \`` | Alt Terminal / Problems / Output panelini aç/kapat |
| `Alt + Z` | Word Wrap aç/kapat |
| `F12` | Çapraz dosya **Go to Definition** |

---

## Proje Klasör Yapısı

```text
Alloy-Forge-IDE/
├── assets/                     # Uygulama ikonları (icon.png, icon.ico)
├── electron/
│   ├── main.ts                 # Pencere yönetimi, menü/dialog ve IPC kanalları
│   ├── preload.cts             # Güvenli contextBridge (window.alloy)
│   └── services/
│       ├── antigravitySync.ts  # Antigravity eklenti tarayıcı ve senkronizasyon
│       ├── checkpoints.ts      # Shadow Checkpoints anlık yedek & rollback
│       ├── devTools.ts         # Python env, GitHub Actions, Prettier CLI & Stack runner
│       ├── docker.ts           # Docker ps/images/logs/compose servisi
│       ├── extensionRuntime.ts # JSONC tema, snippet ve dil haritası yükleyici
│       ├── filesystem.ts       # Güvenli disk ağacı, chokidar izleyici, base64 okuma
│       ├── git.ts              # Git status, diff, commit, blame & worktrees
│       ├── lspBridge.ts        # tsc, ESLint, Pyrefly, Ruff, Dart, PHP, Cargo, Go analizi
│       ├── openvsx.ts          # OpenVSX arama, indirme ve .vsix yükleme
│       └── terminal.ts         # ConPTY / ConShell etkileşimli terminal yöneticisi
├── server/
│   ├── ai/providers.ts         # 9 AI sağlayıcı + OpenRouter + Sandbox akış motoru
│   ├── data/catalog.ts         # Model kataloğu, fiyatlandırma ve blueprint şablonları
│   ├── routes/                 # /api/ai, /api/auth, /api/billing, /api/projects, /api/studio
│   └── index.ts                # Express + CORS + SSE Cloud Gateway (:3001)
├── shared/
│   └── types.ts                # Client, Server ve Electron ortak TypeScript tipleri
└── src/
    ├── components/
    │   ├── ai/                 # Chat, Pipeline, Arena, Studio & Command Center
    │   ├── desktop/            # TitleBar, ActivityBar, Explorer, Docker, Toolchain, Extensions, Git, Terminal
    │   ├── editor/             # CodeWorkspace, NotebookEditor, PdfViewerTab, RainbowCsvEditor
    │   ├── studio/             # GatewayModal (.env Kasası & Maliyet Simülatörü)
    │   └── web/                # KineticCanvas, TactileCard, WebNavbar
    ├── lib/                    # agentLoop, editorBridge, htmlTools, monaco, monacoLsp, monacoRuntime
    ├── pages/                  # DesktopIde, WebAgentsHub, HomePage, PricingPage, EnterprisePage
    └── store/useIdeStore.ts    # Merkezi Zustand IDE & platform durumu
```

---

<div align="center">

**Alloy Forge IDE** — *Geliştiriciler için çoklu model özgürlüğü, yerel hız ve tam kontrol.*

</div>
