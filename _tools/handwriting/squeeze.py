# learn with coarse weights: every weight is rounded to a multiple of (step x its channel's spread) while the network trains
import torch,torch.nn as nn,numpy as np
import torch.nn.utils.parametrize as pz
class Round(nn.Module):
    def __init__(s,step): super().__init__();s.step=step
    def grid(s,w): return (w.detach().flatten(1).pow(2).mean(1).sqrt()*s.step+1e-8).view(-1,*[1]*(w.ndim-1))
    def forward(s,w): g=s.grid(w);return w+(torch.round(w/g).clamp(-15,15)*g-w).detach()
def layers(net): return [(n,m) for n,m in net.named_modules() if isinstance(m,(nn.Conv1d,nn.Conv2d,nn.Linear))]
def prepare(net,steps):
    for n,m in layers(net): st=next((v for k,v in steps.items() if k!='all' and n.startswith(k)),steps.get('all'));pz.register_parametrization(m,'weight',Round(st))
def ints(net):
    r=[]
    for n,m in layers(net): w=m.parametrizations.weight.original.detach();f=m.parametrizations.weight[0];g=f.grid(w);r.append((n,torch.round(w/g).clamp(-15,15).numpy().astype(np.int8),g.flatten().numpy()))
    return r
def size(net):
    b=0;k=0
    for n,q,g in ints(net): _,c=np.unique(q,return_counts=True);p=c/c.sum();b+=-(c*np.log2(p)).sum()/8+4*len(g);k+=q.size
    return b/1e6,k/1e6
