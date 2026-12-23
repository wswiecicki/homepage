---
title: 'Test orchestration'
order: 2
summary: 'A Kubernetes platform that runs Playwright and k6 at scale. Workers start on demand, the run is spread across them, and they scale back down when it ends.'
stack: ['AKS', 'KEDA', 'Terraform', 'FastAPI', 'Redis', 'Electron']
---

A platform for distributed functional and load testing on Azure Kubernetes Service. Workers start when a run needs them and scale back down when it's over, so product teams get large runs without owning a cluster. It has a FastAPI backend with Redis, and an Electron app for running tests in the cloud from the desktop.

Around it I worked on ephemeral test environments, a reporting service that merges results from different test tools, and the performance side of moving 80 applications to the cloud.
