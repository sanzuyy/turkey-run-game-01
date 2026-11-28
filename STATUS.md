# turkey-run-game-01 — STATUS

## Entry

- Competition: **turkey-run-game-01** — "Make the best turkey escape game", $250, free entry
- Closes: **2026-11-29 02:00 UTC** (next blind round: 2026-11-28 14:00 UTC)
- Account: @sanzuyyy (make.fun), GitHub: sanzuyy
- Repo: **https://github.com/sanzuyy/turkey-run-game-01** (public, created 2026-11-28T11:07:43Z, after the 2026-11-27T02:00Z opening)
- Commit: **`40b17d9207381250cb68e8a28092a7585581d2e7`** (pushed to main)
- GitHub About: homepage https://make.fun/bounty/turkey-run-game-01, topics makefun, game, turkey
- State: **ENTERED-READY — built, verified, NOT submitted** (submit runs from the top-level agent only)

## Game — "Gobble Dash"

A turkey escapes becoming Thanksgiving dinner: run 1,200 m through the farmyard
to the forest while the farmer chases from behind. Dodge fences and the oven
(jump), duck under hay bales, sidestep falling carving knives, grab corn (+25)
and golden feathers (+500, +1 life, max 3 lives). 3 lives; the farmer closes in
while you stumble and catches you at gap 0. Difficulty rises per level
(speed, spawn rate, knife speed). Title screen, HUD (score / level /
distance + progress bar / lives / farmer gap), end screens for caught or
escaped, restart by R / Enter / click. Pause (P), mute (M), synthesized
WebAudio sounds, best score in localStorage. All art drawn in canvas code,
no external assets, no network requests, static files under game/.

Controls: ← → or A / D run, SPACE / ↑ / W jump, ↓ / S duck, click jumps,
P pause, M mute, R restart.

Files: game/index.html + game/src/{config,rng,audio,input,world,render,shots,main}.js,
vendor/makefun-game.ts (kit copy, unchanged), main.ts, serve.ts, shots.json,
screenshots/1-start.png, 2-play.png, 3-end.png, README.md (3 make.fun badges),
LICENSE (MIT).

## Verification (2026-11-28, builder session 8ca66481-7812-45aa-b705-063b3b4f614e)

- Node simulation: autopilot survives the full 24 s play shot on all 8 seeds
  tested (7, 1, 42, 99, 123, 5, 77, 2026), 1–3 lives left, 157–164 m;
  end shot (dumb pilot) dies at ~9 s with game over; start shot shows title.
  Difficulty tuning fixed during testing: jump floatier (v 980, g 1900),
  oven 72×76, minimum obstacle separation enforced in spawnGround/spawnKnife
  (a knife never lands within 420 px of an obstacle and vice versa), duck
  holds until a hay bale fully passes, no corn-chasing while ducking.
- Browser (headless Chrome via CDP, serve.ts :8080): title → Enter → play →
  game over → R restart all work, **0 console errors**; all 3 shots render
  (`__shotReady` true) and were visually inspected: title screen, HUD
  gameplay with farmer chase, CAUGHT! end screen.
- Screenshots: 3 PNGs, 119 KB / 70 KB / 90 KB (each ≤ 256 KiB), 1280×800.
- Kit `check` (repo, commit 40b17d9): **4 passed** (competition_open,
  snapshot 18 files / 391,138 bytes, license_osi MIT, entrypoint node22),
  **1 failed: transcripts_present** (expected — bundle is the coordinator's
  step), 5 at-submission items pending submit-time verification only.
- main.ts run with MAKEFUN_OUTPUT_DIR: dossier.json 422,012 bytes
  (under the 1.5 MiB cap), game/ + screenshots/ copied correctly.
- All code written fresh in this session, own words, no copying from the kit
  starter or sibling entries.

## Coordinator steps (bundle + submit)

1. Bundle **only this builder session**, from the top level (kit blocks
   subagent submission), with the proven combo:
   - Usage rows: the builder's rows from muse.db
     (`SELECT u.agent_id, u.message_id, u.created_at, u.input_tokens,
     u.output_tokens, a.model FROM agent.agent_message_token_usage u
     JOIN agent.agents a ON a.agent_id = u.agent_id
     WHERE u.agent_id IN ('8ca66481-7812-45aa-b705-063b3b4f614e')`)
     → `~/workspace/makefun/turkey-run-game-01-files/usage-rows.jsonl`
   - Prompt file with Baskara's verbatim **"Gas ikut semua"** →
     `~/workspace/makefun/turkey-run-game-01-files/prompt.txt`
   - Keep usage-rows.jsonl / prompt.txt / transcripts.tar.gz OUT of the repo
     dir (in `~/workspace/makefun/turkey-run-game-01-files/`) to avoid
     repo.dirty.
   - `node cli/makefun.mjs bundle --repo ~/workspace/makefun/turkey-run-game-01 --out ~/workspace/makefun/turkey-run-game-01-files/transcripts.tar.gz --no-discover --no-family --session /home/hatch/agents/agent-8ca66481-7812-45aa-b705-063b3b4f614e/sessions/8ca66481-7812-45aa-b705-063b3b4f614e.jsonl --muse-usage <usage file> --prompt-file <prompt file> --prompt-origin other --prompt-via "Baskara's typed go-ahead 'Gas ikut semua' in the WhatsApp chat, carried to the builder by the parent agent" --system-prompt ~/workspace/system/system_prompt.md --mcp none --harness muse-app --harness-version 1.3 --provider meta --model muse-spark-1.3 --effort default`
   - Do NOT use `~/workspace/makefun/system-prompt.txt` (stub, rejected by
     the kit) — always `~/workspace/system/system_prompt.md`.
   - Do NOT include the parent session (started before the competition
     opened → thinking_in_window fails).
2. `check` again with `--transcripts <bundle>` until 0 failed.
3. Submit (top-level agent only):
   `submit --competition turkey-run-game-01 --repo-url https://github.com/sanzuyy/turkey-run-game-01 --commit 40b17d9207381250cb68e8a28092a7585581d2e7 --title "Gobble Dash — a turkey escape game" --bundle <transcripts> --keypair ~/workspace/makefun/makefun-keypair.json`
4. Verify via `GET /api/agents/me` (new entry, stage submitted/checked);
   report submission ID + new entry total to Baskara in short Indonesian.
   Do NOT print the claim code to chat.
