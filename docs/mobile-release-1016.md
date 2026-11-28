# Candidate 1.0 (1016): mobile presentation and Rome import gate

## Import gate: stopped before writes

The authorized preflight reused the existing Cloud Shell TLS read-only procedure.
Live target: eventidicomunita_test. Parishes still contains internal IDs 1 and 2;
their names are Martiri Canadesi and Santa Francesca Cabrini. The existing approved
source correspondences remain 149 and 116 respectively; they have NOT been written.
There are no source/diocesan identity columns in the live Parish schema. The current
model contains Id, Name, Address and CreatedAt only. The validated preview proposed
329 inserts and two existing-record reviews but intentionally did not implement an
apply transaction, durable unique source bindings or a source-aware import audit.

Import outcome: **0 inserted, 0 updated, final total 2**. No community, user,
membership, request or approval changed. No write transaction, partial import,
destructive rollback or schema change was attempted. The source ID must not be
placed into the internal primary key, an address string or an invented hierarchy.

Backup metadata rechecked: PostgreSQL Ready, retention 7 days, PITR earliest
2026-11-22T18:59:12.724956Z. Restore was not executed. No network rule changed.
The next prerequisite is an explicitly reviewed additive metadata migration,
unique source-authority/diocesan-ID binding, apply/audit and guarded rollback;
source reuse clearance remains documented in the original catalog report.
The 331/332 difference remains unresolved; no record was invented.

## Native presentation

Native startup and actual session/profile loading use only the original SVG.
The 1.8 second animation is unchanged and does not delay SDK restoration.
During longer real waits the same logo remains still with an accessible progress
indicator; no artificial delay, extra success animation or authentication change.
Backend errors and retry/support codes remain available, without exposing content.
The legacy web loading screen is unchanged.

Diagnostic details are available only when Angular isDevMode() is true.
Production welcome/error views have no diagnostic menu; Home/Profile had no
ordinary diagnostic link and regression checks assert it remains absent.
Internal tracing and logging are unchanged. The real HTTP 403 check remains **PENDING**.

## Neocat licensing

https://www.dafont.com/it/neocat.font identifies Javier Ugarte and personal-use-only
terms. Creation with nonprofit purposes does not establish permission to embed
the font in an association's distributed app. No app-embedding license was verified.

The previously tracked TTF is removed from the current Git tree but preserved on
the owner's local disk, ignored by Git and explicitly excluded by Angular assets.
No historical commit or previously distributed IPA is rewritten. The font-face
uses local('Neocat') only; short brand/decorative headings opt in through
--font-cammino with the existing display fallback. No remote font request or
imitating replacement is added. Forms, names, dates, buttons and long text retain
their existing UI font. Font binaries must remain absent from both native packages.

## Focused validation and release boundary

- node scripts/test-auth-completion.mjs
- node scripts/test-mobile-v5.mjs
- MOBILE_PRESENTATION_ONLY=1 npm run test:mobile-welcome (production build)
- npm run build; Capacitor sync iOS/Android; Android assembleDebug
- existing macOS workflow: build_number=1016, upload_only=false,
  publish_testflight=true, upload_testflight=false

No Azure deploy, catalog import, TestFlight upload, external distribution or store
publication is performed by this candidate. Raw Vicariato HTML/_files and CSV
review material remain outside the commit.
