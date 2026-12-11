"""Build a resumable 256-prompt, eight-seed gallery from the finished Colab run."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile
import time
import zipfile
from io import BytesIO

SCENES = {
    'Street': ['a red bicycle beside a brick wall', 'a corner shop with a striped awning', 'a bus stop with an empty bench', 'a puddle reflecting a fire escape', 'a laundromat seen through glass', 'a yellow taxi crossing a junction', 'a flower stall at a market', 'a row of blue mailboxes'],
    'Landscape': ['a mountain lake edged with pines', 'a single oak in a snowy field', 'a footpath through tall grass', 'a mossy waterfall in a ravine', 'waves hitting a dark headland', 'an orchard on a hillside', 'red dunes under a clear sky', 'a wooden bridge over a creek'],
    'Kitchen': ['a bowl of noodles with scallions', 'a cut lemon on a blue plate', 'a loaf of sourdough on a board', 'a steaming pot near a window', 'a glass carafe beside two cups', 'tomatoes in a metal colander', 'a pan of dumplings', 'a slice of cake with one candle'],
    'Animals': ['a black cat on a windowsill', 'a small white dog on a rug', 'a sparrow on a wire', 'ducks swimming in a pond', 'a horse beside a fence', 'a tortoise on a garden path', 'a butterfly on lavender', 'a squirrel holding an acorn'],
    'Interiors': ['a reading chair beside a lamp', 'a narrow stairwell with tiled walls', 'a desk with an open sketchbook', 'a quiet cafe with bentwood chairs', 'a library aisle with a rolling ladder', 'a piano beside a curtain', 'a hallway lined with coats', 'a kitchen shelf of ceramic cups'],
    'Transit': ['a train winding around a bend', 'a ferry by a wooden pier', 'a tram beneath overhead wires', 'a departure gate with empty seats', 'a row of parked scooters', 'an escalator in a station', 'a cable car above a valley', 'a suitcase on a tiled platform'],
    'Objects': ['a scratched brass key on slate', 'a clear marble on graph paper', 'a folded paper crane on linen', 'a blue umbrella on a hook', 'a pair of worn running shoes', 'a mechanical watch beside its strap', 'a spool of red thread', 'a camera lens on a map'],
    'Motion': ['a cyclist rounding a bend', 'a runner crossing a footbridge', 'a basketball arcing toward a hoop', 'a skateboard rolling down a ramp', 'a dancer turning beside a mirror', 'a sailboat heeling in the wind', 'a kite above a beach', 'a fountain splashing onto stone'],
}
VIEWS = [
    'eye-level framing in soft overcast light',
    'a wide view with strong backlighting',
    'a tight crop lit from the side',
    'a low viewpoint in warm evening light',
]
SEEDS = list(range(20261209, 20261217))
def prompts():
    for family, scenes in SCENES.items():
        for scene in scenes:
            for view in VIEWS:
                yield {'family': family, 'scene': scene, 'view': view,
                       'prompt': f'teophoto, a photograph of {scene}, {view}'}

def atom_json(path, obj):
    tmp = path.with_suffix('.part')
    tmp.write_text(json.dumps(obj, indent=2))
    tmp.replace(path)

def encode(file, fmt, **kw):
    buf = BytesIO()
    file.save(buf, format=fmt, **kw)
    return buf.getvalue()

def main(a):
    import torch
    from PIL import Image
    from diffsynth.pipelines.ming_image import MingImagePipeline, ModelConfig, MingImageUnit_PromptEmbedder
    from diffsynth.core.quant import QuantizeConfig
    from run import model_paths, sha
    rows = list(prompts())
    out = a.output
    out.mkdir(parents=True, exist_ok=True)
    parts = out/'parts'
    parts.mkdir(exist_ok=True)
    lock = json.loads((a.weights_lock).read_text())
    adapter_hash = sha(a.adapter)
    contract = dict(model=lock['model'], adapter_sha256=adapter_hash, prompts=rows, seeds=SEEDS,
                    width=256, height=256, steps=12, guidance=1, script=sha(Path(__file__)))
    spec = out/'manifest.json'
    if spec.exists() and json.loads(spec.read_text()) != contract:
        raise ValueError('Existing atlas belongs to a different configuration.')
    atom_json(spec, contract)
    paths = model_paths(a.weights)
    opts = dict(device='cuda', torch_dtype=torch.bfloat16)
    def budget():
        if time.time() >= a.deadline:
            raise RuntimeError('Reserved compute budget reached. Rerun with the remaining balance.')
    def cache_path(i):
        return parts/f'p{i:03}.safetensors'
    def archive_path(i):
        return parts/f'p{i:03}.zip'
    from safetensors.torch import save_file, load_file
    with torch.inference_mode():
        if a.stage == 'condition':
            configs = [ModelConfig(path=paths[2],quantize=QuantizeConfig(method='bitsandbytes_nf4')),
                       ModelConfig(path=paths[3]),ModelConfig(path=paths[4])]
            pipe = MingImagePipeline.from_pretrained(**opts,model_configs=configs,
                  tokenizer_config=ModelConfig(path=str(a.weights/'mllm')))
            unit = MingImageUnit_PromptEmbedder()
            for i,row in enumerate(rows):
                if cache_path(i).exists(): continue
                budget()
                values = unit.process(pipe, row['prompt'])
                tmp = cache_path(i).with_suffix('.part')
                save_file({k:v.contiguous().cpu() for k,v in values.items()}, str(tmp))
                tmp.replace(cache_path(i))
                if i%16 == 0: print('Encoded', i+1, flush=True)
            return
        pipe = MingImagePipeline.from_pretrained(**opts,model_configs=[ModelConfig(path=p) for p in paths[:2]])
        pipe.load_lora(pipe.dit, str(a.adapter))
        for i,row in enumerate(rows):
            if archive_path(i).exists(): continue
            budget()
            cond = load_file(str(cache_path(i)),device='cuda')
            records = []
            sheet = Image.new('RGB',(4*256,2*256))
            with tempfile.TemporaryDirectory() as tmpdir:
                archive = Path(tmpdir)/'images.zip'
                with zipfile.ZipFile(archive, 'w') as z:
                    for j in range(0,len(SEEDS),a.batch):
                        budget()
                        seeds=SEEDS[j:j+a.batch]
                        latent=torch.cat([pipe.generate_noise((1,16,32,32),seed=s,rand_device='cpu',
                            rand_torch_dtype=torch.float32,torch_dtype=torch.float32) for s in seeds])
                        embed = {k:v.expand(len(seeds),-1,-1) for k,v in cond.items()}
                        pipe.scheduler.set_timesteps(12)
                        for n,t in enumerate(pipe.scheduler.timesteps):
                            pred=pipe.model_fn(pipe.dit,latent,t.expand(len(seeds)).to('cuda',torch.float32),**embed)
                            latent=pipe.step(pipe.scheduler,latent,n,pred)
                        for k,s in enumerate(seeds):
                            pix=pipe.vae.decode_ming(latent[k:k+1].to(pipe.torch_dtype))
                            im=pipe.vae_output_to_image(pix)
                            assert im.size==(256,256)
                            data=encode(im,'PNG')
                            name=f'seed-{s}.png'
                            z.writestr(name,data)
                            sheet.paste(im.convert('RGB'),(((j+k)%4)*256,((j+k)//4)*256))
                            records.append(dict(seed=s,file=name,sha256=hashlib.sha256(data).hexdigest()))
                    z.writestr('records.json',json.dumps(dict(**row,images=records)))
                    z.writestr('sheet.webp',encode(sheet,'WEBP',quality=88))
                import shutil
                tmp=archive_path(i).with_suffix('.partial')
                shutil.copyfile(archive,tmp)
                if sha(tmp)!=sha(archive): raise IOError('Drive write checksum mismatch')
                tmp.replace(archive_path(i))
            atom_json(out/'status.json',dict(last_prompt=i,images=sum(f.is_file() for f in parts.glob('p*.zip'))*8,time=time.time()))
            print('Saved prompt', i, flush=True)
        temp=out/'blog-pack.partial'
        with zipfile.ZipFile(temp,'w') as book:
            book.write(spec,'manifest.json')
            for i in range(len(rows)):
                with zipfile.ZipFile(archive_path(i)) as z:
                    book.writestr(f'p{i:03}.webp',z.read('sheet.webp'))
                    book.writestr(f'p{i:03}.json',z.read('records.json'))
        temp.replace(out/'blog-pack.zip')
        atom_json(out/'status.json',dict(images=len(rows)*len(SEEDS),complete=True,time=time.time()))

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    for key in ['weights','weights-lock','adapter','output']:
        ap.add_argument('--'+key,required=True,type=Path)
    ap.add_argument('--deadline',type=float,required=True)
    ap.add_argument('--stage',choices=['condition','render'],required=True)
    ap.add_argument('--batch',type=int,choices=[1,2,4,8],default=4)
    main(ap.parse_args())
