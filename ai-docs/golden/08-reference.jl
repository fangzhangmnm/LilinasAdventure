# GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
# Float64 comparators. Print round-trippable values. No reference decisions here.
using LinearAlgebra, SpecialFunctions, QuadGK
println("versions\t", VERSION, " / SpecialFunctions ", pkgversion(SpecialFunctions), " / QuadGK ", pkgversion(QuadGK))
emit(k, v) = println(k, '\t', repr(Float64(v)))
x = 0.1
a = [3e200,4e200]
n = 2.0^27
emit("sum", x+0.2)
emit("q", fld(1.,x))
emit("mod", mod(1.,x))
emit("round", round(prevfloat(0.5),RoundNearestTiesUp))
emit("tie", round(-1.5,RoundNearestTiesUp))
emit("sind", sind(180.))
emit("sin", sin(Float64(pi)))
emit("hypot", hypot(a...))
emit("comb", binomial(200,199))
emit("erf", erf(1.))
emit("erfc", erfc(8.))
emit("gamma", gamma(0.5))
emit("beta", beta(90.,100.))
emit("j", besselj(2,3.))
emit("normal", erfc(8/sqrt(2.))/2)
emit("sigmoid", 1/(1+exp(40.)))
emit("soft", log1p(exp(-40.)))
emit("gelu", -3*erfc(3/sqrt(2.))/2)
emit("tanh", -1.5*(1+tanh(sqrt(2/pi)*(-3-0.044715*27))))
emit("norm", norm(a))
emit("tiny", norm([3e-200,4e-200]))
emit("det", det([n n-1; n+1 n]))
emit("area", first(quadgk(t->t^2,0.,1.)))
emit("pulse", first(quadgk(t->t<1e-5 ? 1e5 : 0.,0.,1.)))
