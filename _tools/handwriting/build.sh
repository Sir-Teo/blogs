# Native libraries for teaching and testing, and the engine the page loads (needs clang, and ziglang from PyPI).
for n in ink hl open; do clang -O3 -march=native -ffast-math -shared -fPIC $n.c -o $n.so -lm -lpthread; done
clang -O2 -shared -fPIC codec.c -o libcodec.so
python3 -m ziglang cc -target wasm32-wasi-musl -mexec-model=reactor -O3 -ffast-math -mcpu=generic+simd128 -Wl,--strip-all -Wl,-z,stack-size=262144 open.c -o engine.wasm
