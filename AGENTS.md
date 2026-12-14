# Instruction compliance

Before editing files or running commands, read the applicable AGENTS.md files and briefly identify the rules relevant to this task. Before every verification run, confirm that the runtime, dependencies, temporary paths, caches, and output locations comply with those rules.

# Local checks and temporary files

- These rules apply to verification runs performed by agents. Keep `.claude-tmp/` overrides in the agent's invocation; do not bake them into npm scripts or default tool configuration. Normal developer commands should use the tool's normal paths, including `coverage/` for Jest coverage reports.
- Run tests, linting, formatting, type checks, and other verification from this repository, using its installed dependencies.
- Before running any agent-run Node command, always read `.claude-tmp/node-path` and use the existing Node executable recorded there, even if Node is available on `PATH`. This Git-ignored local file must contain one absolute path to the developer's existing Node executable. Read it as plain text, confirm the path is absolute and executable, and invoke it directly with the path quoted; do not source or evaluate the file. Keep machine-specific paths out of this shared file.
- If `.claude-tmp/node-path` does not exist, ask the user to run `mkdir -p .claude-tmp` followed by `command -v node > .claude-tmp/node-path` from this repository in their normal terminal. Wait for the file before running Node commands; continue independent work when possible. If the file is empty or invalid, ask the user to regenerate it after making Node available in their normal terminal.
- Do not fall back to Node on `PATH`, a different runtime, or a claude bundled runtime, and do not install another Node.
- Set `OPENSSL_CONF=/dev/null` for agent-run Node commands to avoid reading the system OpenSSL configuration. Keep this override out of npm scripts and default tool configuration.
- If this Node executable becomes unavailable, report the problem instead of choosing another runtime.
- Use the repository's `.claude-tmp/` directory for all check-related temporary files, caches, logs, reports, and generated output. Create needed subdirectories there. Do not create separate caches such as `.jest-cache/` at the repository root.
- Before running checks, set `TMPDIR` to the absolute path of this repository's `.claude-tmp/` directory. Also configure tool-specific cache/output flags; `TMPDIR` alone does not redirect every tool.
- For Jest, use `--cacheDirectory=./.claude-tmp/jest --watchman=false`; when collecting coverage, also use `--coverageDirectory=./.claude-tmp/coverage`. These flags can be passed through `npm test --`. For ESLint with caching, use `--cache-location ./.claude-tmp/eslint.cache`. For TypeScript checks, use `--noEmit`; if incremental checking is enabled, use `--tsBuildInfoFile ./.claude-tmp/tsconfig.tsbuildinfo`.
- Keep temporary artifacts inside `.claude-tmp/` when troubleshooting permission failures. Do not delete the entire directory or pre-existing contents; clean up only files created for the current task when needed.

## Dependency and pod installs

- Do not run `npm install` (or any other package install, including `npm ci`, `yarn`, `pnpm`, or `bun` installs) or `pod install` from an agent session. The developer runs these steps personally. If a task needs new or changed dependencies, edit nothing to get around this: stop, tell the developer the exact command to run, and wait for them to confirm before continuing.
- Reading installed packages, `git` inspection, and verification runs that use the existing `node_modules/` are still fine.

## Commits

- Never create git commits for the developer. The developer reviews all code changes personally and commits them themselves. Leave changes in the working tree, and don't stage, commit, amend, or push unless the developer explicitly asks for that specific action.
