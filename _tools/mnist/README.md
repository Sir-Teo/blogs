# Two typos in a 154-byte digit reader

Reproduce the post from the Python source in [Miles Cranmer’s post](https://x.com/MilesCranmer/status/2137236204248764563) and the [Keras MNIST dataset](https://keras.io/api/datasets/mnist/). Run from the repository root with Python 3.12 and Node 24. These are the package versions used for the measurements.

```sh
python -m pip install numpy==2.3.5 scipy==1.17.0 scikit-learn==1.8.0
OPENBLAS_NUM_THREADS=1 python _tools/mnist/run.py
OPENBLAS_NUM_THREADS=1 python _tools/mnist/shifts.py
OPENBLAS_NUM_THREADS=1 python _tools/mnist/check-js.py
```

The first command after installation downloads the 11 MB archive, checks its SHA-256, and caches it alongside the script. All three scripts also accept the path to an existing mnist.npz as the first argument. The programs run on CPU. The first takes a few minutes. The second evaluates all 81 translations, checking the central column against the first script. The third compares the scores from the browser code against NumPy to within 1e-9 after scaling by 2⁻⁶³ and checks all 10,000 predictions.

## Reading the output

- [results.json](results.json) contains the counts behind the article. Each test uses the 10,000 official test examples. A change is any prediction different from the original, even a change between two wrong answers. A fix is an originally wrong answer that became correct. Positions in the report start at 1.
- [mnist.json](../../assets/data/mnist.json) feeds the figures. The array at `edits[i][j]` holds the number correct, number changed, most frequent prediction and its frequency when replacing `key[i]` with `alphabet[j]`. Both array indices start at 0. The figures omit the unchanged entry in each row. Each image in `pixels` is 784 row-major unsigned bytes encoded in base64, indexed by zero-based MNIST test index.
- The handwritten examples use the first correctly classified test image for each label. Each confusion matrix has true labels on rows and predictions on columns. The dot positions illustrate counts, with mistakes grouped at the bottom of each numeral.
- [mnist-shifts.json](../../assets/data/mnist-shifts.json) stores the counts correct before and after recentering at `[dy + 4][dx + 4]`, where positive steps point down and right. In the shift results, `intact` counts images with unchanged total ink. `restored` counts images pixel-identical to the original after recentering.

The single-character edits and swaps reuse the original scores and add only the changed terms. Differences between weights are computed after conversion to floating point, since subtracting two signed 64-bit weights can overflow. The alternate fits use training-set means and standard deviations with L2-regularized multinomial logistic regression. The test set was used to explore edits, so any apparent gain from a selected edit needs an independent check.
