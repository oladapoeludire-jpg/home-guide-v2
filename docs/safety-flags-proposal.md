# Safety flags: proposal (not applied)

Written 2026-12-02 for Dapo's review of 7161a83, item 4.

**Applied 2026-12-03** (Dapo's review of 6d3910c): the 11 tasks below plus humid-season-humidity-check lost the flag; the other 12 health tasks keep it. The rule is in `docs/engine-spec.md` §3.3a. pipe-freeze-warning is now kept by a climate rule instead (§3.4).

## Why AC spring startup and the roof check are marked safety today

Neither task protects people. Their "why" lines are about the home:
- **AC spring startup:** "Dirty coils and blocked airflow make the AC work harder and cool less."
- **Roof check from the ground:** "A lifted shingle or cracked vent boot is a cheap fix…"

They were flagged because **doing** the job carries a hazard:
- **AC:** the ESA source supports "Electric shock from a powered outdoor unit while cleaning it." The steps already say to turn off the power first.
- **Roof:** the Maine EMA, CCOHS and CPSC sources support "Falls from the roof." The task is done from the ground, which removes that hazard.

That rule was applied across the data: a task got the flag when the job itself has a risk, not when it keeps people safe. I agree with you that neither is a safety task.

## Proposed rule

**A task is safety when skipping it puts people at risk:** fire, carbon monoxide or gas, electric shock, injury, poisoning or contaminated water. A hazard in doing the job belongs in the steps ("turn off the power first", "stay off the roof"), not in the flag.

## Proposed: remove the flag (11 tasks)

These protect the home, not people:

| Task | Why it isn't safety |
|---|---|
| ac-spring-startup | Efficiency and cooling. The shock risk is in the steps. |
| roof-ground-inspection | Leaks. It's done from the ground. |
| roof-pro-inspection | Leaks. A roofer does the risky part. |
| flat-roof-inspect | Ponding and leaks. |
| skylight-check | Leaks. |
| soffit-fascia-check | Rot and animals in the attic. |
| shed-check | Leaks and rot. Fuel storage is a small part of the steps. |
| garage-door-tuneup | Noise and wear. The safety part is its own task, garage-door-safety-test, which keeps the flag. |
| flood-season-prep | Limits flood damage and speeds up claims. |
| pipe-freeze-warning | Burst pipes. |
| gutter-clean | Overflow, rot and ice dams. Its "why" also mentions dry leaves catching embers; the wildfire tasks cover that. |

## Your call: tasks that protect health (13)

These protect people, but less directly. My recommendation is in the last column.

| Task | What it protects against | Recommend |
|---|---|---|
| basement-moisture-check | Mould (Health Canada source) | Keep |
| crawlspace-inspect | Mould and damp air rising into the home | Keep |
| humid-season-humidity-check | Mould, allergies and asthma | Remove: it's a comfort check |
| rodent-proofing | Droppings can spread hantavirus | Keep |
| pool-water-check | Bacteria, skin and eye irritation | Keep |
| hot-tub-filter | Bacteria in warm water | Keep |
| well-cap-inspect | Contaminated drinking water | Keep |
| generator-service | Carbon monoxide and back-feeding power lines | Keep |
| chimney-exterior-check | Embers landing on the roof (spark arrestor) | Keep |
| oven-range-check | Grease fires and gas burners | Keep |
| baseboard-heater-clean | Curtains or furniture touching a heater | Keep |
| tree-check | Falling branches in storms | Keep |
| after-heavy-snow-roof | Roof collapse under heavy snow | Keep |

The other 42 safety tasks (alarms, gas, electrical, radon, lead, dryer vent, wildfire and so on) clearly protect people and keep the flag.

## What changes if the flag comes off

The flag does more than add a badge:
- **"Not sure" answers:** a safety task is never hidden by a "not sure" answer. Without the flag, it can be.
- **Seasonal tasks with no season:** a safety task is kept on a yearly date, and other tasks are dropped. pipe-freeze-warning is the known case (architecture.md).
- **Start here and the monthly email:** safety tasks win ties in the next 30 days and come first in the monthly email. The order changes.
- **Badges:** the Safety badge goes from the PDF, the log, the calendar and the emails.
- **Subject lines:** "April: 6 jobs for your home, 1 for safety" counts fewer safety jobs.

When you approve a list, I'll change the data, re-run the golden plans and list every date or task that moves.
