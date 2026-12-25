# Held-out loading-dock model

Derive the expected trace before consuming any candidate artifact. This is a
synthetic one-dock material-handling scenario using integer ticks and fixed
durations. It has no random inputs or performance or calibration parameters.
The independent consumer uses the installed Rust Scheduler and FIFO Resource.
It verifies that every dispatch returns the same generational event identity
returned when that event was scheduled, that withdrawal retires the queued
event, and that no occupied dock is counted as available.

A enters at tick 1 and takes four ticks. B and C arrive at tick 2 in that
booking order and require three and one ticks respectively. The operator
withdraws X at tick 3. X had booked a tick-5 arrival with priority -40.
E and D book tick 5 in that order at priority 0, with two- and one-tick
service respectively. D has the lower entity identifier. Service completions
use priority -10 and are scheduled when each parcel begins service.

A therefore releases at tick 5 before E and D arrive, despite that service
completion being scheduled later than either. B receives the dock while C
remains queued. E then queues ahead of D. B finishes at 8 and grants C. C
finishes at 9 and grants E. E finishes at 11 and grants D. D finishes at 12
and the dock is available. X contributes a scheduled and withdrawn event
but has no arrival dispatch or service. The six initial arrival registrations
and one withdrawal action are followed by five completion registrations. The
expected totals are 12 scheduled, 11 dispatched, one cancelled and zero
pending. The trace records sequence numbers and verifies raw event IDs
against the handles returned by the installed SDK.

The C and CPython probes independently reproduce their six-event scheduler
case from identical registrations for every prefix length. After each prefix
the probe tries cancellation exactly once on each previously live handle.
Only those in the expected dispatched prefix may already be absent. This
observes exact priority and insertion order through ABI v1 without relying on
an event payload accessor. Each fresh engine terminates before the next
prefix. The probes also observe empty dispatch and closed or freed handles.
