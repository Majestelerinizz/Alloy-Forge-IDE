# Alloy Platformu — Ekosistem Mimarisi, 5N1K Araştırma & Uygulama Planı

> **Amaç:** Hem doğrudan Windows/macOS/Linux bilgisayarında çalışan gerçek bir **Masaüstü AI-Native IDE (`Alloy IDE Desktop`, `.exe`)** hem de **`cursor.com/agents` + `antigravity.google` + `antigravity.google/pricing` + `antigravity.google/use-cases/enterprise`** standartlarında özgün bir **Web Portalı & Web Agents Hub** kurarak; **9 büyük AI sağlayıcısını** tek çatı altında **\$0 / \$20 / \$100 / \$200 (Aylık & Yıllık)** abonelik ekonomisiyle sunmak.

---

## 1. Ekosistem Vizyonu: 3 Sütunlu "Alloy Platformu"

Tek bir monorepo içinden 3 birleşik ürün çıkarılır:

### Sütun 1 — `Alloy IDE Desktop` (Gerçek Bilgisayar Uygulaması — Electron `.exe`)
- **Frameless Native Pencere:** `File · Edit · Selection · View · Go · Run · Terminal · Help` menü çubuğu, pencere kontrol düğmeleri, Welcome ekranı (*Open Project*, *Clone Repo*, *Recent Projects*, *New Parallel Agent*).
- **Gerçek Yerel İşletim Sistemi Katmanı:** Gerçek disk okuma/yazma (`fs` + `chokidar`), gerçek çok sekmeli **PowerShell (`@xterm/xterm`)** terminali, gerçek **Git Status / Diff / Commit** ve paralel ajan çakışmasını önleyen **Git Worktrees** + anlık geri dönüş için **Shadow Checkpoints (Rollback)**.
- **Canlı OpenVSX Marketplace:** `https://open-vsx.org/api/` üzerinden canlı eklenti arama (Docker, Python, ESLint vb.), zengin detay sayfası ve `~/.alloy-ide/extensions` klasörüne `.vsix` indirme/kurma.
- **Monaco Editör & Sağ Agent Komuta Merkezi:** Paralel ajan sekmeleri (`New Agent +`), **Model Seçici + Thinking Effort (`Low / Medium / High`) + `View Usage`**, `@dosya` bağlamı, `/` Skills, gerçek araç döngüsü (`read_file`, `search_code`, `propose_edit`, `run_terminal`) ve **`N files changed +X -Y · [Review]`** Side-by-Side Diff akışı.

### Sütun 2 — `Alloy Web Portal & /agents Hub` (Özgün Web Sitesi)
- **`/` Ana Vitrin & Ürün Ailesi (`antigravity.google` tarzı):**
  - *Products* (`Alloy IDE`, `Alloy Web Agents`, `Alloy CLI`, `Alloy Extensions`, `Synapse SDK`), *Use Cases* (Frontend, Full-Stack, Migration, QA, Data/SQL, Product/Design/Science rolleri), `Open Web App ↗` ve `Download Desktop ↓`.
- **`/agents` Web Agent Konsolu (`cursor.com/agents` tarzı özgün koyu tasarım):**
  - Sol sade menü: `New Chat`, `Automations` (zamanlanmış arka plan görevleri), `Synapse Studio`, `Customize` (Rules / Skills / MCP), `Chats` geçmişi, `Upgrade your plan` ve kullanıcı profili.
  - Merkezde komuta kutusu (`"Ask Alloy to build, fix bugs, explore"`), üstte `Upgrade to use Cloud Agents →` banner'ı ve altta `Alloy Learn` rehber kartı.
- **`/pricing` Fiyatlandırma & Kota Merkezi:**
  - `Subscription plans · Model details · Quota & credits · Workspace accounts · Enterprise setup` sekmeleri + **Aylık / Yıllık (~%17–20 İndirim)** geçiş anahtarı (**\$0 / \$20 / \$100 / \$200 / Enterprise**).
- **`/enterprise` Kurumsal Güvenlik & Ölçek (`antigravity.google/use-cases/enterprise`):**
  - **Sandboxed Workspace Isolation**, **Parallel Background Agents**, **Verifiable Audit Artifacts**, **Zero Data Retention (ZDR)**, SAML SSO / SCIM / SOC 2.

### Sütun 3 — `Alloy Cloud Gateway` (Merkezi API, Kota & Faturalandırma Sunucusu)
- 9 yapay zeka sağlayıcısının API anahtarlarını sunucuda güvenle tutar; kullanıcı masaüstünden veya web `/agents` konsolundan istek attığında **5 saatlik kayan kota + aylık kredi havuzu + Thinking Effort çarpanını** hesaplar ve yanıtı SSE ile canlı akıtır.

---

## 2. Rakip Karşılaştırmalı Derin Araştırma (Cursor/Grok Build vs Antigravity vs Alloy)

| Kriter | **Cursor / Grok Build** | **Google Antigravity** | **Alloy Platformu (Hedefimiz)** |
| :--- | :--- | :--- | :--- |
| **Fiyat Katmanları** | Free (\$0), Plus/Pro (\$20), Pro+ (\$60), **Super (\$100/ay · ~\$1.000/yıl)**, **Ultra (\$200/ay · ~\$2.000/yıl)** | Free (\$0 haftalık), **Pro (\$19.99/ay)**, **Ultra 5x (\$99.99/ay)**, **Ultra 20x (\$199.99/ay)**, **Enterprise (\$30+/koltuk veya Pay-As-You-Go)** | **Free (\$0)** · **Pro (\$20/ay)** · **Super 5x (\$100/ay)** · **Ultra 20x (\$200/ay)** · **Enterprise (\$35/koltuk veya Pay-As-You-Go)** + **Yıllık İndirim** |
| **Kota & Yenileme Modeli** | Aylık havuz + 3. parti modellerde token bazlı ek ücretlendirme | **5 saatlik kayan yenileme penceresi** + haftalık tavan + "yapılan işe göre" dinamik kota + AI Credits | **5 saatlik akıllı pencere + Aylık Fast Kredi** + Ekonomik Çinli/Flash modellerle yüksek günlük verim |
| **Web Hub (`/agents`)** | `cursor.com/agents` (`New Chat`, `Automations`, `Origin`, `Customize`, Cloud Agents, `Learn`) | `antigravity.google` (`Open Web App`, Remote Control, Agent Manager) | **Birleşik `/agents` Konsolu** (`New Chat`, `Automations`, `Synapse Studio`, `Customize`, `Learn`, `Cloud Agents`) |
| **Masaüstü IDE Gücü** | VS Code Fork + Rewritten Agents Window + **Git Worktrees** + Speculative Edits | VS Code Fork + Mission Control + **Thinking Effort** + Chrome Actuation + Audit Artifacts | **Electron `.exe`** + PowerShell (`xterm.js`) + **Git Worktrees** + **Shadow Rollback** + **OpenVSX** + **Thinking Effort** + **Audit Artifacts** |
| **Model Çeşitliliği** | Ağırlıklı Grok + ek ücretli 3. parti | Ağırlıklı Gemini + seçili Claude modelleri | **9 Sağlayıcı Tek Abonelikte** (ABD Frontier + Çinli DeepSeek/Qwen/Kimi/GLM) + **Synapse Model Studio** |

---

## 3. Alloy Abonelik Planları — Aylık & Yıllık (~%17–20 İndirim)

| Plan | Aylık Fiyat | Yıllık Fiyat *(~%17–20 İndirim)* | Kredi & Yenileme Kotası | Model Erişimi | Paralel Ajan & Otomasyon |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **Free** | **\$0** | **\$0** | **50 Kredi / Hafta** (haftalık yenilenir) | Ekonomik havuz (`DeepSeek V4 Flash`, `Qwen 3.8 Flash`, `Gemini 4 Neon`, `Claude Haiku 5.5`, `GPT-6 Luna`) | 1 yerel ajan · Desktop IDE + Web App deneme |
| **Alloy Pro** | **\$20 / ay** | **\$16 / ay** *(\$192 / yıl)* | **500 Fast Kredi / ay** (5 saatlik akıllı pencere) + Ekonomik Çinli/Flash yüksek kota | **9 Sağlayıcının Tamamı** (`Astra 6.3`, `Fable 5.2`, `Opus/Sonnet 5.5`, `Gemini 4 Carbon/Hydrogen/Neon`, `Grok 4.7`, `Perplexity`, `DeepSeek V4`, `Qwen 3.8`, `Kimi`, `GLM`) | 3 paralel ajan (Git Worktrees) · Thinking Effort `Low/Med/High` |
| **Alloy Super (5x)** | **\$100 / ay** | **\$83 / ay** *(\$996 / yıl)* | **2.500 Fast Kredi / ay (5x Pro)** + öncelikli 5 saatlik pencere | Tüm 9 Sağlayıcı + yüksek hacimli `Astra 6.3 / Fable 5.2 / Opus 5.5 / Carbon 4 (High)` | **6 paralel ajan** · **Web Automations** · Cloud Background Agents (erken erişim) |
| **Alloy Ultra (20x)** | **\$200 / ay** | **\$167 / ay** *(\$2.000 / yıl)* | **10.000 Fast Kredi / ay (20x Pro)** + kesintisiz öncelikli kuyruk | Tüm 9 Sağlayıcı + Max Mode (`High Thinking` yoğun kullanım) + sınırsız ekonomik Çinli/Flash havuz | **12 paralel ajan** · Tam **Cloud Agents** · Öncelikli yeni model erişimi |
| **Enterprise / Business** | **\$35 / koltuk** *(veya \$0 koltuk + Pay-As-You-Go)* | **Özel Kurumsal Sözleşme** | Havuzlu kurumsal kredi veya doğrudan tüketim bazlı faturalama | Tüm modeller + **Zero Data Retention (ZDR)** + Kurum içi özel API yönlendirme | **Sandboxed Workspace Isolation** · **Parallel Background Agents** · **Verifiable Audit Artifacts** · SAML SSO / SCIM / SOC 2 |

---

## 4. 9 Sağlayıcı · 2026 Model Kataloğu, Kredi Ağırlıkları & Tek Kasa Ödeme Ekonomisi

### Tek Kasa Ödeme Stratejisi (9 Şirkete Ayrı Ayrı Para Vermeden)
* **Başlangıç & Büyüme (0 → 5.000 Kullanıcı):** **`openrouter.ai`** üzerinden **tek kurumsal bakiye** + tek **`OPENROUTER_API_KEY`**. OpenRouter token fiyatına ekstra zam koymaz (yalnızca bakiye yüklemede ~%5.5 kart işlem komisyonu alır). Tek anahtarla ABD + Çin tüm modeller çalışır.
* **Ölçeklenme (Hibrit Otomatik Yönlendirme):** Gateway katmanı `.env` dosyasında doğrudan şirket anahtarı (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` vb.) bulursa doğrudan oraya, bulamazsa otomatik olarak `OPENROUTER_API_KEY` üzerinden o modele yönlendirir.

### Resmi 2026 Model ID'leri & Kredi Ağırlıkları

| Sağlayıcı | Görünen Model | Resmi API Model ID | Temel Kredi (1 İstek) | Thinking Effort Çarpanı |
| :--- | :--- | :--- | :---: | :--- |
| **OpenAI** | ChatGPT 6.3 Astra | `gpt-6.3-astra` | `2.5` | Low `1x` · Med `2x` · High `3.5x` |
| **OpenAI** | GPT-6.2 Sol / 6 Luna | `gpt-6.2-sol` / `gpt-6-luna` | `1.0` / `0.25` | Low `1x` · Med `1.5x` · High `2.5x` |
| **Anthropic** | Claude Fable 5.2 | `claude-fable-5-2` | `3.5` | Low `1x` · Med `2x` · High `4x` |
| **Anthropic** | Claude Opus 5.5 | `claude-opus-5-5` | `2.5` | Low `1x` · Med `2x` · High `3.5x` |
| **Anthropic** | Claude Sonnet 5.5 / Haiku 5.5 | `claude-sonnet-5-5` / `claude-haiku-5-5` | `1.0` / `0.25` | Low `1x` · Med `1.5x` · High `2.5x` |
| **Google** | Gemini 4 Carbon | `gemini-4-carbon` | `2.5` | Low `1x` · Med `2x` · High `3.5x` |
| **Google** | Gemini 4 Hydrogen / Neon | `gemini-4-hydrogen` / `gemini-4-neon` | `1.5` / `0.75` | Low `1x` · Med `1.5x` · High `2.5x` |
| **xAI** | Grok 4.7 / 420 Reasoning | `grok-4.7` / `grok-420-reasoning` | `1.5` / `2.0` | Low `1x` · Med `2x` · High `3.5x` |
| **Perplexity** | Sonar Pro / Deep Research | `perplexity/sonar-pro` / `perplexity/sonar-deep-research` | `1.0` / `3.0` | Web Search Context |
| **DeepSeek** | DeepSeek V4 Pro / Flash | `deepseek/deepseek-v4-pro` / `deepseek/deepseek-v4-flash` | **`0.20` / `0.05`** | Ekonomik Yüksek Kotada |
| **Qwen** | Qwen 3.8 Max / 3.6 Plus / 3.8 Flash | `qwen/qwen3.8-max` / `qwen/qwen3.6-plus` / `qwen/qwen3.8-flash` | **`0.80` / `0.25` / `0.05`** | Ekonomik Yüksek Kotada |
| **Kimi** | Kimi K3.1 Pro / K2.7 Code | `moonshotai/kimi-k3.1-pro` / `moonshotai/kimi-k2.7-code` | **`0.60` / `0.40`** | Uzun Bağlam Kodlama |
| **GLM** | GLM 5.4 / 5.3 Flash | `z-ai/glm-5.4` / `z-ai/glm-5.3-flash` | **`0.50` / `0.05`** | Ekonomik Yüksek Kotada |

> **Kâr Matematiği:** Çinli ve Flash modeller API'de \$0.03–\$1.20/M token bandında çalıştığı için kullanıcı her planda binlerce rutin isteği neredeyse kredi yakmadan yapar; pahalı frontier modeller (`Astra 6.3`, `Fable 5.2`, `Opus 5.5`, `Carbon 4`) kredi ağırlığı + **Prompt Caching (%75–90 girdi indirimi)** ile korunur. \$100 Super ve \$200 Ultra katmanları ağır kullanıcıları kârlı tutarken **%45–%55 brüt kâr marjı** sağlar.

---

## 5. Kurumsal Güvenlik, 5N1K Özeti & `morluto/rea` Clean-Room Standardı

### Kurumsal 3 Güvenlik Sütunu (`antigravity.google/use-cases/enterprise`)
1. **Sandboxed Workspace Isolation:** Çoklu repo ajan görevleri, politika sınırları (policy guardrails) olan izole çalışma alanlarında (`git worktree` + Faz 4'te Docker/Firecracker MicroVM) çalışır; üretim altyapısına sızamaz.
2. **Parallel Background Agents:** Masaüstü veya web `/agents` hub'ından paralel arka plan ajanları / zamanlanmış `Automations` tetiklenir.
3. **Verifiable Audit Artifacts:** Her ajan görevi merge/kabul öncesi yapılandırılmış `plan.md`, test doğrulama logları, **Shadow Git Checkpoints** ve tam diff izi üretir; kurumsal denetime (SOC 2 / ZDR) uygundur.

### 5N1K & Clean-Room Hukuk Kuralı
- **NE / NEDEN / KİM / NASIL:** AI-Native IDE'ler (VS Code `Code-OSS` 2015 → Anysphere Cursor 2022 → Windsurf/Void 2024 → Google Antigravity 2025 → Grok Build 2026) eklenti sınırlarını aşmak için editör tamponu, AST/Merkle kod indeksleme, PTY terminal, Git Worktrees ve MCP/ACP protokollerini çekirdekte birleştirir. Eklentiler için Microsoft yasağı sebebiyle **OpenVSX** kullanılır.
- **`morluto/rea` & Temiz Oda (Clean-Room) Sınırı:** `github.com/morluto/rea`, Electron `.asar`/IPC ve binary analizi yapan bir MCP aracıdır. **Kurumsal Kural:** Rakiplerin kapalı kaynak kodları kesinlikle kopyalanmaz; tüm mimari sıfırdan **%100 yasal Clean-Room (MIT / EPL-2.0)** bileşenlerle şirkete ait olarak inşa edilir.

---

## 6. Sistem Mimarisi & Monorepo Klasör Planı

```mermaid
flowchart LR
    subgraph WEB["Alloy Web Portalı (React + Vite)"]
        WP["/ Ana Vitrin & Products\n/agents (Web Agent Hub & Automations)\n/pricing ($0/$20/$100/$200 Aylık/Yıllık)\n/enterprise (Isolation & Audit Artifacts)"]
    end

    subgraph DESKTOP["Alloy IDE Desktop — Electron (.exe)"]
        UI["Renderer (React + Monaco + xterm.js)\nTitleBar · WelcomeView · ActivityBar · Explorer\nGitPanel · OpenVSX Extensions · AgentSidebar"]
        IPC["contextBridge IPC"]
        MAIN["Main Process (Node.js)\nfilesystem.ts · terminal.ts · git.ts (Worktrees)\ncheckpoints.ts · openvsx.ts"]
        UI <--> IPC <--> MAIN
    end

    subgraph CLOUD["Alloy Cloud Gateway — Express/TS (Şirket Sunucusu)"]
        AUTH["Auth, Billing & Quotas\nJWT · Free/$20/$100/$200/Enterprise\n5h Kayan Pencere + Model × Effort Sayacı"]
        GW["Synapse AI Router\nPrompt Caching · Hibrit OpenRouter/Direct\nAgent Tool Loop · Pipeline · Arena · Automations"]
    end

    subgraph MODELS["9 AI Sağlayıcı"]
        US["OpenAI · Anthropic · Google · xAI · Perplexity"]
        CN["DeepSeek · Qwen · Kimi · GLM"]
    end

    WEB <-->|"HTTPS + SSE + JWT"| CLOUD
    DESKTOP <-->|"HTTPS + SSE + JWT\n(API Keyler sunucuda gizli)"| CLOUD
    GW --> US & CN
```

```text
New_IDE_project/
├── electron/                        # Masaüstü Çekirdek (Node.js Main & Preload)
│   ├── main.ts                      # Frameless BrowserWindow, Native Dialog, Config/History
│   ├── preload.ts                   # Güvenli window.alloy contextBridge API
│   └── services/
│       ├── filesystem.ts            # Gerçek disk ağacı, okuma/yazma, chokidar, hızlı arama
│       ├── terminal.ts              # Gerçek PowerShell / Shell süreç yöneticisi
│       ├── git.ts                   # git status, diff, stage, commit, clone & Git Worktrees
│       ├── checkpoints.ts           # Shadow Git / Anında Rollback mekanizması
│       └── openvsx.ts               # OpenVSX API arama + .vsix indirme & ~/.alloy-ide/extensions
├── server/                          # Alloy Cloud Gateway (Şirket Sunucusu)
│   ├── data/catalog.ts              # 9 Sağlayıcı, 2026 Model ID'leri, Kredi Ağırlıkları, Planlar
│   ├── ai/providers.ts              # Unified Router (Direct + OpenRouter + Thinking Effort + Caching)
│   ├── routes/auth.ts               # Kayıt, Giriş, Demo, Plan ($0/$20/$100/$200/Enterprise)
│   ├── routes/billing.ts            # View Usage, 5h pencere + aylık kota & harcama dökümü
│   ├── routes/ai.ts                 # Agentic Tool Loop, Pipeline, Arena, Automations, MCP
│   └── routes/studio.ts             # Synapse Özel Model/Ajan Blueprint CRUD
├── src/
│   ├── pages/web/                   # Özgün Web Portalı & /agents Hub
│   │   ├── HomePage.tsx             # antigravity.google tarzı ürün ailesi, use cases, download
│   │   ├── WebAgentsHub.tsx         # cursor.com/agents tarzı (/agents): Automations, Customize, Learn
│   │   ├── PricingPage.tsx          # Aylık/Yıllık %20 İndirim ($0 / $20 / $100 / $200 / Enterprise)
│   │   └── EnterprisePage.tsx       # Sandboxed Isolation, Parallel Agents, Verifiable Audit Artifacts
│   └── components/desktop/          # Electron Masaüstü IDE Arayüzü
│       ├── TitleBar.tsx             # File/Edit/View/Run/Terminal/Help + Pencere Tuşları
│       ├── WelcomeView.tsx          # Open Project, Clone Repo, Recent Projects, Parallel Agent
│       ├── ActivityBar.tsx          # Explorer, Search, Git, OpenVSX, Synapse Studio, Ayarlar
│       ├── GitPanel.tsx             # Değişiklikler, Commit & Parallel Agent Worktrees
│       ├── ExtensionsPanel.tsx      # Canlı OpenVSX Arama + Eklenti Detay & Install/Uninstall
│       ├── RealTerminal.tsx         # @xterm/xterm gerçek PowerShell alt paneli
│       └── AgentSidebar.tsx         # Paralel Ajanlar, Model + Thinking Effort, View Usage, Review +N -M
├── tsconfig.electron.json
└── package.json                     # dev:web, dev:desktop, build, dist:win (.exe paketleyici)
```

---

## 7. Adım Adım İnşa Fazları & Doğrulama Planı

### Faz 1 — Özgün Web Portalı + `/agents` Hub + `$0/$20/$100/$200` Planlar + `/enterprise`
- `HomePage` (`antigravity.google` ürün ailesi + Use Cases + Desktop indirme), `/agents` (`cursor.com/agents` tarzı `New Chat`, `Automations`, `Synapse Studio`, `Customize`, `Learn`), `/pricing` (Aylık/Yıllık `$0 / $20 / $100 / $200 / Enterprise` + `Model Details` + `Quota`), `/enterprise` (3 kurumsal güvenlik sütunu + Audit Artifacts).

### Faz 2 — Gerçek Masaüstü IDE (`Alloy IDE Desktop` — Electron)
- Frameless pencere, `WelcomeView`, `ActivityBar`, `chokidar` disk izleyicili `FileExplorer`, gerçek `PowerShell` + `@xterm/xterm` `RealTerminal`, `GitPanel` + **Git Worktrees**, **Shadow Checkpoints (Rollback)**, canlı **OpenVSX Marketplace** (`.vsix` arama/detay/indirme), Monaco Editor + `Review +N -M` Diff.

### Faz 3 — 9 Sağlayıcılı Cloud Gateway + Thinking Effort + Tool Loop + `.exe` Paketleme
- 9 sağlayıcının 2026 API kimlikleri (tek `OPENROUTER_API_KEY` veya hibrit `.env`), **5 saatlik pencere + aylık kota motoru (`View Usage`)**, **Thinking Effort (`Low / Medium / High`)**, gerçek **Agentic Tool Loop**, **Synapse Model Studio / Pipeline / Arena** ve `npm run dist:win` (`.exe` üretimi).

### Faz 4 — Canlı Ticari Ölçekleme (Sonraki Adım)
- Stripe / iyzico aylık-yıllık ödeme webhook'ları, PostgreSQL/Supabase, Firecracker/Docker Cloud Agents VM runner, Azure Trusted Signing / EV Code Signing & `electron-updater`.

### Doğrulama Kriterleri
1. `npx tsc --noEmit`, `npx tsc -p tsconfig.server.json --noEmit`, `npx tsc -p tsconfig.electron.json --noEmit` → **0 hata**.
2. `npm run build` (`dist/` + `dist-server/` + `dist-electron/`) temiz derleme.
3. Web Portal (`/`, `/agents`, `/pricing`, `/enterprise`) + Electron Desktop penceresi (`Open Project`, PowerShell, OpenVSX, Git Worktrees, 9-Provider Thinking Effort + Diff Review) uçtan uca doğrulanır.
