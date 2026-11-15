import math
import torch
import torch.nn as nn
import torch.nn.functional as F
from einops import rearrange,einsum

from .rope import RoPE


class GroupQueryAttention(nn.Module):
    def __init__(self, d_model, n_heads, n_kv_heads):
        super().__init__()
        self.d_model = d_model
        self.n_heads = n_heads
        self.n_kv_heads = n_kv_heads
        assert self.d_model % self.n_heads == 0
        assert self.n_heads % self.n_kv_heads == 0
        self.d_head= self.d_model // self.n_heads
        self.d_kv = self.d_head * n_kv_heads

        self.n_repeat = self.n_heads // self.n_kv_heads

        self.W_q = nn.Parameter(torch.empty(self.d_model, self.d_model))
        self.W_k = nn.Parameter(torch.empty(self.d_model, self.d_kv))
        self.W_v = nn.Parameter(torch.empty(self.d_model, self.d_kv))
        self.W_o = nn.Parameter(torch.empty(self.d_model, self.d_model))
        
        self.reset_parameters()

        # 引入RoPE
        self.rope = RoPE(d_head=self.d_head)

    def reset_parameters(self):
        nn.init.xavier_uniform_(self.W_q)
        nn.init.xavier_uniform_(self.W_k)
        nn.init.xavier_uniform_(self.W_v)
        nn.init.xavier_uniform_(self.W_o)

    def forward(self, q, k, v, mask=None):
        # 投影        (B, n, d_model) → (B, n, d_model)
        Q = q @ self.W_q
        K = k @ self.W_k
        V = v @ self.W_v
        # 拆头        → (B, h, n, d_head)      ← rearrange
        Q = rearrange(Q, "b n (h d) -> b h n d", h=self.n_heads)
        K = rearrange(K, "b n (h d) -> b h n d", h=self.n_kv_heads)
        V = rearrange(V, "b n (h d) -> b h n d", h=self.n_kv_heads)

        if self.n_repeat>1:
            K = torch.repeat_interleave(K, repeats=self.n_repeat, dim=1)
            V = torch.repeat_interleave(V, repeats=self.n_repeat, dim=1)
        #
        Q = self.rope(Q)
        K = self.rope(K)
        
        # 打分 + 缩放 → (B, h, n_q, n_kv)      ← einsum
        scores = einsum(Q, K, "b h nq dh, b h nk dh -> b h nq nk")
        scores = scores / math.sqrt(self.d_head)

        # softmax + mask    （稳定版，我们之后单独攻）
        if mask is not None:
            scores = scores.masked_fill(mask==0, -1e9)
        attn_probs = F.softmax(scores, dim=-1)
        # 加权求和     → (B, h, n_q, d_head)
        attn_score = einsum(attn_probs, V, "b h nq nk, b h nk d -> b h nq d")
        # 合头 + W_o   → (B, n_q, d_model)
        attn_final = rearrange(attn_score, "b h n d -> b n (h d)") @ self.W_o
        return attn_final, attn_probs
        


def main():

    gqa = GroupQueryAttention(d_model=512, n_heads=8, n_kv_heads=2)
    x = torch.randn(2, 10, 512)
    out, probs = gqa(x, x, x)
    print(f"GQA 输入形状: {x.shape}")
    print(f"GQA 输出形状: {out.shape}")
    print(f"注意力权重形状: {probs.shape}")

    

if __name__ == "__main__":
    main()