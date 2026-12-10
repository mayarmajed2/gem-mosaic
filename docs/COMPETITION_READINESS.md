# GEM Mosaic — Competition Readiness, Business Case & Technical Assessment

> **Challenge:** Grand Egyptian Museum (GEM) Hackathon — *"Your GEM, Your Way"*  
> **Live Web App:** https://mayarmajed2.github.io/gem-mosaic/  
> **Interactive 3D Presentation:** https://mayarmajed2.github.io/gem-mosaic/presentation.html  

---

## 1. Business & Operational Case

### A. Estimated Implementation & Operating Costs (Assumptions Stated)

| Phase / Item | Estimated Range (USD) | Assumptions |
|---|---|---|
| **Pilot Setup (Phase 1 — 8–12 weeks)** | \$15,000 – \$35,000 | Production hardening, GEM brand/curatorial review of 30–50 anchor stops in EN/AR, security audit, and static QR signage print on physical tickets / gallery plaques. Zero new museum hardware required. |
| **Phase 2 Integration (Ticketing + Wi-Fi + Events API)** | \$25,000 – \$60,000 | Read-only integration with GEM ticketing webhook (passing ticket tier & entry slot), live event capacity API, and anonymized Wi-Fi AP density feed. Optional BLE beacons for hands-free check-in priced separately if chosen. |
| **Monthly Cloud Operating Cost (OpEx)** | \$300 – \$800 / month | Edge CDN + serverless API + PostgreSQL/Redis for up to ~15,000–25,000 daily visitors (PWA assets cached offline on visitor devices; zero per-request LLM cost during live routing). |
| **Ongoing Content Maintenance** | 0.5–1.0 FTE curator/editor | Updating temporary exhibitions (e.g., Art Cairo), seasonal hours, and daily workshop schedules via structured JSON/CMS templates. |

### B. Required Museum Data & Resources
- **Curatorial Content:** 30–50 curated anchor stops covering ~90% of visitor paths, each with bilingual (EN/AR) quick stories, Look Up prompts, and accessibility notes.
- **Spatial & Accessibility Verification:** Official elevator/ramp status, step-free route confirmation, and verified seating/restroom coordinates.
- **Operational Feeds (Phase 2):** Daily event schedule & capacity, dining/café opening hours, and temporary gallery closure flags.

### C. Integration Requirements
1. **Ticketing Integration:** Keep official turnstile admission QR completely separate. Print a dedicated GEM Mosaic QR on physical tickets (`?ticket=qr&gate=...`) and include a deep link (`?ticket=digital`) inside online e-ticket confirmations.
2. **Event & Facility Management:** Replace `GEM_DAILY_EVENTS` and `GEM_AMENITIES` in `artifacts/api-server/src/lib/gemExperiences.ts` with live GEM API adapters; the scheduling, conflict-detection, and replanning engines require zero architectural rewrite.
3. **Infrastructure & Maintenance:** Standard HTTPS PWA with Service Worker offline caching for thick-walled stone galleries where cellular signal drops.

### D. Potential Partnerships & Scalability
- **Partnerships:** LEGACY Development & Management (operations, workshops, dining), Egyptian tourism operators / ride-hailing drop-off coordination (Gate 2), and cultural festival organizers (Art Cairo, GEM Talks).
- **Scalability:** Modular stop/event schema allows adding new galleries, temporary exhibitions, additional languages (FR, DE, ES, JA, ZH), or sister museums without modifying the core planning or fairness engines.

### E. Value to GEM & Proposed Measurable Success Indicators (Pilot Targets)
*(Note: The indicators below are proposed pilot targets for a future GEM deployment, not claimed live visitor metrics.)*
- **Crowd Dispersion:** Track reduction in peak queue dwell at Tutankhamun Galleries by routing flexible visitors toward Khufu's Boats, Gardens, and quieter wings.
- **Commercial & Programming Uplift:** Track click-through and attendance uplift for workshops, HoloLens sessions, and GEM cafés/dining when surfaced contextually during rest moments.
- **Visitor Satisfaction & Inclusivity:** Track route completion rate, accessibility route usage, and post-visit satisfaction across families, short-stay visitors, and mobility-limited guests.
- **Repeat Visit Intent:** Track Chapter 2 keepsake return opens and seasonal exhibition re-engagement.

---

## 2. Working vs. Simulated Functionality Matrix

| Capability | Status | Details |
|---|---|---|
| **Ticket-Entry PWA (Zero Download / Zero Login)** | **Working** | URL params (`?ticket=qr`, `?ticket=digital`) & gallery plaque check-in (`?stop=<id>`) launch directly in browser. Official GEM ticketing API integration is proposed for Phase 2. |
| **Visual DNA & Mosaic Together (Shared Voting)** | **Working** | Independent per-member DNA vectors, cosine + centered-correlation affinity, Harmony Engine fairness scores, and verified route differentiation (6/6 distinct routes, 37–83% beyond a standard highlights tour). |
| **Scheduled Events Integration** | **Working Engine / Demo Schedule** | Arrival feasibility, time reservation, overlap detection, persistence across refresh, protection during replans, and unavailable-event fallback all run in real code. Daily schedule & pricing are clearly labeled demonstration data; adding to itinerary is explicitly marked **not a live reservation**. |
| **Contextual Dining, Rest & Accessible Restrooms** | **Working Engine / Demo Hours** | Context-aware recommendations based on remaining time, floor, children, accessibility, and upcoming scheduled events. Opening hours & price ranges are clearly labeled demonstration data. |
| **Living Journey Replanning (8 Triggers)** | **Working** | `less_time`, `more_time`, `tired`, `child_tired`, `hungry`, `spent_longer`, `accessible_route`, `avoid_crowds`, `skip`, `add_event`, `event_unavailable`, and Living DNA curiosity shifts — all preserving completed stops, exit walk buffers, and accessibility constraints. |
| **Indoor Positioning & Live Crowd Telemetry** | **Simulated / Manual (Phase 1)** | Phase 1 uses 1-tap arrival confirmation and gallery plaque QR check-ins (`?stop=`). Phase 2 connects anonymized GEM Wi-Fi AP density and optional BLE beacons. |
| **Offline Support & Session Persistence** | **Working** | Service Worker caches active journey & assets; `localStorage` persists journeys, completed stops, and scheduled events across refreshes and offline transitions, with explicit offline notices when server mutations require connectivity. |

---

## 3. Assessment Against Official Weighted Hackathon Criteria

*(Honest engineering & product assessment — no invented jury scores or fabricated usability studies.)*

| Criterion | Weight | Current Strength & Evidence | Remaining Limitations / Next Step |
|---|---|---|---|
| **Innovation & Creativity** | 20% | Ticket-as-entry (no app/login) + Mosaic Together shared-screen voting preserving individual DNA profiles inside one fair group journey. | Needs live on-site usability testing with real GEM families to validate 60-second voting target. |
| **Understanding of Visitor Problem** | 15% | Directly solves group compromise, 60–90 min time pressure, gate arrival confusion, fatigue/children's breaks, and accessibility barriers. | Arrival confirmation relies on 1-tap / plaque QR until Phase 2 Wi-Fi/BLE integration. |
| **GEM Content & Experience Alignment** | 10% | Covers Grand Hall, Grand Staircase, Tutankhamun, Khufu's Boats, Children's Museum, Gardens, HoloLens, workshops, dining, restrooms, and retail while respecting GEM's physical flow. | Event times, dining hours, and crowd levels use clearly labeled demonstration data pending official GEM feeds. |
| **User Experience & Personalization** | 20% | Context-aware 6-state mobile-first companion (Walking → Arrival → Discovery → Completion → Comfort → Replanning), EN/AR RTL parity, verified 6/6 distinct routes across curiosity profiles. | Requires curator review of all bilingual micro-copy before public launch. |
| **Technical Implementation** | 15% | Shared pure-TypeScript engines powering both Express API and static GitHub Pages demo; **104/104 automated unit & scenario tests passing** (56 backend + 48 frontend, including Scenarios A–E). | Production database & live webhook adapters prepared architecturally, awaiting GEM credentials. |
| **Feasibility & Scalability** | 10% | Zero-hardware Phase 1 pilot, ~\$300–\$800/mo cloud OpEx, 30–50 anchor stop curation model, clean adapter boundary for official GEM APIs. | Requires formal alignment with GEM IT & LEGACY operations for Phase 2 feeds. |
| **Accessibility & Inclusivity** | 5% | Wheelchair/step-free hard-constraint filtering, elevator routing, gentle walking pace, sensory-friendly breaks, same-floor accessible restrooms, and full Arabic RTL. | Needs screen-reader audit with assistive-tech users on mobile devices. |
| **Presentation & Prototype Demo** | 5% | Live interactive web app + interactive 3D presentation + exported 16:9 PDF & PowerPoint decks with honest simulation labeling. | Keep live pitch focused on one 3-minute family story rather than showing every screen. |

---

## 4. Competition-Ready 3-Minute Demonstration Sequence

1. **0:00 – 0:30 · One Ticket (Zero Friction):** Open the 3D presentation Slide 1 (`One Ticket. A Thousand Journeys.`). Emphasize: no app download, no account, gate barcode untouched.
2. **0:30 – 1:15 · Mosaic Together (Live Web App):** Open the live app (`?ticket=qr&mode=group`), tap avatars on one shared screen for John's family (4 distinct profiles), and watch the personalized family route assemble in real time.
3. **1:15 – 2:00 · Living Companion & Scheduled Event:** Show the Walking State → 1-tap **"Open Story Now"** (Look Up prompt encouraging eyes UP on the artifact) → open **What's On Today** and add **HoloLens Mixed-Reality (11:00 AM)** to the itinerary (explicitly noting it reserves time without faking a live booking).
4. **2:00 – 2:40 · Dynamic Adaptation:** Trigger **"My Children Are Tired"** + **"I Have Less Time"** (or **"Spent Longer Here +15m"**) — show completed stops preserved, HoloLens protected, contextual dining surfaced, and a clear 1-sentence explanation of what changed.
5. **2:40 – 3:00 · What GEM Gains & Phase 2:** Close on Slide 15 (*What GEM Gains*) + Slide 12 (*Phase 1 Zero Hardware → Phase 2 GEM Integration*).
