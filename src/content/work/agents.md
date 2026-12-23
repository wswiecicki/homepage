---
title: 'Agents'
order: 3
summary: 'Agents that write tests, repair flaky ones and merge pull requests by risk tier, and the knowledge graph of code, tests and failures they work from.'
stack: ['Claude Code', 'Neo4j', 'OpenTelemetry', 'ClickHouse', 'Langfuse', 'Buildkite']
---

This is most of my work today, at a B2B SaaS company that deploys to production on every merge. I've built agents that generate tests and find gaps in coverage, one that investigates and repairs flaky tests, and pull request agents that merge a change on their own when its risk tier allows it.

The tiers come from a Neo4j graph of the application code, its tests, their failures and the CI data. Healers, reviewers and planners all query the same graph, which is a lot cheaper than letting each of them read the repository again.

I also design the telemetry for the whole fleet. Every case is followed from detection to a verified outcome, and "not sure, left it alone" is recorded as an outcome too.
