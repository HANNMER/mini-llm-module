import torch
import torch.nn as nn
import torch.nn.functional as F

class SwiGLU(nn.Module):
    def __init__(self, d_model, d_ff=256):
        super().__init__()
        if d_ff is None:
            d_ff = int(8 * d_model / 3)
            
        self.d_model = d_model
        self.d_ff = d_ff

        self.w_gate = nn.Linear(d_model, d_ff, bias=False)
        self.w_up = nn.Linear(d_model, d_ff, bias=False)
        self.w_down = nn.Linear(d_ff, d_model, bias=False)

    def forward(self, x):
        gate = F.silu(self.w_gate(x))
        up = (self.w_up(x))
        return self.w_down(gate * up)

def main():
    d_model = 64
    d_ff = 256
    swiglu = SwiGLU(d_model, d_ff)
    x = torch.randn(2, 10, 64)
    y = swiglu(x)
    print(y.shape)


if __name__=="__main__":
    main()