# AGENTS.md — wielandtech-labs app repo conventions

This repository builds a container image that deploys to the K3s homelab via
GitOps. The deployment manifests do NOT live here — they live in
`wielandtech-labs/w_homelab` under `clusters/{dev,qa,prod}/apps/<app>/`.

## Image tags drive deployments

`.github/workflows/docker.yaml` publishes to `ghcr.io/wielandtech-labs/<repo>`:

| Event | Tag | Effect |
|---|---|---|
| Push to `main` | `YYYYMMDD-HHMMSS-<shortsha>` | Flux Image Automation deploys it to **prod** (fast-forwarded onto `main` from `flux/image-updates/prod` by `open-image-update-pr.yaml`) |
| Push to any other branch | `dev-YYYYMMDD-HHMMSS-<shortsha>` | Flux Image Automation deploys it to **dev** (fast-forwarded onto `main` from `flux/image-updates/dev` by `open-image-update-pr.yaml`) |
| Same-repo pull request | `pr-<number>-<shortsha>` | A per-PR **review app** at `https://pr-<number>-<app>.review.wielandtech.com` |

Never change these tag formats — Flux ImagePolicies and the review-app
automation in w_homelab parse them.

**A push to `main` is a production deploy.** Treat `main` accordingly: merge
only after the change was validated on a review app or in dev/qa.

## Promotion ladder

1. Open a PR → review app deploys automatically (the generated
   `chore(review): deploy ...` PR in `w_homelab` is **auto-merged** by
   `merge-validated-pr.yaml` once CI validation passes).
2. Merge or push a branch → dev environment tracks the newest `dev-*` tag.
3. Promote dev → QA with the w_homelab promotion workflow:
   `gh workflow run promote.yaml -R wielandtech-labs/w_homelab -f app=<app> -f to_env=qa`
4. Merge to `main` → prod tag published → Flux deploys; post-merge
   verification in w_homelab gates the result.

Rollback: revert the change here and merge, so a newer image is built and
deployed. For a faster rollback, pin the previous tag in w_homelab via PR and
remove the line's `$imagepolicy` marker (w_homelab's `rollback` skill). Reverting
the tag alone does not hold: Flux image automation bumps it forward again.

A main run whose commit is no longer main's head fails before it publishes
anything: the prod stamp is the run time, so re-running an old run would
deploy old code as the newest tag. Roll back by pinning, never by re-running
a run (w_homelab#2198).

## Build infrastructure

- Jobs run on the shared org runner pool: `runs-on: homelab-dind`.
- Docker builds use buildx `driver: remote` against the in-cluster buildkitd
  (mTLS certs are mounted at `/etc/buildkit/certs`); there is no local Docker
  daemon, so `docker run`/service containers do NOT work on this pool.
- Registry layer cache lives at `<image>:buildcache`.

## Requirements for a new repo

1. Copy `docker.yaml` and `review-app-cleanup.yaml`, set `APP_NAME` (both)
   and `IMAGE` in their `env` blocks.
2. Add a `Dockerfile` at the repo root (or set `context`/`file` in the build step).
3. App repos are **public** by convention, so the org-level
   `HOMELAB_REVIEW_APP_TOKEN` secret is visible to their workflows. If a
   repo must stay private, set the token per-repo instead
   (`gh secret set HOMELAB_REVIEW_APP_TOKEN --repo wielandtech-labs/<repo>`)
   — the Free plan hides org secrets from private repos.
4. Onboard the app in w_homelab with the `new-app` skill (or
   `.github/scripts/scaffold_app.py`) so dev/prod manifests, Flux image
   automation, and the review-app registry entry exist.
