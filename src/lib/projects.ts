export const PROJECTS = [
    {
        id: 'exploratory-agent',
        title: 'Exploratory testing agent',
        text: 'Reads the code changes, plans what to explore, sets invariants, then drives the application and looks for ways to break them. PydanticAI, with the model served from Databricks.',
    },
    {
        id: 'quality-dashboard',
        title: 'Quality platform for engineering teams',
        text: 'Coverage, flakiness and release health in one place, on ClickHouse and OpenTelemetry. It started an organisation-wide effort on engineering metrics.',
    },
    {
        id: 'fine-tuning',
        title: 'Fine-tuned models',
        text: 'Swappable QLoRA adapters for an open-weight model, used for generating code in in-house frameworks, answering questions and debugging. Validated with DeepEval.',
    },
    {
        id: 'recorder',
        title: 'Browser and desktop recorder',
        text: 'Records a session that crosses from the browser to desktop applications and turns it into deterministic Playwright and NutJS code.',
    },
    {
        id: 'cloud-migration',
        title: 'Cloud migration of 80 applications',
        text: 'Performance comparison and regression testing before and after the move.',
    },
    {
        id: 'aem',
        title: 'Adobe Experience Manager on Google Cloud',
        text: 'Delivery pipeline for dynamic AEM content with performance, visual, functional, accessibility and component tests.',
    },
    {
        id: 'contract-chaos',
        title: 'Contract and chaos testing',
        text: 'Pact across Kubernetes microservices owned by five teams, plus injected latency, dropped packets and killed pods to test retries and circuit breakers.',
    },
    {
        id: 'kafka',
        title: 'Data quality on Kafka',
        text: 'Great Expectations on streaming data: schema, distributions, integrity and freshness, with alerting and quarantine for bad records.',
    },
    {
        id: 'reporting',
        title: 'Reporting service',
        text: 'Combines results from Selenium, Cypress, Playwright, Lighthouse, Axe and Vitest into one report. Azure Functions and Cosmos DB.',
    },
    {
        id: 'cypress',
        title: 'Quality gates for web platforms',
        text: 'Cypress, Vitest, visual and model-based tests in GitHub Actions, blocking defects before production.',
    },
    {
        id: 'selenium',
        title: 'Selenium and Java frameworks',
        text: 'A few years of extending, debugging and supporting frameworks used across a company, including onboarding the teams that used them.',
    },
    {
        id: 'bluetooth',
        title: 'Bluetooth device app',
        text: 'Pairing, dropped connections and data sync tested against the real device, down to analysing the BLE traffic.',
    },
];
