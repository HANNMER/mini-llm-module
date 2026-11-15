import torch


class AdamW:
    def __init__(
        self,
        params,
        lr=1e-3,
        beta1=0.9,
        beta2=0.999,
        eps=1e-8,
        weight_decay=0.01,
    ):
        # model.parameters() 给出的是参数集合，转成列表后方便按下标管理状态
        self.params = list(params)

        self.lr = lr
        self.beta1 = beta1
        self.beta2 = beta2
        self.eps = eps
        self.weight_decay = weight_decay

        # 每个参数有各自的 m、v 和步数 t
        self.state = []
        for p in self.params:
            self.state.append({
                "m": torch.zeros_like(p),
                "v": torch.zeros_like(p),
                "t": 0,
            })

    def zero_grad(self):
        # 清除上一轮反向传播留下的梯度
        for p in self.params:
            if p.grad is not None:
                p.grad.zero_()

    def step(self):

        # 参数更新不需要计算梯度
        with torch.no_grad():
            for p, s in zip(self.params, self.state):
                if p.grad is None:
                    continue

                s["t"] += 1
                g = p.grad

                # 1：更新一阶动量 self.m[i]
                # 公式：m_t = beta1 * m_(t-1) + (1 - beta1) * g
                s["m"] = self.beta1 * s["m"] + (1-self.beta1) * g

                # 2：更新二阶动量 self.v[i]
                # 公式：v_t = beta2 * v_(t-1) + (1 - beta2) * g^2
                s["v"] = self.beta2 * s["v"] + (1-self.beta2) * g.pow(2)

                # 3：偏差修正、计算更新量、更新参数
                t = s["t"]
                m_hat = s["m"] / (1 - self.beta1 ** t)
                v_hat = s["v"] / (1 - self.beta2 ** t)

                p *= 1 - self.lr * self.weight_decay
                p -= self.lr * m_hat / (torch.sqrt(v_hat) + self.eps) 


def main():
    from ..modules.transformer import TransformerBlock
    d_model = 512
    n_heads = 8
    n_kv_heads = 2
    
    block = TransformerBlock(d_model=d_model, n_heads=n_heads, n_kv_heads=n_kv_heads)
    
    param = next(block.parameters())
    weight_before = param.detach().clone()
    
    optimizer = AdamW(block.parameters())

    x = torch.randn(2, 10, d_model)

    optimizer.zero_grad()


    # 模拟一个因果掩码 (Casual Mask)
    output = block(x)
    loss = output.pow(2).mean()
    print("output shape:", output.shape)
    print("loss:", loss.item())


    loss.backward()
    print("gradient exists:", param.grad is not None)
    print("gradient norm:", param.grad.norm().item())
    
    optimizer.step()

    change = param.detach() - weight_before
    print("参数 shape:", param.shape)
    print("变化量 shape:", change.shape)
    print("最大绝对变化:", change.abs().max().item()) 

    for i, (p, s) in enumerate(zip(optimizer.params, optimizer.state)):
        print(
            i,
            "param:", tuple(p.shape),
            "m:", tuple(s["m"].shape),
            "v:", tuple(s["v"].shape),
        )


if __name__=="__main__":
    main()