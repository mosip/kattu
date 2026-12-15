# Generate SPDX SBOM

Workflow file: [`sbom.yml`](../.github/workflows/sbom.yml)

Generates a software bill of materials (SBOM) for one branch, tag or commit of a repository, as SPDX 2.3 in two formats: `.spdx` (tag-value) and `.spdx.json`. It only reads the scanned repository and needs `contents: read`.

## Usage

Call it from a workflow in your repository:

```yaml
name: SBOM
on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  sbom:
    uses: mosip/kattu/.github/workflows/sbom.yml@develop
    with:
      ref: ${{ github.ref_name }}
      maven_extra_repo: https://central.sonatype.com/repository/maven-snapshots
```

It can also be started by hand from this repository's Actions tab (**Generate SPDX SBOM** > **Run workflow**). GitHub shows that button only once the file is on the default branch.

## Inputs

| Input | Required | Default | Description |
|---|---|---|---|
| `ref` | yes | | Branch, tag or commit SHA to scan |
| `repository` | no | the calling repository | `owner/name` to scan |
| `maven_extra_repo` | no | | Extra Maven repository URL. Needed when the branch depends on snapshot versions |
| `java_version` | no | `21` | JDK used to resolve Maven dependencies |

## Output

One artifact per run, `sbom-<repo>-<ref>`, containing `<repo>-<ref>.spdx` and `<repo>-<ref>.spdx.json`. Package counts are shown on the run's summary page. Artifacts expire according to the calling repository's retention setting.

## What it does

1. Checks out the requested ref.
2. If there is a `pom.xml`, installs the JDK and a pinned Maven, and resolves the full dependency tree of every top-level Maven project with the CycloneDX Maven plugin. Test-scoped dependencies are left out.
3. Scans the source with a pinned [syft](https://github.com/anchore/syft), which combines the resolved Maven dependencies with what it finds for other ecosystems (npm lockfiles, `go.mod`, Python, GitHub Actions and so on).
4. Replaces deprecated SPDX license ids with their current form and restores the Maven supplier names. Unknown suppliers are recorded as `NOASSERTION`.
5. Validates both files against the SPDX specification and checks that every resolved Maven dependency is in the SBOM.
6. Uploads the files.

The run fails, and publishes nothing, if Maven resolution fails, a file is not valid SPDX, or a resolved Maven dependency is missing.

## Limitations

- Source code only: packages inside Docker images are not listed.
- It does not attach the SBOM to a GitHub release.
- Licenses are recorded as each package declares them. Missing licenses and suppliers need a manual review.
- The completeness check covers Maven only. For npm, commit a lockfile so that indirect packages are listed.
