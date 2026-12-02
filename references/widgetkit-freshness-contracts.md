# WidgetKit freshness contracts

Favorable’s JavaScript engine is the sole recommendation authority. WidgetKit reads the App Group snapshot; it does not run habit eligibility, scheduling, weather, or recommendation logic. Opening or foregrounding Favorable can recompute and republish; WidgetKit’s own reload does not generate new data.

## Three distinct deadlines

| Field | Meaning at the boundary |
| --- | --- |
| `nextRefreshAt` | Soft request to read again. The card does not become stale merely because this date passed. |
| `nextWave.freshUntil` | Stop presenting the original timing claim and detail. Without a valid retention deadline, stop showing the habit. |
| `nextWave.retainUntil` | Optional hard deadline for showing the last-suggested identity. At this date, show progress only. |

`expiresAt` (local midnight) still expires the whole snapshot. Dates are exclusive; `nextRefreshAt <= freshUntil <= expiresAt`. If present, `retainUntil` must be later than `freshUntil` and no later than `expiresAt`. WidgetKit schedules entries at the context/habit boundaries and at midnight; the OS controls when they are rendered and when a reload runs.

## What the producer may retain

The existing semantic/context deadline still includes the applicable phase, observed-source and transient-cue boundaries. Forecast copy also stops when its source expires, the cited comparison starts, the cited interval ends, or the current forecast hour ends, as applicable. The earlier bound wins. These values are app-authored; recommendation metadata and forecast evidence never enter the snapshot.

A last-suggested identity may cross a phase or context deadline only for an already selected, open, ordinary habit with an indoor/either setting, no environmental rhythm or daylight constraint, and no alternate-version dependency. The selected habit's effective time window, authored full-fit cutoff and local midnight still apply. Outdoor, solar, environmental, closing and transient guidance are not extended. The retained presentation has the original title, target and icon, labeled **Last suggested**, with no stale detail or “now” claim.

When a newer publication has no eligible habit, or the selected habit is now missing from the scheduled rows or marked complete, the widget does not reuse an older record or select a replacement. Completion and archive changes are known only when published to the App Group. There is no promise of new weather or independent background re-evaluation. Extending environment-dependent habits would require a separate, explicit safety policy; this candidate does not do it.

## Empty state and compatibility

Both families use progress (or **Progress unavailable** if the snapshot itself is invalid or missing), without any open-app CTA. The placeholder does not invent a habit or progress count. The medium widget's **View habit** affordance is only for an actual habit; default widget tap-to-open is unchanged.

This is an additive schema-v1 field. A new reader treats old snapshots without `retainUntil` as expiring at their original context deadline. A supporting incomplete habit row is required for retention. An old reader ignores the optional field and continues to stop at `freshUntil`. App Group, filename, bridge schema check and size limit are unchanged.
