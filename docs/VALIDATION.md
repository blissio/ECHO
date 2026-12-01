# Submission validation

Checked on 30 November 2026 against the separate submission copy.

| Check | Result |
| --- | --- |
| AI preview regression suite | 42 passed, 0 failed |
| Original baseline regression suite | 32 passed, 0 failed |
| Copied original files checked by SHA-256 | 280 files; all identical to their sources |
| Original non-model workspace files checked by SHA-256 | 490 files; no changes detected |
| Relative links in root README and upload notes | All resolve |
| Downloaded model weights in submission | Excluded; original local weights retained |

Commands were run from the corresponding copied build directories:

```powershell
node --test tests/*.test.mjs
```

These checks validate the existing code after copying. They do not represent new model inference, a rerun of the large correlation experiment, or new product functionality. Saved experimental outputs remain the historical results described in their protocols.

`source-preservation.json` maps the copied files to their original source paths and hashes. `submission-files.sha256` at the repository root records the packaged files, including newly written documentation, excluding the checksum file itself.
