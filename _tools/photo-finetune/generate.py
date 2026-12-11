#!/usr/bin/env python3
"""Official Ming pipeline + trained LoRA, with saved prompts/seeds and 256px PNG outputs."""
import argparse
import json
from pathlib import Path
import time


def main(args):
    import torch
    from PIL import Image
    from diffsynth.pipelines.ming_image import MingImagePipeline, ModelConfig
    from diffsynth.core.quant import QuantizeConfig
    from run import gpu_profile, model_paths, sha, write
    lock = json.loads(args.lock.read_text())
    _, memory = gpu_profile()
    if not args.adapter.is_file():
        raise FileNotFoundError('Train/resume the LoRA before generating personalized images.')
    paths = model_paths(args.weights)
    disk = dict(offload_dtype='disk', offload_device='disk', onload_dtype='disk',
                onload_device='disk', preparing_dtype=torch.bfloat16, preparing_device='cuda',
                computation_dtype=torch.bfloat16, computation_device='cuda')
    configs = []
    for index, path in enumerate(paths):
        if index == 2:
            configs.append(ModelConfig(path=path, quantize=QuantizeConfig(method='bitsandbytes_nf4')))
        else:
            configs.append(ModelConfig(path=path, **(disk if memory < 33 else {})))
    pipe = MingImagePipeline.from_pretrained(torch_dtype=torch.bfloat16, device='cuda',
        model_configs=configs, tokenizer_config=ModelConfig(path=str(args.weights/'mllm')),
        vram_limit=memory-2 if memory < 33 else None)
    pipe.load_lora(pipe.dit, str(args.adapter))
    args.output.mkdir(parents=True, exist_ok=True)
    custom = args.prompt
    prompts = [custom] if custom else [
        'teophoto, a candid photograph of a sunlit city street after rain, reflections on the pavement',
        'teophoto, a photograph of a mountain lake at sunrise, soft mist and natural colors',
        'teophoto, a close-up photograph of a small dog resting beside a window, soft afternoon light',
        'teophoto, a photograph of a bowl of noodles on a wooden table in a cozy restaurant',
    ]
    count = 1 if custom else 16
    images, records = [], []
    for i in range(count):
        prompt = prompts[i % len(prompts)]; seed=args.seed+i; before=time.monotonic()
        # Same sampler defaults as the official Ming LoRA validation script.
        im = pipe(prompt=prompt, height=256, width=256, seed=seed,
                  num_inference_steps=12, cfg_scale=1.0)
        assert im.size == (256,256)
        file=args.output/f'seed-{seed}.png';im.save(file);images.append(im.convert('RGB'))
        records.append(dict(prompt=prompt,seed=seed,file=file.name,sha256=sha(file),
                            seconds=time.monotonic()-before))
        write(args.output/'generation.json',dict(model=lock['model'],adapter_sha256=sha(args.adapter),
            resolution=[256,256],inference_steps=12,cfg_scale=1.0,
            frozen_text_encoder='NF4',images=records))
    cols=min(4,len(images));grid=Image.new('RGB',(cols*256,((len(images)+cols-1)//cols)*256))
    for i,im in enumerate(images):grid.paste(im,((i%cols)*256,(i//cols)*256))
    grid.save(args.output/'grid.png')
    print('Generated',len(images),'pictures at',args.output,flush=True)


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    for name in ['weights','lock','adapter','output']:ap.add_argument('--'+name,type=Path,required=True)
    ap.add_argument('--prompt');ap.add_argument('--seed',type=int,default=20261209)
    main(ap.parse_args())
