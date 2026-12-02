/**
 * Thin wrapper around glpk.js (WebAssembly build of GLPK), the LP solver named in SRS 2.4.
 * glpk.js is an ES module, so it is loaded with a dynamic import from this CommonJS code.
 * The solver runs in-process; no external LP server is used.
 */
let glpkPromise = null;

function getGlpk() {
  if (!glpkPromise) {
    glpkPromise = import('glpk.js/node').then((mod) => mod.default());
  }
  return glpkPromise;
}

/**
 * Solve: minimise (or maximise) sum(cost_j * x_j) subject to linear constraints.
 *
 * @param {object}   model
 * @param {string[]} model.vars          variable names
 * @param {object}   model.cost          name -> objective coefficient (missing = 0)
 * @param {object}   model.upper         name -> upper bound (missing = unbounded). Lower bound is always 0.
 * @param {object[]} model.constraints   { name, coeffs: {var: coef}, lb?, ub? }
 * @returns {Promise<{status:'OPTIMAL'|'INFEASIBLE'|'UNBOUNDED', x:object|null, z:number|null, ms:number}>}
 */
async function solve({ vars, cost = {}, upper = {}, constraints }) {
  const glpk = await getGlpk();
  const started = process.hrtime.bigint();

  const lp = {
    name: 'ration',
    objective: {
      direction: glpk.GLP_MIN,
      name: 'obj',
      vars: vars.map((v) => ({ name: v, coef: cost[v] || 0 })),
    },
    subjectTo: constraints.map((c) => {
      const hasLb = c.lb !== undefined && c.lb !== null;
      const hasUb = c.ub !== undefined && c.ub !== null;
      let type;
      if (hasLb && hasUb) type = glpk.GLP_DB;
      else if (hasLb) type = glpk.GLP_LO;
      else type = glpk.GLP_UP;
      return {
        name: c.name,
        vars: Object.entries(c.coeffs)
          .filter(([, coef]) => coef !== 0)
          .map(([name, coef]) => ({ name, coef })),
        bnds: { type, lb: hasLb ? c.lb : 0, ub: hasUb ? c.ub : 0 },
      };
    }),
    bounds: vars.map((v) => {
      const ub = upper[v];
      return ub === undefined || ub === null
        ? { name: v, type: glpk.GLP_LO, lb: 0, ub: 0 }
        : { name: v, type: glpk.GLP_DB, lb: 0, ub };
    }),
  };

  const out = glpk.solve(lp, { msglev: glpk.GLP_MSG_OFF, presol: true });
  const ms = Number(process.hrtime.bigint() - started) / 1e6;
  const status = out.result.status;
  if (status === glpk.GLP_OPT) return { status: 'OPTIMAL', x: out.result.vars, z: out.result.z, ms };
  if (status === glpk.GLP_UNBND) return { status: 'UNBOUNDED', x: null, z: null, ms };
  return { status: 'INFEASIBLE', x: null, z: null, ms };
}

module.exports = { solve };
