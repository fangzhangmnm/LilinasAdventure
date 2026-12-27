# 没有后端，在浏览器里编译和运行源代码：前期勘探

> Claude Code · 2026-12-26（美东）。依据仓主当日「莉莉娜吃糖 前期勘探」。只有勘探，没有选型，没有动程序。对应 [糖](workorders/adult.md) 第 4、5 刀。
> as-of 2026-12-26。实测 = Win Max 的 WSL，无头 Chromium 149，文件从本机读，不含下载时间。没有测 WebKit 和 iPad。

## 体积（MB）

| 工具链 | 原始 | gzip -6 | brotli 9 | 跑过没有 |
| --- | --- | --- | --- | --- |
| Lua（wasmoon 1.16） | 0.27 | 0.11 | 0.10 | 跑了 |
| MicroPython 1.29 | 0.56 | 0.23 | 0.22 | 跑了 |
| QuickJS（quickjs-wasi 3.11） | 0.68 | 0.31 | 0.28 | 跑了 |
| TypeScript 5.9 编译器 | 9.1 | 1.6 | 1.3 | 没跑 |
| CPython（Pyodide 314.0.8，Python 3.14.2） | 13.4 | 6.4 | 5.9 | 跑了 |
| Java（teavm-javac，OpenJDK 的 javac 加 TeaVM） | 6.7 | 没量 | 没量 | 没跑 |
| Go（ccbrown/wasm-go-playground，只能 import runtime） | 44.7 | 9.5 | 7.4 | 没跑 |
| C / C++（@yowasp/clang，LLVM 22，含 libc、libc++） | 104 | 27.0 | 19.7 | 跑了 |
| Rust（SimpleCode 仓里的 rustc，Cranelift 后端，含标准库） | 159 | 43.9 | 31.7 | 跑了 |
| R 本体（webR 0.6.1，标准库另算） | 18.7 | 12.4 | 12.0 | 没跑 |
| Ruby 4.0 含标准库 | 32.8 | 10.3 | 8.0 | 没跑 |
| PHP 8.4 | 20.0 | 7.8 | 6.5 | 没跑 |

Pyodide 的包另下：numpy 2.9，pandas 4.1，sympy 4.1，matplotlib 6.9，scipy 13.9。

## 速度（毫秒）

fib(32) 递归；300 × 300、最多 300 次迭代的 Mandelbrot 双精度循环。各语言结果相同。

| | fib | 浮点循环 |
| --- | --- | --- |
| 原生 gcc -O2 | 2.4 | 9.9 |
| 页内 clang -O2 → wasm | 2.6 | 第一次 21.8，之后 10.4 |
| 页内 rustc → wasm | 7.4 | 第一次 23.2，之后 10.1 |
| 浏览器自己的 JS | 15.5 | 10 |
| Lua | 215 | 176 |
| Pyodide | 283 | 1067 |
| 原生 Python 3.12 | 178 | 467 |
| QuickJS | 305 | 615 |
| MicroPython | 2119 | 4431 |

- 第一次慢：V8 不给正在跑的 wasm 函数中途换成优化过的代码。对照过：循环内联进 main 时三次都是 22 ms；单独成函数时第二次起 10.4 ms。
- clang：装载 0.6–0.7 s；C 第一次编 0.58 s，之后 0.15 s；用了 iostream、map、sort 的 C++ 3.1 s，之后 2.4 s。
- rustc：装载 0.7 s；第一次编 0.61 s，之后 0.24 s。
- 渲染进程内存峰值：空页 74 MB，Lua 95，Pyodide 209，clang（含 C++）546，rustc 610。

## 支持到哪

- clang 包只带单线程的 wasip1 库：`fork` 没有声明；`pthread_create` 返回 58（Not supported）；C++ 异常和 `std::thread` 链接失败；C++20 协程能跑。
- Rust `thread::spawn` 返回 Unsupported。
- Pyodide：`threading` 报 can't start new thread，`os.fork` 报 Function not implemented，`subprocess` 报不支持进程；`asyncio` 正常；`run_sync` 靠 JSPI 能在同步代码里等。
- wasm 共享内存加 Worker：手写了一份带 atomics 的 C，1 / 2 / 4 / 8 个 Worker = 520 / 263 / 138 / 76 ms。要跨源隔离，不隔离时 `postMessage` 报错。
- Worker 里死循环，`terminate()` 能停，状态全丢。

## https、跨源隔离、CSP

| 环境 | wasm、Worker、JSPI | SW、Cache、OPFS、crypto.subtle、WebGPU | SharedArrayBuffer |
| --- | --- | --- | --- |
| http://localhost | 有 | 有 | 没有 |
| localhost 加 COOP / COEP | 有 | 有 | 有 |
| 局域网 IP 的 http，加了 COOP / COEP | 有 | 没有 | 没有 |
| localhost，由 service worker 补 COOP / COEP，重载一次 | 有 | 有 | 有 |

- GitHub Pages 上现在的莉莉娜没有这两个头。EdgeOne 的 `edgeone.json` 文档里有自定义响应头，没有拿这两个头试过。
- 莉莉娜现行的 `<meta>` CSP 在主页面拦 wasm 编译（要加 `'wasm-unsafe-eval'`）。同源的 Worker 文件不继承 `<meta>` 里的 CSP，wasm 和 eval 都放行。按同一条规则，`connect-src` 也管不到它，用户代码联网要另外拦（这一句是推的，没测）。
- 开了隔离，COOP 会切断弹窗登录和原页面的联系；跨站嵌入的资源要对方带 CORP 或 CORS。

## 浏览器版本（MDN 兼容数据，2026-12-26 取）

线程和 SharedArrayBuffer：Safari 15.2；JSPI：Chrome 137、Firefox 153、Safari 27；Memory64：Chrome 133、Firefox 134、Safari 27.3。

## 没查清的

iPad 上的单页内存上限；WebKit 上的编译和运行速度；Julia、Fortran、.NET；新版 Go；各包的许可证没有逐份核。CheerpJ（完整的 OpenJDK）社区许可下能不能自己托管，官方新旧页面说法不一。

## 补：小 C 编译器、科学计算、画图（同日第二轮）

**xcc**（tyfkda/xcc，MIT，一直在更新）：C 编译器、链接器、头文件、libc 打成一个 167 KB 的 zip，编译器本体原始 349 KB。

| | xcc | clang |
| --- | --- | --- |
| 下载 | 0.17 MB | 27 MB（gzip） |
| 编译同一份 C（第一次 / 之后） | 18 / 5.5 ms | 580 / 150 ms |
| fib(32) | 4.7 ms | 2.6 ms |
| 浮点循环（第一次 / 之后） | 22 / 10 ms | 21.8 / 10.4 ms |

只有 C，没有 C++。README 写明没做优化，`goto` 有限制。实测碰到没有 `CLOCK_MONOTONIC`。没有拿大程序试过。

**Python 科学计算**，连依赖的下载量（MB，不含 Pyodide 本体的 6.4）：numpy 3.0；matplotlib 13.3（含 numpy）；numpy + scipy 17.0；三样一起 27.3；pandas 7.9；sympy 4.6。

页内 numpy 和原生 numpy 2.5.4（OpenBLAS 限单线程）比，毫秒，取三次里最快的：

| | 页内 | 原生 |
| --- | --- | --- |
| 500 × 500 矩阵乘 | 81.5 | 3.7 |
| 500 阶解方程组 | 66.8 | 9.7 |
| 500 阶对称本征分解 | 120 | 19.9 |
| 500 阶 SVD | 254 | 45 |
| 一百万点 FFT | 24.6 | 43 |
| 一百万个 sin | 6.2 | 6.1 |
| 一百万个数 v*2+v | 1.4 | 0.7 |
| 一百万个数排序 | 83 | 38 |

scipy 的 `lu_factor` 做 500 阶是 12.6 ms，比 numpy 的 `solve` 快；原因没查。`solve_ivp` 解洛伦兹到 t=20 是 46 ms。

装进内存加第一次 import（文件在本机，不含下载）：numpy 0.7 s，scipy 2.6 s，matplotlib 1.8 s。matplotlib 画一张双联图存 PNG，第一次 290 ms，之后 142 ms，`$…$` 公式正常。

**JS 画图库**（gzip，MB，都没跑）：uPlot 0.02；Observable Plot 0.07 加 d3 0.09；Chart.js 0.08；ECharts 0.37；Plotly basic 0.41，全量 1.46。

## 补：xcc 接得住什么（第三轮，Node 24 里跑）

标准由仓主定：「xcc能接住wei和初学者对c的期待就行」。

**Wei 的 C 程序**（一千四百行上下，缩小版）。随机种子固定以后，xcc、页内那份 clang、原生 gcc 三边的数据文件和屏幕输出逐字节一致。原生 9.6 s，clang 11.2 s，xcc 30.4 s；xcc 编译 0.13 s。原样编不过，测试副本改了四处：

1. `main()` 没写返回类型，xcc 不认，改成 `int main()`。
2. 漏了 `#include <time.h>`，gcc 上碰巧能过。
3. 1.8 GB 的静态数组，clang 25 秒没编完，xcc 报内存不够；改成运行时 `malloc` 就行。实际能跑多大看设备内存，iPad 没测。
4. **`long` 在 wasm 上是 4 字节**，64 位 Linux 上是 8 字节。程序的随机数用 `unsigned long` 算，中间值要 45 位。不改也能编能跑，不报错，但随机数是另一串，结果和原生不同（xcc 和 clang 错得一样）。改成 `unsigned long long` 才和原生一致。

**初学者程序** 31 个小例子：`scanf`、`printf` 各种格式、`fgets`、`malloc`、链表、`qsort`、字符串、变长数组、结构体、`union`、位域、变参、文件读写、`math.h`、`assert` 都对。

- 不行的：往回跳的 `goto`；`clock()` 没有；8 MB 的全局数组 5 秒没编完。
- 栈默认只有 8 KB，递归一万层、局部大数组会崩；给 `--stack-size=8388608` 就好。
- 编译报错有行号和指示位置。`scanf` 漏写 `&` 不警告。

**出错和溢出的实测**：写空指针不崩，照样写进去再读出来；数组越界几格没有报错，后面那句 `printf` 的输出不见了；除以 0、栈用完会中止并抛错。都伤不到这块内存以外。
