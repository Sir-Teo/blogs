# Apple Photos Library Demo Pipeline

Generates the privacy-safe aggregated dataset, Natural Earth 1:50m static vector basemap, 3D CLIP latent twin graph, and 25,515-photo WebP sprite pyramid for `Reading my own Apple Photos library`.

## Usage

```sh
# 1. Embed all 25,515 local thumbnails with openai/clip-vit-base-patch32 on Apple Silicon MPS
python3 _tools/photos-demo/run_embeddings.py --stage embed
python3 _tools/photos-demo/run_embeddings.py --stage project

# Review cluster names, tour targets and HIDE_CLUSTERS after each projection.
# 2. Build Morton Z-order two-tier WebP sprite pyramid (Tier-0 16px + lazy Tier-1 40px) & 200x128 mosaic grid
python3 _tools/photos-demo/build_tiles.py

# 3. Compute 3D orthogonal latent Z-axis & 512-d cross-trip visual twin graph (latent3d.bin)
python3 _tools/photos-demo/build_latent3d.py

# 4. Build Natural Earth 1:50m world + 51 US states static vector basemap (world_geo.json)
python3 _tools/photos-demo/build_world_geo.py

# 5. Build overview.json + Morton-ordered atlas25k.bin (34 B/photo) + geo16k.bin (14 B/GPS point)
python3 _tools/photos-demo/build_data.py

# 6. Cut the sprite sheet of "Phone or camera?" from the finished tiles (choose PICKS again first, and look at them)
python3 _tools/photos-demo/build_guess.py

# 7. Verify data, binary atlases, WebP pyramid, privacy firewall, Jekyll build, Chrome WebGL2 layout, and social card
python3 _tools/photos-demo/verify.py
bundle exec jekyll build
python3 _tools/photos-demo/verify_chrome.py --social
```

- `run_embeddings.py` reads local Apple-cached `*_1_105_c.jpeg` thumbnails, extracts 512-d `openai/clip-vit-base-patch32` embeddings on MPS GPU, projects all 25,515 photos via PCA(50) + Barnes-Hut t-SNE + 14-cluster K-Means + 8 zero-shot CLIP text probes, and caches intermediate arrays in `_tools/photos-demo/cache/` (gitignored).
- `build_data.py` clones `~/Pictures/Photos Library.photoslibrary/database/Photos.sqlite*` into a temporary directory via APFS copy-on-write, aggregates EXIF, GPS, Vision scene classifications, ML aesthetic scores, RGB averages, and CLIP embeddings, and writes `assets/data/photos/overview.json`, `atlas25k.bin`, and `geo16k.bin`.
- `coarsen.py` holds the coarsening both builders share: locations snap to the centre of a 0.25° cell, dates keep the month only, order inside a month is shuffled without a seed, and leg distances round to 10 miles.
- `build_tiles.py` publishes screenshots, the document and indoor portrait clusters, and every photo with a detected face or a people, portrait, crowd or close-up tag as a 4×4 mosaic. The other photos are published as 40 px thumbnails, which can still show people too small to detect.
- No full-size photos, filenames, UUIDs, face names, OCR strings, exact dates, or coordinates finer than the 0.25° grid leave the local machine.
