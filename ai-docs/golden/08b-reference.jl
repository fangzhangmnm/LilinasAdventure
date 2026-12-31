# GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
using LinearAlgebra
println(VERSION)
for line in eachline()
    name, args... = split(line)
    x = parse.(Float64,args)
    if name == "matrix"
        y = exp([x[1] x[2]; x[3] x[4]])
        println(join(repr.([y[1,1],y[1,2],y[2,1],y[2,2]]), " "))
    elseif name == "eigenvalues" # Claude Code · 2026-12-31
        n = isqrt(length(x))
        y = complex(eigvals(permutedims(reshape(x,n,n))))
        println(join(repr.([real(y);imag(y)]), " "))
    elseif name == "singular"
        n = isqrt(length(x))
        println(join(repr.(svdvals(permutedims(reshape(x,n,n)))), " "))
    elseif name == "inverse" # Claude Code · 2026-12-31
        n = isqrt(length(x))
        y = try inv(permutedims(reshape(x,n,n))) catch; fill(NaN,n,n) end
        println(join(repr.(vec(permutedims(y))), " "))
    else
        f = name == "pow" ? (^) : name == "atan2" ? atan : getfield(Base,Symbol(name))
        println(repr(f(x...)))
    end
end
