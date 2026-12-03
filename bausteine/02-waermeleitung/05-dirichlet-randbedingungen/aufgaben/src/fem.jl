using SparseArrays
using LinearAlgebra

function assemble_kr(m)
    N = nnodes(m)
    K = zeros(N, N)
    r = zeros(N)

    for e = entities(m)
        I = nodeindices(e)
        if hasdata(e, :kefunc)
            kef = data(e, :kefunc)
            K[I, I] += kef(e)
        end
        if hasdata(e, :refunc)
            ref = data(e, :refunc)
            r[I] += ref(e)
        end
    end

    return K, r
end

function apply_dirichlet_bcs!(K, r, dofs, v=0)
    println(dofs)
    K[dofs, :] .= 0
    r[dofs] .= v
    K[diagind(K)[dofs]] .= 1

    return nothing
end

function grad_n(e)
    A = area(e)
    x = coordinates(e)
    u = x[:, 2] - x[:, 1]
    v = x[:, 3] - x[:, 2]
    w = x[:, 1] - x[:, 3]

    return 1 / (2A) * [
        -v[2] v[1]
        -w[2] w[1]
        -u[2] u[1]
    ]
end
