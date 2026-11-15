"""A teaching implementation of AdamW.

This file is intentionally incomplete. We will implement the optimizer in small
steps, beginning with the moment estimates.
"""

from collections.abc import Iterable

import torch
from torch import Tensor
from torch.optim import Optimizer


class AdamW(Optimizer):
    """Minimal AdamW scaffold for FP32 parameters."""

    def __init__(
        self,
        params: Iterable[Tensor],
        lr: float = 1e-3,
        betas: tuple[float, float] = (0.9, 0.999),
        eps: float = 1e-8,
        weight_decay: float = 1e-2,
    ) -> None:
        if lr < 0:
            raise ValueError(f"lr must be non-negative, got {lr}")
        if eps < 0:
            raise ValueError(f"eps must be non-negative, got {eps}")
        if len(betas) != 2 or not all(0 <= beta < 1 for beta in betas):
            raise ValueError(f"betas must contain two values in [0, 1), got {betas}")
        if weight_decay < 0:
            raise ValueError(
                f"weight_decay must be non-negative, got {weight_decay}"
            )

        defaults = {
            "lr": lr,
            "betas": betas,
            "eps": eps,
            "weight_decay": weight_decay,
        }
        super().__init__(params, defaults)

    @torch.no_grad()
    def step(self, closure=None):
        """Perform one optimizer step.

        Stage 1: update and inspect Adam's first and second moment states.
        Parameter updates, bias correction, and decoupled weight decay are the
        next learning steps.
        """
        loss = None
        if closure is not None:
            with torch.enable_grad():
                loss = closure()

        for group in self.param_groups:
            beta1, beta2 = group["betas"]

            for param in group["params"]:
                if param.grad is None:
                    continue
                if param.grad.is_sparse:
                    raise RuntimeError("This teaching AdamW does not support sparse gradients.")
                if param.dtype != torch.float32:
                    raise TypeError(
                        "The first version expects FP32 parameters. "
                        "We will add mixed-precision handling later."
                    )

                grad = param.grad.detach().to(dtype=torch.float32)

                # Create state the first time this parameter receives a gradient.
                state = self.state[param]
                if len(state) == 0:
                    state["step"] = 0
                    state["exp_avg"] = torch.zeros_like(param)
                    state["exp_avg_sq"] = torch.zeros_like(param)

                state["step"] += 1
                exp_avg = state["exp_avg"]
                exp_avg_sq = state["exp_avg_sq"]

                # TODO 1: update the first and second exponential moving averages.
                # Use beta1/beta2 and grad. Keep the operations in-place so the
                # state tensors are updated rather than replaced.
                raise NotImplementedError("Fill in TODO 1: update exp_avg and exp_avg_sq.")

                # TODO 2 (next): bias-correct exp_avg and exp_avg_sq using state["step"].
                # TODO 3 (next): apply decoupled weight decay and update param.

        return loss
