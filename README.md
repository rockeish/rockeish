<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero.dark.svg">
  <img src="assets/hero.light.svg" alt="Rock, Reliability &amp; systems engineer · full-stack builder. 24 repositories, 16.1K commits, 2.2M source lines, 9 live apps, 1 engineer. Snapshot 2026-12-13." width="100%">
</picture>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/Node.js-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Firebase-DD2C00?style=flat-square&logo=firebase&logoColor=white" alt="Firebase">
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Capacitor-119EFF?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor">
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">
  <img src="https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions">
</p>

<p align="center">
  <a href="#what-i-build">What I build</a>
  &nbsp;·&nbsp;
  <a href="#the-portfolio">Portfolio</a>
  &nbsp;·&nbsp;
  <a href="#how-i-ship">How I ship</a>
  &nbsp;·&nbsp;
  <a href="#by-the-numbers">By the numbers</a>
  &nbsp;·&nbsp;
  <a href="#selected-work">Selected work</a>
  &nbsp;·&nbsp;
  <a href="#engineering-practices">Practices</a>
  &nbsp;·&nbsp;
  <a href="#connect">Connect</a>
</p>

## What I build

By day, I lead reliability-compliance work in the energy sector. Outside that role, I design, build, ship, and operate the products below, using a review-and-test system to keep changes traceable.

**Currently**

- **EngiByte** · [Move the power triangle](https://engibyte-power-triangle.rockeish.chatgpt.site/) or [print the worksheet](https://engibyte-power-triangle.rockeish.chatgpt.site/EngiByte-worksheet.pdf). What happens to power factor as reactive power falls? AI-checked practice, pending licensed professional review.
- **Grid Lab** · [Explore a power system in 3D](https://gridlab.beyondvolatility.com/grid-lab/). Follow the transmission equipment and see how controls respond.
- **JaLingo** · [Play on iPhone](https://apps.apple.com/us/app/jalingo/id6809227114) or [watch the 22-second preview](https://jalingo.beyondvolatility.com/press). Choose a reply on a Kingston street before revealing the English meaning. The Patwa awaits speaker review. Some voices are synthetic.
- **ReliefFlow** · [Explore a desk break](https://reliefflow.beyondvolatility.com/stretches/desk). See how a short stretch routine fits between meetings.

## The portfolio

24 repositories, one system: a shared hub for distribution, a portfolio of products, two back ends, and native + web delivery connected by common release controls. 10 of 10 products shipped in the last two weeks and are drawn energized.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/grid.dark.svg">
  <img src="assets/grid.light.svg" alt="Single-line diagram of the portfolio. A delivery bus is fed by Beyond Volatility, Firebase / Firestore, Supabase + pgvector, Vercel, Firebase Hosting, App Store · Google Play, and feeds 10 products. 10 of 10 shipped in the last 14 days and are drawn energized: ParentPod, Longevity, RealInvestorX, Apex, Compliance OS, Bid Spotter, EngiByte, JaLingo, ReliefFlow, TheLoop." width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/tiles.dark.svg">
  <img src="assets/tiles.light.svg" alt="Product meters. ParentPod v2.62.492, last shipped 2026-12-13, 314 commits in 90 days; Longevity v2.0.254, last shipped 2026-12-13, 386 commits in 90 days; RealInvestorX v5.54.18, last shipped 2026-12-13, 539 commits in 90 days; Apex v1.0.1, last shipped 2026-12-13, 263 commits in 90 days; Compliance OS v3.43.6, last shipped 2026-12-11, 259 commits in 90 days; Bid Spotter v2.1.0, last shipped 2026-12-13, 148 commits in 90 days; EngiByte v1.3.5, last shipped 2026-12-13, 591 commits in 90 days; JaLingo v1.0.8, last shipped 2026-12-13, 557 commits in 90 days; ReliefFlow v2.1.0, last shipped 2026-12-13, 644 commits in 90 days; TheLoop v1.2.3, last shipped 2026-12-12, 174 commits in 90 days." width="100%">
</picture>

## How I ship

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/pipeline.dark.svg">
  <img src="assets/pipeline.light.svg" alt="Delivery pipeline drawn as a circuit with four gates: PLAN: Intent → a scoped change plan with acceptance criteria and explicit constraints. BUILD: Changes proceed in isolated worktrees with focused tests and reviewable diffs. VERIFY: Tests, typecheck, lint, security checks, and targeted adversarial review. SHIP: Version → deploy → health check → documentation and changelog update." width="100%">
</picture>

Shared standards and repository-specific release gates connect each change to tests, review, deployment verification, and documentation updates.

| Command | What it does |
|---|---|
| `/ship` | release gate — version, build, test, deploy, verify, update docs |
| `/git-sync` | rebase main and resolve mechanical conflicts with validation |
| `/repo-audit` | security, dependency, dead-code, a11y & perf sweep |
| `/new-app` | scaffold a repo with baseline standards, CI, security checks, and documentation |
| `/brain-maintenance` | maintain the knowledge base and reconcile the task hub |
| `/retro` | turn repeatable workflows into maintained tooling and checks |

**Shared engineering standards:** `architecture` · `coding-standards` · `typescript` · `react` · `security` · `git-workflow` — maintained centrally and applied according to each repository's stack and risk profile.

## By the numbers

<sub>History snapshot dated Dec 13, 2026. Repository count covers all non-archived repositories owned on GitHub, including infrastructure. Count observed 2026-12-13T18:41:03.249Z. Commits cover 23 of 24 repositories; source lines cover 23 of 24. Unavailable history is outside these measured subtotals.</sub>

<p align="center"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/languages.dark.svg">
  <img src="assets/languages.light.svg" alt="Language mix across 2.2M lines of tracked source: TypeScript 54.7%, JavaScript 22.7%, Python 15.4%, CSS 4.4%, PHP 1.3%, Other 1.7%." width="380">
</picture></p>

<p align="center"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/cadence.dark.svg">
  <img src="assets/cadence.light.svg" alt="Cadence dial of commits over the trailing 90 days, as of 2026-12-13: ReliefFlow 644; EngiByte 591; JaLingo 557; RealInvestorX 539; Longevity 386; ParentPod 314; Apex 263; Compliance OS 259; TheLoop 174; Bid Spotter 148. 3,875 in total." width="380">
</picture></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/commits.dark.svg">
  <img src="assets/commits.light.svg" alt="Commits by repository, 16.1K measured in total: Other repositories 5,743; ParentPod 2,935; RealInvestorX 1,664; Longevity 1,510; Apex 1,181; TheLoop 818; EngiByte 744; JaLingo 686; ReliefFlow 644; Bid Spotter 217." width="100%">
</picture>

## Selected work

- **[ParentPod](https://parentpodapp.com)** · `Live`  
  A shared baby tracker for the whole care team.  
  <sub>TypeScript · React · Vite · Capacitor · Firebase · [App Store ↗](https://apps.apple.com/app/parentpod/id6759841193) · [Play ↗](https://play.google.com/store/apps/details?id=com.parentpod.app)</sub>
- **[Longevity](https://longevity.beyondvolatility.com/)** · `Live`  
  See what your days are doing to your energy.  
  <sub>TypeScript · Next.js · React · Capacitor · Firebase · [Live ↗](https://longevity.beyondvolatility.com/)</sub>
- **[RealInvestorX](https://realinvestorx.beyondvolatility.com/)** · `Live`  
  Real-estate deal review with explicit assumptions.  
  <sub>TypeScript · React · Express · Turborepo · Supabase · [Live ↗](https://realinvestorx.beyondvolatility.com/)</sub>
- **[Apex](https://apex.beyondvolatility.com/)** · `Live · personal tool`  
  Personal-finance & FIRE planning.  
  <sub>TypeScript · React · Vite · Supabase · [Live ↗](https://apex.beyondvolatility.com/)</sub>
- **[Compliance OS](https://compliance.beyondvolatility.com/)** · `Parked`  
  Controls & audit-evidence platform.  
  <sub>TypeScript · React · Firebase · [Live ↗](https://compliance.beyondvolatility.com/)</sub>
- **[Bid Spotter](https://bidspotter.beyondvolatility.com)** · `Live`  
  Government work you can answer, ranked daily.  
  <sub>TypeScript · React · Vite · Firebase · [Live ↗](https://bidspotter.beyondvolatility.com)</sub>
- **[EngiByte](https://engibyte.beyondvolatility.com)** · `Live · revived 2026-07-11`  
  Scroll less. Know more.  
  <sub>TypeScript · React Native · Expo · Firebase · [Live ↗](https://engibyte.beyondvolatility.com)</sub>
- **[JaLingo](https://jalingo.beyondvolatility.com)** · `Live · iPhone beta`  
  What would you say next in Kingston?  
  <sub>Godot · C# · Next.js · [Live ↗](https://jalingo.beyondvolatility.com)</sub>
- **[ReliefFlow](https://reliefflow.beyondvolatility.com)** · `Live`  
  Your daily reset.  
  <sub>TypeScript · Next.js · React · Firebase · [Live ↗](https://reliefflow.beyondvolatility.com)</sub>
- **[TheLoop](https://theloop.beyondvolatility.com/)** · `Live · maintained`  
  A private chronological feed for people you know.  
  <sub>TypeScript · React · Vite · Firebase · [Live ↗](https://theloop.beyondvolatility.com/)</sub>
- **[Beyond Volatility](https://beyondvolatility.com)** · `Live`  
  The hub — the front door to the portfolio.  
  <sub>WordPress · PHP · [Live ↗](https://beyondvolatility.com)</sub>

<details>
<summary><b>ParentPod — deep dive</b></summary>

**Problem.** Caring for a baby is a team sport, but the tools assume one logged-in parent — state fragments across people and devices.

**Architecture.** React + Vite in a Capacitor shell (one codebase → iOS, Android, Web). Firestore provides real-time multi-caregiver sync; security rules enforce role-scoped access server-side; RevenueCat handles cross-platform subscriptions.

**Engineering.** Local-first activity capture reconciles through Firestore, with separate tested release paths for the web and native stores.

</details>

<details>
<summary><b>Full stack &amp; tooling</b></summary>

**Languages**  
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript"> <img src="https://img.shields.io/badge/PHP-777BB4?style=flat-square&logo=php&logoColor=white" alt="PHP"> <img src="https://img.shields.io/badge/SQL-4479A1?style=flat-square&logo=postgresql&logoColor=white" alt="SQL"> <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python"> <img src="https://img.shields.io/badge/Bash-4EAA25?style=flat-square&logo=gnubash&logoColor=white" alt="Bash">

**Frontend**  
<img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React"> <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js"> <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"> <img src="https://img.shields.io/badge/Radix%20UI-161618?style=flat-square&logo=radixui&logoColor=white" alt="Radix UI"> <img src="https://img.shields.io/badge/Capacitor-119EFF?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor">

**Backend**  
<img src="https://img.shields.io/badge/Node.js-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js"> <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express"> <img src="https://img.shields.io/badge/Firebase-DD2C00?style=flat-square&logo=firebase&logoColor=white" alt="Firebase"> <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase"> <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL"> <img src="https://img.shields.io/badge/pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="pgvector">

**Infra & delivery**  
<img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel"> <img src="https://img.shields.io/badge/Firebase%20Hosting-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase Hosting"> <img src="https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions"> <img src="https://img.shields.io/badge/Turborepo-EF4444?style=flat-square&logo=turborepo&logoColor=white" alt="Turborepo"> <img src="https://img.shields.io/badge/Cloudflare-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare">

**Quality & tooling**  
<img src="https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white" alt="Zod"> <img src="https://img.shields.io/badge/Sentry-362D59?style=flat-square&logo=sentry&logoColor=white" alt="Sentry"> <img src="https://img.shields.io/badge/RevenueCat-F25A5A?style=flat-square" alt="RevenueCat"> <img src="https://img.shields.io/badge/Doppler-3391FF?style=flat-square&logo=doppler&logoColor=white" alt="Doppler"> <img src="https://img.shields.io/badge/ESLint-4B32C3?style=flat-square&logo=eslint&logoColor=white" alt="ESLint"> <img src="https://img.shields.io/badge/Prettier-F7B93E?style=flat-square&logo=prettier&logoColor=black" alt="Prettier">

</details>

## Engineering practices

- **Typed contracts and boundary validation** are required for new or changed external inputs.
- **Test the behavior and the failure path** — a bugfix starts with a failing test that reproduces it.
- **Secrets stay out of source control** — builds and deploys receive them through environment configuration or managed secret stores; only public client configuration ships.
- **Authorization belongs server-side** — Firestore rules and Supabase RLS protect current privileged paths.
- **One fast CI check per app** keeps builds cheap: a green build merges, then deploys through the release gate and is verified live.
- **Conflicts are resolved before merge** — semantic conflicts stop for review and a new validation pass.
- **Accessibility & cross-platform** — semantic markup, keyboard paths, and Capacitor guards for native builds.

## Connect

<p align="center">
  <a href="https://github.com/rockeish"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
  <a href="https://www.linkedin.com/in/rockeish-mckenzie-p-e-8b83212a/"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn"></a>
  <a href="https://beyondvolatility.com"><img src="https://img.shields.io/badge/Portfolio-0b1220?style=flat-square&logo=safari&logoColor=white" alt="Portfolio"></a>
  <a href="https://parentpodapp.com"><img src="https://img.shields.io/badge/ParentPod-111111?style=flat-square&logo=appstore&logoColor=white" alt="ParentPod"></a>
  <a href="https://www.instagram.com/parentpodapp/"><img src="https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white" alt="Instagram"></a>
  <a href="https://www.tiktok.com/@parentpodapp"><img src="https://img.shields.io/badge/TikTok-000000?style=flat-square&logo=tiktok&logoColor=white" alt="TikTok"></a>
  <a href="https://x.com/ParentingP0fn9"><img src="https://img.shields.io/badge/X-000000?style=flat-square&logo=x&logoColor=white" alt="X"></a>
</p>

---

Last updated: 2026-12-12

<sub>App repositories are private — this work ships to production, not public forks. This entire page — copy, tables, and every animated SVG (light + dark) — is generated from data (<a href="data/projects.json">projects.json</a> + <a href="data/activity.json">activity.json</a>) by <a href="scripts/generate-showcase.mjs"><code>generate-showcase.mjs</code></a> and refreshed by a stamp-guarded local schedule. Short link to this page → <b><a href="https://github.com/rockeish">github.com/rockeish</a></b> · full portfolio → <b><a href="https://beyondvolatility.com">beyondvolatility.com</a></b>.</sub>
