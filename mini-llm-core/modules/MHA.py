import math
import torch
import torch.nn as nn
from einops import rearrange,einsum


def softmax(x):
    x_max = torch.amax(x, keepdim=True, dim=-1)
    x_norm = torch.exp(x - x_max)
    result = x_norm / x_norm.sum( keepdim=True, dim=-1)
    return result


class MultiHeadAttention(nn.Module):
    def __init__(self, d_model, n_heads):
        super().__init__()
        self.d_model = d_model
        self.n_heads = n_heads
        assert self.d_model % self.n_heads == 0
        self.d_head= self.d_model // self.n_heads

        self.W_q = nn.Parameter(torch.empty(self.d_model, self.d_model))
        self.W_k = nn.Parameter(torch.empty(self.d_model, self.d_model))
        self.W_v = nn.Parameter(torch.empty(self.d_model, self.d_model))
        self.W_o = nn.Parameter(torch.empty(self.d_model, self.d_model))
        
        self.reset_parameters()

    def reset_parameters(self):
        nn.init.xavier_uniform_(self.W_q)
        nn.init.xavier_uniform_(self.W_k)
        nn.init.xavier_uniform_(self.W_v)
        nn.init.xavier_uniform_(self.W_o)

    def forward(self, q, k, v, mask=None):
        # 步骤 1：投影        (B, n, d_model) → (B, n, d_model)
        Q = q @ self.W_q
        K = k @ self.W_k
        V = v @ self.W_v
        # 步骤 2：拆头        → (B, h, n, d_head)      ← rearrange
        Q = rearrange(Q, "b n (h d) -> b h n d", h=self.n_heads)
        K = rearrange(K, "b n (h d) -> b h n d", h=self.n_heads)
        V = rearrange(V, "b n (h d) -> b h n d", h=self.n_heads)
        # 步骤 3：打分 + 缩放 → (B, h, n_q, n_kv)      ← einsum
        scores = einsum(Q, K, "b h nq dh, b h nk dh -> b h nq nk")
        scores = scores / math.sqrt(self.d_head)

        # 步骤 4：softmax + mask    （稳定版，我们之后单独攻）
        if mask is not None:
            scores = scores.masked_fill(mask==0, -1e9)
        attn_probs = softmax(scores)
        # 步骤 5：加权求和     → (B, h, n_q, d_head)
        attn_score = einsum(attn_probs, V, "b h nq nk, b h nk d -> b h nq d")
        # 步骤 6：合头 + W_o   → (B, n_q, d_model)
        attn_final = rearrange(attn_score, "b h n d -> b n (h d)") @ self.W_o
        return attn_final, attn_probs
        


def main():
    # 1. MHA 初始化
    # mha = MultiHeadAttention(512,8)
    # for name, p in mha.named_parameters():
    #     print(name, tuple(p.shape))

    # MultiHeadAttention(510,8)

    # 2.forward前3步
    # mha = MultiHeadAttention(512, 8)
    # X = torch.randn(2, 10, 512)          # (B=2, n=10, d_model=512)
    # scores = mha.forward(X)
    # # 走到 scores 之后打印
    # print(scores.shape)

    # # 3.forward后3步
    # def softmax(x):
    #     x_max = torch.amax(x, keepdim=True, dim=-1)
    #     x_norm = torch.exp(x - x_max)
    #     result = x_norm / x_norm.sum( keepdim=True, dim=-1)
    #     return result

    # # x = torch.randn((4,5))
    # # x = torch.tensor([[1000., 0., 0., 0.]])
    # x = torch.tensor([-1., -2., -3.])
    # print(softmax(x))
    # print(torch.softmax(x, dim=-1))

    # 4.总检查
    mha = MultiHeadAttention(512, 8)
    x = torch.randn(1, 5, 512, requires_grad=True)
    out, _ = mha(x, x, x)
    print(f"输入维度{x.shape}, 输出维度{out.shape} \n ----")
    # out.sum().backward()
    # print(x.grad.abs().mean())


    x0 = torch.tensor([4e5, 4e5, 3e5, 3e5])
    y0 = softmax(x0)
    print(f"输入{x0}, softmax结果: {y0}\n ----")

    # -----casual mask-----
    x1 = torch.randn(1, 5, 8)
    mha1 = MultiHeadAttention(8, 4)
    m = torch.tril(torch.ones(5, 5)).unsqueeze(0).unsqueeze(0)
    print(m)
    full, probs = mha1(x1, x1, x1, m)
    print(f"MHA输出形状：{full.shape},\n 注意力概率矩阵:{probs}\n -----")

    x2 = x1.clone()
    x2[0, 3:] += 100.0
    part, _ = mha1(x2, x2, x2, m)
    print(part)

    print((full[0, :3] - part[0, :3]).abs().max())
    print((full[0, 3:] - part[0, 3:]).abs().max())

    

if __name__ == "__main__":
    main()