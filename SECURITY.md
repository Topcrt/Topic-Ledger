# Security policy

## Scope

Topic Ledger is a local DSH plugin. Hiding a group is a model-request policy, **not an access-control or data-deletion feature**. Messages remain in the local session log and are still visible in the DSH interface. A program or person with access to that local data can read it. Reports that only say hidden text is still present on disk or in the session UI are therefore not vulnerabilities in the hiding feature.

Security reports are in scope for things such as:

- hidden-group content reaching a model provider request after the change should have applied;
- a local HTTP endpoint exposing conversation content to an unauthorised caller;
- executing untrusted transcript content as code during indexing or UI rendering;
- a dependency or build artifact that should not be redistributed.

## Reporting

Please use the repository's **Security advisories → Report a vulnerability** private form after the repository is published. If private reporting is not enabled yet, contact the repository owner through the contact method listed on their GitHub profile; do not open a public issue containing exploit details or private conversation content.

Include the affected version, DSH version, operating system, a minimal synthetic reproduction, and the impact you observed. Do not include real API keys, credentials, or full private transcripts. Redact logs to the smallest useful excerpt. Please allow time for a fix before public disclosure.

## Supported versions

Security fixes are applied to the latest published release line. The current release is an early version tested against DSH `0.3.0-rc.4`; compatibility with other DSH releases is not guaranteed. See the compatibility section in [README.md](README.md).
