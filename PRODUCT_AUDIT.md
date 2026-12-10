# GEM Mosaic — Ruthless Product Audit, Feature Pruning & Hackathon Winning Strategy

**Date:** December 10, 2026  
**Scope:** Full repository inspection, live runtime verification, feature scoring, ruthless pruning, and competition strategy for the Grand Egyptian Museum (GEM) Hackathon ("Your GEM, Your Way").

---

## 1. The Real Product (One-Sentence Core Value Proposition)

> **GEM Mosaic turns a 490,000 m² museum into a personal, zero-login, offline-resilient companion that learns what moves you in 3 visual taps, balances solo or group interests fairly, guides you step-free with real monument photography on GEM's architectural plan, and keeps your eyes on the artifacts—not the screen.**

### Why GEM Mosaic Is Fundamentally Different
- **vs. Traditional Museum Audio Guide:** Traditional guides broadcast one linear script to every visitor. GEM Mosaic models 6 aesthetic/curiosity dimensions in ~15 seconds without questionnaires and adapts route selection, story lens, reading depth, and walking pace for solo visitors and mixed groups.
- **vs. Generic AI Chatbot:** Chatbots demand typing, hallucinate historical facts, fail on weak museum Wi-Fi, and glue visitors to screens. GEM Mosaic uses a **deterministic, zero-LLM** uncertainty-aware Bayesian-style estimator (`dnaEngine.ts`) over curator-verified museum data (`gemData.ts`)—instant, explainable, offline-capable, and historically grounded.
- **vs. Google Maps:** Google Maps knows outdoor roads, not multi-floor indoor museum accessibility, narrative pacing, group fairness across ages, or live fatigue/dining replanning.

---

## 2. Before-and-After Product Assessment

### Before Pruning (Observed Issues)
- **Excessive Onboarding Friction:** `/discover` had grown into a **6-step questionnaire** (1,535 lines: Who → Time → Mode → Comfort → Visual DNA → Preview) asking visitors to configure group type, visitor origin, returning status, time, dining, 11 visit modes, and comfort sliders *before* seeing the signature Visual DNA experience.
- **Redundant Home Screen:** `/` duplicated Solo/Group entry cards directly above 8 Visitor Category cards, followed by duplicate Gates, Highlights, and "How It Works" sections that already lived on `/explore`.
- **Cluttered Top Navigation:** The visitor header exposed 7 controls including a bright red **Jury Demo** pill, **Insights** (internal museum operations dashboard), and a technical **LIVE** health dot alongside visitor navigation.
- **Overcrowded Map & Cartoon Primitives:** The 3D map originally used blocky low-poly primitives (`BoxGeometry`/`ConeGeometry`) and stacked 4 rows of floating pills, 3 camera buttons, and a duplicate stop-pill strip over the canvas.
- **Vertical Stacking on Journey:** `/journey/:id` stacked hero banner, live card, map, timeline, harmony breakdown, and keepsake CTA in a single long scroll.

### After Ruthless Pruning (Implemented & Verified)
- **2-Step Onboarding (`/discover`):** Opens immediately on the **3-round Visual DNA** visual picker (~15 seconds), followed by a single-screen **Start Visit** card (Time + 3 optional toggles + Start). Deleted 22 KB of dead multi-step survey code (`onboarding-steps.tsx`).
- **Focused Home (`/`):** Clean 3-part layout: Hero with direct Solo/Group/Resume CTAs → 8 research-backed Visitor Category cards → compact Zero-Login + Chapter 2 code bar.
- **Calm 3-Tab Visitor Navigation:** Header pruned to **Arrive · Discover · Explore** + **Comfort** + **EN / العربية**. **Jury Demo (`/jury`)** and **Simulated Insights (`/insights`)** moved to a subtle judge-accessible footer strip (still 1 click away, zero visitor distraction).
- **Real Photographic 3D/2D Map:** Replaced all cartoon shapes with museum-framed real GEM monument photography standing on GEM's official `gem-site-plan.png`, pruned floating controls to 1 search bar + 3 pills (`Confirm location` · `City Traffic` · `Safe Exit`) + 1 `Recenter` button.
- **3-Tab Journey Companion (`/journey/:id`):** Reorganized into **Now** (current stop + inline **Look Up · Spot the Detail** + audio + next), **Site map** (full-screen GIS map), and **Route** (timeline + Harmony + Keepsake).

---

## 3. Feature Decision Matrix (Weighted Scoring Model)

Scoring weights: Problem Relevance (25%), Visitor Value (20%), Innovation & Differentiation (15%), UX & Personalization (15%), Technical Reliability (10%), Feasibility & Scalability (10%), Demo Value (5%).

| Feature | Score (/100) | Decision | Penalty / Risk | Reasoning & Impact |
|---|---:|---|---|---|
| **3-Round Adaptive Visual DNA (`dnaEngine.ts`)** | **95** | **KEEP** | None | Core differentiator: zero-text, zero-LLM active pairwise preference estimator. Takes ~15s and produces explainable 6D vectors. |
| **Fairness-Aware Group Harmony (`journeyEngine.ts`)** | **93** | **KEEP** | Jargon risk | Directly solves mixed-age family/group conflict (avg + min utility fairness, Crossroads & Your Moment). Kept algorithm intact; simplified UI labels. |
| **Inline "Look Up · Spot the Detail" + Audio** | **92** | **KEEP** | None | Directly combats screen fatigue and anchors digital stories to real physical details on GEM artifacts. |
| **Step-Free Multi-Floor GIS Routing & Emergency Safe-Exit** | **90** | **KEEP** | Simulated indoor positioning | Hard-constraint Dijkstra routing across L1/L2 via panoramic elevators (verified by 100% node-pair unit tests) + 1-tap Safe Exit / First-Aid / Assembly override. Clearly labeled as simulated demo. |
| **Dynamic Live Replanning (Tired / Hungry / Less Time / Crowds)** | **89** | **KEEP** | Simulated crowd levels | One-tap mid-visit adaptation with non-mutating preview while preserving completed stops and hard accessibility constraints. |
| **Real Photographic 3D + 2D GEM Floorplan Map** | **87** | **IMPROVE** | WebGL fallback needed | Replaced cartoon geometry with real GEM photography on official `gem-site-plan.png`; automatic 2D SVG fallback keeps it 100% reliable. |
| **Zero-Login + Offline Service Worker Cache** | **86** | **KEEP** | Offline writes deferred | Essential for GEM's thick stone halls; cached journeys and map textures reload cleanly without signal. |
| **Bilingual EN / AR RTL + Comfort Accessibility Drawer** | **85** | **KEEP** | None | 100% EN/AR key parity (unit-tested), large text, high contrast, reduced motion, step-free defaults. |
| **Mosaic Keepsake + Chapter 2 QR Code** | **82** | **KEEP** | Low | Memorable closing artifact comparing initial vs. evolved Visual DNA and driving repeat visits without accounts. |
| **8 Visitor Category Quick-Start Cards (`/`)** | **80** | **SIMPLIFY** | Was duplicated with Solo/Group cards | Removed duplicate Solo/Group boxes above them; cards now jump straight into tailored `/plan` presets. |
| **Jury Demo Mode (`/jury`, 7 live scenarios)** | **76** | **SIMPLIFY** | Distracted real visitors in header | Moved from bright red top-nav pill to subtle footer link; still 1 click away for judges and runs through the live engine. |
| **Simulated Museum Operations Analytics (`/insights`)** | **72** | **DEFER / DEMOTE** | Not a visitor feature | Kept accessible in footer with explicit "Simulated Operational Intelligence" badge; removed from primary visitor nav. |
| **6-Step Pre-DNA Onboarding Survey (`onboarding-steps.tsx`)** | **38** | **REMOVE** | High friction (-25) | Forced visitors through 4 survey screens before Visual DNA. Removed completely; replaced with 2-step flow. |
| **Home Page Duplicate Gates / Highlights / How-It-Works** | **42** | **REMOVE** | Redundancy (-20) | Duplicated `/explore` and bloated `/`. Removed from Home. |
| **Map Category Filter Pills, Duplicate Start Pill & Extra Camera Buttons** | **45** | **REMOVE** | Visual clutter (-20) | Obstructed the 3D monuments. Removed; search bar handles all filtering. |
| **Generative LLM / Eye-Tracking / Subconscious Claims** | **25** | **REMOVE / AVOID** | Scientific & latency risk (-35) | Explicitly excluded. Zero-LLM deterministic scoring + transparent manual choices eliminate hallucination and privacy criticism. |

---

## 4. Before-and-After Visitor Scenario Verification

| Scenario | Before Pruning | After Pruning |
|---|---|---|
| **Sameh — Solo Explorer (90 min)** | 6 onboarding steps + cluttered home + long scrolling journey page | **2 steps (~20 sec)** → 3 visual taps → tailored solo narrative thread → clean `Now` tab with Look Up & audio |
| **John & Family (3 visitors, 1 phone, 2 hrs)** | 6 steps + per-member sub-forms with 10 toggles each | Pass-the-phone nickname + age pill → 3 visual taps each → Fairness-Aware Group Harmony route with balanced stops & 1-tap "Need Rest / Hungry" replanning |
| **Wheelchair / Senior Visitor** | Buried across Step 4 Comfort + Step 5 member flags | 1-tap **Seniors & Comfort** card on Home OR 1-tap `Step-free elevators` pill on Step 2; hard-enforced 0-stair elevator routing across L1/L2 |
| **First-Time International Tourist** | Confused by "Jury Demo", "Insights", and 11 visit modes | Clean 3-tab nav (`Arrive · Discover · Explore`), instant **EN / العربية** toggle, real monument photos on GEM's floorplan |

---

## 5. Adversarial Jury Review (Honest Answers)

1. **What is genuinely implemented vs. simulated?**
   - **Real & Live:** 6D uncertainty-aware Visual DNA estimator, multi-constraint solo & Fairness-Aware group route optimizer, 5-level historically grounded bilingual content, multi-floor Dijkstra GIS routing with hard step-free elevator enforcement, Emergency Safe-Exit routing algorithm, dynamic replanning with preview, PostgreSQL persistence, offline Service Worker caching, and EN/AR RTL localization.
   - **Explicitly Simulated (Labeled in UI):** Live crowd density heat levels (`City Traffic`), walking progress simulation on the indoor map (since GEM does not expose public BLE/UWB beacons), emergency sensor feeds, and `/insights` museum operations metrics.
2. **Why deterministic algorithms instead of an LLM?**
   - Zero hallucination risk on Egyptological facts, <20 ms response time, zero per-visitor API cost at 5M+ annual visitors, 100% explainable weights, and full offline resilience.
3. **Why real photographic 3D plinths + 2D SVG fallback?**
   - Visitors recognize actual monuments (Ramesses II, Hanging Obelisk, Khufu's Boat) instantly instead of decoding abstract boxes; devices without WebGL fall back seamlessly to the 2D photographic floorplan.

---

## 6. Subjective Estimated Jury Impact (Expert Estimate — Not Guaranteed)

| Official Criterion | Weight | Before (Est.) | After Pruning (Est.) | Key Driver |
|---|---:|---:|---:|---|
| Innovation & Creativity | 20% | 17/20 | **18.5/20** | Visual DNA + Group Harmony + Look Up stand out without gimmicky clutter |
| Understanding the Visitor Problem | 15% | 12.5/15 | **14/15** | Eliminated onboarding fatigue and screen-time bloat |
| GEM Content & Experience Alignment | 10% | 8.5/10 | **9.5/10** | Real GEM monument photography on official site plan + verified gates |
| UX & Personalization | 20% | 13.5/20 | **18/20** | Biggest gain: 6 steps → 2 steps, 3-tab Journey, uncluttered 3D map |
| Technical Implementation | 15% | 13.5/15 | **14/15** | 64/64 passing automated tests, strict TypeScript, offline SW cache |
| Feasibility & Scalability | 10% | 8.5/10 | **9/10** | Zero-LLM, zero-login, honest simulation boundaries |
| Accessibility & Inclusivity | 5% | 4.5/5 | **5/5** | Verified 0-stair elevator graph, EN/AR RTL, Comfort drawer, voice nav |
| Presentation & Prototype Demo | 5% | 3.5/5 | **4.5/5** | Focused 3-minute live flow + 1-click `/jury` scenarios |
| **Total (Subjective Estimate)** | **100%** | **81.5/100** | **92.5/100** | *Subjective expert estimate for prioritization only* |

---

## 7. Focused 3-Minute Competition Demo Strategy

1. **0:00–0:30 — The Problem & Zero-Friction Entry (`/`):** Show the clean Home page, highlight zero login, tap **Personalize My Visit**.
2. **0:30–1:00 — 3-Round Visual DNA (`/discover`):** Complete 3 visual taps in 15 seconds, reveal the derived Explorer Title & 6D radar, tap **Start My Journey**.
3. **1:00–1:45 — Calm Companion & Anti-Screen-Fatigue (`/journey/:id`):** Show the 1-screen **Now** tab, tap **I spotted it — Reveal & stamp tile** on **Look Up**, and trigger a live **Adjust route** ("Tired / Need Rest") replan.
4. **1:45–2:30 — Real Photographic 3D GIS Map & Emergency Protocol (`?tab=map`):** Orbit the real GEM monuments on `gem-site-plan.png`, toggle **City Traffic**, and trigger **Safe Exit** to demonstrate instant step-free crisis routing avoiding congested galleries.
5. **2:30–3:00 — Group Fairness (`/jury`) & Keepsake (`/keepsake/:id`):** Open **Jury Demo** from the footer to launch the 3-person family scenario (showing live **Group Harmony**) and conclude on the **Mosaic Keepsake** with the **Chapter 2 QR code**.

---

## 8. Remaining Limitations & Future Roadmap

- **Current Limitations:** Indoor positioning uses manual landmark confirmation ("Confirm location") and simulated walk preview until GEM exposes Bluetooth/UWB beacons; live crowd levels and `/insights` metrics are simulated; offline stop-completion sync queue is deferred.
- **Future Roadmap (Post-Hackathon):** (1) Official GEM BLE/Wi-Fi RTT indoor positioning integration, (2) Real-time crowd & ticketing API feed, (3) Background IndexedDB sync queue for offline Look Up stamps, (4) Curated multi-language audio packs beyond EN/AR (FR, DE, ZH, JA).
