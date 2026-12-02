# AI-SRE Engineering

Independent engineering and research into AI-assisted Site Reliability Engineering.

**Read it as a site: <https://krishnakvr.github.io/ai-sre-engineering/>**

## In short

An AI-assisted incident workflow and the SRE platform underneath it, built and run on a single rented
server. When a bad deploy degrades a service:

- An SLO alert starts an investigation. Nobody is involved.
- The investigation collects evidence and asks a small self-hosted language model one question.
- A pull request reverting the responsible commit is open **17 seconds after the alert arrives**.
- Nothing changes in the cluster until someone authorized for the service approves.
- A separate account merges, and recovery is confirmed from telemetry.

| Result | Measured |
|---|---|
| Alert to a fix ready for approval | 17 s |
| Drills where the right commit was named | 5 of 5 |
| Approval by someone not authorized | Refused and logged; nothing changed |
| Where the model runs | On the project's own laptop and server; no cloud AI API is called |

## Where to go

- [Executive Summary](src/executive-summary.md): the case study on 16 slides
  ([PDF](src/assets/docs/ai-sre-executive-summary.pdf)).
- The full write-up (introduction and ten chapters) is in draft and will be published later.
- To build the site locally: `mdbook serve`.

## Licence

Text and images are licensed under [Creative Commons Attribution 4.0 International](LICENSE).
