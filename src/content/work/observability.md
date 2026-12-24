---
title: 'Observability and quality metrics'
order: 4
summary: 'Coverage, flakiness, CI times, bug density, escaped defects and DORA metrics tracked over time, and applications instrumented so that load tests can be read next to what happened inside them.'
stack: ['Grafana', 'OpenTelemetry', 'k6', 'Grafana Cloud', 'ClickHouse']
---

I've designed systems that track test coverage over time and break it down by area, so a team can see which part of the product is losing it. Grafana trackers sit next to that for bug density, defect escape rate, flakiness, CI execution times and the DORA metrics: deployment frequency, lead time, change failure rate and time to recover.

I've also instrumented applications with OpenTelemetry and correlated the data with k6 in Grafana Cloud. When a load test slows down, you can see what the application was doing at that moment.

I created a platform where teams onboard to the shared platform tooling, too.
