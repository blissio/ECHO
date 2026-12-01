# GitHub submission notes

Prepared on 30 November 2026. This directory is a separate submission copy of ECHO. Application code and existing copied files were not edited. Root-level documentation and `.gitignore` were added for repository navigation and setup.

## Upload

Copy the **contents** of this directory into the root of your GitHub repository, rather than nesting the directory itself. Include `README.md`, `.gitignore` and the application/data folders. Enable hidden-file display if needed to select `.gitignore`.

The accompanying ZIP is a convenience for moving the package: extract it before adding the files to the repository. Do not submit only the ZIP if the repository should expose readable code and a rendered README. No remote repository has been created or pushed by this preparation step.

If a browser upload refuses the entire folder in one step, upload smaller groups while preserving the directory structure, or copy the contents into a local clone and commit from there. The checksum file and documentation are part of the submission; downloaded models are not.

## What stayed local

Nothing was deleted from the original workspace. The submission omits downloaded Ollama weights, local recovery backups, redundant packaged archives, temporary PDF review images and a model-download progress log. Source code, fictional log fixtures, saved experiment results, final PDFs and showcase screenshots are included. Runtime paths were preserved.

Earlier root-level development scripts and the old UI preview image were copied into `history/` to keep this repository root readable. They are historical artifacts, not installation steps. The normal application launchers retain their original relative locations.

The exact copied-file mapping, byte hashes and omission list are in [`source-preservation.json`](source-preservation.json). Hashes for original non-model files allow checking that the working demo files were preserved. This packaging step does not merge the preview into the baseline, change matching rules or fix outstanding product limitations.

## Demo and portability

The original working demo remains in the original workspace, including its downloaded models. A new checkout will not contain those weights. The saved pilot viewer works without a model, while fresh inference requires the isolated Ollama setup described in the root README.

Do not run two copies on the same port. Browser storage belongs to the browser profile and origin; changing folders does not create a separate browser storage namespace. Export any important investigation before switching copies. Browser-only saved cases are not automatically captured in this repository.

Machine-specific paths and saved hardware details in historical artifacts have been preserved for provenance. PDF builders may need Python dependencies and Windows fonts; the prebuilt reports require neither to view.
