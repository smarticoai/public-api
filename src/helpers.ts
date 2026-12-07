/**
 * `@smartico/public-api/helpers` — everything in the root entry EXCEPT the API classes
 * (`SmarticoAPI`, `WSAPI`) and the stateful request-side modules only they use (`OCache`, `CookieStore`, `ChatClient`).
 *
 * Use it when you need enums, protocol types, utils (`CoreUtils`, `TournamentUtils`, ...) or the plain
 * label/URL/domain-remap helpers, without bundling the whole API layer. The static helpers of `SmarticoAPI`
 * are available as plain functions (`getEnvId`, `applyDomainRemap`, ...), here and on the root entry; `SmarticoAPI` delegates to them.
 * The domain remap is plain module state. When both entries resolve to this package's dist, the root entry imports
 * the helpers modules from `dist/helpers*` (one module instance), so a remap set here is seen by `SmarticoAPI`.
 * Copies bundled separately (e.g. into different consumer bundles) keep their own state.
 */
export * from './helpers-shared';
