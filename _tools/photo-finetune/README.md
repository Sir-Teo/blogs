# Prompt-conditioned full-library photo fine-tuning

This is a new experiment, separate from the archived unconditional DDPM. It starts from
`inclusionAI/Ming-Image-0.2-Design`, using GPT-6.1 Terra captions and a rank-32 LoRA on the image
transformer. All 25,002 prepared 256×256 photos participate. The previous source was cached Apple
rendered previews, including 89 upscaled images; these are not downloaded full-resolution originals.

The model currently leads the downloadable open-weight entries on the Artificial Analysis overall
text-to-image board checked December 9, 2026. This is a model-selection signal, not a guarantee of
personal-photo likeness. Its 6B label covers the generator, not its much larger conditioning encoder.
The official full BF16 deployment was validated on 80 GiB GPUs. This Colab profile instead uses the
published split-training API. It computes frozen encoder outputs once with resident NF4 weights,
then trains the BF16 image transformer without the encoder. A100, G4 and L4 are checked for
BF16 and memory at launch. Measure fit and throughput on the assigned hardware before the full run.

## Exact official sources

- Model: https://huggingface.co/inclusionAI/Ming-Image-0.2-Design
- Training and inference: https://diffsynth-studio-doc.readthedocs.io/en/latest/Model_Details/Ming-Image.html
- Split preprocessing/training: https://diffsynth-studio-doc.readthedocs.io/en/latest/Training/Split_Training.html
- Accelerate state persistence: https://huggingface.co/docs/accelerate/usage_guides/checkpoint
- Terra: https://developers.openai.com/api/docs/models/gpt-6.1-terra
- Image token counts: https://developers.openai.com/api/docs/guides/token-counting
- Selection board: https://artificialanalysis.ai/image/leaderboard/text-to-image

`sources.lock.json` pins the official Git commit, model snapshot and six upstream source hashes.
`run.py` imports the exact official `MingImageTrainingModule`: its automatic LoRA targets, scheduler,
flow-matching loss, timestep/noise sampling and gradient-checkpointing implementation stay upstream.
AdamW with lr=1e-4, weight decay=.01, five-update warm-up, microbatch=1, accumulation=1, LoRA rank=32,
and five target epochs match the pinned recipe and runner defaults. The instrumentation observes
actual timesteps without changing the official loss.

## Explicit adaptations to the example command

This is not a claim that the upstream example command was executed unchanged. The user requires
native 256×256, while the example uses a maximum of 1024². The full library uses one repeat per epoch,
while the small example is repeated 50 times. Those settings are exposed by the official parser.
The official split mode is experimental upstream. Frozen text-encoder NF4 and omission of
unused components use the documented loader options. The user-required full-state, deterministic
resume, budget stops and verified Drive copies are orchestration additions. The exported adapter
loads through the exact official Ming inference pipeline, at 12 inference steps and CFG 1.0.

## API credit and credential handling

The user authorized GPT-6.1 Terra captioning and reuse of the existing environment key in the
Personal API organization. Model access was verified against the official API with that organization
explicitly selected. An $82 included credit grant was issued; no credits were purchased and no new
key was created. No credential belongs in notebook source or Drive.
Captioning runs locally, using the existing prepared dataset. The script sends each image to the
OpenAI Responses API with store=False, no tools, no hidden SDK retries, and a 320-token output limit. Transient errors use bounded retries, followed by up to two low-concurrency passes for remaining photos. Uncertain attempts retain their maximum cost reservation.
It counts image/prompt input tokens before generation, reserves a conservative maximum cost in
SQLite, and stops at a $70 job ceiling. Unknown request outcomes retain their reservations. The
input cost calculation conservatively includes the 30-minute cache-write rate even if discounted.
This is an application limit, not a substitute for verifying free balance and disabling account
Auto Recharge. Other account usage can consume the same grant. Do not add payment or paid fallback.

Successful captions survive restarts. Run the same command with the same output directory to
continue. `metadata.json` is published only when all 25,002 images have captions. A setup smoke test
may use `--max-photos`, but the production command omits it. Outputs remain in ignored private/.
Codex runs the authorized local job, verifies coverage and copies only caption
results into `MyDrive/PhotoFineTune256/captions/`.

## Execution and resume

Open `PhotoLibrary_Ming02_LoRA_256.ipynb` in Colab. Begin on CPU while captioning is pending. Reuse
the existing `MyDrive/PhotoDiffusion256/photos-256.tar`; the archive and every image are validated.
Check the actual Colab accelerator, available units and hourly rate. Start the full run after complete caption coverage.

The cache uses checksum-verified shards of up to 64 photos. Space is projected from the first shard
before continuing. Cache failure never reduces the training set. Training refuses
incomplete caption/cache coverage. Each optimizer update logs photo ID, loss, actual timestep,
epoch position and duration. Checkpoints save adapter weights, optimizer, LR scheduler, random states
and dataset position with Accelerate save_state/load_state; immutable base weights come from their
pinned snapshot. Every Drive checkpoint file is hashed before the latest pointer is published.
A hard VM termination can lose up to ~20 minutes of updates and unsynced records. Earlier records
remain on Drive. Resume replays from the last verified state instead of restarting the model.

Enter the current resource-panel balance and CU/hour rate after setup. The notebook estimates
usage between stages. Five units remain reserved. Wall-time estimates do not include
billing-system reconciliation and are not a guarantee. Five epochs is the target; a budget stop is
recorded as incomplete. The completed run ended December 11, 2026 at 08:10 Eastern, with five epochs,
125,010 updates and 83.58 estimated training-stage compute units on Colab L4 GPUs.

After a normal epoch/budget stop the notebook generates 16 fresh 256×256 PNGs, a contact sheet,
prompts/seeds and model/adapter receipts using reserved GPU compute. The final cell accepts a custom
prompt. The final 158,818,720-byte BF16 adapter has SHA-256
`fd46f05b7bd385de456e4f38a8deed22f360333ba70acc456588080e17e53619`. Examples use the requested
256-pixel resolution. The publisher's default inference resolution is 2,048 pixels square.
