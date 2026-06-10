# Carbon Footprint Awareness Platform

An intelligent, full-stack digital assistant designed to help individuals understand, track, and reduce their carbon footprint through daily action logging and personalized, context-aware AI diagnostics.

## 🌟 Vertical & Problem Statement
* **Chosen Vertical:** [Challenge 3] Carbon Footprint Awareness Platform
* **Objective:** Empower users to track their everyday carbon footprint through simple actions (transit, diet, energy usage) and provide personalized, real-world mitigation strategies to systematically lower emissions.

---

## 🛠️ Approach & Core Logic
This platform adapts an architectural diagnostics pattern—originally conceptualized for localized air quality monitoring and purification frameworks—and pivots it toward personal carbon tracking.

### 1. Incremental Data Processing (FastAPI + MongoDB)
Instead of overwhelming the client or processing pipeline with monolithic state tracking, the application breaks user input down into micro-logs. The FastAPI backend ingests daily metrics and immediately calculates net impact using standard emission coefficients:
* **Transit:** 0.2 kg CO2e per kilometer.
* **Diet:** 2.5 kg CO2e for high-carbon choices (e.g., meat-heavy meals).
* **Energy:** 0.5 kg CO2e per kWh consumed.

### 2. Personalized Diagnostics Engine
Once a log is processed, the system triggers an intelligent analysis loop:
* **Baseline Comparison:** The system tracks the user's footprint against a customizable personal baseline and local averages.
* **LLM-Powered Insights:** The system queries an agentic LLM context wrapper (via Claude Sonnet) to evaluate the day's primary emissions driver. It then dynamically generates 2–3 practical, context-aware reduction strategies.
* **Rule-Based Fallback:** If the LLM context is unavailable, a deterministic rules engine handles the diagnostics natively, ensuring 100% platform uptime.

### 3. Micro-Incentivization (Gamification)
To drive behavioral change, the platform computes a rolling 7-day average. When logged actions fall below their baseline, users scale an adaptive "Green Points" tier and streak counter, turning environmental accountability into an engaging habit loop.

---

## 💻 Tech Stack
* **Frontend:** React, Tailwind CSS (Clean, earthy, and responsive minimalist dashboard layout)
* **Backend:** FastAPI (Python), Pydantic (Strict data validation)
* **Database:** MongoDB (Flexible document schema for quick, uninhibited habit logs)
* **AI Layer:** Claude via Emergent Orchestration Engine

---

## 🚀 How It Works
1. **Calibrate:** The user inputs their baseline daily target and local averages on the dashboard.
2. **Log:** The user updates their daily transport, food, and energy metrics using a streamlined input component.
3. **Analyze:** The backend instantly maps the inputs against the database, triggers the diagnostics module, and displays an updated historical footprint line chart.
4. **Adapt:** The "Personalized Insights" panel populates live, actionable advice targeted directly at that day's heaviest emission sector.
