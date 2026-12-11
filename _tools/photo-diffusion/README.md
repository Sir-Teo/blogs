# Full photo-library diffusion experiment

User requirements: train a diffusion model on the full photo library at **256×256**, record the
experiment, and spend no new money. Use the existing approximately 200 Colab compute units.

## Captured dataset

Snapshot prepared December 8, 2026 from the live Apple Photos catalog:

- 25,002 active personal still-photo assets; 25,002 successful exports; zero missing assets.
- All catalog photos remain, including screenshots, hidden photos and duplicate assets.
- 256×256 RGB PNGs, 2,565,431,634 image bytes; tar archive 2,629,601,280 bytes.
- Sources are local Apple cached rendered previews, **not a download of full-resolution iCloud originals**.
- Apply EXIF orientation, convert embedded ICC profiles to sRGB, center-square crop, Lanczos resize.
- 89 sources required upscaling; zero ICC conversion failures; 934 excess identical pixel hashes.
- Every asset has its source dimensions, crop box, source/output hashes, conversion status and asset ID
  recorded in the private manifest. Duplicates and undersized sources are reported, never silently dropped.
- Archive SHA-256: `d3d5eb255abe3f1af817f6a1f96db9219d3df6e87bedd51e351f11b5bc341983`.

Private files are gitignored under `private/`. The local read-only catalog backup stays local and is
excluded from the training archive. Nothing is published to the blog, GitHub, or a model hub.

## Training

Open `FullPhotoLibrary256.ipynb` in Colab and select a GPU. The notebook embeds the exact trainer,
requirements and initial configuration. Upload `private/photos-256.tar` into the private Drive folder
`MyDrive/PhotoDiffusion256/` before running the notebook.

The initial configuration trains a random-initialized unconditional U-Net in RGB pixel space:
256×256, 30,917,315 parameters, channel widths 64/128/192/256/256, two layers per block, attention at 16×16 and the bottleneck,
DDPM epsilon prediction, 1,000 cosine noise timesteps, AdamW at 1e-4 with warmup/cosine learning-rate
decay, EMA with warmup, mixed precision, effective batch size 32 via 4×8 accumulation. Horizontal
flips are off to preserve text and asymmetric scenes. No OpenAI API, captioning, pretrained generator,
or API key is required.

Target: 100 complete passes over the full dataset. With 25,002 images, this is 78,200 optimizer updates.
The actual stopping rule is **100 epochs or the recorded existing-credit budget threshold**, whichever
comes first. The notebook asks for the actual GPU CU/hour rate and remaining balance after setup,
reserves at least five units or 30 minutes of runtime, and does not buy more credits. CU usage is an
estimate until reconciled with Google's displayed ending balance. No claim is made that 200 units
will complete 100 epochs or produce a particular image quality. All production updates use all-photo
256×256 batches; there is no preliminary subset training or lower-resolution production stage.

All photos participate in training. The fixed-noise diagnostic is explicitly labeled **in-sample**;
it is not held-out validation and does not establish generalization.

## Records

Drive: `PhotoDiffusion256/runs/full-library-ddpm-256/`.

- Captured dataset manifest, preparation summary, archive checksum and per-image checksums.
- Exact training script/config, pip package inventory, Python/PyTorch/CUDA/GPU metadata, nvidia-smi.
- JSONL events and update metrics: noise MSE, learning rate, gradient norm, EMA decay, step duration,
  image exposures, peak allocated GPU memory and estimated CU consumption; TensorBoard files.
- Gzipped per-image exposure records: image ID, epoch, optimizer step, noise timestep and MSE.
- Fixed-seed EMA generations, individual PNGs, contact sheets, sampling configuration and denoising GIFs
  every 1,000 optimizer updates, plus the untrained baseline and final samples when budget allows.
- Full checkpoints about every 20 minutes and on graceful stops, including model, optimizer,
  scheduler, scaler, EMA, progress and Python/NumPy/CPU/CUDA RNG state. Checkpoints remain on Drive.
- A checksum-verified latest-checkpoint receipt, a standalone EMA model, final status, error records
  and console logs. Logs sync approximately every minute. Hard termination can lose unsynced data.
- Session compute rate and entered starting/ending balances; estimates are distinguished from actual
  balance changes. Setup and archive extraction are outside the trainer's wall-time meter.

Resume by rerunning the notebook on the same Drive folder. Dataset, code and training-config
fingerprints must match. GPU kernels may be nondeterministic across hardware; RNG capture is not
a promise of bitwise identity across different Colab GPUs.

## Local commands

```sh
python3 _tools/photo-diffusion/prepare.py --output _tools/photo-diffusion/private/dataset
python3 _tools/photo-diffusion/build_notebook.py
```

The export command requires a fresh output directory; it will not overwrite a captured manifest.
It opens the live Photos database read-only and makes a consistent SQLite backup before querying.

## Access and credit checks

- Existing `gdrive:` rclone authorization had expired (`invalid_grant`). Reconnection was attempted
  at the user's request; Google returned `rate_limit_exceeded` for rclone's OAuth application.
- The existing Google Drive desktop client is too old to sync (version 87.0.2.0). It was opened to
  check that alternative and its update-required dialog was dismissed with Quit; no software was installed.
- The existing Chrome session can access Drive. Browser upload is the next available path.
- The OpenAI Developers credit preview reported eligibility for a USD 100 monthly benefit and
  USD 83 currently claimable, with offer expiration 2027-01-03T12:41:34Z. This was an eligibility preview,
  not a confirmed balance. No benefit was claimed, organization linked, key created, API called or
  money spent. These credits are unnecessary for unconditional training.

## References

- https://huggingface.co/docs/diffusers/tutorials/basic_training
- https://huggingface.co/docs/diffusers/training/unconditional_training
- https://huggingface.co/docs/diffusers/api/models/unet2d
- https://huggingface.co/docs/diffusers/api/schedulers/ddpm
- https://huggingface.co/docs/diffusers/api/schedulers/ddim
- https://huggingface.co/docs/accelerate/usage_guides/checkpoint
- https://research.google.com/colaboratory/faq.html
- https://arxiv.org/abs/2212.03860
- https://arxiv.org/abs/2303.09556
- https://proceedings.mlr.press/v267/zhang25z.html

Min-SNR weighting and limited-data methods are research leads, not changes silently mixed into this
baseline. The NVIDIA EDM/EDM2 published training recipes target multi-GPU research settings; the
single-GPU Diffusers implementation was chosen for this Colab run.

## Verification completed before upload

- Notebook schema validated and every code cell compiled.
- Two optimizer updates on synthetic RGB 256×256 images, including a short final batch.
- A checkpoint was restored into a fresh run directory and training continued.
- Resumed model and EMA weights matched uninterrupted CPU training bit for bit.
- Exposure logs contained every synthetic image exactly once per epoch across resume.
- Sample PNGs, contact sheets, GIFs, metrics, full checkpoints and standalone model export were produced.
- Production architecture instantiated successfully. CUDA execution is checked on Colab, not claimed
  from the local CPU verification. This synthetic check is not a subset training run on the user's photos.

## Colab launch record

- All 10 handoff files finished uploading to the private
  [PhotoDiffusion256 Drive folder](https://drive.google.com/drive/u/0/folders/1MvJ7ydYbwD_tcIKK8-Jfn3BSnDnRxUWU).
- The live [training notebook](https://colab.research.google.com/drive/1EKxCS3zzpP7BT6Zn5s3BbXvZkdPXcp8e)
  is saved separately in Drive and contains the corrected dependency bundle.
- A100 was requested but unavailable; Colab assigned a T4 with 15 GB GPU RAM. The resources panel
  showed 199.21 existing CU at approximately 1.32 CU/hour. A declared allowance of 199 CU and 5 CU
  reserve were entered; no additional compute was purchased. These are approximate usage estimates.
- Colab verified the archive and extracted all 25,002 images. The first launch caught an incompatible
  safetensors pin: Colab's preinstalled Transformers requires >=0.8.0. The pin was corrected from
  0.7.0 to 0.8.0 in the local requirements and the live notebook. Original failure output remains in
  the notebook; the run's package inventory records the actual installed environment.
- One launch was interrupted during startup; it is not counted as completed training. The final
  relaunch emitted its `started` event at 2026-12-08T20:09:26.693229Z after validating the full dataset.
- Training completion is determined by the run's `result.json`, not this preparation record. Inspect
  its status and completed epoch count before describing the model as trained.

### Resume and picture generation (December 8 update)

The original trainer remains byte-for-byte unchanged so existing checkpoints keep the same code
fingerprint. Resume is automatic when `latest-checkpoint.json` exists: use the updated
`FullPhotoLibrary256.ipynb` in this Drive folder on a new GPU session and enter the current balance/rate.
The verified checkpoint restores model, optimizer, LR scheduler, GradScaler, EMA, epoch position,
image count and Python/NumPy/CPU/CUDA random states. A hard termination can replay up to 20 minutes
of updates after the last checkpoint; each session's records remain separate.

After a normal training stop (including the existing-credit limit), the updated notebook runs
`generate.py` to create 16 fresh 256×256 pictures with the exported EMA model, a contact sheet, seeds,
sampler settings, model hashes and verified output hashes in `runs/full-library-ddpm-256/generated/`.
It uses local weights and reserved Colab compute, with no API or new purchase. The currently running
session has a separate waiting process for the same generation step. A hard VM termination also kills
that process; rerun the updated notebook to resume training and generate at its next normal stop.
For later generation only, mount Drive and run `generate.py --run <Drive run folder> --drive-run <same folder>`.
