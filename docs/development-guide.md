# Development Guide

Follow this guide together with [AGENTS.md](../AGENTS.md).
Work scope, protected files, Git, deployment, and environment restrictions are
defined there. This guide does not grant permission to change protected areas.

Setup and execution commands are maintained in [README](../README.md).
This guide defines code standards and verification criteria.

## Next.js And Runtime Boundaries

Before changing framework-specific code, read the relevant installed guide in
`node_modules/next/dist/docs/`. Follow current conventions and deprecation notices.

Prefer Server Components. Use `"use client"` only for hooks, browser APIs,
event handlers, client state, or client-only libraries.

Keep interactive parts in small Client Components rather than moving an entire
page or large tree to the client. Do not import server-only code into Client
Components or pass non-serializable values across the boundary.

Keep tokens and secret environment variables on the server. Preserve the cookie,
refresh, Origin, CSRF, and ingress checks applicable to the affected BFF flow.

Local, development, preview, and production settings are distinct. Do not silently
substitute another environment or enable an external integration to make a local
screen work.

## Architecture: Feature-Sliced Design

Dependencies flow downward:

`app → pages-layer → widgets → features → domains → shared`

- `app`: Routes, layouts, providers, global styles, metadata, initialization,
  and application-level error boundaries.
- `pages-layer`: Route-level composition and orchestration.
- `widgets`: Self-contained composite UI sections combining lower layers.
- `features`: Meaningful user actions and business capabilities.
- `domains`: Business entities, models, entity reads, and entity-specific UI.
- `shared`: Business-independent UI, utilities, configuration, and infrastructure.

A lower layer must never import from a higher layer.

Keep route files in `src/app/` thin. A `page.tsx` should usually render a
composition from `pages-layer`. Keep feature logic, large page layouts,
form orchestration, and business rules out of routes.

Route Handlers should handle HTTP concerns and delegate feature-specific work
to the appropriate lower layer.

Domain UI represents an entity; actions involving it usually belong in features.
Keep small generic controls out of widgets.

Shared code must not contain domain models or business rules.
Shared UI must not embed feature-specific copy, routes, or behavior.
Shared route constants and application-independent configuration helpers may
be maintained in `shared/config/`.

Avoid dependencies between separate slices on the same layer. Compose them
in a higher layer. ESLint currently permits existing same-layer compositions;
this is not the preferred structure for new code.
Do not refactor unrelated slices merely to remove existing exceptions.

### Slice Structure And Public APIs

Create only directories with a clear responsibility. Do not create empty
template folders.

Common segments are:

- `ui`: Components and presentation
- `model`: State, hooks, schemas, selectors, and business logic
- `api`: Requests, DTO schemas, DTO types, and mappers
- `lib`: Slice-specific helpers
- `config`: Slice-specific configuration

Expose external APIs through explicit slice-root entry points: `index.ts`
by default, or `server.ts` and `browser.ts` where runtime separation requires it.

Import through public entry points across slices; do not reach into another
slice's internal directories. Use relative imports within a slice and export
only what other slices need.

Keep server-only exports out of client-consumed entry points.

## General Code Principles

- Keep functions focused on one responsibility and prefer early returns.
- Use descriptive names. Event handlers should describe the event or action.
- Avoid boolean parameters that substantially change behavior; prefer composition
  or separate functions.
- Extract logic only when it improves readability, testability, or reuse.
  Do not abstract trivial operations without a clear benefit.
- Explain why in comments. Remove unused and commented-out code within the task scope.
- Keep components focused on rendering and interaction. Move complex business logic
  into model hooks, pure functions, API mappers, or lower-layer modules.
- Prefer composition over large components controlled by many boolean props.

## UI And Accessibility

Use semantic HTML and accessible controls. Inputs need labels and buttons need
clear names. Custom controls must support keyboard interaction.

Support disabled, loading, error, and focus states when relevant.

Keep responsive layouts intentional. Prevent text overflow, overlap, and layout
shifts caused by loading states, validation messages, or dynamic content.
Prefer predictable spacing and clear visual states over visual-only structure.

## Types And External Data

Avoid `any`. Use `unknown` for external values until validated.
Use `interface` by default for named object contracts, including domain models,
component props, form values, service contracts, and parameter objects.

Do not use assertions merely to silence TypeScript errors.
Keep API DTOs separate from domain models when their shapes differ.

### Zod Validation

Use Zod at external boundaries: API responses, URL parameters, local storage,
environment variables, forms, third-party SDK responses, and file data.
TypeScript types and HTTP client generics do not validate runtime data.

Place schemas near their owner and boundary:

- API request and response DTOs: The owning slice's `api/*.schema.ts`,
  including domain-owned reads and feature-owned commands.
- Feature forms and inputs: `features/<slice>/model/*.schema.ts`.
- Shared environment and configuration: `shared/config/*.schema.ts`.
- Feature-specific environment and configuration: The owning feature's `config/`.

Do not move feature-owned API schemas into a domain merely to match a directory
template. Existing file names alone do not justify unrelated renaming.

Use the `Schema` suffix, such as `userDtoSchema` or `listingFormSchema`.
Infer DTO types from their schemas instead of duplicating the shape as an interface.

Use `parse` for contract, configuration, or programmer errors that should stop
the operation. Use `safeParse` when recovering from user-controlled invalid data.

Keep validation separate from domain mapping unless a transform genuinely belongs
to parsing the same representation.

## State Management

Use local state for temporary UI, URL state for shareable or navigation-relevant
values, and server-state queries for remote data, caching, refetching, and
request deduplication.

Do not copy server data into local state except for intentional editing drafts.
Use global state only when distant parts of the app need the same client-owned state.

Derive values during render where possible. Use `useMemo` only for meaningfully
expensive calculations or required stable identity.

## Hooks

Hooks should have one clear responsibility: reusable stateful behavior,
side effects, or framework integration.

- Custom hook names must start with `use`.
- Do not wrap another hook merely to rename it.
- Keep pure calculations in regular functions.
- Keep rendering out of hooks.
- Prefer domain-focused return values over exposing library internals.

Hook placement:

- `shared/lib/hooks/`: Domain-independent hooks
- `domains/<slice>/model/`: Entity reading and representation
- `features/<slice>/model/`: User actions, forms, mutations, and feature behavior

Do not place domain-specific hooks in `shared`.

## Effects

Use `useEffect` only to synchronize React with an external system.

Examples include browser or imperative DOM APIs, listeners, timers, WebSocket
connections, third-party libraries, analytics, storage, and media or canvas APIs.

Clean up subscriptions, listeners, timers, and connections.

Do not use effects for:

- Values that can be derived during render
- Filtering or transforming props into state
- Ordinary API fetching
- Event-driven logic or user-triggered mutations
- Parent notifications that can occur in the event handler
- Chains of state updates used only to trigger another effect

Prefer explicit events, controlled components, component identity with `key`,
or a better state model before adding synchronization effects.

## APIs And Transport

Place shared HTTP infrastructure in `shared/api/`, entity reads and representation
requests in `domains/<slice>/api/`, and user actions or commands in
`features/<slice>/api/`.

Keep feature-specific server orchestration in its feature and generic session
and proxy infrastructure in `shared/api/`.

API functions should accept explicit typed input, perform the request, apply
the validation rules above, map DTOs into domain models, normalize transport
errors when a shared error model exists, and return domain-friendly results.

Do not return raw HTTP client responses unless status or headers are intentionally
required. Keep transport details out of components, hooks, and business logic.

Construct backend payloads, including `FormData`, in the API layer unless the
payload is inherently UI-specific.

## Forms

Keep form values separate from API input when their shapes differ.
Generic UI must not construct backend-specific payloads.

Validate before submission. Show field errors near inputs and use form-level
errors for cross-field or submission failures.

Represent asynchronous pending, success, and failure states explicitly.
Preserve user input on submission failure and provide an appropriate retry path.

## Queries And Mutations

Query hooks should use stable centralized keys, call API functions, return domain
models, and avoid side effects inside query functions.

Use `select` only for consumer-specific derivation or query-library optimization.
Do not defer DTO-to-domain mapping to `select`.

Mutations should represent meaningful actions. Keep cache updates and invalidation
near the mutation.

Keep notifications, navigation, modal closing, and unrelated page behavior in the
caller unless they are part of the hook's explicit contract.

## Suspense And Error Handling

Handle asynchronous states according to their responsibility:

- Suspense-enabled loading: Suspense fallback
- Non-Suspense query loading: Local pending state
- Render errors: Error Boundary
- Suspense or explicitly propagated query errors: Error Boundary and query reset
- Recoverable non-Suspense query errors: Local error state and retry
- Mutation errors: Local feature-level handling by default
- Form errors: Field-level or form-level messages
- Fatal errors: Application-level Error Boundary

Use Suspense only for resources that explicitly support it, including lazy-loaded
components, framework-supported asynchronous resources, and Suspense-enabled queries.
Do not manually throw arbitrary promises.

Use Suspense-specific query hooks for Suspense queries and avoid redundant loading
checks. Match fallback size and shape to the content being loaded.

Place Error Boundaries around the smallest meaningful section that can fail and
recover independently while preserving the user's work.
Do not add a boundary around every small component without a useful recovery path.

## Verification Criteria

Use [README](../README.md) for setup, startup, type-check, lint, formatting,
verification-script, and build commands.

No general-purpose test framework is configured. Reuse existing tools rather than
adding speculative test infrastructure. A request for new test infrastructure
must still respect the protected-change rules in AGENTS.md.

Choose verification according to the change:

| Change | Verification |
| --- | --- |
| Documentation | Accuracy, links, and diff |
| TypeScript | Relevant type checks and changed-file lint |
| UI | Affected browser flow and relevant desktop, mobile, error, focus, and keyboard states |
| Beta BFF | Existing offline BFF verification |
| Beta browser tracking | Existing offline browser-logic verification |
| Shinhan UI | Existing local synthetic fixtures where they cover the flow |
| Routing, runtime boundaries, or release readiness | Production build when needed |

Inspect check inputs before repository-wide execution. Current TypeScript patterns
can include copied sources under `outputs/`, and ESLint does not explicitly
exclude that directory.

Do not delete artifacts or weaken checks to hide failures.
Run resource-heavy checks sequentially when resources are constrained.

Reuse verified startup methods, including a documented Webpack fallback for a
known local Turbopack issue. Do not repeat successful expensive checks without
relevant changes or unresolved concerns.

Distinguish offline, mocked browser, real API, and deployed verification.
Synthetic fixtures cover only the behavior they reproduce; a successful mock
check or local build does not establish production success or authorize deployment.

Record the actual verification scope, results, and material gaps.
Do not treat timeouts, memory failures, or skipped checks as passed.
