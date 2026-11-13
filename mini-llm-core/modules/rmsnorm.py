import torch
import einops
import torch.nn as nn

class RMSNorm(nn.Module):
    def __init__(self, d_model, eps=1e-5):
        super().__init__()
        self.eps=eps
        self.weight = nn.Parameter(torch.ones(d_model))

    def forward(self, x):
        # x -> (b, n, (h, d))
        variance = x.pow(2).mean(dim=-1, keepdim=True)
        rrms = torch.rsqrt(variance+self.eps)
        return x * rrms * self.weight

def main():
    d_model = 64
    batch_size, seq_len = 2, 10

    # 1. 生成相同的随机输入
    x = torch.randn(batch_size, seq_len, d_model)

    # 2. 实例化自定义 RMSNorm 和 PyTorch 官方的 nn.RMSNorm
    custom_norm = RMSNorm(d_model=d_model)
    official_norm = nn.RMSNorm(normalized_shape=d_model, eps=custom_norm.eps)

    # 3. 关键点：为了保证公平对比，把官方实现的 weight 也设为全 1（或者把你的赋给它）
    with torch.no_grad():
        official_norm.weight.copy_(custom_norm.weight)

    # 4. 分别前向传播
    out_custom = custom_norm(x)
    out_official = official_norm(x)

    # 5. 验证误差是否在 1e-6 以内

    max_diff = (out_custom - out_official).abs().max().item()

    print(f"最大绝对误差: {max_diff:.10f}")
    
        
if __name__=="__main__":
    main()    
