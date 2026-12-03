include("fem.jl")

function heat_ke(λ)
    function kefunc(e)
        A = area(e)
        B = grad_n(e)'
        return λ * A * B' * B
    end
    return kefunc
end

function heat_re(w)
    function refunc(e)
        A = area(e)
        return w * A / 3 * ones(3)
    end
    return refunc
end
