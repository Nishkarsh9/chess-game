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
npm run test:e2e   # browser tests against dist/ (needs Google Chrome)
```

To run the browser tests against a deployed site, set `BASE_URL` to its address.

## Architecture

```mermaid
flowchart LR
  player([Players]) -->|HTTPS| cdn[CloudFront]
  cdn -->|signed requests| site[(Private S3 bucket<br/>built app)]
  push([Push to main]) --> actions[GitHub Actions]
  actions -->|OIDC, temporary credentials| role[IAM deploy role]
  role -->|tofu apply| cdn
  role -->|upload| site
  role -->|read and lock| state[(S3 state bucket)]
```

The game runs entirely in the browser, so static hosting is enough: there are no servers to pay for, patch or scale.

| Stack | Contents | Managed by |
| --- | --- | --- |
| `infra/bootstrap` | OpenTofu state bucket, GitHub OIDC provider, two IAM roles | `bootstrap.sh`, once per AWS account |
| `infra/site` | Site bucket, CloudFront distribution, security headers | The pipeline |

**Security**

- No AWS keys are stored in GitHub. Workflows exchange a short-lived GitHub token for temporary credentials.
- The deploy role can be used only from `main`. Pull requests get a separate read-only role.
- The site bucket blocks all public access, and only this CloudFront distribution can read it.
- HTTP redirects to HTTPS, and responses carry a content security policy and HSTS.
- Actions are pinned to commit hashes, and providers to a lock file.

## Pipeline

| Workflow | Runs on | What it does |
| --- | --- | --- |
| Pull request | Pull requests to `main` | Tests the app, validates the infrastructure, and shows the plan in the run summary |
| Deploy | Every push to `main`, or manually | Tests, runs `tofu apply`, uploads the build, clears the CDN cache, then checks that the live site serves this commit and plays the browser tests on it |
| Destroy | Manually, after typing `destroy` | Runs `tofu destroy` on the site |

To change the infrastructure, edit `infra/site`, open a pull request, review the plan and merge.

## Deploy to an AWS account

Setup is needed once per account. It requires [OpenTofu](https://opentofu.org/docs/intro/install/) 1.10 or later, the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), and AWS credentials that can manage S3 and IAM.

1. If you are using your own copy of this repository, set `github_subject_prefix` in `infra/bootstrap/variables.tf` to match it. The description there explains how to find the value.
2. Create the state bucket and the pipeline's roles:

   ```bash
   ./infra/bootstrap/bootstrap.sh
   ```

3. In the GitHub repository, go to Settings → Secrets and variables → Actions → Variables and set `AWS_ACCOUNT_ID` to the account number the script prints. It is the only setting needed.
4. Push to `main`, or run the Deploy workflow. The first run takes several minutes while CloudFront is created.

Everything after that goes through the pipeline. To remove the site, run the Destroy workflow; to bring it back, run Deploy, which gives it a new CloudFront address. The bootstrap resources stay in place, and the state bucket is protected against deletion.

## Repository structure

| Path | Purpose |
| --- | --- |
| `src/engine/` | Chess rules as pure functions, independent of React, with their tests |
| `src/game/` | Game state: moves, undo, resignation and draws |
| `src/components/` | Board, pieces, player bars, move list and dialogs |
| `e2e/` | Browser tests, run against both the build and the live site |
| `infra/` | OpenTofu stacks |
| `.github/workflows/` | CI/CD pipeline |

The move generator is checked with perft tests: it counts every legal line to a fixed depth from five positions and compares the totals with published values.

## Dependencies

- **Runtime:** React 18
- **Build and test:** Vite 5, Vitest 2, Playwright 1.49
- **Infrastructure:** OpenTofu 1.13 in the pipeline, AWS provider 6
