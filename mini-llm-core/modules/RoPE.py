'''
RoPE、RMSNorm、SwiGLU
'''
import torch
import torch.nn as nn
from einops import einsum


class RoPE(nn.Module):
    def __init__(self, d_head, max_len=4096, base=10000.0):
        super().__init__()
        self.d_head = d_head
        self.base = base

        # 算频率
        half = self.d_head//2
        exponent = -2 * torch.arange(half) / self.d_head
        self.theta = base ** exponent

        # 预计算cos/sin表
        length = torch.arange(max_len)
        self.angles = torch.outer(length, self.theta)
        cos = torch.cos(self.angles)
        sin = torch.sin(self.angles)
        self.register_buffer("cos_cache", torch.concat([cos, cos], -1))
        self.register_buffer("sin_cache", torch.concat([sin, sin], -1))

    def rotate_half(self, x):
        # x: (..., d_head)  →  (..., d_head)
        # 映射 (x1, x2) -> (-x2, x1)
        x1, x2 = x.chunk(2, dim=-1)
        return torch.concat([-x2, x1], dim=-1)

    def apply_at(self, x, m):
        cos = self.cos_cache[m]
        sin = self.sin_cache[m]
        return x * cos + self.rotate_half(x) * sin

    def forward(self, x):
        # x: (B, h, n, d_head)
        # 1. 从 cache 里取出前 n 行:  cos = self.cos[:n]
        #    形状 (n, d_head) —— 需要补维度才能和 (B,h,n,d) 广播
        #    补法是 cos = cos[None, None, :, :]  →  (1,1,n,d_head)
        n = x.shape[-2]

        cos = self.cos_cache[:n].unsqueeze(0).unsqueeze(0)
        sin = self.sin_cache[:n].unsqueeze(0).unsqueeze(0)
        # 2. 应用公式：x * cos + rotate_half(x) * sin
        return x * cos + self.rotate_half(x) * sin




def main():
    x = torch.tensor([1., 2., 3., 4.])       # (x₀,x₁ | x₂,x₃)
                                         # 第0对=(x₀,x₂), 第1对=(x₁,x₃)
    rope = RoPE(d_head=4, max_len=2)
    cos_1 = rope.cos_cache[1]                # 位置 1 的 cos，形状 (4,)
    sin_1 = rope.sin_cache[1]

    print("cos:", cos_1)                     # 应该前两个 == 后两个
    print("sin:", sin_1)

    y = rope.apply_at(x, 1)
    print("rotated:", y)

    rope = RoPE(d_head=64, max_len=256)
    # angles的形状
    rope.angles.size()

    # 检测init
    
    print(rope.cos_cache.shape)                                            # (16, 64)
    print(rope.cos_cache[1])                                               # 全 1
    print(torch.allclose(rope.cos_cache[:, :32], rope.cos_cache[:, 32:])) # True
    print(rope.theta[16])

    # 检测forward
    x = torch.randn(2, 8, 10, 64)
    print(rope(x).shape)                                          # (2, 8, 10, 64)

    y = rope(x)
    print((x.norm(dim=-1) - y.norm(dim=-1)).abs().max())          # < 1e-5
    x0 = torch.randn(1, 1, 1, 64)
    print(torch.allclose(rope(x0), x0))                            # True

    # 相对位置
    def score(q, k, m, n):
        q_m = rope.apply_at(q, m)
        k_n = rope.apply_at(k, n)
        return (q_m * k_n).sum(dim=-1)

    q = torch.randn(1,1,1,64)
    k = torch.randn(1,1,1,64)

    for m, n in [(3, 1), (10, 8), (100, 98), (200, 198)]:
        print(f"m={m:3d} n={n:3d}  diff={m-n}  score={score(q, k, m, n).item():.8f}")


if __name__ == "__main__":
    main()