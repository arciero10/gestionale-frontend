# Mobile candidate 1.0 (1015)

## Scope

Native-only logo transition using the unmodified `public/layout/images/logo/logo-cn.svg`.
CSS opacity 0 to 1 and scale 0.94 to 1.04, ease-out, 1800 ms.
The existing mobile background token supplies the light background for the original
dark SVG; no palette or Home V5 changes.

Cold start runs the visual transition concurrently with native session restoration.
A restored locked session still requires the existing OS unlock. A session actually
reported as authenticated completes the existing verified-profile flow, without a new OTP.
Only an interactive native login with a successfully verified backend profile plays
the second transition. Refresh, navigation and ordinary unlock do not replay it.
The route outlet is absent during the transition. Session changes invalidate completion;
logout, lifecycle lock, errors and root destruction cancel the transition.
Reduced-motion removes the animation and its waiting time. A bounded timer releases the
screen independently of CSS events. No extra native splash plugin or animation is added.

## Validation

`node scripts/test-auth-completion.mjs` includes bounded timing, single-flight,
cancellation, reduced-motion, profile failure and stale-session regressions.
`npm run test:mobile-welcome` includes synthetic iOS/Android startup and OTP/profile
sequencing, original SVG decoding, palette, no overflow and exclusive root rendering.
Browser credentials and API responses in this suite are synthetic, not evidence of
production authorization. The existing Home V5, invitation, logout and error cases remain enabled.
Repeated runs exposed an ambiguous address selector while the parish dropdown was
closing. It now targets the selected-parish summary (`form small`) rather than both
the summary and the transient option. No assertion or timeout was relaxed.

Run the existing auth, platform-role, invitation, mobile-admin, Home V5 and deployment-gate
checks, Angular production build, Capacitor sync for both platforms, Android assembleDebug
and the native plugin Kotlin test. Swift tests and Xcode compilation run only on macOS
through the existing iOS workflow; never classify a Windows sync as an Xcode build.

## Distribution boundary

Android versionCode is 1015. The iOS workflow must receive build_number=1015,
publish_testflight=true, upload_testflight=false to prepare a signed candidate only.
Candidate 1014 is not overwritten. Azure deploy, TestFlight upload and external
distribution are not authorized. The CI/CD workflows and backend configuration are unchanged.

## Outstanding real authorization check

The personal-account GET /api/admin/parishes HTTP 403 against the deployed .NET 10
revision remains **PENDING**. Previous fixtures, route guards and older deployment
results do not complete this check. No window.ng, DevTools console or manual JWT
extraction is used for this release.

A future repeatable check can be an explicit in-app authorization diagnostic using
the existing HttpClient/interceptor and normal authenticated session. It should issue
only the protected GET, retain only status/category in memory, discard any response body,
and test account-switch invalidation. It must not grant roles, introduce another login
system, or treat a hidden administration menu as HTTP 403 evidence. This check is not
implemented or claimed complete by this candidate.
