/**
 * Tiny, safe numeric expression parser for quick-check answers.
 * Supports numbers (incl. 1e-3), + - * / ^, parentheses, unary minus,
 * constants pi/π/e, functions sqrt/√, sin, cos, tan, abs, and a trailing ° (degrees -> radians).
 * Returns null when the input is not a valid expression.
 */
export function parseNumber(input: string): number | null {
  const s = input.trim().replace(/,/g, ".").replace(/−/g, "-").replace(/×|·/g, "*");
  if (!s) return null;
  let i = 0;
  const peek = () => s[i];
  const skip = () => {
    while (i < s.length && /\s/.test(s[i])) i++;
  };
  const fns: Record<string, (x: number) => number> = {
    sqrt: Math.sqrt,
    "√": Math.sqrt,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    abs: Math.abs,
  };
  function primary(): number {
    skip();
    const c = peek();
    if (c === "(") {
      i++;
      const v = expr();
      skip();
      if (peek() !== ")") throw new Error("')' expected");
      i++;
      return v;
    }
    if (c === "-") {
      i++;
      return -power();
    }
    if (c === "+") {
      i++;
      return power();
    }
    if (c === "√") {
      i++;
      return Math.sqrt(power());
    }
    if (c === "π") {
      i++;
      return Math.PI;
    }
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
    if (num) {
      i += num[0].length;
      return parseFloat(num[0]);
    }
    const id = /^[a-z]+/i.exec(s.slice(i));
    if (id) {
      const name = id[0].toLowerCase();
      i += id[0].length;
      if (name === "pi") return Math.PI;
      if (name === "e") return Math.E;
      const f = fns[name];
      if (f) return f(primary());
      throw new Error(`unknown ${name}`);
    }
    throw new Error("number expected");
  }
  function postfix(): number {
    let v = primary();
    skip();
    if (peek() === "°") {
      i++;
      v = (v * Math.PI) / 180;
    }
    return v;
  }
  function power(): number {
    const b = postfix();
    skip();
    if (peek() === "^") {
      i++;
      return Math.pow(b, power());
    }
    return b;
  }
  function term(): number {
    let v = power();
    for (;;) {
      skip();
      const c = peek();
      if (c === "*") {
        i++;
        v *= power();
      } else if (c === "/") {
        i++;
        v /= power();
      } else return v;
    }
  }
  function expr(): number {
    let v = term();
    for (;;) {
      skip();
      const c = peek();
      if (c === "+") {
        i++;
        v += term();
      } else if (c === "-") {
        i++;
        v -= term();
      } else return v;
    }
  }
  try {
    const v = expr();
    skip();
    if (i !== s.length || !Number.isFinite(v)) return null;
    return v;
  } catch {
    return null;
  }
}
