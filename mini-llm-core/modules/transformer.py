import torch
import torch.nn as nn

from .rmsnorm import RMSNorm
from .swiglu import SwiGLU
from .gqa import GroupQueryAttention
from .rope import RoPE

class TransformerBlock(nn.Module):
    def __init__(self, d_model: int, n_heads: int, n_kv_heads: int, d_ff: int = None, max_len: int = 4096):
        super().__init__()
        
        # 1. 注意力前的 RMSNorm
        self.attn_norm = RMSNorm(d_model)
        
        # 2. GQA (分组查询注意力)
        self.attn = GroupQueryAttention(d_model=d_model, n_heads=n_heads, n_kv_heads=n_kv_heads)
        
        # 3. RoPE 旋转位置编码 (每个头的维度是 d_model // n_heads)
        self.d_head = d_model // n_heads
        self.rope = RoPE(d_head=self.d_head, max_len=max_len)
        
        # 4. FFN 前的 RMSNorm
        self.ffn_norm = RMSNorm(d_model)
        
        # 5. SwiGLU 前馈神经网络
        self.ffn = SwiGLU(d_model=d_model, d_ff=d_ff)

    def forward(self, x, mask=None):
        # ==================== 第一部分：Attention 模块 ====================
        # Pre-Norm: 先归一化
        norm_x = self.attn_norm(x)
        
        
        attn_out, _ = self.attn(norm_x, norm_x, norm_x, mask=mask)
        
        # 第一个残差连接 (Residual Connection)
        x = x + attn_out

        # ==================== 第二部分：FFN (SwiGLU) 模块 ====================
        # Pre-Norm: 先归一化
        norm_ffn = self.ffn_norm(x)
        
        # SwiGLU 计算
        ffn_out = self.ffn(norm_ffn)
        
        # 第二个残差连接
        x = x + ffn_out
        
        return x

def main():
    # 测试完整的 Transformer Block
    d_model = 512
    n_heads = 8
    n_kv_heads = 2
    
    block = TransformerBlock(d_model=d_model, n_heads=n_heads, n_kv_heads=n_kv_heads)
    
    # 模拟输入：Batch Size = 2, 序列长度 = 10, 特征维度 = 512
    x = torch.randn(2, 10, d_model)
    
    # 模拟一个因果掩码 (Casual Mask)
    mask = torch.tril(torch.ones(10, 10)).unsqueeze(0).unsqueeze(0)  # (1, 1, 10, 10)
    
    out = block(x, mask=mask)
    print(f"Transformer Block 输入形状: {x.shape}")
    print(f"Transformer Block 输出形状: {out.shape}")

if __name__ == "__main__":
    main()