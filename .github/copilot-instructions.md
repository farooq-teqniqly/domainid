# GitHub Copilot repository instructions

Mirrors `.pr_agent.toml`'s `[pr_reviewer].extra_instructions` -- keep the two in sync.

Respect these deliberate conventions and do not flag them as defects:

- The repo holds three independent libraries: go/, dotnet/ and js/. Each follows its own
  language's conventions; do not suggest sharing code or making their APIs identical.
- js/ is TypeScript on purpose, although js/CLAUDE-baseline.md prescribes vanilla JavaScript;
  js/CLAUDE.md overrides it.
- src/ in js/ must not use Node-only APIs: the package also runs on Cloudflare Workers.
- C# classes and structs use explicit constructors with _field backing fields, not primary
  constructors (IDE0290 is off). Records are exempt.
- xUnit test classes are public sealed on purpose: a framework must discover them.
- Named exports are preferred over default exports in js/, except in tool config files.
- Underscores in test names are deliberate in all three languages.
