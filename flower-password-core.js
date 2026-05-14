(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.FlowerPasswordCore = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const uppercaseMap = "sunlovesnow1990090127xykab";
  const specialAlphabet = "!@#$%^&*()+-*/.,:;?=<>[]{}~";
  const alphaNumAlphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const regressionVectors = [
    {
      label: "标准样例 A",
      password: "flower123!",
      key: "github",
      special16: false,
      expected: {
        code16: "Kb0E3c7b16b2F3cb",
        code8: "o5TMSDXB",
        code6: "241055",
        code4: "2516"
      }
    },
    {
      label: "标准样例 B",
      password: "SunRise#2026",
      key: "mail",
      special16: false,
      expected: {
        code16: "Kf4ED295778a22Aa",
        code8: "9aGUy2O2",
        code6: "916616",
        code4: "6047"
      }
    },
    {
      label: "特殊样例 C",
      password: "Flower@2026",
      key: "bank",
      special16: true,
      expected: {
        code16: "F&30+4A,c1/51!C3",
        code8: "rWvnuAHA",
        code6: "569983",
        code4: "5894"
      }
    }
  ];

  const textEncoder = new TextEncoder();

  function toUtf8Bytes(text) {
    return textEncoder.encode(text);
  }

  function concatBytes(...chunks) {
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  }

  function leftRotate(value, shift) {
    return (value << shift) | (value >>> (32 - shift));
  }

  function add32(a, b) {
    return (a + b) >>> 0;
  }

  function md5Bytes(inputBytes) {
    const originalLength = inputBytes.length;
    const paddedLength = (((originalLength + 8) >>> 6) + 1) << 6;
    const buffer = new Uint8Array(paddedLength);
    buffer.set(inputBytes);
    buffer[originalLength] = 0x80;

    const view = new DataView(buffer.buffer);
    const bitLength = originalLength * 8;
    view.setUint32(paddedLength - 8, bitLength >>> 0, true);
    view.setUint32(paddedLength - 4, Math.floor(bitLength / 0x100000000), true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;

    const s = [
      7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
      5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
      4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
      6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
    ];

    const k = Array.from({ length: 64 }, (_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 0x100000000) >>> 0);

    for (let offset = 0; offset < buffer.length; offset += 64) {
      const m = new Uint32Array(16);
      for (let i = 0; i < 16; i += 1) {
        m[i] = view.getUint32(offset + i * 4, true);
      }

      let a = a0;
      let b = b0;
      let c = c0;
      let d = d0;

      for (let i = 0; i < 64; i += 1) {
        let f;
        let g;

        if (i < 16) {
          f = (b & c) | (~b & d);
          g = i;
        } else if (i < 32) {
          f = (d & b) | (~d & c);
          g = (5 * i + 1) % 16;
        } else if (i < 48) {
          f = b ^ c ^ d;
          g = (3 * i + 5) % 16;
        } else {
          f = c ^ (b | ~d);
          g = (7 * i) % 16;
        }

        const temp = d;
        d = c;
        c = b;
        const sum = add32(add32(add32(a, f >>> 0), k[i]), m[g]);
        b = add32(b, leftRotate(sum, s[i]));
        a = temp;
      }

      a0 = add32(a0, a);
      b0 = add32(b0, b);
      c0 = add32(c0, c);
      d0 = add32(d0, d);
    }

    const out = new Uint8Array(16);
    new DataView(out.buffer).setUint32(0, a0, true);
    new DataView(out.buffer).setUint32(4, b0, true);
    new DataView(out.buffer).setUint32(8, c0, true);
    new DataView(out.buffer).setUint32(12, d0, true);
    return out;
  }

  function md5Hex(text) {
    return bytesToHex(md5Bytes(toUtf8Bytes(text)));
  }

  function hmacMd5Hex(key, data) {
    let keyBytes = toUtf8Bytes(key);
    if (keyBytes.length > 64) {
      keyBytes = md5Bytes(keyBytes);
    }

    const innerPad = new Uint8Array(64).fill(0x36);
    const outerPad = new Uint8Array(64).fill(0x5c);

    for (let i = 0; i < keyBytes.length; i += 1) {
      innerPad[i] ^= keyBytes[i];
      outerPad[i] ^= keyBytes[i];
    }

    const inner = md5Bytes(concatBytes(innerPad, toUtf8Bytes(data)));
    return bytesToHex(md5Bytes(concatBytes(outerPad, inner)));
  }

  function buildSpecialCode(code32, length, symbolPositions) {
    const source = code32.slice(0, length).split("");

    for (const position of symbolPositions) {
      const hexValue = Number.parseInt(source[position], 16);
      source[position] = specialAlphabet[hexValue % specialAlphabet.length];
    }

    return source.join("");
  }

  function buildSpecial16(code32) {
    return buildSpecialCode(code32, 16, [1, 4, 7, 10, 13]);
  }

  function buildSpecial8(base8) {
    const source = base8.split("");
    const symbolPositions = [1, 3, 5, 7];

    for (const position of symbolPositions) {
      const alphaIndex = alphaNumAlphabet.indexOf(source[position]);
      const safeIndex = alphaIndex >= 0 ? alphaIndex : 0;
      source[position] = specialAlphabet[safeIndex % specialAlphabet.length];
    }

    return source.join("");
  }

  function deriveNumericCode(seed, length) {
    let digits = "";
    let counter = 0;

    while (digits.length < length) {
      const digest = md5Bytes(toUtf8Bytes(`${seed}:${length}:${counter}`));
      for (const byte of digest) {
        digits += String(byte % 10);
        if (digits.length >= length) {
          break;
        }
      }
      counter += 1;
    }

    return digits.slice(0, length);
  }

  function deriveAlphaNumCode(seed, length) {
    let output = "";
    let counter = 0;

    while (output.length < length) {
      const digest = md5Bytes(toUtf8Bytes(`${seed}:${length}:alpha:${counter}`));
      for (const byte of digest) {
        output += alphaNumAlphabet[byte % alphaNumAlphabet.length];
        if (output.length >= length) {
          break;
        }
      }
      counter += 1;
    }

    return output.slice(0, length);
  }

  function generatePassword(password, key, options = {}) {
    const special16 = Boolean(options.special16);
    const special8 = Boolean(options.special8);
    const md5one = hmacMd5Hex(password, key);
    const md5two = hmacMd5Hex(md5one, "snow");
    const md5three = hmacMd5Hex(md5one, "kise");

    const source = md5two.split("");
    const rule = md5three.split("");

    for (let i = 0; i < 32; i += 1) {
      if (Number.isNaN(Number(source[i])) && uppercaseMap.includes(rule[i])) {
        source[i] = source[i].toUpperCase();
      }
    }

    const code32 = source.join("");
    const first = code32.slice(0, 1);
    const standard16 = Number.isNaN(Number(first)) ? code32.slice(0, 16) : `K${code32.slice(1, 16)}`;
    const specialCode16 = buildSpecial16(code32);
    const standard8 = deriveAlphaNumCode(code32, 8);
    const specialCode8 = buildSpecial8(standard8);

    return {
      code16: special16 ? specialCode16 : standard16,
      code8: special8 ? specialCode8 : standard8,
      code6: deriveNumericCode(code32, 6),
      code4: deriveNumericCode(code32, 4),
      code32
    };
  }

  function getStrength(password) {
    if (!password) {
      return { label: "未输入", hint: "输入主密码后会根据长度、大小写、数字和符号综合判断。", percent: 0 };
    }

    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (password.length < 8) {
      return { label: "偏弱", hint: "建议至少 8 位，并混合大小写、数字或符号。", percent: 20 };
    }

    if (score <= 2) {
      return { label: "一般", hint: "再加入数字、符号或更长的短语，会更稳妥。", percent: 45 };
    }

    if (score === 3 || score === 4) {
      return { label: "较强", hint: "结构已经不错，适合继续保持当前组合方式。", percent: 70 };
    }

    return { label: "很强", hint: "长度和字符类型都比较均衡。", percent: 100 };
  }

  function buildRegressionExpectedVectors() {
    return regressionVectors.filter(vector => vector.expected);
  }

  function verifyRegressionVectors(vectors = regressionVectors) {
    const checkedVectors = vectors.filter(vector => vector.expected);
    const skipped = vectors.length - checkedVectors.length;

    if (!checkedVectors.length) {
      return {
        passed: true,
        checked: 0,
        skipped: vectors.length,
        mismatches: []
      };
    }

    const mismatches = [];
    for (const vector of checkedVectors) {
      const actual = generatePassword(vector.password, vector.key, { special16: vector.special16 });
      const expected = vector.expected;
      if (
        actual.code16 !== expected.code16 ||
        actual.code8 !== expected.code8 ||
        actual.code6 !== expected.code6 ||
        actual.code4 !== expected.code4
      ) {
        mismatches.push({
          label: vector.label,
          actual,
          expected
        });
      }
    }

    return {
      passed: mismatches.length === 0,
      checked: checkedVectors.length,
      skipped,
      mismatches
    };
  }

  return {
    uppercaseMap,
    specialAlphabet,
    regressionVectors,
    toUtf8Bytes,
    concatBytes,
    bytesToHex,
    md5Bytes,
    md5Hex,
    hmacMd5Hex,
    buildSpecial16,
    deriveNumericCode,
    deriveAlphaNumCode,
    generatePassword,
    getStrength,
    verifyRegressionVectors,
    buildRegressionExpectedVectors
  };
});