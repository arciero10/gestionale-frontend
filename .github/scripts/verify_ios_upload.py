import datetime
import hashlib
import json
import pathlib
import plistlib
import subprocess
import sys
import zipfile

IPA_SHA256 = 'ac2592f42872fe91acf32932b643db44cded049008b3e5c181af1784d6fa8897'
BUNDLE = 'it.panteleia.eventidicomunita'
TEAM = 'K39JD89VPJ'
CERT_SHA256 = 'f42b48b0e5101e43adebeb5e8b7cef010bb9867b4aab4a5cd9ed99c916befba7'


def verify_ipa(path, expected_hash=IPA_SHA256):
    with open(path, 'rb') as source:
        digest = hashlib.sha256()
        for block in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(block)
        if digest.hexdigest() != expected_hash:
            raise ValueError('IPA_HASH_MISMATCH')
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            part = pathlib.PurePosixPath(name)
            if part.is_absolute() or '..' in part.parts:
                raise ValueError('UNSAFE_ARCHIVE_PATH')
        info = plistlib.loads(archive.read('Payload/App.app/Info.plist'))
        if (info.get('CFBundleIdentifier'), info.get('CFBundleShortVersionString'),
                str(info.get('CFBundleVersion'))) != (BUNDLE, '1.0', '1015'):
            raise ValueError('IPA_IDENTITY_MISMATCH')
        api = json.loads(archive.read('Payload/App.app/public/api-config.json'))
        if api.get('API_BASE_URL') != 'https://ca-gestionale-api.wonderfulglacier-d0f085b1.italynorth.azurecontainerapps.io/api':
            raise ValueError('API_NOT_TEST')
        if api.get('API_SCOPE') != 'api://71a9f6da-a231-4285-b475-37d2e65b8fe1/access_as_user':
            raise ValueError('API_SCOPE_MISMATCH')
        for name in ['_CodeSignature/CodeResources', 'embedded.mobileprovision']:
            if 'Payload/App.app/' + name not in archive.namelist():
                raise ValueError('IPA_UNSIGNED')


def verify_app(app):
    subprocess.run(['codesign', '--verify', '--deep', '--strict', str(app)], check=True, capture_output=True)
    signature = subprocess.run(['codesign', '-d', '--verbose=4', str(app)], check=True, capture_output=True).stderr.decode()
    if f'TeamIdentifier={TEAM}' not in signature or 'Authority=Apple Distribution:' not in signature:
        raise ValueError('SIGNER_MISMATCH')
    cms = subprocess.run(['security', 'cms', '-D', '-i', str(app / 'embedded.mobileprovision')], check=True, capture_output=True)
    profile = plistlib.loads(cms.stdout)
    entitlements = profile['Entitlements']
    if profile.get('TeamIdentifier') != [TEAM] or entitlements.get('application-identifier') != TEAM + '.' + BUNDLE:
        raise ValueError('PROFILE_IDENTITY_MISMATCH')
    if profile.get('ExpirationDate') <= datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None):
        raise ValueError('PROFILE_EXPIRED')
    if profile.get('ProvisionedDevices') or profile.get('ProvisionsAllDevices') or entitlements.get('get-task-allow') or not entitlements.get('beta-reports-active'):
        raise ValueError('PROFILE_NOT_APP_STORE')
    if not entitlements.get('com.apple.developer.associated-domains'):
        raise ValueError('ASSOCIATED_DOMAINS_MISSING')
    if not any(hashlib.sha256(cert).hexdigest() == CERT_SHA256 for cert in profile['DeveloperCertificates']):
        raise ValueError('DEFINITIVE_CERTIFICATE_MISSING')


if __name__ == '__main__':
    try:
        verify_ipa(sys.argv[1])
        verify_app(pathlib.Path(sys.argv[2]))
        print('Original signed IPA verified: 1.0 (1015), TEST, definitive certificate')
    except Exception:
        print('IPA verification failed; no upload permitted', file=sys.stderr)
        sys.exit(1)
