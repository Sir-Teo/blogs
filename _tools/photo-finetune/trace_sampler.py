"""Decode all 13 latent states for the same prompt/seed with the base and LoRA."""
import argparse
import json
from pathlib import Path
import tempfile
import time
import zipfile

def main(a):
    import torch
    from PIL import Image
    from safetensors.torch import load_file
    from diffsynth.pipelines.ming_image import MingImagePipeline, ModelConfig
    from run import model_paths, sha
    from sample_atlas import encode
    spec=json.loads((a.atlas/'manifest.json').read_text())
    assert sha(a.adapter)==spec['adapter_sha256']
    assert json.loads((a.atlas/'status.json').read_text())['complete']
    seed=spec['seeds'][0]
    paths=model_paths(a.weights)
    pipe=MingImagePipeline.from_pretrained(torch_dtype=torch.bfloat16,device='cuda',
        model_configs=[ModelConfig(path=p) for p in paths[:2]])
    import shutil
    with tempfile.TemporaryDirectory() as tmpdir, torch.inference_mode():
        local=Path(tmpdir)/'trajectories.zip'
        with zipfile.ZipFile(local,'w') as z:
            for variant in ['base','lora']:
                if variant=='lora': pipe.load_lora(pipe.dit,str(a.adapter))
                for i in range(0,256,32):
                    if time.time()>=a.deadline: raise RuntimeError('Compute reserve reached')
                    cond=load_file(str(a.atlas/'parts'/f'p{i:03}.safetensors'),device='cuda')
                    latent=pipe.generate_noise((1,16,32,32),seed=seed,rand_device='cpu',
                        rand_torch_dtype=torch.float32,torch_dtype=torch.float32)
                    pipe.scheduler.set_timesteps(12)
                    sheet=Image.new('RGB',(256*13,256))
                    for n in range(13):
                        im=pipe.vae_output_to_image(pipe.vae.decode_ming(latent.to(pipe.torch_dtype)))
                        sheet.paste(im.convert('RGB'),(256*n,0))
                        if n==12: break
                        t=pipe.scheduler.timesteps[n].reshape(1).to('cuda',torch.float32)
                        velocity=pipe.model_fn(pipe.dit,latent,t,**cond)
                        latent=pipe.step(pipe.scheduler,latent,n,velocity)
                    z.writestr(f'{variant}-{i}.webp',encode(sheet,'WEBP',quality=92))
            z.writestr('trace.json',json.dumps(dict(seed=seed,steps=12,indices=list(range(0,256,32)),
                adapter_sha256=spec['adapter_sha256'],model=spec['model'],batch=1)))
        tmp=a.atlas/'trajectories.partial'
        shutil.copyfile(local,tmp)
        assert sha(local)==sha(tmp)
        tmp.replace(a.atlas/'trajectories.zip')
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    for key in ['atlas','adapter','weights']: ap.add_argument('--'+key,type=Path,required=True)
    ap.add_argument('--deadline',type=float,required=True)
    main(ap.parse_args())
