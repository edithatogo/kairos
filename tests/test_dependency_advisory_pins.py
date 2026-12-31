"""Lock and workflow contracts for the reviewed website, binding and docs-tool fixes."""
from copy import deepcopy
from fnmatch import fnmatchcase
import hashlib
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
PINS = {
    'undici': ('8.12.3', 'sha512-+fdndUTwBP86cVjihTp21hZHo7d6oj1c/47XPA3lL8mM0XHs+C4EkcjmgRsFnFk2f/UONGDy9ItBItmXsLOQHw=='),
    'zod': ('4.6.7', 'sha512-g8W2D2kU6a8untc053fX1uVBKzM7yqAxW/3zwk83+6RyF2+SKOuV+c0wBDhUwzV1PaGapmZH+rmcUzPf+3CGwg=='),
    "source-map-js": ("1.2.2", "sha512-KGj/8Y43x35aZVDtt+J4mK1hoLGHULMYfSkODJNQjNDC3oW1PqPoxMwo0pLUsWM/UEGzON/NxeHywEfNXNP3Vw=="),
    "postcss-selector-parser": ('7.1.8', 'sha512-4CrD1SdKVx3bWOXG6Mh5YI9s/NTEgMq4T+O0T4wj2JqGhxbi8BAPc8BJYDVrVOqXBbWGX7YMO3f3ldOSscdCew=='),
    'vite': ('8.4.4', 'sha512-UTXAyqEBRcwJNo562rfFirbxBDHRJg7RbYGBdSDsBp+UyZQqc3aOX39Mi0ga4gPT8T0/9w8lMTaDC/RTaJO+RQ=='),
    'vitest': ('5.0.5', 'sha512-cPODOMF8YnkiiYtDdHo6n4wWmBrOBBbOIYH2d33M4l3CdNn72h+qMmO6uXffUN6A5AZFXNND/d+krS9mgkXRfg=='),
    'dompurify': ('3.5.1', 'sha512-9fRTM0QJhaSDzR2y4Ym59AW3J3wvNIsQrFQmDilCsExEA/Daks2t5UXh75tE38PB7v8S2/3+JP1UT89Zo9YvEg=='),
    'ws': ('8.23.4', 'sha512-fCvBW950sCPQdxt9hnxMvBNfEuoVX+yoX47AfFV1lrNkH2UVa51ek9M44MbNYqJ8yL6akB3JNdzSYGjeDv3DMw=='),
    'katex': ('0.19.1', 'sha512-jG8uKntjSEcm2EpQOh0XturpPuuC9r3Sq5HLHdsFdWZT27E672SF19QEi+of0/YeOy15lDgRhKvr5614uRrEfA=='),
}


# These existing website/bootstrap override lines are qualified separately.
WEBSITE_PINS = {
    'css-select': ('7.0.0', 'sha512-snmjEVXy+1LnwXdxhYvTMj1d9tOh4HxkA1YmoayVBeeyR2C14Pum7fcxJIm4SswYspVy866eYNwlH6xC3/VH5g=='),
    'css-what': ('8.1.0', 'sha512-P7VMq265N8+Qgb8o6dPpyGgq4oPa8kLaLKOadQva5Tk+JwPALXRh9TIqN3U4moxXJIUFrMFbgqg9D54FuWpGgQ=='),
    'glob': ('15.0.20', 'sha512-zbhDoU5polLwHCs+HMtGxj9JmcOtIu/hZu1nJ2l5HPpG/63m5/RN+hxbbrkQ482YYTgcOLiU0XL8tTuHACVrzQ=='),
    'minimatch': ('11.0.31', 'sha512-0VVQGntbs5RFfnaw6ANgBB/l2Vxwxah4TK+yhXnTkpSpnQiBksd+msHqiZj3qhn3iTwZpFWTXZPfnOQCMTtcfA=='),
    'semver': ('7.8.6', 'sha512-9lpSSU4Mly3mrtruwLs1eLK6+gzbzqeBFwRNjIjE+9LuDpWdYctrQlQ3ej1Ilgi7gknpsTRnPoLP8DpCHqHIJw=='),
}


# The repaired npm/node-gyp graph resolves this separately qualified release.
BOOTSTRAP_PINS = {
    'undici': ('8.14.1', 'sha512-mZ8eZekRw1Cv94xAigmXNwZJqvLz8VSt4w61TYkf61twqjTMog818vNzOIbnnuUeyWE5VrKQHG3607WVwRHEGQ=='),
    'minimatch': ('11.0.18', 'sha512-sL8R+gWZvASkF/qbV/71se5RXpyx5SkNvOZbJUVQX5fHHVnuMKJ5nm3l+pAyr+nlaYuKdRJLikWQDD4w324DvA=='),
    'glob': ('14.0.9', 'sha512-b/6Wnp44YaDWEjgsUduPeOq2X/1/ZvhRpSOwKI5+QpCtLKGpCydMXuQDcmiqFOVosTOoI+g7vXwZrmpz9bU9Lw=='),
}


# The binding follows Vite's supported PostCSS/source-map dependency chain.
BINDING_PINS = {
    'vite': ('8.4.4', 'sha512-UTXAyqEBRcwJNo562rfFirbxBDHRJg7RbYGBdSDsBp+UyZQqc3aOX39Mi0ga4gPT8T0/9w8lMTaDC/RTaJO+RQ=='),
    'source-map-js': ('1.3.0', 'sha512-pdUVfIWcK0kCgK831ibqkZDcL7I9zljjOu0TQFnA+fiQ6y1CYqYB7RkTOHHO45FGMg5P/Mvk/+4ToQ7gAYAL5Q=='),
}


def verify_records(document, package, pins=PINS):
    version, integrity = pins[package]
    records = [value for key, value in document.get("packages", {}).items()
               if key.rsplit("node_modules/", 1)[-1] == package]
    if not records:
        raise ValueError("missing fixed package")
    expected_url = f"https://registry.npmjs.org/{package}/-/{package}-{version}.tgz"
    for record in records:
        if (not isinstance(record, dict) or record.get("version") != version
                or record.get("integrity") != integrity or record.get("resolved") != expected_url
                or ("inBundle" in record and record["inBundle"] is not False)):
            raise ValueError("stale, bundled or unreviewed package")
    return records


class DependencyAdvisoryPinTests(unittest.TestCase):
    def test_fixed_maps_in_website_and_typescript(self):
        for file, pins in (("website/package-lock.json", PINS),
                           ("bindings/typescript/package-lock.json", BINDING_PINS)):
            with self.subTest(file=file):
                verify_records(json.loads((ROOT / file).read_text()), "source-map-js", pins)
                verify_records(json.loads((ROOT / file).read_text()), 'vite', pins)
        binding = json.loads((ROOT / 'bindings/typescript/package-lock.json').read_text())
        verify_records(binding, 'vitest')
        self.assertEqual(binding['packages']['node_modules/@vitest/mocker']['version'], '5.0.5')
        template = json.loads((ROOT / 'templates/bindings/typescript/package.json').read_text())
        self.assertEqual(template['devDependencies']['vite'], '8.4.4')
        self.assertEqual(template['devDependencies']['vitest'], '5.0.5')
        docs = json.loads((ROOT / 'tools/docs-quality-node-tools/package-lock.json').read_text())
        verify_records(docs, 'dompurify')
        verify_records(docs, 'ws')
        verify_records(docs, 'katex')
        verify_records(docs, 'zod')
        website = json.loads((ROOT / 'website/package-lock.json').read_text())
        verify_records(website, 'zod')
        verify_records(website, 'undici')
        for package in WEBSITE_PINS:
            verify_records(website, package, WEBSITE_PINS)
        bootstrap = json.loads((ROOT / 'scripts/bootstrap-node-tools/package-lock.json').read_text())
        verify_records(bootstrap, 'undici', BOOTSTRAP_PINS)
        verify_records(bootstrap, 'minimatch', BOOTSTRAP_PINS)
        verify_records(bootstrap, 'glob', BOOTSTRAP_PINS)
        # Upgrade through the consumer-supported chain, never a forced Zod 4 override.
        self.assertEqual(docs['packages']['node_modules/puppeteer']['version'], '25.16.0')
        self.assertEqual(docs['packages']['node_modules/chromium-bidi']['dependencies']['zod'], '^4.6.5')

    def test_fixed_website_parser_and_reviewed_consumer_override(self):
        lock = json.loads((ROOT / "website/package-lock.json").read_text())
        manifest = json.loads((ROOT / "website/package.json").read_text())
        verify_records(lock, "postcss-selector-parser")
        self.assertEqual(manifest["overrides"]["@expressive-code/core"]["postcss-nested"], "9.0.1")
        self.assertEqual(manifest["overrides"]["postcss-selector-parser"], "7.1.8")
        self.assertEqual(manifest["overrides"]["source-map-js"], "1.2.2")
        self.assertEqual(lock["packages"]["node_modules/postcss-nested"]["version"], "9.0.1")
        self.assertEqual(lock["packages"]["node_modules/postcss-nested"]["dependencies"]["postcss-selector-parser"], "^7.1.7")
        archive_name = 'svgo-4.1.0+kairos.1.tgz'
        self.assertEqual(manifest['dependencies']['svgo'], f'file:../vendor/{archive_name}')
        self.assertEqual(manifest['overrides']['svgo'], '$svgo')
        svgo = lock['packages']['node_modules/svgo']
        self.assertEqual(svgo['version'], '4.1.0+kairos.1')
        self.assertEqual(svgo['resolved'], f'file:../vendor/{archive_name}')
        self.assertEqual(svgo['integrity'], 'sha512-ZwwcyDsa7pRTWscWRHKcV49rZ6Y7VOASFbYNsItoEYUiahn3Sm9Gy3CqFAxUiTCAuVtoDuQn20xmrg6SYXU40w==')
        self.assertEqual(svgo['dependencies']['css-select'], '^7.0.0')
        self.assertEqual(svgo['dependencies']['css-what'], '^8.1.0')
        self.assertFalse(svgo.get('link', False))
        self.assertFalse(svgo.get('inBundle', False))
        archive = ROOT / 'vendor' / archive_name
        self.assertFalse(archive.is_symlink())
        self.assertEqual(hashlib.sha256(archive.read_bytes()).hexdigest(),
                         '34f8f2e9b37f3f40b6fe79a613398abd7dca4fb9696ac53caaa8e4e6b459f769')

    def test_oracle_rejects_stale_missing_bundled_or_tampered_record(self):
        for pins in (PINS, WEBSITE_PINS, BINDING_PINS, BOOTSTRAP_PINS):
            for package, (version, integrity) in pins.items():
                record = {"version": version, "integrity": integrity,
                          "resolved": f"https://registry.npmjs.org/{package}/-/{package}-{version}.tgz"}
                key = f"node_modules/{package}"
                base = {"packages": {key: record}}
                self.assertEqual(len(verify_records(base, package, pins)), 1)
                for update in ({"version": "0.0.0"}, {"integrity": "sha512-wrong"},
                               {"resolved": "https://example.invalid/package.tgz"}, {"inBundle": True},
                               {"inBundle": 0}, {"inBundle": "false"}):
                    bad = deepcopy(base)
                    bad["packages"][key].update(update)
                    with self.subTest(package=package, update=update), self.assertRaises(ValueError):
                        verify_records(bad, package, pins)
                with self.assertRaises(ValueError):
                    verify_records({"packages": {}}, package, pins)

    def test_oracle_checks_every_nested_copy(self):
        for pins in (PINS, WEBSITE_PINS, BINDING_PINS, BOOTSTRAP_PINS):
            for package, (version, integrity) in pins.items():
                good = {"version": version, "integrity": integrity,
                        "resolved": f"https://registry.npmjs.org/{package}/-/{package}-{version}.tgz"}
                doc = {"packages": {f"node_modules/{package}": good,
                        f"node_modules/consumer/node_modules/{package}": {**good, "version": "0.0.0"}}}
                with self.subTest(package=package), self.assertRaises(ValueError):
                    verify_records(doc, package, pins)

    def test_docs_ci_requires_pin_test_before_install_and_audit(self):
        for name in ['docs-quality.yml', 'docs.yml']:
            with self.subTest(workflow=name):
                workflow = (ROOT / '.github/workflows' / name).read_text()
                paths = workflow.split('  pull_request:', 1)[1].split('  push:', 1)[0]
                patterns = [line.strip()[3:-1] for line in paths.splitlines()
                            if line.strip().startswith("- '") and line.strip().endswith("'")]
                for source in (
                    'templates/bindings/typescript/package.json',
                    'bindings/typescript/package-lock.json',
                    'tools/docs-quality-node-tools/package-lock.json',
                    'scripts/bootstrap-node-tools/package-lock.json',
                    'website/package.json', 'website/package-lock.json',
                    'vendor/svgo-4.1.0+kairos.1.tgz',
                    'vendor/svgo-source-qualified/provenance.json',
                    'scripts/validate_svgo_runtime.mjs',
                    'tests/svgo-runtime.test.mjs',
                ):
                    self.assertTrue(any(fnmatchcase(source, pattern) for pattern in patterns),
                                    f'{name} must run when pin-test input {source} changes')
                if name == 'docs-quality.yml':
                    self.assertIn("--exclude-path '(^|/)node_modules/'", workflow)
                    self.assertIn("'./*.md' './docs/**/*.md' './website/**/*.md'", workflow)
                    paths = workflow.split('  pull_request:', 1)[1].split('  push:', 1)[0]
                    for source in ['scripts/prepare_mermaid_runtime.mjs', 'tests/mermaid-runtime.test.mjs']:
                        self.assertIn("      - '" + source + "'", paths)
                if name == 'docs.yml':
                    self.assertIn('  pull_request:', workflow)
                    self.assertIn("if: github.ref == 'refs/heads/main'", workflow)
                command = "python3 -m unittest discover -s tests -p test_dependency_advisory_pins.py -v"
                self.assertIn(command, workflow)
                self.assertIn('dependency-pin-tests.log', workflow)
                self.assertIn('sha256sum tests/test_dependency_advisory_pins.py website/package-lock.json', workflow)
                self.assertLess(workflow.index(command), workflow.index("npm ci --prefix website"))
                self.assertLess(workflow.index(command), workflow.index("npm audit --prefix website --audit-level=moderate"))
                guard = 'node scripts/validate_svgo_runtime.mjs'
                self.assertLess(workflow.index("npm ci --prefix website"), workflow.index(guard))
                self.assertLess(workflow.index(guard), workflow.index("npm audit --prefix website --audit-level=moderate"))
                self.assertIn('path: artifacts/svgo-runtime', workflow)
                if name == 'docs-quality.yml':
                    browser_test = 'node --test tests/svgo-runtime.test.mjs'
                    self.assertIn(browser_test, workflow)
                    self.assertLess(workflow.index('puppeteer browsers install'), workflow.index(browser_test))
                    self.assertNotIn('--test-name-pattern', workflow)
                self.assertNotIn("continue-on-error", workflow)


if __name__ == "__main__":
    unittest.main()
