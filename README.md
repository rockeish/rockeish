By day, I lead reliability-compliance work in the energy sector. On my own, I build and run 11 live products with AI agents that work behind review and test gates.

**Try one:** <a href="https://kvsim.com/">Grid Lab in 3D</a> · <a href="https://engibyte-power-triangle.rockeish.chatgpt.site/">Move a power triangle</a> · <a href="https://reliefflowapp.com/stretches/desk">Take a desk break</a> · <a href="https://jalingo.beyondvolatility.com/press">Watch JaLingo</a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero.dark.svg">
  <img src="assets/hero.light.svg" alt="Rock, P.E. Energy reliability and compliance lead. Full-stack builder, web to mobile. 11 live products, 5,984 commits in 90 days, 18,986 commits all time, 2.6M source lines, 25 repositories, 1 engineer. As of 2026-12-31. Drawn as a transmission line feeding a city of 12 streets, one per product, with a tower for each week that had commits." width="100%" height="652">
</picture>

<p align="center">
  <a href="#portfolio">Portfolio</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#how-i-ship-with-ai">How I ship with AI</a> ·
  <a href="#flagships">Flagships</a> ·
  <a href="#more-products">More products</a> ·
  <a href="#stack-and-practices">Stack and practices</a> ·
  <a href="https://www.linkedin.com/in/rockeish-mckenzie-p-e-8b83212a/">LinkedIn</a>
</p>

## Portfolio

12 of 13 products shipped in the last 14 days.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/board.dark.svg">
  <img src="assets/board.light.svg" alt="Single-line diagram of the portfolio, with a curve of commits per week for each product over the 90 days to 2026-12-31. 5,984 commits across 12 products. The busiest week had 1,282; the latest had 699. Energy &amp; engineering: Grid Lab 1,554, EngiByte 697, Compliance OS 175. Consumer: ReliefFlow 743, JaLingo 597, Longevity 527, ParentPod 294, TheLoop 177, Brainloot not measured. Data &amp; analysis: RealInvestorX 549, Apex 326, Bid Spotter 198, JobPulse 147. 12 of 13 shipped in the last 14 days; quiet: Brainloot." width="100%" height="912">
</picture>

<details>
<summary>Exact numbers</summary>

| Product | Version | Shipped | 90 days | All time |
|---|---|---|--:|--:|
| **Grid Lab** | `v2.0.0` | Dec 31 | 1,554 | 1,554 |
| **EngiByte** | `v1.3.18` | Dec 31 | 697 | 876 |
| **Compliance OS** | `v3.43.15` | Dec 25 | 175 | – |
| **ReliefFlow** | `v2.4.2` | Dec 31 | 743 | 787 |
| **JaLingo** | `v1.2.4` | Dec 31 | 597 | 817 |
| **Longevity** | `v2.0.344` | Dec 31 | 527 | 1,700 |
| **ParentPod** | `v2.62.540` | Dec 31 | 294 | 3,041 |
| **TheLoop** | `v1.2.3` | Dec 31 | 177 | 841 |
| **Brainloot** | – | – | – | 5 |
| **RealInvestorX** | `v5.54.92` | Dec 31 | 549 | 1,836 |
| **Apex** | `v1.0.13` | Dec 31 | 326 | 1,289 |
| **Bid Spotter** | `v2.2.6` | Dec 31 | 198 | 295 |
| **JobPulse** | `v1.0.13` | Dec 31 | 147 | 174 |

<sub>All time: 18,986 commits and 2.6M source lines. Commits cover 24 of 25 repositories; source lines cover 24 of 25. A dash means no separate total. Nothing is estimated.</sub>

</details>

## Architecture

13 products on 2 back ends (Firebase and Supabase), 6 on the App Store and 7 on Google Play. They share one set of release controls. Follow a color from a back end, through its product, to the places people can open it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/map.dark.svg">
  <img src="assets/map.light.svg" alt="Map of 13 products from back end to audience. Each product has its own color, and each bar shows the mix of products behind it. Firebase runs Grid Lab, EngiByte, Compliance OS, ParentPod, Longevity, JaLingo, ReliefFlow, Brainloot, TheLoop, Bid Spotter, JobPulse. Supabase runs RealInvestorX, Apex. Web: all 13. Google Play: EngiByte, ParentPod, Longevity, JaLingo, ReliefFlow, RealInvestorX, Apex. App Store: EngiByte, ParentPod, Longevity, JaLingo, ReliefFlow, Apex." width="100%" height="544">
</picture>

## How I ship with AI

I run AI agents the way a grid runs protection: isolate, test, and energize only when every gate closes.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/system.dark.svg">
  <img src="assets/system.light.svg" alt="How a change ships, drawn as a protection scheme. Intent: I set the goal and the limits. Plan: One lead session splits the work. Build: Several agents at once, each in its own git worktree. Review: Risky changes get a second read. Test: CI on the exact commit. Live: Checked where people use it. Lanes: Cloud model, own worktree, Local model, small tasks. Fail a gate, nothing ships: one lane is drawn stopped at the test gate. A repeat mistake becomes a test." width="100%" height="512">
</picture>

- **Isolated work.** Each task gets its own branch and git worktree, so several agents build at once without editing the same files. Work in progress is capped.
- **The right model.** Frontier cloud models plan, build and review. Models on my own hardware take small text tasks a script can check, never money, sign-in or security.
- **Real gates.** Changes to money, sign-in, security rules or production data get a separate review of the actual diff. Nothing merges until CI passes on that exact commit.
- **Done means live.** A change counts once it is deployed and checked where people use it.
- **Some calls stay mine.** Spending, pricing, customer data and anything signed in my name.

<details>
<summary>Commands and shared standards</summary>

| Command | What it does |
|---|---|
| `/ship` | release gate: version, build, test, deploy, verify, update docs |
| `/git-sync` | rebase main and resolve mechanical conflicts with validation |
| `/repo-audit` | security, dependency, dead-code, a11y & perf sweep |
| `/new-app` | scaffold a repo with baseline standards, CI, security checks, and documentation |
| `/brain-maintenance` | maintain the knowledge base and reconcile the task hub |
| `/retro` | turn repeatable workflows into maintained tooling and checks |

Every repository starts from the same written standards: `architecture`, `coding-standards`, `typescript`, `react`, `security`, `git-workflow`.

</details>

## Flagships

**[Grid Lab](https://kvsim.com/)**. Fault a transmission line in 3D and watch protection and generators respond.  
<sub>React, TypeScript, Three.js, Vite, Firebase, Cloudflare</sub>

<details open>
<summary>How it works</summary>

**Simulation.** Power flow, faults and generator dynamics solve in the browser on the public 9-, 39- and 118-bus test cases. Fault a line or bus and watch the relays, governors, exciters and load shedding respond.

**Standards.** Teaching models cover NERC PRC-029-2 ride-through, PRC-019-2 coordination and BAL-003-2 frequency response.

**Evidence.** Results are checked against independent references: pandapower for power flow, SciPy for dynamics and a phase-domain fault solve. Values are labeled calculated, sourced or authored. It is for learning, not for operating a real system.

</details>

**[ParentPod](https://parentpodapp.com)**. A shared baby tracker for the whole care team.  
<sub>TypeScript, React, Vite, Capacitor, Firebase · [App Store](https://apps.apple.com/app/parentpod/id6759841193) · [Google Play](https://play.google.com/store/apps/details?id=com.parentpod.app)</sub>

<details>
<summary>How it works</summary>

**Problem.** Caring for a baby is a team sport, but the tools assume one logged-in parent.

**Architecture.** One React and TypeScript codebase ships to iOS, Android and the web through Capacitor. Entries save on the device first, in SQLite on phones and IndexedDB on the web, then sync through Firestore.

**Access.** Firestore rules enforce per-child access on the server and deny by default.

**Release.** Stripe on the web and RevenueCat in the app stores resolve to one entitlement. A version gate blocks outdated apps.

</details>

**[JaLingo](https://jalingo.beyondvolatility.com)**. A story game set in Jamaica. Choose a reply in Patwa, then reveal the English meaning. The Patwa awaits review by Jamaican speakers. Some voices are synthetic.  
<sub>Godot, C#, Next.js, Firebase · [App Store](https://apps.apple.com/us/app/jalingo/id6809227114) · [Google Play](https://play.google.com/store/apps/details?id=com.jalingo.app)</sub>

<details>
<summary>How it works</summary>

**Problem.** Phrase drills teach words. They don't teach what to say back.

**Architecture.** A Godot game in C#. Story and learning rules live in a C# library that runs and tests without the game engine.

**Delivery.** Kingston is walkable and the island map covers all 14 parishes. Parish packs download separately and must pass a signature check before they load.

</details>

## More products

### Energy & engineering

- **[EngiByte](https://engibyte.com/)**. A daily engineering quiz with short crash courses. A licensed engineer reviewed the Power PE question bank and worked problems. The mock exams and electrician questions were not part of that review.  
  <sub>TypeScript, React Native, Expo, Firebase · [Power triangle](https://engibyte-power-triangle.rockeish.chatgpt.site/) · [Worksheet](https://engibyte-power-triangle.rockeish.chatgpt.site/EngiByte-worksheet.pdf) · [App Store](https://apps.apple.com/us/app/engibyte/id6826589179) · [Google Play](https://play.google.com/store/apps/details?id=com.engibyte.app)</sub>
- **[Compliance OS](https://compliance.beyondvolatility.com/)** (parked). Maps NERC requirements to controls, evidence, gaps and review.  
  <sub>TypeScript, React, Firebase</sub>

### Consumer

- **[Longevity](https://longevity.beyondvolatility.com/)**. See what your days are doing to your energy.  
  <sub>TypeScript, Next.js, React, Capacitor, Firebase · [App Store](https://apps.apple.com/us/app/longevity-vitality-compass/id6826589586) · [Google Play](https://play.google.com/store/apps/details?id=com.longevity.health)</sub>
- **[ReliefFlow](https://reliefflowapp.com/)**. Guided stretching that fits the minutes you have.  
  <sub>TypeScript, Next.js, React, Capacitor, Firebase · [App Store](https://apps.apple.com/app/id6826588921) · [Google Play](https://play.google.com/store/apps/details?id=com.reliefflow.app)</sub>
- **[Brainloot](https://brainloot.beyondvolatility.com/)**. A free quick quiz. The reason comes after every answer, and you can duel a friend by link.  
  <sub>TypeScript, React, Firebase</sub>
- **[TheLoop](https://theloopsocial.fun/)** (parked). A private social app for people you already know. Not accepting new users.  
  <sub>TypeScript, React, Vite, Firebase</sub>

### Data & analysis

- **[RealInvestorX](https://realinvestorx.com/)**. Real-estate deal review with explicit assumptions.  
  <sub>TypeScript, React, Supabase · [Google Play](https://play.google.com/store/apps/details?id=com.realinvestorx.app)</sub>
- **[Bid Spotter](https://bidspotter.beyondvolatility.com)**. Government bids for energy and engineering firms, updated daily.  
  <sub>TypeScript, React, Vite, Firebase</sub>
- **[JobPulse](https://jobpulse.beyondvolatility.com/)**. Scheduling, estimates and invoices for small home-service crews.  
  <sub>TypeScript, React, Vite, Firebase</sub>
- **[Apex](https://apex.beyondvolatility.com/)**. Personal finance and retirement planning that runs on numbers you enter or import.  
  <sub>TypeScript, React, Vite, Supabase · [App Store](https://apps.apple.com/app/id6837826100) · [Google Play](https://play.google.com/store/apps/details?id=com.beyondvolatility.apex)</sub>

### Platform

- **[Beyond Volatility](https://beyondvolatility.com)**. The hub that indexes every product, with free calculators.  
  <sub>WordPress, PHP</sub>

## Stack and practices

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/languages.dark.svg">
  <img src="assets/languages.light.svg" alt="Languages by share of 2.6M lines of source: TypeScript 49%, JavaScript 30%, Python 14%, CSS 4.2%, PHP 1.1%, Other 1.5%." width="100%" height="212">
</picture>

**Languages:** TypeScript, JavaScript, Python, PHP, C#, SQL, Bash  
**Frontend:** React, Next.js, Vite, Tailwind CSS, Radix UI, Capacitor  
**Backend:** Node.js, Express, Firebase, Supabase, PostgreSQL, pgvector  
**Infra & delivery:** Vercel, Firebase Hosting, GitHub Actions, Turborepo, Cloudflare  
**Quality & tooling:** Zod, Sentry, RevenueCat, Doppler, ESLint, Prettier

- **Validate at the edge.** New or changed external inputs get typed contracts.
- **Reproduce first.** A bug fix starts with a failing test.
- **Authorize on the server.** Firestore rules and Supabase row-level security protect privileged paths.
- **Keep secrets out of git.** Builds and deploys read them from the environment or a managed store.
- **Keep CI fast.** One quick check per app. Green merges, then deploys through the release gate.
- **Resolve conflicts before merge.** Conflicts in meaning stop for review and a fresh test run.
- **Build for everyone.** Semantic markup and keyboard paths, with platform guards for native builds.

## Connect

**[LinkedIn](https://www.linkedin.com/in/rockeish-mckenzie-p-e-8b83212a/)** · **[beyondvolatility.com](https://beyondvolatility.com)** · ParentPod on [Instagram](https://www.instagram.com/parentpodapp/), [TikTok](https://www.tiktok.com/@parentpodapp), [X](https://x.com/ParentingP0fn9)

---

<sub>Data as of Dec 31, 2026. App repositories are private. Every word, number and figure here is generated from <a href="data/projects.json">projects.json</a> and <a href="data/activity.json">activity.json</a> by <a href="scripts/generate-showcase.mjs">generate-showcase.mjs</a>, refreshed by a stamp-guarded local schedule.</sub>
