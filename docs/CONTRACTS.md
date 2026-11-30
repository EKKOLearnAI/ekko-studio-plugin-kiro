# Kiro plugin contract

Both the plugin and Agent IDs are `kiro`. The plugin implements Studio Agent API v1 for global and scoped single chat with streaming. Use [the SDK types](../sdk/src/agents.ts) and [the RPC contract](../contracts/plugin.json) for the boundary fields.

## Engine management

On macOS and Linux, Studio installs the upstream stable ZIP for the host architecture and Linux libc. It verifies the published size and SHA-256, extracts only the standalone binary and verifies its version before selecting it. The official vendor MSI and other external installations use the platform’s installer. `EKKO_KIRO_EXECUTABLE` takes precedence over detection.

Plugin data under `engine/` contains managed binaries. `current.json` selects a verified engine directory. An absent pointer allows external detection, and a null pointer indicates a removed managed installation. Upgrade checks the previously observed version and selects the verified replacement atomically. Removing an engine leaves Kiro’s native authentication and settings intact.

## Settings RPC

The Skill, MCP and configuration views use the same layout and actions as Cline. They read the native user-level `skills/`, `settings/mcp.json` and `settings/cli.json` under `KIRO_HOME` or `~/.kiro`. Writes compare the revision from the most recent read. Skill edits preserve companion files and other YAML frontmatter fields. The MCP editor preserves other entries and unrelated top-level fields. The JSON editors mask credentials and retain the corresponding existing value when the mask is kept. `native-login` produces the quoted login command or an empty command when the engine is missing.

The enabling Studio user and Profile own these RPCs, native credentials and engine changes. Runtime turns also check session ID, Agent ID and mode before using native state.

## ACP V3

- Launch uses `kiro-cli acp --agent-engine=v3`. The catalog reads the native session’s model options. Selected model and effort are confirmed against current ACP configuration. The catalog maps the standard authentication error to the Studio sign-in state.
- Each turn starts a fresh native session and passes the workspace, Studio history and authorized MCP entries. The configured Kiro model receives the turn. Project tools and trusted settings are evaluated by Kiro.
- Each run requests Kiro V3’s `allow-all` permission preset when opening its ACP session. If Kiro requests permission for an active turn, Studio selects the offered one-time allow option. Requests with an invalid option, an inactive session, or no one-time allowance are cancelled. Grants apply to that turn. The native Kiro policy and the Studio service account govern tool access.
- The plugin streams text, reasoning summaries and tool lifecycles, then returns the complete response once. It sends `session/cancel` on interruption and closes the process after the turn or startup timeout. Studio can estimate token usage when native counts are unavailable.
- Up to 32 attachments and 32 MiB per turn are resolved through authorized Studio APIs. Supported images are sent directly within a 6 MiB inline budget. Other inputs are staged in a private per-turn directory exposed to the native file tools. Staged files are removed at turn end.
- Studio supplies its transcript on subsequent turns. Kiro stderr and raw ACP errors are discarded.

## Scoped model relay

A scoped turn starts the native Kiro CLI V3 with client-owned authentication and private runtime and control-plane endpoint overrides. The relay publishes a single model for that turn and verifies the local bearer credential and bound model on each inference request. The ACP process receives the loopback key. The actual Studio lease is used by the relay when it calls the Studio Chat Completions endpoint.

The relay translates native messages, images and tool results to Studio requests and translates streamed text, tool calls and completion markers back into Smithy EventStream. Kiro continues to run tools through its native ACP session. The activating user and Profile can use the native Skills and MCP configuration in scoped mode. Other users get an isolated Kiro directory with their own run bindings and session inputs.

The plugin verifies that Kiro used the relay catalog before prompting. Scoped inference has been verified with the official Kiro CLI 3.5.0. Closing or cancelling the turn closes the relay and removes its profile directory. Studio supplies its transcript on later turns.

The editors use Kiro’s existing native configuration format from the first install.

## Agent management account and usage

Kiro whoami identifies the native account. The native /usage command supplies credit usage. Management checks the activating Studio account and Profile before probing the native engine. The SDK validates the account and quota projections. Credentials and raw CLI diagnostics stay outside the response.
