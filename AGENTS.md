# MuseumLens AI — Repository instructions

## Mandatory language policy

English is the canonical language for project documentation, source code and identifiers, and engineering communication. Use English for comments, docstrings, diagrams, tests, CLI help, configuration, technical logs and errors, internal AI prompts, and commit messages. Write internal prompts in English and explicitly instruct the model to produce visitor-facing content in the requested language.

Preserve deliberate localization, original museum records, quotations, official credits, proper names, source identifiers, multilingual evaluation inputs, historical evidence, language-specific fixtures, approved prototype content and design references, and attribution and licensing requirements. Preserve frozen research artifacts and existing identifiers where renaming would break compatibility.

## Credential handling

Use authenticated CLI tools and operational scripts for credential-related work. Verify settings through metadata and let approved tools consume secrets directly. Target hosted projects explicitly to avoid linking workflows that download tokens. Never retrieve or print secret values, export hosted secrets, dump environments, enable authentication debugging, or use browser automation, desktop snapshots, screenshots, clipboard inspection, or graphical previews for credential work. Ask the owner to verify settings that cannot be checked safely. Credential creation and rotation belong to the owner.

## Development

- Deliver coherent increments. Group work from the same workflow, proceed independently within the authorized scope, and involve the owner only for consequential decisions, external or financial authorization, or genuine blockers.
- Prioritize complete, visually usable workflows. Use a small curated sample of real data to develop the interface early and let the owner try the workflows at the end of relevant milestones.
- Choose the simplest solution that satisfies the requirements. Justify increases in scope, effort, or complexity by their benefit to the visit, quality, security, cost, or maintenance.
- Implement and verify in the same session whenever possible. Focus tests on essential behavior and scale them to risk. Preserve security, data integrity, and financial controls. Avoid artificial coverage targets, repeated test suites, redundant review sessions, and extending milestones that already meet their acceptance criteria.
- Keep the application in `web/` and preserve the approved prototype, research caches, and local credentials. Reuse eligible data and vectors. Obtain authorization before incurring preparation or evaluation costs, and before provisioning or publishing where access has yet to be granted.

Consult the approved decisions and acceptance criteria. [Product](docs/PRODUCT.md) · [Architecture](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md)
