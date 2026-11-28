import copy
import datetime
import hashlib
import json
import pathlib
import plistlib
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace
import zipfile
from verify_ios_upload import verify_ipa, verify_app, BUNDLE, TEAM


class UploadTests(unittest.TestCase):
    def fixture(self, info=None, api=None, unsigned=False, extra=None):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        path = pathlib.Path(directory.name) / 'fixture.ipa'
        with zipfile.ZipFile(path, 'w') as archive:
            archive.writestr('Payload/App.app/Info.plist', plistlib.dumps(info or {'CFBundleIdentifier': BUNDLE, 'CFBundleShortVersionString': '1.0', 'CFBundleVersion': '1015'}))
            archive.writestr('Payload/App.app/public/api-config.json', json.dumps(api or {'API_BASE_URL': 'https://ca-gestionale-api.wonderfulglacier-d0f085b1.italynorth.azurecontainerapps.io/api', 'API_SCOPE': 'api://71a9f6da-a231-4285-b475-37d2e65b8fe1/access_as_user'}))
            if not unsigned:
                archive.writestr('Payload/App.app/_CodeSignature/CodeResources', 'synthetic')
                archive.writestr('Payload/App.app/embedded.mobileprovision', 'synthetic')
            if extra:
                archive.writestr(extra, 'synthetic')
        return path, hashlib.sha256(path.read_bytes()).hexdigest()

    def test_metadata(self):
        verify_ipa(*self.fixture())

    def test_production_hash_rejects_any_substitute(self):
        path, _ = self.fixture()
        with self.assertRaisesRegex(ValueError, 'IPA_HASH_MISMATCH'):
            verify_ipa(path)

    def test_other_identity_or_build(self):
        base = {'CFBundleIdentifier': BUNDLE, 'CFBundleShortVersionString': '1.0', 'CFBundleVersion': '1015'}
        for field, value in [('CFBundleIdentifier', 'other.app'), ('CFBundleShortVersionString', '2.0'), ('CFBundleVersion', '1014')]:
            info = copy.copy(base)
            info[field] = value
            with self.assertRaisesRegex(ValueError, 'IPA_IDENTITY_MISMATCH'):
                verify_ipa(*self.fixture(info=info))

    def test_wrong_api(self):
        for api in [{'API_BASE_URL': 'https://prod.example/api'}, {'API_BASE_URL': 'https://ca-gestionale-api.wonderfulglacier-d0f085b1.italynorth.azurecontainerapps.io/api', 'API_SCOPE': 'wrong'}]:
            with self.assertRaises(ValueError):
                verify_ipa(*self.fixture(api=api))

    def test_unsigned(self):
        with self.assertRaisesRegex(ValueError, 'IPA_UNSIGNED'):
            verify_ipa(*self.fixture(unsigned=True))

    def test_unsafe_archive(self):
        for name in ['../outside', '/absolute']:
            with self.assertRaisesRegex(ValueError, 'UNSAFE_ARCHIVE_PATH'):
                verify_ipa(*self.fixture(extra=name))

    def test_signature_and_profile_guards(self):
        base = {'TeamIdentifier': [TEAM], 'ExpirationDate': datetime.datetime(2099, 1, 1),
                'Entitlements': {'application-identifier': TEAM + '.' + BUNDLE, 'beta-reports-active': True,
                                 'com.apple.developer.associated-domains': ['applinks:test.eventidicomunita.it']},
                'DeveloperCertificates': [b'synthetic-public-certificate']}
        def check(profile, signature=None):
            def run(command, **kwargs):
                if command[0] == 'security':
                    return SimpleNamespace(stdout=plistlib.dumps(profile))
                return SimpleNamespace(stderr=(signature or 'TeamIdentifier=' + TEAM + '\nAuthority=Apple Distribution: Fixture').encode())
            with patch('verify_ios_upload.subprocess.run', side_effect=run), patch('verify_ios_upload.CERT_SHA256', hashlib.sha256(base['DeveloperCertificates'][0]).hexdigest()):
                verify_app(pathlib.Path('synthetic-app'))
        check(base)
        changes = [{'TeamIdentifier': ['OTHER']}, {'ExpirationDate': datetime.datetime(2000, 1, 1)},
                   {'ProvisionedDevices': ['fixture']}, {'ProvisionsAllDevices': True}, {'DeveloperCertificates': [b'other']}]
        for values in changes:
            profile = copy.deepcopy(base)
            profile.update(values)
            with self.assertRaises(ValueError):
                check(profile)
        for name, value in [('get-task-allow', True), ('beta-reports-active', False),
                            ('application-identifier', 'other.app'), ('com.apple.developer.associated-domains', [])]:
            profile = copy.deepcopy(base)
            profile['Entitlements'][name] = value
            with self.assertRaises(ValueError):
                check(profile)
        with self.assertRaisesRegex(ValueError, 'SIGNER_MISMATCH'):
            check(base, 'TeamIdentifier=OTHER')


if __name__ == '__main__':
    unittest.main()
