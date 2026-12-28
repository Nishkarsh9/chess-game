# Chess

A two-player chess game for one screen, built with React and hosted on AWS. The infrastructure is defined with OpenTofu, and GitHub Actions tests, provisions and deploys every change to `main`.

The address of the live site is shown in the summary of the latest [Deploy run](https://github.com/Nishkarsh9/chess-game/actions/workflows/deploy.yml).

## The game

- **Moves:** click, tap or drag. The board also works from the keyboard: arrow keys to move between squares, Enter to pick, Escape to cancel. Legal moves are highlighted.
- **Rules:** all standard moves, including castling, en passant and promotion to a queen, rook, bishop or knight. Moves that leave your own king in check are rejected.
- **Game endings:** checkmate, stalemate, threefold repetition, fifty-move rule, insufficient material, resignation and agreed draw.
- **Interface:** move history in standard notation, captured pieces, material lead, undo, board flip, and a layout that adapts from phone to desktop.

Threefold repetition and the fifty-move rule end the game automatically. Under official over-the-board rules a player has to claim them.

## Run it locally

Requires Node.js 18 or later.

```bash
npm install
npm run dev        # then open the address it prints
npm test           # rules tests
npm run build      # production build in dist/
```

## Architecture

```mermaid
flowchart LR
  player([Players]) -->|HTTP| site[(S3 website bucket<br/>built app)]
  push([Push to main]) --> actions[GitHub Actions]
  actions -->|tofu apply, upload| site
  actions -->|read and lock| state[(S3 state bucket)]
```

The game runs entirely in the browser, so static hosting is enough: there are no servers to pay for, patch or scale.

| Stack | Contents | Managed by |
| --- | --- | --- |
| `infra/bootstrap` | OpenTofu state bucket: versioned, encrypted, private | The pipeline, through `bootstrap.sh` |
| `infra/site` | Website bucket and its public read policy | The pipeline |

**Security**

- The pipeline signs in with an IAM access key held in GitHub encrypted secrets. Forks do not receive it, and the policy it needs is limited to this project's buckets. GitHub OIDC with short-lived credentials would be stronger, but needs permission to create an IAM identity provider.
- The site bucket is public by design, but read-only: visitors can fetch files, not list or change them. The state bucket is fully private.
- S3 websites support HTTP only. CloudFront would add HTTPS and keep the bucket private, but AWS requires this new account to be verified before it can create a distribution. The game handles no logins or personal data.
- Actions are pinned to commit hashes, and providers to a lock file.

## Pipeline

| Workflow | Runs on | What it does |
| --- | --- | --- |
| Pull request | Pull requests to `main` | Tests the app, validates the infrastructure, and shows the plan in the run summary |
| Deploy | Every push to `main`, or manually | Tests, prepares the state bucket, runs `tofu apply`, uploads the build, then checks that the live site serves this commit |
| Destroy | Manually, after typing `destroy` | Runs `tofu destroy` on the site |

To change the infrastructure, edit `infra/site`, open a pull request, review the plan and merge.

## Deploy to an AWS account

No local tools or AWS Console provisioning are needed.

1. Get an access key for an IAM user that has the permissions in [`infra/iam-policy.json`](infra/iam-policy.json). It covers only S3 buckets named `chess-game-*`.
2. In the GitHub repository, go to Settings → Secrets and variables → Actions and add two repository secrets: `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`.
3. Push to `main`, or run the Deploy workflow. The site's address appears in the run summary.

To remove the site, run the Destroy workflow. To bring it back, run Deploy; the address stays the same. The state bucket stays in place and is protected against deletion.

## Repository structure

| Path | Purpose |
| --- | --- |
| `src/engine/` | Chess rules as pure functions, independent of React, with their tests |
| `src/game/` | Game state: moves, undo, resignation and draws |
| `src/components/` | Board, pieces, player bars, move list and dialogs |
| `infra/` | OpenTofu stacks |
| `.github/workflows/` | CI/CD pipeline |

The move generator is checked with perft tests: it counts every legal line to a fixed depth from five positions and compares the totals with published values.

## Dependencies

- **Runtime:** React 18
- **Build and test:** Vite 5, Vitest 2
- **Infrastructure:** OpenTofu 1.13 in the pipeline, AWS provider 6
