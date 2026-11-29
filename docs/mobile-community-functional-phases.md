# Mobile functional completion

## A: invitations and community stage

Visible Add member action is outside the overflow menu. Saving a new member opens
the actual detail, where the existing invitation component can invite them.
The creation form no longer requests an individual stage; community settings are
separate. Existing member records and their legacy edits are not migrated.
Delivery failure shows fixed safe error categories; SENT is described as provider
acceptance rather than inbox receipt. Copy link and deliberate reissue remain.

The GLOBAL_ADMIN-only TEST recipient screen uses the backend authorization API,
requires an explicit recipient confirmation, supports expiry and revocation and
never changes membership. It fails visibly when the backend feature is disabled.
Backend migration and release must precede a future separately approved mobile
distribution. No cloud configuration or real recipient was changed here.

## B: font licensing block

Existing font: Neocat, local source previously under public/layout/fonts, excluded
from packaged Angular assets. src/assets/styles.scss uses local('Neocat');
src/assets/mobile/_tokens.scss provides --font-cammino with the existing display
fallback and --font-ui for forms/member names. No new font was downloaded.
The previously verified personal-use-only license does not establish permission
for app embedding/distribution. No new embedding authorization was supplied.
The font is NOT considered deployed or visibly verified on iOS/Android; fallback
is retained and no font binary is added to Git or a package.

## C: calendar and notices

The existing calendar API/editor/import/assignments are reused. Added month grid,
upcoming-event view and authorized manual creation on the same CalendarEvent
source. Italian dates are stable across device timezones; event time stays Rome
wall-clock. Notices now have a scoped backend API and mobile publication/edit,
pin/cancellation/history, optional existing-event link, author/date and pagination.
Backend checks role/delegation, membership, cross-community event links and stale
writes; the UI is not an authorization boundary. PushStatus is NOT_CONFIGURED.
The AddCommunityNotices migration is prepared, not applied. No push was sent.

## D: existing retreat module is not a verified backend workflow

The reused gestionaleCN/convivenze/convivenze.ts imports DEMO_CONVIVENZE,
access-policy.mock and client-side role mocks. It stores drafts/payloads in local
storage. It does not call a community-scoped retreat lifecycle API. The backend
calendar can contain Convivenza events; this is not equivalent to approved
retreats, capacity, participants, QR or structure-request state transitions.
Do not invent those rules or describe demo state as server-authorized operation.
Completing that lifecycle needs an approved persistence/authorization contract
based on the existing states, not a second client-only calendar or new economic
rules. No retreat/membership data was created or moved; International is unchanged.

## Release boundary

Home V5, palette, logo, native authentication and the existing 1016 artifact are
unchanged. No new mobile version/build number, Azure deployment, SQL apply,
TestFlight upload or real invitation is authorized by this implementation.
The real personal-account HTTP 403 check remains PENDING.
