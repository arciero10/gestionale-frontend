# Upload-only 1.0 (1015)

Authorized destination: internal group `PANTELEIA - Test Interni` only.
The real personal-account HTTP 403 check on the deployed .NET 10 API remains **PENDING**.

## Immutable artifact

- Source run: 46170810612 (successful signed build).
- Source commit: 85e52df7c8afec1376598bc3d1fff1c5b6b24847.
- IPA SHA-256: ac2592f42872fe91acf32932b643db44cded049008b3e5c181af1784d6fa8897.
- Bundle: it.panteleia.eventidicomunita; marketing version 1.0; build 1015.
- Team: K39JD89VPJ; existing definitive distribution certificate and App Store profile.

Dispatch `ios-testflight.yml` on main with upload_only=true,
publish_testflight=false, upload_testflight=true, build_number=1015.
The ordinary native build job is skipped. No compilation, export, signing-key
import or re-signing occurs. Workflow-only pushes no longer trigger a redundant
native build; the independent frontend CI and its Azure deployment gate remain unchanged.

The upload job checks the source run, exact hash, bundle/version, TEST API/scope,
codesign verification, distribution identity, profile expiry, App Store type,
Associated Domains and definitive certificate. It checks the hash again immediately
before upload. Only App Store Connect upload credentials are used and then removed.

The workflow does not submit a public version, associate an external group or request
Beta App Review. Internal eligibility and group association must be checked after
Apple processing; a successful upload alone is not proof of tester availability.

## Export compliance review

Do not modify the signed IPA or add a plist flag after signing. Review the actual
1015 dependency set before changing build metadata in App Store Connect.
Observed app-level primitives: native URLSession/TLS, Security/Keychain,
LocalAuthentication and SHA-256 for PKCE via Noble/AppAuth. Hashing must not be
described as an extra data-encryption algorithm. MSAL is pinned to 2.17.0;
Capacitor is pinned to 8.6.0. No crypto dependency was changed by the logo release.

Primary references:
- https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations
- https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption
- https://learn.microsoft.com/en-us/azure/active-directory/develop/howto-v2-keychain-objc
- https://github.com/paulmillr/noble-hashes

If Apple requires an unsupported declaration, stop rather than guessing an exemption.
Do not change Azure, database records, memberships or ordinary application code.
