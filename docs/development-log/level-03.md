# Level 03 — Event Correlation Engine

## Objective

Move beyond isolated event detection by introducing an event correlation engine capable of identifying attack patterns across multiple security events.

---

## Features Implemented

- Event history buffer
- Rolling event window
- Correlation Engine
- Incident detection
- Brute force correlation
- Incident generation
- Threat escalation

---

## Cybersecurity Concepts

- Event Correlation
- Incident Detection
- Multi-Stage Attacks
- Correlation Rules
- Security Analytics

---

## Correlation Logic

Current correlation scenarios:

- Multiple WARNING events
- WARNING + CRITICAL event combination
- Automatic incident creation
- Threat level escalation

---

## Files Modified

- js/engine.js
- js/app.js
- js/ui.js

---

## Skills Demonstrated

- Correlation Engine Design
- Event Buffer Management
- Detection Engineering
- Incident Correlation
- JavaScript Architecture

---

## Outcome

The SIEM is now capable of correlating multiple security events instead of treating each log independently. This significantly improves the realism of the detection process and better reflects how modern Security Operations Centers identify active attacks.

---

## Next Step

Introduce infrastructure monitoring by adding simulated system health metrics such as CPU usage, memory consumption and system load.