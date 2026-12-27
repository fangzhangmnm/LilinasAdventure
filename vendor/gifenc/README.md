# gifenc 1.0.3

> Claude Code · 2026-12-27

- 上游：github.com/mattdesl/gifenc，MIT，npm 包 `gifenc@1.0.3` 里 `src/` 的原样字节。许可证在 `LICENSE.md`。
- `index.d.ts` 是本仓写的，只写用到的三个函数。
- 源码里没有网络请求、`eval`、DOM。
- 只有 `src/gif.ts` 用它。`quantize` 和 `applyPalette` 读的是整块 `rgba.buffer`，传进去的每一帧要是单独的一块内存。
