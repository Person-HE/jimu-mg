#!/usr/bin/env node
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod2) => function __require2() {
  return mod2 || (0, cb[__getOwnPropNames(cb)[0]])((mod2 = { exports: {} }).exports, mod2), mod2.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod2, isNodeMode, target) => (target = mod2 != null ? __create(__getProtoOf(mod2)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod2 || !mod2.__esModule ? __defProp(target, "default", { value: mod2, enumerable: true }) : target,
  mod2
));

// node_modules/roughjs/bundled/rough.cjs.js
var require_rough_cjs = __commonJS({
  "node_modules/roughjs/bundled/rough.cjs.js"(exports, module) {
    "use strict";
    var t = function(e2, n2) {
      return t = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(t2, e3) {
        t2.__proto__ = e3;
      } || function(t2, e3) {
        for (var n3 in e3) Object.prototype.hasOwnProperty.call(e3, n3) && (t2[n3] = e3[n3]);
      }, t(e2, n2);
    };
    function e(e2, n2) {
      if ("function" != typeof n2 && null !== n2) throw new TypeError("Class extends value " + String(n2) + " is not a constructor or null");
      function r2() {
        this.constructor = e2;
      }
      t(e2, n2), e2.prototype = null === n2 ? Object.create(n2) : (r2.prototype = n2.prototype, new r2());
    }
    var n = function() {
      return n = Object.assign || function(t2) {
        for (var e2, n2 = 1, r2 = arguments.length; n2 < r2; n2++) for (var a2 in e2 = arguments[n2]) Object.prototype.hasOwnProperty.call(e2, a2) && (t2[a2] = e2[a2]);
        return t2;
      }, n.apply(this, arguments);
    };
    function r(t2, e2, n2) {
      if (n2 || 2 === arguments.length) for (var r2, a2 = 0, s2 = e2.length; a2 < s2; a2++) !r2 && a2 in e2 || (r2 || (r2 = Array.prototype.slice.call(e2, 0, a2)), r2[a2] = e2[a2]);
      return t2.concat(r2 || Array.prototype.slice.call(e2));
    }
    function a(t2, e2, n2) {
      if (t2 && t2.length) {
        const [r2, a2] = e2, s2 = Math.PI / 180 * n2, o2 = Math.cos(s2), i2 = Math.sin(s2);
        for (const e3 of t2) {
          const [t3, n3] = e3;
          e3[0] = (t3 - r2) * o2 - (n3 - a2) * i2 + r2, e3[1] = (t3 - r2) * i2 + (n3 - a2) * o2 + a2;
        }
      }
    }
    function s(t2, e2) {
      return t2[0] === e2[0] && t2[1] === e2[1];
    }
    function o(t2, e2, n2, r2 = 1) {
      const o2 = n2, i2 = Math.max(e2, 0.1), h2 = t2[0] && t2[0][0] && "number" == typeof t2[0][0] ? [t2] : t2, u2 = [0, 0];
      if (o2) for (const t3 of h2) a(t3, u2, o2);
      const p2 = function(t3, e3, n3) {
        const r3 = [];
        for (const e4 of t3) {
          const t4 = [...e4];
          s(t4[0], t4[t4.length - 1]) || t4.push([t4[0][0], t4[0][1]]), t4.length > 2 && r3.push(t4);
        }
        const a2 = [];
        e3 = Math.max(e3, 0.1);
        const o3 = [];
        for (const t4 of r3) for (let e4 = 0; e4 < t4.length - 1; e4++) {
          const n4 = t4[e4], r4 = t4[e4 + 1];
          if (n4[1] !== r4[1]) {
            const t5 = Math.min(n4[1], r4[1]);
            o3.push({ ymin: t5, ymax: Math.max(n4[1], r4[1]), x: t5 === n4[1] ? n4[0] : r4[0], islope: (r4[0] - n4[0]) / (r4[1] - n4[1]) });
          }
        }
        if (o3.sort((t4, e4) => t4.ymin < e4.ymin ? -1 : t4.ymin > e4.ymin ? 1 : t4.x < e4.x ? -1 : t4.x > e4.x ? 1 : t4.ymax === e4.ymax ? 0 : (t4.ymax - e4.ymax) / Math.abs(t4.ymax - e4.ymax)), !o3.length) return a2;
        let i3 = [], h3 = o3[0].ymin, u3 = 0;
        for (; i3.length || o3.length; ) {
          if (o3.length) {
            let t4 = -1;
            for (let e4 = 0; e4 < o3.length && !(o3[e4].ymin > h3); e4++) t4 = e4;
            o3.splice(0, t4 + 1).forEach((t5) => {
              i3.push({ s: h3, edge: t5 });
            });
          }
          if (i3 = i3.filter((t4) => !(t4.edge.ymax <= h3)), i3.sort((t4, e4) => t4.edge.x === e4.edge.x ? 0 : (t4.edge.x - e4.edge.x) / Math.abs(t4.edge.x - e4.edge.x)), (1 !== n3 || u3 % e3 == 0) && i3.length > 1) for (let t4 = 0; t4 < i3.length; t4 += 2) {
            const e4 = t4 + 1;
            if (e4 >= i3.length) break;
            const n4 = i3[t4].edge, r4 = i3[e4].edge;
            a2.push([[Math.round(n4.x), h3], [Math.round(r4.x), h3]]);
          }
          h3 += n3, i3.forEach((t4) => {
            t4.edge.x = t4.edge.x + n3 * t4.edge.islope;
          }), u3++;
        }
        return a2;
      }(h2, i2, r2);
      if (o2) {
        for (const t3 of h2) a(t3, u2, -o2);
        !function(t3, e3, n3) {
          const r3 = [];
          t3.forEach((t4) => r3.push(...t4)), a(r3, e3, n3);
        }(p2, u2, -o2);
      }
      return p2;
    }
    function i(t2, e2) {
      var n2, r2 = e2.hachureAngle + 90, a2 = e2.hachureGap;
      a2 < 0 && (a2 = 4 * e2.strokeWidth), a2 = Math.round(Math.max(a2, 0.1));
      var s2 = 1;
      return e2.roughness >= 1 && ((null === (n2 = e2.randomizer) || void 0 === n2 ? void 0 : n2.next()) || Math.random()) > 0.7 && (s2 = a2), o(t2, a2, r2, s2 || 1);
    }
    var h = function() {
      function t2(t3) {
        this.helper = t3;
      }
      return t2.prototype.fillPolygons = function(t3, e2) {
        return this._fillPolygons(t3, e2);
      }, t2.prototype._fillPolygons = function(t3, e2) {
        var n2 = i(t3, e2);
        return { type: "fillSketch", ops: this.renderLines(n2, e2) };
      }, t2.prototype.renderLines = function(t3, e2) {
        for (var n2 = [], r2 = 0, a2 = t3; r2 < a2.length; r2++) {
          var s2 = a2[r2];
          n2.push.apply(n2, this.helper.doubleLineOps(s2[0][0], s2[0][1], s2[1][0], s2[1][1], e2));
        }
        return n2;
      }, t2;
    }();
    function u(t2) {
      var e2 = t2[0], n2 = t2[1];
      return Math.sqrt(Math.pow(e2[0] - n2[0], 2) + Math.pow(e2[1] - n2[1], 2));
    }
    var p = function(t2) {
      function n2() {
        return null !== t2 && t2.apply(this, arguments) || this;
      }
      return e(n2, t2), n2.prototype.fillPolygons = function(t3, e2) {
        var n3 = e2.hachureGap;
        n3 < 0 && (n3 = 4 * e2.strokeWidth), n3 = Math.max(n3, 0.1);
        for (var a2 = i(t3, Object.assign({}, e2, { hachureGap: n3 })), s2 = Math.PI / 180 * e2.hachureAngle, o2 = [], h2 = 0.5 * n3 * Math.cos(s2), p2 = 0.5 * n3 * Math.sin(s2), l2 = 0, c2 = a2; l2 < c2.length; l2++) {
          var f2 = c2[l2], d2 = f2[0], g2 = f2[1];
          u([d2, g2]) && o2.push([[d2[0] - h2, d2[1] + p2], r([], g2, true)], [[d2[0] + h2, d2[1] - p2], r([], g2, true)]);
        }
        return { type: "fillSketch", ops: this.renderLines(o2, e2) };
      }, n2;
    }(h);
    var l = function(t2) {
      function n2() {
        return null !== t2 && t2.apply(this, arguments) || this;
      }
      return e(n2, t2), n2.prototype.fillPolygons = function(t3, e2) {
        var n3 = this._fillPolygons(t3, e2), r2 = Object.assign({}, e2, { hachureAngle: e2.hachureAngle + 90 }), a2 = this._fillPolygons(t3, r2);
        return n3.ops = n3.ops.concat(a2.ops), n3;
      }, n2;
    }(h);
    var c = function() {
      function t2(t3) {
        this.helper = t3;
      }
      return t2.prototype.fillPolygons = function(t3, e2) {
        var n2 = i(t3, e2 = Object.assign({}, e2, { hachureAngle: 0 }));
        return this.dotsOnLines(n2, e2);
      }, t2.prototype.dotsOnLines = function(t3, e2) {
        var n2 = [], r2 = e2.hachureGap;
        r2 < 0 && (r2 = 4 * e2.strokeWidth), r2 = Math.max(r2, 0.1);
        var a2 = e2.fillWeight;
        a2 < 0 && (a2 = e2.strokeWidth / 2);
        for (var s2 = r2 / 4, o2 = 0, i2 = t3; o2 < i2.length; o2++) for (var h2 = i2[o2], p2 = u(h2), l2 = p2 / r2, c2 = Math.ceil(l2) - 1, f2 = p2 - c2 * r2, d2 = (h2[0][0] + h2[1][0]) / 2 - r2 / 4, g2 = Math.min(h2[0][1], h2[1][1]), y2 = 0; y2 < c2; y2++) {
          var v2 = g2 + f2 + y2 * r2, M2 = d2 - s2 + 2 * Math.random() * s2, k2 = v2 - s2 + 2 * Math.random() * s2, b2 = this.helper.ellipse(M2, k2, a2, a2, e2);
          n2.push.apply(n2, b2.ops);
        }
        return { type: "fillSketch", ops: n2 };
      }, t2;
    }();
    var f = function() {
      function t2(t3) {
        this.helper = t3;
      }
      return t2.prototype.fillPolygons = function(t3, e2) {
        var n2 = i(t3, e2);
        return { type: "fillSketch", ops: this.dashedLine(n2, e2) };
      }, t2.prototype.dashedLine = function(t3, e2) {
        var n2 = this, r2 = e2.dashOffset < 0 ? e2.hachureGap < 0 ? 4 * e2.strokeWidth : e2.hachureGap : e2.dashOffset, a2 = e2.dashGap < 0 ? e2.hachureGap < 0 ? 4 * e2.strokeWidth : e2.hachureGap : e2.dashGap, s2 = [];
        return t3.forEach(function(t4) {
          var o2 = u(t4), i2 = Math.floor(o2 / (r2 + a2)), h2 = (o2 + a2 - i2 * (r2 + a2)) / 2, p2 = t4[0], l2 = t4[1];
          p2[0] > l2[0] && (p2 = t4[1], l2 = t4[0]);
          for (var c2 = Math.atan((l2[1] - p2[1]) / (l2[0] - p2[0])), f2 = 0; f2 < i2; f2++) {
            var d2 = f2 * (r2 + a2), g2 = d2 + r2, y2 = [p2[0] + d2 * Math.cos(c2) + h2 * Math.cos(c2), p2[1] + d2 * Math.sin(c2) + h2 * Math.sin(c2)], v2 = [p2[0] + g2 * Math.cos(c2) + h2 * Math.cos(c2), p2[1] + g2 * Math.sin(c2) + h2 * Math.sin(c2)];
            s2.push.apply(s2, n2.helper.doubleLineOps(y2[0], y2[1], v2[0], v2[1], e2));
          }
        }), s2;
      }, t2;
    }();
    var d = function() {
      function t2(t3) {
        this.helper = t3;
      }
      return t2.prototype.fillPolygons = function(t3, e2) {
        var n2 = e2.hachureGap < 0 ? 4 * e2.strokeWidth : e2.hachureGap, r2 = e2.zigzagOffset < 0 ? n2 : e2.zigzagOffset, a2 = i(t3, e2 = Object.assign({}, e2, { hachureGap: n2 + r2 }));
        return { type: "fillSketch", ops: this.zigzagLines(a2, r2, e2) };
      }, t2.prototype.zigzagLines = function(t3, e2, n2) {
        var a2 = this, s2 = [];
        return t3.forEach(function(t4) {
          var o2 = u(t4), i2 = Math.round(o2 / (2 * e2)), h2 = t4[0], p2 = t4[1];
          h2[0] > p2[0] && (h2 = t4[1], p2 = t4[0]);
          for (var l2 = Math.atan((p2[1] - h2[1]) / (p2[0] - h2[0])), c2 = 0; c2 < i2; c2++) {
            var f2 = 2 * c2 * e2, d2 = 2 * (c2 + 1) * e2, g2 = Math.sqrt(2 * Math.pow(e2, 2)), y2 = [h2[0] + f2 * Math.cos(l2), h2[1] + f2 * Math.sin(l2)], v2 = [h2[0] + d2 * Math.cos(l2), h2[1] + d2 * Math.sin(l2)], M2 = [y2[0] + g2 * Math.cos(l2 + Math.PI / 4), y2[1] + g2 * Math.sin(l2 + Math.PI / 4)];
            s2.push.apply(s2, r(r([], a2.helper.doubleLineOps(y2[0], y2[1], M2[0], M2[1], n2), false), a2.helper.doubleLineOps(M2[0], M2[1], v2[0], v2[1], n2), false));
          }
        }), s2;
      }, t2;
    }();
    var g = {};
    var y = function() {
      function t2(t3) {
        this.seed = t3;
      }
      return t2.prototype.next = function() {
        return this.seed ? (Math.pow(2, 31) - 1 & (this.seed = Math.imul(48271, this.seed))) / Math.pow(2, 31) : Math.random();
      }, t2;
    }();
    var v = 0;
    var M = 1;
    var k = 2;
    var b = { A: 7, a: 7, C: 6, c: 6, H: 1, h: 1, L: 2, l: 2, M: 2, m: 2, Q: 4, q: 4, S: 4, s: 4, T: 2, t: 2, V: 1, v: 1, Z: 0, z: 0 };
    function m(t2, e2) {
      return t2.type === e2;
    }
    function w(t2) {
      const e2 = [], n2 = function(t3) {
        const e3 = new Array();
        for (; "" !== t3; ) if (t3.match(/^([ \t\r\n,]+)/)) t3 = t3.substr(RegExp.$1.length);
        else if (t3.match(/^([aAcChHlLmMqQsStTvVzZ])/)) e3[e3.length] = { type: v, text: RegExp.$1 }, t3 = t3.substr(RegExp.$1.length);
        else {
          if (!t3.match(/^(([-+]?[0-9]+(\.[0-9]*)?|[-+]?\.[0-9]+)([eE][-+]?[0-9]+)?)/)) return [];
          e3[e3.length] = { type: M, text: `${parseFloat(RegExp.$1)}` }, t3 = t3.substr(RegExp.$1.length);
        }
        return e3[e3.length] = { type: k, text: "" }, e3;
      }(t2);
      let r2 = "BOD", a2 = 0, s2 = n2[a2];
      for (; !m(s2, k); ) {
        let o2 = 0;
        const i2 = [];
        if ("BOD" === r2) {
          if ("M" !== s2.text && "m" !== s2.text) return w("M0,0" + t2);
          a2++, o2 = b[s2.text], r2 = s2.text;
        } else m(s2, M) ? o2 = b[r2] : (a2++, o2 = b[s2.text], r2 = s2.text);
        if (!(a2 + o2 < n2.length)) throw new Error("Path data ended short");
        for (let t3 = a2; t3 < a2 + o2; t3++) {
          const e3 = n2[t3];
          if (!m(e3, M)) throw new Error("Param not a number: " + r2 + "," + e3.text);
          i2[i2.length] = +e3.text;
        }
        if ("number" != typeof b[r2]) throw new Error("Bad segment: " + r2);
        {
          const t3 = { key: r2, data: i2 };
          e2.push(t3), a2 += o2, s2 = n2[a2], "M" === r2 && (r2 = "L"), "m" === r2 && (r2 = "l");
        }
      }
      return e2;
    }
    function P(t2) {
      let e2 = 0, n2 = 0, r2 = 0, a2 = 0;
      const s2 = [];
      for (const { key: o2, data: i2 } of t2) switch (o2) {
        case "M":
          s2.push({ key: "M", data: [...i2] }), [e2, n2] = i2, [r2, a2] = i2;
          break;
        case "m":
          e2 += i2[0], n2 += i2[1], s2.push({ key: "M", data: [e2, n2] }), r2 = e2, a2 = n2;
          break;
        case "L":
          s2.push({ key: "L", data: [...i2] }), [e2, n2] = i2;
          break;
        case "l":
          e2 += i2[0], n2 += i2[1], s2.push({ key: "L", data: [e2, n2] });
          break;
        case "C":
          s2.push({ key: "C", data: [...i2] }), e2 = i2[4], n2 = i2[5];
          break;
        case "c": {
          const t3 = i2.map((t4, r3) => r3 % 2 ? t4 + n2 : t4 + e2);
          s2.push({ key: "C", data: t3 }), e2 = t3[4], n2 = t3[5];
          break;
        }
        case "Q":
          s2.push({ key: "Q", data: [...i2] }), e2 = i2[2], n2 = i2[3];
          break;
        case "q": {
          const t3 = i2.map((t4, r3) => r3 % 2 ? t4 + n2 : t4 + e2);
          s2.push({ key: "Q", data: t3 }), e2 = t3[2], n2 = t3[3];
          break;
        }
        case "A":
          s2.push({ key: "A", data: [...i2] }), e2 = i2[5], n2 = i2[6];
          break;
        case "a":
          e2 += i2[5], n2 += i2[6], s2.push({ key: "A", data: [i2[0], i2[1], i2[2], i2[3], i2[4], e2, n2] });
          break;
        case "H":
          s2.push({ key: "H", data: [...i2] }), e2 = i2[0];
          break;
        case "h":
          e2 += i2[0], s2.push({ key: "H", data: [e2] });
          break;
        case "V":
          s2.push({ key: "V", data: [...i2] }), n2 = i2[0];
          break;
        case "v":
          n2 += i2[0], s2.push({ key: "V", data: [n2] });
          break;
        case "S":
          s2.push({ key: "S", data: [...i2] }), e2 = i2[2], n2 = i2[3];
          break;
        case "s": {
          const t3 = i2.map((t4, r3) => r3 % 2 ? t4 + n2 : t4 + e2);
          s2.push({ key: "S", data: t3 }), e2 = t3[2], n2 = t3[3];
          break;
        }
        case "T":
          s2.push({ key: "T", data: [...i2] }), e2 = i2[0], n2 = i2[1];
          break;
        case "t":
          e2 += i2[0], n2 += i2[1], s2.push({ key: "T", data: [e2, n2] });
          break;
        case "Z":
        case "z":
          s2.push({ key: "Z", data: [] }), e2 = r2, n2 = a2;
      }
      return s2;
    }
    function x(t2) {
      const e2 = [];
      let n2 = "", r2 = 0, a2 = 0, s2 = 0, o2 = 0, i2 = 0, h2 = 0;
      for (const { key: u2, data: p2 } of t2) {
        switch (u2) {
          case "M":
            e2.push({ key: "M", data: [...p2] }), [r2, a2] = p2, [s2, o2] = p2;
            break;
          case "C":
            e2.push({ key: "C", data: [...p2] }), r2 = p2[4], a2 = p2[5], i2 = p2[2], h2 = p2[3];
            break;
          case "L":
            e2.push({ key: "L", data: [...p2] }), [r2, a2] = p2;
            break;
          case "H":
            r2 = p2[0], e2.push({ key: "L", data: [r2, a2] });
            break;
          case "V":
            a2 = p2[0], e2.push({ key: "L", data: [r2, a2] });
            break;
          case "S": {
            let t3 = 0, s3 = 0;
            "C" === n2 || "S" === n2 ? (t3 = r2 + (r2 - i2), s3 = a2 + (a2 - h2)) : (t3 = r2, s3 = a2), e2.push({ key: "C", data: [t3, s3, ...p2] }), i2 = p2[0], h2 = p2[1], r2 = p2[2], a2 = p2[3];
            break;
          }
          case "T": {
            const [t3, s3] = p2;
            let o3 = 0, u3 = 0;
            "Q" === n2 || "T" === n2 ? (o3 = r2 + (r2 - i2), u3 = a2 + (a2 - h2)) : (o3 = r2, u3 = a2);
            const l2 = r2 + 2 * (o3 - r2) / 3, c2 = a2 + 2 * (u3 - a2) / 3, f2 = t3 + 2 * (o3 - t3) / 3, d2 = s3 + 2 * (u3 - s3) / 3;
            e2.push({ key: "C", data: [l2, c2, f2, d2, t3, s3] }), i2 = o3, h2 = u3, r2 = t3, a2 = s3;
            break;
          }
          case "Q": {
            const [t3, n3, s3, o3] = p2, u3 = r2 + 2 * (t3 - r2) / 3, l2 = a2 + 2 * (n3 - a2) / 3, c2 = s3 + 2 * (t3 - s3) / 3, f2 = o3 + 2 * (n3 - o3) / 3;
            e2.push({ key: "C", data: [u3, l2, c2, f2, s3, o3] }), i2 = t3, h2 = n3, r2 = s3, a2 = o3;
            break;
          }
          case "A": {
            const t3 = Math.abs(p2[0]), n3 = Math.abs(p2[1]), s3 = p2[2], o3 = p2[3], i3 = p2[4], h3 = p2[5], u3 = p2[6];
            if (0 === t3 || 0 === n3) e2.push({ key: "C", data: [r2, a2, h3, u3, h3, u3] }), r2 = h3, a2 = u3;
            else if (r2 !== h3 || a2 !== u3) {
              O(r2, a2, h3, u3, t3, n3, s3, o3, i3).forEach(function(t4) {
                e2.push({ key: "C", data: t4 });
              }), r2 = h3, a2 = u3;
            }
            break;
          }
          case "Z":
            e2.push({ key: "Z", data: [] }), r2 = s2, a2 = o2;
        }
        n2 = u2;
      }
      return e2;
    }
    function S(t2, e2, n2) {
      return [t2 * Math.cos(n2) - e2 * Math.sin(n2), t2 * Math.sin(n2) + e2 * Math.cos(n2)];
    }
    function O(t2, e2, n2, r2, a2, s2, o2, i2, h2, u2) {
      const p2 = (l2 = o2, Math.PI * l2 / 180);
      var l2;
      let c2 = [], f2 = 0, d2 = 0, g2 = 0, y2 = 0;
      if (u2) [f2, d2, g2, y2] = u2;
      else {
        [t2, e2] = S(t2, e2, -p2), [n2, r2] = S(n2, r2, -p2);
        const o3 = (t2 - n2) / 2, u3 = (e2 - r2) / 2;
        let l3 = o3 * o3 / (a2 * a2) + u3 * u3 / (s2 * s2);
        l3 > 1 && (l3 = Math.sqrt(l3), a2 *= l3, s2 *= l3);
        const c3 = a2 * a2, v3 = s2 * s2, M3 = c3 * v3 - c3 * u3 * u3 - v3 * o3 * o3, k3 = c3 * u3 * u3 + v3 * o3 * o3, b3 = (i2 === h2 ? -1 : 1) * Math.sqrt(Math.abs(M3 / k3));
        g2 = b3 * a2 * u3 / s2 + (t2 + n2) / 2, y2 = b3 * -s2 * o3 / a2 + (e2 + r2) / 2, f2 = Math.asin(parseFloat(((e2 - y2) / s2).toFixed(9))), d2 = Math.asin(parseFloat(((r2 - y2) / s2).toFixed(9))), t2 < g2 && (f2 = Math.PI - f2), n2 < g2 && (d2 = Math.PI - d2), f2 < 0 && (f2 = 2 * Math.PI + f2), d2 < 0 && (d2 = 2 * Math.PI + d2), h2 && f2 > d2 && (f2 -= 2 * Math.PI), !h2 && d2 > f2 && (d2 -= 2 * Math.PI);
      }
      let v2 = d2 - f2;
      if (Math.abs(v2) > 120 * Math.PI / 180) {
        const t3 = d2, e3 = n2, i3 = r2;
        d2 = h2 && d2 > f2 ? f2 + 120 * Math.PI / 180 * 1 : f2 + 120 * Math.PI / 180 * -1, c2 = O(n2 = g2 + a2 * Math.cos(d2), r2 = y2 + s2 * Math.sin(d2), e3, i3, a2, s2, o2, 0, h2, [d2, t3, g2, y2]);
      }
      v2 = d2 - f2;
      const M2 = Math.cos(f2), k2 = Math.sin(f2), b2 = Math.cos(d2), m2 = Math.sin(d2), w2 = Math.tan(v2 / 4), P2 = 4 / 3 * a2 * w2, x2 = 4 / 3 * s2 * w2, L2 = [t2, e2], T2 = [t2 + P2 * k2, e2 - x2 * M2], _2 = [n2 + P2 * m2, r2 - x2 * b2], D2 = [n2, r2];
      if (T2[0] = 2 * L2[0] - T2[0], T2[1] = 2 * L2[1] - T2[1], u2) return [T2, _2, D2].concat(c2);
      {
        c2 = [T2, _2, D2].concat(c2);
        const t3 = [];
        for (let e3 = 0; e3 < c2.length; e3 += 3) {
          const n3 = S(c2[e3][0], c2[e3][1], p2), r3 = S(c2[e3 + 1][0], c2[e3 + 1][1], p2), a3 = S(c2[e3 + 2][0], c2[e3 + 2][1], p2);
          t3.push([n3[0], n3[1], r3[0], r3[1], a3[0], a3[1]]);
        }
        return t3;
      }
    }
    var L = { randOffset: function(t2, e2) {
      return F(t2, e2);
    }, randOffsetWithRange: function(t2, e2, n2) {
      return q(t2, e2, n2);
    }, ellipse: function(t2, e2, n2, r2, a2) {
      var s2 = I(n2, r2, a2);
      return C(t2, e2, a2, s2).opset;
    }, doubleLineOps: function(t2, e2, n2, r2, a2) {
      return V(t2, e2, n2, r2, a2, true);
    } };
    function T(t2, e2, n2, r2, a2) {
      return { type: "path", ops: V(t2, e2, n2, r2, a2) };
    }
    function _(t2, e2, n2) {
      var r2 = (t2 || []).length;
      if (r2 > 2) {
        for (var a2 = [], s2 = 0; s2 < r2 - 1; s2++) a2.push.apply(a2, V(t2[s2][0], t2[s2][1], t2[s2 + 1][0], t2[s2 + 1][1], n2));
        return e2 && a2.push.apply(a2, V(t2[r2 - 1][0], t2[r2 - 1][1], t2[0][0], t2[0][1], n2)), { type: "path", ops: a2 };
      }
      return 2 === r2 ? T(t2[0][0], t2[0][1], t2[1][0], t2[1][1], n2) : { type: "path", ops: [] };
    }
    function D(t2, e2, n2, r2, a2) {
      return function(t3, e3) {
        return _(t3, true, e3);
      }([[t2, e2], [t2 + n2, e2], [t2 + n2, e2 + r2], [t2, e2 + r2]], a2);
    }
    function A(t2, e2) {
      if (t2.length) {
        for (var n2 = "number" == typeof t2[0][0] ? [t2] : t2, r2 = Q(n2[0], 1 * (1 + 0.2 * e2.roughness), e2), a2 = e2.disableMultiStroke ? [] : Q(n2[0], 1.5 * (1 + 0.22 * e2.roughness), R(e2)), s2 = 1; s2 < n2.length; s2++) {
          var o2 = n2[s2];
          if (o2.length) {
            for (var i2 = Q(o2, 1 * (1 + 0.2 * e2.roughness), e2), h2 = e2.disableMultiStroke ? [] : Q(o2, 1.5 * (1 + 0.22 * e2.roughness), R(e2)), u2 = 0, p2 = i2; u2 < p2.length; u2++) {
              "move" !== (f2 = p2[u2]).op && r2.push(f2);
            }
            for (var l2 = 0, c2 = h2; l2 < c2.length; l2++) {
              var f2;
              "move" !== (f2 = c2[l2]).op && a2.push(f2);
            }
          }
        }
        return { type: "path", ops: r2.concat(a2) };
      }
      return { type: "path", ops: [] };
    }
    function I(t2, e2, n2) {
      var r2 = Math.sqrt(2 * Math.PI * Math.sqrt((Math.pow(t2 / 2, 2) + Math.pow(e2 / 2, 2)) / 2)), a2 = Math.ceil(Math.max(n2.curveStepCount, n2.curveStepCount / Math.sqrt(200) * r2)), s2 = 2 * Math.PI / a2, o2 = Math.abs(t2 / 2), i2 = Math.abs(e2 / 2), h2 = 1 - n2.curveFitting;
      return { increment: s2, rx: o2 += F(o2 * h2, n2), ry: i2 += F(i2 * h2, n2) };
    }
    function C(t2, e2, n2, r2) {
      var a2 = $(r2.increment, t2, e2, r2.rx, r2.ry, 1, r2.increment * q(0.1, q(0.4, 1, n2), n2), n2), s2 = a2[0], o2 = a2[1], i2 = H(s2, null, n2);
      if (!n2.disableMultiStroke && 0 !== n2.roughness) {
        var h2 = H($(r2.increment, t2, e2, r2.rx, r2.ry, 1.5, 0, n2)[0], null, n2);
        i2 = i2.concat(h2);
      }
      return { estimatedPoints: o2, opset: { type: "path", ops: i2 } };
    }
    function z(t2, e2, n2, a2, s2, o2, i2, h2, u2) {
      var p2 = t2, l2 = e2, c2 = Math.abs(n2 / 2), f2 = Math.abs(a2 / 2);
      c2 += F(0.01 * c2, u2), f2 += F(0.01 * f2, u2);
      for (var d2 = s2, g2 = o2; d2 < 0; ) d2 += 2 * Math.PI, g2 += 2 * Math.PI;
      g2 - d2 > 2 * Math.PI && (d2 = 0, g2 = 2 * Math.PI);
      var y2 = 2 * Math.PI / u2.curveStepCount, v2 = Math.min(y2 / 2, (g2 - d2) / 2), M2 = N(v2, p2, l2, c2, f2, d2, g2, 1, u2);
      if (!u2.disableMultiStroke) {
        var k2 = N(v2, p2, l2, c2, f2, d2, g2, 1.5, u2);
        M2.push.apply(M2, k2);
      }
      return i2 && (h2 ? M2.push.apply(M2, r(r([], V(p2, l2, p2 + c2 * Math.cos(d2), l2 + f2 * Math.sin(d2), u2), false), V(p2, l2, p2 + c2 * Math.cos(g2), l2 + f2 * Math.sin(g2), u2), false)) : M2.push({ op: "lineTo", data: [p2, l2] }, { op: "lineTo", data: [p2 + c2 * Math.cos(d2), l2 + f2 * Math.sin(d2)] })), { type: "path", ops: M2 };
    }
    function W(t2, e2) {
      for (var n2 = [], r2 = [0, 0], a2 = [0, 0], s2 = 0, o2 = x(P(w(t2))); s2 < o2.length; s2++) {
        var i2 = o2[s2], h2 = i2.key, u2 = i2.data;
        switch (h2) {
          case "M":
            a2 = [u2[0], u2[1]], r2 = [u2[0], u2[1]];
            break;
          case "L":
            n2.push.apply(n2, V(a2[0], a2[1], u2[0], u2[1], e2)), a2 = [u2[0], u2[1]];
            break;
          case "C":
            var p2 = u2[0], l2 = u2[1], c2 = u2[2], f2 = u2[3], d2 = u2[4], g2 = u2[5];
            n2.push.apply(n2, B(p2, l2, c2, f2, d2, g2, a2, e2)), a2 = [d2, g2];
            break;
          case "Z":
            n2.push.apply(n2, V(a2[0], a2[1], r2[0], r2[1], e2)), a2 = [r2[0], r2[1]];
        }
      }
      return { type: "path", ops: n2 };
    }
    function E(t2, e2) {
      for (var n2 = [], r2 = 0, a2 = t2; r2 < a2.length; r2++) {
        var s2 = a2[r2];
        if (s2.length) {
          var o2 = e2.maxRandomnessOffset || 0, i2 = s2.length;
          if (i2 > 2) {
            n2.push({ op: "move", data: [s2[0][0] + F(o2, e2), s2[0][1] + F(o2, e2)] });
            for (var h2 = 1; h2 < i2; h2++) n2.push({ op: "lineTo", data: [s2[h2][0] + F(o2, e2), s2[h2][1] + F(o2, e2)] });
          }
        }
      }
      return { type: "fillPath", ops: n2 };
    }
    function G(t2, e2) {
      return function(t3, e3) {
        var n2 = t3.fillStyle || "hachure";
        if (!g[n2]) switch (n2) {
          case "zigzag":
            g[n2] || (g[n2] = new p(e3));
            break;
          case "cross-hatch":
            g[n2] || (g[n2] = new l(e3));
            break;
          case "dots":
            g[n2] || (g[n2] = new c(e3));
            break;
          case "dashed":
            g[n2] || (g[n2] = new f(e3));
            break;
          case "zigzag-line":
            g[n2] || (g[n2] = new d(e3));
            break;
          default:
            g[n2 = "hachure"] || (g[n2] = new h(e3));
        }
        return g[n2];
      }(e2, L).fillPolygons(t2, e2);
    }
    function R(t2) {
      var e2 = n({}, t2);
      return e2.randomizer = void 0, t2.seed && (e2.seed = t2.seed + 1), e2;
    }
    function j(t2) {
      return t2.randomizer || (t2.randomizer = new y(t2.seed || 0)), t2.randomizer.next();
    }
    function q(t2, e2, n2, r2) {
      return void 0 === r2 && (r2 = 1), n2.roughness * r2 * (j(n2) * (e2 - t2) + t2);
    }
    function F(t2, e2, n2) {
      return void 0 === n2 && (n2 = 1), q(-t2, t2, e2, n2);
    }
    function V(t2, e2, n2, r2, a2, s2) {
      void 0 === s2 && (s2 = false);
      var o2 = s2 ? a2.disableMultiStrokeFill : a2.disableMultiStroke, i2 = Z(t2, e2, n2, r2, a2, true, false);
      if (o2) return i2;
      var h2 = Z(t2, e2, n2, r2, a2, true, true);
      return i2.concat(h2);
    }
    function Z(t2, e2, n2, r2, a2, s2, o2) {
      var i2 = Math.pow(t2 - n2, 2) + Math.pow(e2 - r2, 2), h2 = Math.sqrt(i2), u2 = 1;
      u2 = h2 < 200 ? 1 : h2 > 500 ? 0.4 : -16668e-7 * h2 + 1.233334;
      var p2 = a2.maxRandomnessOffset || 0;
      p2 * p2 * 100 > i2 && (p2 = h2 / 10);
      var l2 = p2 / 2, c2 = 0.2 + 0.2 * j(a2), f2 = a2.bowing * a2.maxRandomnessOffset * (r2 - e2) / 200, d2 = a2.bowing * a2.maxRandomnessOffset * (t2 - n2) / 200;
      f2 = F(f2, a2, u2), d2 = F(d2, a2, u2);
      var g2 = [], y2 = function() {
        return F(l2, a2, u2);
      }, v2 = function() {
        return F(p2, a2, u2);
      }, M2 = a2.preserveVertices;
      return s2 && (o2 ? g2.push({ op: "move", data: [t2 + (M2 ? 0 : y2()), e2 + (M2 ? 0 : y2())] }) : g2.push({ op: "move", data: [t2 + (M2 ? 0 : F(p2, a2, u2)), e2 + (M2 ? 0 : F(p2, a2, u2))] })), o2 ? g2.push({ op: "bcurveTo", data: [f2 + t2 + (n2 - t2) * c2 + y2(), d2 + e2 + (r2 - e2) * c2 + y2(), f2 + t2 + 2 * (n2 - t2) * c2 + y2(), d2 + e2 + 2 * (r2 - e2) * c2 + y2(), n2 + (M2 ? 0 : y2()), r2 + (M2 ? 0 : y2())] }) : g2.push({ op: "bcurveTo", data: [f2 + t2 + (n2 - t2) * c2 + v2(), d2 + e2 + (r2 - e2) * c2 + v2(), f2 + t2 + 2 * (n2 - t2) * c2 + v2(), d2 + e2 + 2 * (r2 - e2) * c2 + v2(), n2 + (M2 ? 0 : v2()), r2 + (M2 ? 0 : v2())] }), g2;
    }
    function Q(t2, e2, n2) {
      if (!t2.length) return [];
      var r2 = [];
      r2.push([t2[0][0] + F(e2, n2), t2[0][1] + F(e2, n2)]), r2.push([t2[0][0] + F(e2, n2), t2[0][1] + F(e2, n2)]);
      for (var a2 = 1; a2 < t2.length; a2++) r2.push([t2[a2][0] + F(e2, n2), t2[a2][1] + F(e2, n2)]), a2 === t2.length - 1 && r2.push([t2[a2][0] + F(e2, n2), t2[a2][1] + F(e2, n2)]);
      return H(r2, null, n2);
    }
    function H(t2, e2, n2) {
      var r2 = t2.length, a2 = [];
      if (r2 > 3) {
        var s2 = [], o2 = 1 - n2.curveTightness;
        a2.push({ op: "move", data: [t2[1][0], t2[1][1]] });
        for (var i2 = 1; i2 + 2 < r2; i2++) {
          var h2 = t2[i2];
          s2[0] = [h2[0], h2[1]], s2[1] = [h2[0] + (o2 * t2[i2 + 1][0] - o2 * t2[i2 - 1][0]) / 6, h2[1] + (o2 * t2[i2 + 1][1] - o2 * t2[i2 - 1][1]) / 6], s2[2] = [t2[i2 + 1][0] + (o2 * t2[i2][0] - o2 * t2[i2 + 2][0]) / 6, t2[i2 + 1][1] + (o2 * t2[i2][1] - o2 * t2[i2 + 2][1]) / 6], s2[3] = [t2[i2 + 1][0], t2[i2 + 1][1]], a2.push({ op: "bcurveTo", data: [s2[1][0], s2[1][1], s2[2][0], s2[2][1], s2[3][0], s2[3][1]] });
        }
        if (e2 && 2 === e2.length) {
          var u2 = n2.maxRandomnessOffset;
          a2.push({ op: "lineTo", data: [e2[0] + F(u2, n2), e2[1] + F(u2, n2)] });
        }
      } else 3 === r2 ? (a2.push({ op: "move", data: [t2[1][0], t2[1][1]] }), a2.push({ op: "bcurveTo", data: [t2[1][0], t2[1][1], t2[2][0], t2[2][1], t2[2][0], t2[2][1]] })) : 2 === r2 && a2.push.apply(a2, Z(t2[0][0], t2[0][1], t2[1][0], t2[1][1], n2, true, true));
      return a2;
    }
    function $(t2, e2, n2, r2, a2, s2, o2, i2) {
      var h2 = [], u2 = [];
      if (0 === i2.roughness) {
        t2 /= 4, u2.push([e2 + r2 * Math.cos(-t2), n2 + a2 * Math.sin(-t2)]);
        for (var p2 = 0; p2 <= 2 * Math.PI; p2 += t2) {
          var l2 = [e2 + r2 * Math.cos(p2), n2 + a2 * Math.sin(p2)];
          h2.push(l2), u2.push(l2);
        }
        u2.push([e2 + r2 * Math.cos(0), n2 + a2 * Math.sin(0)]), u2.push([e2 + r2 * Math.cos(t2), n2 + a2 * Math.sin(t2)]);
      } else {
        var c2 = F(0.5, i2) - Math.PI / 2;
        u2.push([F(s2, i2) + e2 + 0.9 * r2 * Math.cos(c2 - t2), F(s2, i2) + n2 + 0.9 * a2 * Math.sin(c2 - t2)]);
        var f2 = 2 * Math.PI + c2 - 0.01;
        for (p2 = c2; p2 < f2; p2 += t2) {
          l2 = [F(s2, i2) + e2 + r2 * Math.cos(p2), F(s2, i2) + n2 + a2 * Math.sin(p2)];
          h2.push(l2), u2.push(l2);
        }
        u2.push([F(s2, i2) + e2 + r2 * Math.cos(c2 + 2 * Math.PI + 0.5 * o2), F(s2, i2) + n2 + a2 * Math.sin(c2 + 2 * Math.PI + 0.5 * o2)]), u2.push([F(s2, i2) + e2 + 0.98 * r2 * Math.cos(c2 + o2), F(s2, i2) + n2 + 0.98 * a2 * Math.sin(c2 + o2)]), u2.push([F(s2, i2) + e2 + 0.9 * r2 * Math.cos(c2 + 0.5 * o2), F(s2, i2) + n2 + 0.9 * a2 * Math.sin(c2 + 0.5 * o2)]);
      }
      return [u2, h2];
    }
    function N(t2, e2, n2, r2, a2, s2, o2, i2, h2) {
      var u2 = s2 + F(0.1, h2), p2 = [];
      p2.push([F(i2, h2) + e2 + 0.9 * r2 * Math.cos(u2 - t2), F(i2, h2) + n2 + 0.9 * a2 * Math.sin(u2 - t2)]);
      for (var l2 = u2; l2 <= o2; l2 += t2) p2.push([F(i2, h2) + e2 + r2 * Math.cos(l2), F(i2, h2) + n2 + a2 * Math.sin(l2)]);
      return p2.push([e2 + r2 * Math.cos(o2), n2 + a2 * Math.sin(o2)]), p2.push([e2 + r2 * Math.cos(o2), n2 + a2 * Math.sin(o2)]), H(p2, null, h2);
    }
    function B(t2, e2, n2, r2, a2, s2, o2, i2) {
      for (var h2 = [], u2 = [i2.maxRandomnessOffset || 1, (i2.maxRandomnessOffset || 1) + 0.3], p2 = [0, 0], l2 = i2.disableMultiStroke ? 1 : 2, c2 = i2.preserveVertices, f2 = 0; f2 < l2; f2++) 0 === f2 ? h2.push({ op: "move", data: [o2[0], o2[1]] }) : h2.push({ op: "move", data: [o2[0] + (c2 ? 0 : F(u2[0], i2)), o2[1] + (c2 ? 0 : F(u2[0], i2))] }), p2 = c2 ? [a2, s2] : [a2 + F(u2[f2], i2), s2 + F(u2[f2], i2)], h2.push({ op: "bcurveTo", data: [t2 + F(u2[f2], i2), e2 + F(u2[f2], i2), n2 + F(u2[f2], i2), r2 + F(u2[f2], i2), p2[0], p2[1]] });
      return h2;
    }
    function J(t2) {
      return [...t2];
    }
    function K(t2, e2 = 0) {
      const n2 = t2.length;
      if (n2 < 3) throw new Error("A curve must have at least three points.");
      const r2 = [];
      if (3 === n2) r2.push(J(t2[0]), J(t2[1]), J(t2[2]), J(t2[2]));
      else {
        const n3 = [];
        n3.push(t2[0], t2[0]);
        for (let e3 = 1; e3 < t2.length; e3++) n3.push(t2[e3]), e3 === t2.length - 1 && n3.push(t2[e3]);
        const a2 = [], s2 = 1 - e2;
        r2.push(J(n3[0]));
        for (let t3 = 1; t3 + 2 < n3.length; t3++) {
          const e3 = n3[t3];
          a2[0] = [e3[0], e3[1]], a2[1] = [e3[0] + (s2 * n3[t3 + 1][0] - s2 * n3[t3 - 1][0]) / 6, e3[1] + (s2 * n3[t3 + 1][1] - s2 * n3[t3 - 1][1]) / 6], a2[2] = [n3[t3 + 1][0] + (s2 * n3[t3][0] - s2 * n3[t3 + 2][0]) / 6, n3[t3 + 1][1] + (s2 * n3[t3][1] - s2 * n3[t3 + 2][1]) / 6], a2[3] = [n3[t3 + 1][0], n3[t3 + 1][1]], r2.push(a2[1], a2[2], a2[3]);
        }
      }
      return r2;
    }
    function U(t2, e2) {
      return Math.pow(t2[0] - e2[0], 2) + Math.pow(t2[1] - e2[1], 2);
    }
    function X(t2, e2, n2) {
      const r2 = U(e2, n2);
      if (0 === r2) return U(t2, e2);
      let a2 = ((t2[0] - e2[0]) * (n2[0] - e2[0]) + (t2[1] - e2[1]) * (n2[1] - e2[1])) / r2;
      return a2 = Math.max(0, Math.min(1, a2)), U(t2, Y(e2, n2, a2));
    }
    function Y(t2, e2, n2) {
      return [t2[0] + (e2[0] - t2[0]) * n2, t2[1] + (e2[1] - t2[1]) * n2];
    }
    function tt(t2, e2, n2, r2) {
      const a2 = r2 || [];
      if (function(t3, e3) {
        const n3 = t3[e3 + 0], r3 = t3[e3 + 1], a3 = t3[e3 + 2], s3 = t3[e3 + 3];
        let o3 = 3 * r3[0] - 2 * n3[0] - s3[0];
        o3 *= o3;
        let i2 = 3 * r3[1] - 2 * n3[1] - s3[1];
        i2 *= i2;
        let h2 = 3 * a3[0] - 2 * s3[0] - n3[0];
        h2 *= h2;
        let u2 = 3 * a3[1] - 2 * s3[1] - n3[1];
        return u2 *= u2, o3 < h2 && (o3 = h2), i2 < u2 && (i2 = u2), o3 + i2;
      }(t2, e2) < n2) {
        const n3 = t2[e2 + 0];
        if (a2.length) {
          (s2 = a2[a2.length - 1], o2 = n3, Math.sqrt(U(s2, o2))) > 1 && a2.push(n3);
        } else a2.push(n3);
        a2.push(t2[e2 + 3]);
      } else {
        const r3 = 0.5, s3 = t2[e2 + 0], o3 = t2[e2 + 1], i2 = t2[e2 + 2], h2 = t2[e2 + 3], u2 = Y(s3, o3, r3), p2 = Y(o3, i2, r3), l2 = Y(i2, h2, r3), c2 = Y(u2, p2, r3), f2 = Y(p2, l2, r3), d2 = Y(c2, f2, r3);
        tt([s3, u2, c2, d2], 0, n2, a2), tt([d2, f2, l2, h2], 0, n2, a2);
      }
      var s2, o2;
      return a2;
    }
    function et(t2, e2) {
      return nt(t2, 0, t2.length, e2);
    }
    function nt(t2, e2, n2, r2, a2) {
      const s2 = a2 || [], o2 = t2[e2], i2 = t2[n2 - 1];
      let h2 = 0, u2 = 1;
      for (let r3 = e2 + 1; r3 < n2 - 1; ++r3) {
        const e3 = X(t2[r3], o2, i2);
        e3 > h2 && (h2 = e3, u2 = r3);
      }
      return Math.sqrt(h2) > r2 ? (nt(t2, e2, u2 + 1, r2, s2), nt(t2, u2, n2, r2, s2)) : (s2.length || s2.push(o2), s2.push(i2)), s2;
    }
    function rt(t2, e2 = 0.15, n2) {
      const r2 = [], a2 = (t2.length - 1) / 3;
      for (let n3 = 0; n3 < a2; n3++) {
        tt(t2, 3 * n3, e2, r2);
      }
      return n2 && n2 > 0 ? nt(r2, 0, r2.length, n2) : r2;
    }
    var at = "none";
    var st = function() {
      function t2(t3) {
        this.defaultOptions = { maxRandomnessOffset: 2, roughness: 1, bowing: 1, stroke: "#000", strokeWidth: 1, curveTightness: 0, curveFitting: 0.95, curveStepCount: 9, fillStyle: "hachure", fillWeight: -1, hachureAngle: -41, hachureGap: -1, dashOffset: -1, dashGap: -1, zigzagOffset: -1, seed: 0, disableMultiStroke: false, disableMultiStrokeFill: false, preserveVertices: false, fillShapeRoughnessGain: 0.8 }, this.config = t3 || {}, this.config.options && (this.defaultOptions = this._o(this.config.options));
      }
      return t2.newSeed = function() {
        return Math.floor(Math.random() * Math.pow(2, 31));
      }, t2.prototype._o = function(t3) {
        return t3 ? Object.assign({}, this.defaultOptions, t3) : this.defaultOptions;
      }, t2.prototype._d = function(t3, e2, n2) {
        return { shape: t3, sets: e2 || [], options: n2 || this.defaultOptions };
      }, t2.prototype.line = function(t3, e2, n2, r2, a2) {
        var s2 = this._o(a2);
        return this._d("line", [T(t3, e2, n2, r2, s2)], s2);
      }, t2.prototype.rectangle = function(t3, e2, n2, r2, a2) {
        var s2 = this._o(a2), o2 = [], i2 = D(t3, e2, n2, r2, s2);
        if (s2.fill) {
          var h2 = [[t3, e2], [t3 + n2, e2], [t3 + n2, e2 + r2], [t3, e2 + r2]];
          "solid" === s2.fillStyle ? o2.push(E([h2], s2)) : o2.push(G([h2], s2));
        }
        return s2.stroke !== at && o2.push(i2), this._d("rectangle", o2, s2);
      }, t2.prototype.ellipse = function(t3, e2, n2, r2, a2) {
        var s2 = this._o(a2), o2 = [], i2 = I(n2, r2, s2), h2 = C(t3, e2, s2, i2);
        if (s2.fill) if ("solid" === s2.fillStyle) {
          var u2 = C(t3, e2, s2, i2).opset;
          u2.type = "fillPath", o2.push(u2);
        } else o2.push(G([h2.estimatedPoints], s2));
        return s2.stroke !== at && o2.push(h2.opset), this._d("ellipse", o2, s2);
      }, t2.prototype.circle = function(t3, e2, n2, r2) {
        var a2 = this.ellipse(t3, e2, n2, n2, r2);
        return a2.shape = "circle", a2;
      }, t2.prototype.linearPath = function(t3, e2) {
        var n2 = this._o(e2);
        return this._d("linearPath", [_(t3, false, n2)], n2);
      }, t2.prototype.arc = function(t3, e2, r2, a2, s2, o2, i2, h2) {
        void 0 === i2 && (i2 = false);
        var u2 = this._o(h2), p2 = [], l2 = z(t3, e2, r2, a2, s2, o2, i2, true, u2);
        if (i2 && u2.fill) if ("solid" === u2.fillStyle) {
          var c2 = n({}, u2);
          c2.disableMultiStroke = true;
          var f2 = z(t3, e2, r2, a2, s2, o2, true, false, c2);
          f2.type = "fillPath", p2.push(f2);
        } else p2.push(function(t4, e3, n2, r3, a3, s3, o3) {
          var i3 = t4, h3 = e3, u3 = Math.abs(n2 / 2), p3 = Math.abs(r3 / 2);
          u3 += F(0.01 * u3, o3), p3 += F(0.01 * p3, o3);
          for (var l3 = a3, c3 = s3; l3 < 0; ) l3 += 2 * Math.PI, c3 += 2 * Math.PI;
          c3 - l3 > 2 * Math.PI && (l3 = 0, c3 = 2 * Math.PI);
          for (var f3 = (c3 - l3) / o3.curveStepCount, d2 = [], g2 = l3; g2 <= c3; g2 += f3) d2.push([i3 + u3 * Math.cos(g2), h3 + p3 * Math.sin(g2)]);
          return d2.push([i3 + u3 * Math.cos(c3), h3 + p3 * Math.sin(c3)]), d2.push([i3, h3]), G([d2], o3);
        }(t3, e2, r2, a2, s2, o2, u2));
        return u2.stroke !== at && p2.push(l2), this._d("arc", p2, u2);
      }, t2.prototype.curve = function(t3, e2) {
        var r2 = this._o(e2), a2 = [], s2 = A(t3, r2);
        if (r2.fill && r2.fill !== at) if ("solid" === r2.fillStyle) {
          var o2 = A(t3, n(n({}, r2), { disableMultiStroke: true, roughness: r2.roughness ? r2.roughness + r2.fillShapeRoughnessGain : 0 }));
          a2.push({ type: "fillPath", ops: this._mergedShape(o2.ops) });
        } else {
          var i2 = [], h2 = t3;
          if (h2.length) for (var u2 = 0, p2 = "number" == typeof h2[0][0] ? [h2] : h2; u2 < p2.length; u2++) {
            var l2 = p2[u2];
            l2.length < 3 ? i2.push.apply(i2, l2) : 3 === l2.length ? i2.push.apply(i2, rt(K([l2[0], l2[0], l2[1], l2[2]]), 10, (1 + r2.roughness) / 2)) : i2.push.apply(i2, rt(K(l2), 10, (1 + r2.roughness) / 2));
          }
          i2.length && a2.push(G([i2], r2));
        }
        return r2.stroke !== at && a2.push(s2), this._d("curve", a2, r2);
      }, t2.prototype.polygon = function(t3, e2) {
        var n2 = this._o(e2), r2 = [], a2 = _(t3, true, n2);
        return n2.fill && ("solid" === n2.fillStyle ? r2.push(E([t3], n2)) : r2.push(G([t3], n2))), n2.stroke !== at && r2.push(a2), this._d("polygon", r2, n2);
      }, t2.prototype.path = function(t3, e2) {
        var r2 = this._o(e2), a2 = [];
        if (!t3) return this._d("path", a2, r2);
        t3 = (t3 || "").replace(/\n/g, " ").replace(/(-\s)/g, "-").replace("/(ss)/g", " ");
        var s2 = r2.fill && "transparent" !== r2.fill && r2.fill !== at, o2 = r2.stroke !== at, i2 = !!(r2.simplification && r2.simplification < 1), h2 = function(t4, e3, n2) {
          const r3 = x(P(w(t4))), a3 = [];
          let s3 = [], o3 = [0, 0], i3 = [];
          const h3 = () => {
            i3.length >= 4 && s3.push(...rt(i3, e3)), i3 = [];
          }, u3 = () => {
            h3(), s3.length && (a3.push(s3), s3 = []);
          };
          for (const { key: t5, data: e4 } of r3) switch (t5) {
            case "M":
              u3(), o3 = [e4[0], e4[1]], s3.push(o3);
              break;
            case "L":
              h3(), s3.push([e4[0], e4[1]]);
              break;
            case "C":
              if (!i3.length) {
                const t6 = s3.length ? s3[s3.length - 1] : o3;
                i3.push([t6[0], t6[1]]);
              }
              i3.push([e4[0], e4[1]]), i3.push([e4[2], e4[3]]), i3.push([e4[4], e4[5]]);
              break;
            case "Z":
              h3(), s3.push([o3[0], o3[1]]);
          }
          if (u3(), !n2) return a3;
          const p3 = [];
          for (const t5 of a3) {
            const e4 = et(t5, n2);
            e4.length && p3.push(e4);
          }
          return p3;
        }(t3, 1, i2 ? 4 - 4 * (r2.simplification || 1) : (1 + r2.roughness) / 2), u2 = W(t3, r2);
        if (s2) if ("solid" === r2.fillStyle) if (1 === h2.length) {
          var p2 = W(t3, n(n({}, r2), { disableMultiStroke: true, roughness: r2.roughness ? r2.roughness + r2.fillShapeRoughnessGain : 0 }));
          a2.push({ type: "fillPath", ops: this._mergedShape(p2.ops) });
        } else a2.push(E(h2, r2));
        else a2.push(G(h2, r2));
        return o2 && (i2 ? h2.forEach(function(t4) {
          a2.push(_(t4, false, r2));
        }) : a2.push(u2)), this._d("path", a2, r2);
      }, t2.prototype.opsToPath = function(t3, e2) {
        for (var n2 = "", r2 = 0, a2 = t3.ops; r2 < a2.length; r2++) {
          var s2 = a2[r2], o2 = "number" == typeof e2 && e2 >= 0 ? s2.data.map(function(t4) {
            return +t4.toFixed(e2);
          }) : s2.data;
          switch (s2.op) {
            case "move":
              n2 += "M".concat(o2[0], " ").concat(o2[1], " ");
              break;
            case "bcurveTo":
              n2 += "C".concat(o2[0], " ").concat(o2[1], ", ").concat(o2[2], " ").concat(o2[3], ", ").concat(o2[4], " ").concat(o2[5], " ");
              break;
            case "lineTo":
              n2 += "L".concat(o2[0], " ").concat(o2[1], " ");
          }
        }
        return n2.trim();
      }, t2.prototype.toPaths = function(t3) {
        for (var e2 = t3.sets || [], n2 = t3.options || this.defaultOptions, r2 = [], a2 = 0, s2 = e2; a2 < s2.length; a2++) {
          var o2 = s2[a2], i2 = null;
          switch (o2.type) {
            case "path":
              i2 = { d: this.opsToPath(o2), stroke: n2.stroke, strokeWidth: n2.strokeWidth, fill: at };
              break;
            case "fillPath":
              i2 = { d: this.opsToPath(o2), stroke: at, strokeWidth: 0, fill: n2.fill || at };
              break;
            case "fillSketch":
              i2 = this.fillSketch(o2, n2);
          }
          i2 && r2.push(i2);
        }
        return r2;
      }, t2.prototype.fillSketch = function(t3, e2) {
        var n2 = e2.fillWeight;
        return n2 < 0 && (n2 = e2.strokeWidth / 2), { d: this.opsToPath(t3), stroke: e2.fill || at, strokeWidth: n2, fill: at };
      }, t2.prototype._mergedShape = function(t3) {
        return t3.filter(function(t4, e2) {
          return 0 === e2 || "move" !== t4.op;
        });
      }, t2;
    }();
    var ot = function() {
      function t2(t3, e2) {
        this.canvas = t3, this.ctx = this.canvas.getContext("2d"), this.gen = new st(e2);
      }
      return t2.prototype.draw = function(t3) {
        for (var e2 = t3.sets || [], n2 = t3.options || this.getDefaultOptions(), r2 = this.ctx, a2 = t3.options.fixedDecimalPlaceDigits, s2 = 0, o2 = e2; s2 < o2.length; s2++) {
          var i2 = o2[s2];
          switch (i2.type) {
            case "path":
              r2.save(), r2.strokeStyle = "none" === n2.stroke ? "transparent" : n2.stroke, r2.lineWidth = n2.strokeWidth, n2.strokeLineDash && r2.setLineDash(n2.strokeLineDash), n2.strokeLineDashOffset && (r2.lineDashOffset = n2.strokeLineDashOffset), this._drawToContext(r2, i2, a2), r2.restore();
              break;
            case "fillPath":
              r2.save(), r2.fillStyle = n2.fill || "";
              var h2 = "curve" === t3.shape || "polygon" === t3.shape || "path" === t3.shape ? "evenodd" : "nonzero";
              this._drawToContext(r2, i2, a2, h2), r2.restore();
              break;
            case "fillSketch":
              this.fillSketch(r2, i2, n2);
          }
        }
      }, t2.prototype.fillSketch = function(t3, e2, n2) {
        var r2 = n2.fillWeight;
        r2 < 0 && (r2 = n2.strokeWidth / 2), t3.save(), n2.fillLineDash && t3.setLineDash(n2.fillLineDash), n2.fillLineDashOffset && (t3.lineDashOffset = n2.fillLineDashOffset), t3.strokeStyle = n2.fill || "", t3.lineWidth = r2, this._drawToContext(t3, e2, n2.fixedDecimalPlaceDigits), t3.restore();
      }, t2.prototype._drawToContext = function(t3, e2, n2, r2) {
        void 0 === r2 && (r2 = "nonzero"), t3.beginPath();
        for (var a2 = 0, s2 = e2.ops; a2 < s2.length; a2++) {
          var o2 = s2[a2], i2 = "number" == typeof n2 && n2 >= 0 ? o2.data.map(function(t4) {
            return +t4.toFixed(n2);
          }) : o2.data;
          switch (o2.op) {
            case "move":
              t3.moveTo(i2[0], i2[1]);
              break;
            case "bcurveTo":
              t3.bezierCurveTo(i2[0], i2[1], i2[2], i2[3], i2[4], i2[5]);
              break;
            case "lineTo":
              t3.lineTo(i2[0], i2[1]);
          }
        }
        "fillPath" === e2.type ? t3.fill(r2) : t3.stroke();
      }, Object.defineProperty(t2.prototype, "generator", { get: function() {
        return this.gen;
      }, enumerable: false, configurable: true }), t2.prototype.getDefaultOptions = function() {
        return this.gen.defaultOptions;
      }, t2.prototype.line = function(t3, e2, n2, r2, a2) {
        var s2 = this.gen.line(t3, e2, n2, r2, a2);
        return this.draw(s2), s2;
      }, t2.prototype.rectangle = function(t3, e2, n2, r2, a2) {
        var s2 = this.gen.rectangle(t3, e2, n2, r2, a2);
        return this.draw(s2), s2;
      }, t2.prototype.ellipse = function(t3, e2, n2, r2, a2) {
        var s2 = this.gen.ellipse(t3, e2, n2, r2, a2);
        return this.draw(s2), s2;
      }, t2.prototype.circle = function(t3, e2, n2, r2) {
        var a2 = this.gen.circle(t3, e2, n2, r2);
        return this.draw(a2), a2;
      }, t2.prototype.linearPath = function(t3, e2) {
        var n2 = this.gen.linearPath(t3, e2);
        return this.draw(n2), n2;
      }, t2.prototype.polygon = function(t3, e2) {
        var n2 = this.gen.polygon(t3, e2);
        return this.draw(n2), n2;
      }, t2.prototype.arc = function(t3, e2, n2, r2, a2, s2, o2, i2) {
        void 0 === o2 && (o2 = false);
        var h2 = this.gen.arc(t3, e2, n2, r2, a2, s2, o2, i2);
        return this.draw(h2), h2;
      }, t2.prototype.curve = function(t3, e2) {
        var n2 = this.gen.curve(t3, e2);
        return this.draw(n2), n2;
      }, t2.prototype.path = function(t3, e2) {
        var n2 = this.gen.path(t3, e2);
        return this.draw(n2), n2;
      }, t2;
    }();
    var it = "http://www.w3.org/2000/svg";
    var ht = function() {
      function t2(t3, e2) {
        this.svg = t3, this.gen = new st(e2);
      }
      return t2.prototype.draw = function(t3) {
        for (var e2 = t3.sets || [], n2 = t3.options || this.getDefaultOptions(), r2 = this.svg.ownerDocument || window.document, a2 = r2.createElementNS(it, "g"), s2 = t3.options.fixedDecimalPlaceDigits, o2 = 0, i2 = e2; o2 < i2.length; o2++) {
          var h2 = i2[o2], u2 = null;
          switch (h2.type) {
            case "path":
              (u2 = r2.createElementNS(it, "path")).setAttribute("d", this.opsToPath(h2, s2)), u2.setAttribute("stroke", n2.stroke), u2.setAttribute("stroke-width", n2.strokeWidth + ""), u2.setAttribute("fill", "none"), n2.strokeLineDash && u2.setAttribute("stroke-dasharray", n2.strokeLineDash.join(" ").trim()), n2.strokeLineDashOffset && u2.setAttribute("stroke-dashoffset", "".concat(n2.strokeLineDashOffset));
              break;
            case "fillPath":
              (u2 = r2.createElementNS(it, "path")).setAttribute("d", this.opsToPath(h2, s2)), u2.setAttribute("stroke", "none"), u2.setAttribute("stroke-width", "0"), u2.setAttribute("fill", n2.fill || ""), "curve" !== t3.shape && "polygon" !== t3.shape || u2.setAttribute("fill-rule", "evenodd");
              break;
            case "fillSketch":
              u2 = this.fillSketch(r2, h2, n2);
          }
          u2 && a2.appendChild(u2);
        }
        return a2;
      }, t2.prototype.fillSketch = function(t3, e2, n2) {
        var r2 = n2.fillWeight;
        r2 < 0 && (r2 = n2.strokeWidth / 2);
        var a2 = t3.createElementNS(it, "path");
        return a2.setAttribute("d", this.opsToPath(e2, n2.fixedDecimalPlaceDigits)), a2.setAttribute("stroke", n2.fill || ""), a2.setAttribute("stroke-width", r2 + ""), a2.setAttribute("fill", "none"), n2.fillLineDash && a2.setAttribute("stroke-dasharray", n2.fillLineDash.join(" ").trim()), n2.fillLineDashOffset && a2.setAttribute("stroke-dashoffset", "".concat(n2.fillLineDashOffset)), a2;
      }, Object.defineProperty(t2.prototype, "generator", { get: function() {
        return this.gen;
      }, enumerable: false, configurable: true }), t2.prototype.getDefaultOptions = function() {
        return this.gen.defaultOptions;
      }, t2.prototype.opsToPath = function(t3, e2) {
        return this.gen.opsToPath(t3, e2);
      }, t2.prototype.line = function(t3, e2, n2, r2, a2) {
        var s2 = this.gen.line(t3, e2, n2, r2, a2);
        return this.draw(s2);
      }, t2.prototype.rectangle = function(t3, e2, n2, r2, a2) {
        var s2 = this.gen.rectangle(t3, e2, n2, r2, a2);
        return this.draw(s2);
      }, t2.prototype.ellipse = function(t3, e2, n2, r2, a2) {
        var s2 = this.gen.ellipse(t3, e2, n2, r2, a2);
        return this.draw(s2);
      }, t2.prototype.circle = function(t3, e2, n2, r2) {
        var a2 = this.gen.circle(t3, e2, n2, r2);
        return this.draw(a2);
      }, t2.prototype.linearPath = function(t3, e2) {
        var n2 = this.gen.linearPath(t3, e2);
        return this.draw(n2);
      }, t2.prototype.polygon = function(t3, e2) {
        var n2 = this.gen.polygon(t3, e2);
        return this.draw(n2);
      }, t2.prototype.arc = function(t3, e2, n2, r2, a2, s2, o2, i2) {
        void 0 === o2 && (o2 = false);
        var h2 = this.gen.arc(t3, e2, n2, r2, a2, s2, o2, i2);
        return this.draw(h2);
      }, t2.prototype.curve = function(t3, e2) {
        var n2 = this.gen.curve(t3, e2);
        return this.draw(n2);
      }, t2.prototype.path = function(t3, e2) {
        var n2 = this.gen.path(t3, e2);
        return this.draw(n2);
      }, t2;
    }();
    var ut = { canvas: function(t2, e2) {
      return new ot(t2, e2);
    }, svg: function(t2, e2) {
      return new ht(t2, e2);
    }, generator: function(t2) {
      return new st(t2);
    }, newSeed: function() {
      return st.newSeed();
    } };
    module.exports = ut;
  }
});

// src/cli/index.ts
import fs2 from "node:fs";
import path2 from "node:path";

// src/cli/args.ts
var ALIASES = {
  i: "input",
  o: "out",
  p: "prompt",
  t: "t",
  w: "width",
  h: "height",
  f: "format",
  j: "json",
  v: "verbose",
  q: "quiet"
};
function normalizeFlags(flags) {
  if (flags.output !== void 0 && flags.out === void 0) flags.out = flags.output;
  if (flags.in !== void 0 && flags.input === void 0) flags.input = flags.in;
  return flags;
}
function parseArgs(argv) {
  const args = argv.slice(2);
  const command = args[0] && !args[0].startsWith("-") ? args[0] : "help";
  const rest = command === "help" && args[0]?.startsWith("-") ? args : args.slice(1);
  const positionals = [];
  const flags = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--") {
      positionals.push(...rest.slice(i + 1));
      break;
    }
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq > 0) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = rest[i + 1];
        if (next !== void 0 && !next.startsWith("-")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (a.startsWith("-") && a.length > 1) {
      const key = a.slice(1);
      const mapped = ALIASES[key] ?? key;
      const next = rest[i + 1];
      if (next !== void 0 && !next.startsWith("-")) {
        flags[mapped] = next;
        i++;
      } else {
        flags[mapped] = true;
      }
    } else {
      positionals.push(a);
    }
  }
  return { command, positionals, flags: normalizeFlags(flags) };
}
function flagStr(flags, key, dflt) {
  const v = flags[key];
  if (v === void 0 || v === true) return dflt;
  return String(v);
}
function flagNum(flags, key, dflt) {
  const v = flags[key];
  if (v === void 0 || v === true) return dflt;
  const n = Number(v);
  return Number.isFinite(n) ? n : dflt;
}
function flagBool(flags, key, dflt = false) {
  const v = flags[key];
  if (v === void 0) return dflt;
  if (v === true) return true;
  if (v === false || v === "false" || v === "0") return false;
  return true;
}
function requireFlag(flags, key) {
  const v = flagStr(flags, key);
  if (!v) {
    console.error(`\u7F3A\u5C11\u5FC5\u586B\u53C2\u6570 --${key}`);
    process.exit(2);
  }
  return v;
}

// src/cli/headless.ts
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createCanvas, GlobalFonts, Path2D as Path2D2 } from "@napi-rs/canvas";

// src/shared/spec/types.ts
var SCHEMA_VERSION = "1.0";
var THEME = "sketch-paper";
var COLORS = {
  paper: "#F7F3E9",
  paper2: "#F2EBDD",
  ink: "#2A2620",
  brown: "#4A4038",
  amber: "#E8963C",
  amberFill: "#F8E3BE",
  red: "#C0392B",
  green: "#4E7A54",
  blue: "#5B7B9A",
  gray: "#9C9178",
  fill: "#EFE7D6"
};

// src/renderer/engine/primitives/handLine.ts
var import_roughjs = __toESM(require_rough_cjs());

// src/shared/spec/regulations.ts
var HAND_FONTS = /* @__PURE__ */ new Set([
  "StaZkualle",
  "MaShanZheng",
  "LongCang",
  "ZhiMangXing",
  "LiuJianMaoCao",
  "ZCOOL KuaiLe",
  "ZCOOL XiaoWei",
  "Ma Shan Zheng",
  "Long Cang",
  "Zhi Mang Xing",
  "KaiTi",
  "STKaiti",
  "KaiShu",
  "Caveat",
  "Kalam",
  "Permanent Marker",
  "Patrick Hand",
  "Shadows Into Light",
  "Comic Sans MS",
  "Comic Sans",
  "Nunito",
  "Segoe Print",
  "Bradley Hand",
  "Comic Code",
  "Cutive Mono"
]);
var BANNED_FONTS = /* @__PURE__ */ new Set([
  "Microsoft YaHei",
  "\u5FAE\u8F6F\u96C5\u9ED1",
  "SimSun",
  "\u5B8B\u4F53",
  "SimHei",
  "\u9ED1\u4F53",
  "Arial",
  "Calibri",
  "Times New Roman",
  "Helvetica",
  "Verdana",
  "Consolas",
  "Courier",
  "Courier New",
  "system-ui",
  "Segoe UI",
  "PingFang SC"
]);
var JITTER_SPEC = {
  /** 低频：手腕摇摆 — 大幅慢波，让线条整体走「弧」而非「直线」 */
  low: { amp: 5.5, waveLen: 48 },
  /** 中频：笔尖微颤 — 中幅快波，锯齿感 */
  mid: { amp: 3.8, waveLen: 12 },
  /** 高频：纸纹毛边 — 小幅高频，边缘毛糙 */
  high: { amp: 1.8, waveLen: 3.5 },
  /** 笔压：起轻 → 中重 → 收轻，对比拉大 */
  pressureMin: 0.45,
  pressureMid: 1.3,
  pressureEnd: 0.55,
  /** 直线段的「弯曲」(bowing)：端点固定，中段沿法线偏移，模拟手画直线画不直 */
  bowing: 2.5,
  /** 端点过冲：线条末端略微超出/缩进，模拟收笔不精确 */
  endpointOvershoot: 1.8
};
var ROUGHNESS_MULTIPLIERS = {
  0: {
    jitterMul: 0,
    pressure: false,
    pressureStart: 1,
    pressureMid: 1,
    pressureEnd: 1,
    taper: false,
    taperFrac: 0,
    doubleStroke: false,
    doubleStrokeWidth: 1,
    doubleStrokeOffset: 0,
    bowing: 0
  },
  1: {
    jitterMul: 1,
    pressure: true,
    pressureStart: 0.45,
    pressureMid: 1.3,
    pressureEnd: 0.55,
    taper: true,
    taperFrac: 0.16,
    doubleStroke: true,
    doubleStrokeWidth: 1.5,
    doubleStrokeOffset: 2.2,
    bowing: 2.5
  },
  2: {
    jitterMul: 2.2,
    pressure: true,
    pressureStart: 0.35,
    pressureMid: 1.45,
    pressureEnd: 0.45,
    taper: true,
    taperFrac: 0.2,
    doubleStroke: true,
    doubleStrokeWidth: 1.8,
    doubleStrokeOffset: 3.5,
    bowing: 4.5
  }
};
function getRoughnessProfile(level) {
  const lv = level === 0 || level === 1 || level === 2 ? level : 1;
  return ROUGHNESS_MULTIPLIERS[lv];
}
function jitterRmsFloor(canvasH) {
  return canvasH * 12e-4;
}

// src/renderer/engine/primitives/handLine.ts
function buildRoughOpts(o, profile, seed) {
  const roughness = o.roughness === 0 ? 0 : o.roughness === 2 ? 2.5 : 1;
  const isLine = o.path && o.path.length === 2;
  const bowing = profile.bowing > 0 ? isLine ? 0 : 1 : 0;
  return {
    seed,
    roughness,
    stroke: o.color || "#2A2620",
    strokeWidth: o.width ?? 3,
    fill: "transparent",
    fillStyle: "solid",
    fillWeight: (o.width ?? 3) / 2,
    hachureGap: (o.width ?? 3) * 4,
    curveFitting: 1,
    bowing,
    strokeLineDash: o.strokeStyle === "dashed" ? [o.dashLength ?? 12, o.gapLength ?? 8] : o.strokeStyle === "dotted" ? [2, o.dotSpacing ?? 6] : void 0,
    strokeLineDashOffset: 0,
    disableMultiStroke: false,
    disableMultiStrokeFill: false,
    preserveVertices: false
  };
}
function drawPathWithRough(ctx, pts, o, profile, seed, alpha) {
  if (pts.length < 2) return;
  const opts = buildRoughOpts(o, profile, seed);
  const generator = import_roughjs.default.generator();
  const d = generator.linearPath(pts, opts);
  drawDrawable(ctx, d, alpha);
}
function opsToPath2D(ops) {
  const p = new Path2D();
  for (const o of ops) {
    if (o.op === "move") {
      p.moveTo(o.data[0], o.data[1]);
    } else if (o.op === "bcurveTo") {
      p.bezierCurveTo(o.data[0], o.data[1], o.data[2], o.data[3], o.data[4], o.data[5]);
    } else if (o.op === "lineTo") {
      p.lineTo(o.data[0], o.data[1]);
    }
  }
  return p;
}
function drawDrawable(ctx, d, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const opts = d.options;
  for (const set of d.sets) {
    if (!set.ops || set.ops.length === 0) continue;
    const path3 = opsToPath2D(set.ops);
    if (set.type === "path") {
      ctx.strokeStyle = opts.stroke && opts.stroke !== "transparent" ? opts.stroke : "#2A2620";
      ctx.lineWidth = opts.strokeWidth || 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (opts.strokeLineDash && opts.strokeLineDash.length) ctx.setLineDash(opts.strokeLineDash);
      else ctx.setLineDash([]);
      ctx.stroke(path3);
      ctx.setLineDash([]);
    } else if (set.type === "fillPath") {
      ctx.fillStyle = opts.fill && opts.fill !== "transparent" ? opts.fill : "#000";
      ctx.fill(path3);
    } else if (set.type === "fillSketch") {
      const fillColor = opts.fill && opts.fill !== "transparent" ? opts.fill : "rgba(60,52,40,0.15)";
      ctx.strokeStyle = fillColor;
      ctx.lineWidth = opts.fillWeight || 1.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (opts.fillLineDash && opts.fillLineDash.length) ctx.setLineDash(opts.fillLineDash);
      else ctx.setLineDash([]);
      ctx.stroke(path3);
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}
function cumul(pts) {
  const cs = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    cs.push(cs[i - 1] + Math.hypot(dx, dy));
  }
  return cs;
}
function slicePath(pts, total, p) {
  const target = total * p;
  const out = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    const seg = Math.hypot(dx, dy);
    if (acc + seg >= target) {
      const f = seg > 0 ? (target - acc) / seg : 0;
      out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]);
      break;
    }
    acc += seg;
    out.push([pts[i][0], pts[i][1]]);
  }
  return out;
}
function resampleByStep(pts, step) {
  if (pts.length < 2) return pts.slice();
  const cs = [0];
  for (let i = 1; i < pts.length; i++) {
    cs.push(cs[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cs[cs.length - 1];
  if (total <= 0) return [pts[0], pts[pts.length - 1]];
  const n = Math.max(2, Math.ceil(total / step) + 1);
  const out = [pts[0]];
  let segIdx = 1;
  for (let k = 1; k < n - 1; k++) {
    const target = k / (n - 1) * total;
    while (segIdx < cs.length - 1 && cs[segIdx] < target) segIdx++;
    const a = segIdx - 1;
    const segLen = cs[segIdx] - cs[a] || 1;
    const f = (target - cs[a]) / segLen;
    out.push([lerp(pts[a][0], pts[segIdx][0], f), lerp(pts[a][1], pts[segIdx][1], f)]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function handLine(ctx, ptsRaw, opts = {}) {
  const {
    progress = 1,
    seed = 1,
    width = 3,
    color = "#2A2620",
    scale = 1,
    strokeStyle = "solid",
    dashLength = 12,
    gapLength = 8,
    dotSpacing = 6,
    roughness = 1,
    alpha = 1
  } = opts;
  if (ptsRaw.length < 2) return;
  const pts = ptsRaw;
  const cs = cumul(pts);
  const total = cs[cs.length - 1] || 1;
  const sub = slicePath(pts, total, clamp(progress, 0, 1));
  if (sub.length < 2) return;
  const profile = getRoughnessProfile(roughness);
  const baseAlpha = clamp(progress * 6, 0, 1) * alpha;
  if (roughness === 0) {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(sub[0][0], sub[0][1]);
    for (let i = 1; i < sub.length; i++) ctx.lineTo(sub[i][0], sub[i][1]);
    ctx.stroke();
    ctx.restore();
    return;
  }
  drawPathWithRough(ctx, sub, { ...opts, color, width, strokeStyle, dashLength, gapLength, dotSpacing }, profile, seed, baseAlpha);
  if (profile.doubleStroke && progress >= 1 && strokeStyle === "solid") {
    const offset = profile.doubleStrokeOffset * scale;
    const shifted = sub.map((p, i) => {
      const j = Math.max(0, Math.min(sub.length - 2, i));
      const dx = sub[j + 1][0] - sub[j][0];
      const dy = sub[j + 1][1] - sub[j][1];
      const L = Math.hypot(dx, dy) || 1;
      return [p[0] + -dy / L * offset, p[1] + dx / L * offset];
    });
    drawPathWithRough(ctx, shifted, { ...opts, color, width: width * 0.7, strokeStyle: "solid" }, profile, seed + 77, baseAlpha * 0.35);
  }
}
function handRect(ctx, x, y, w, h, opts = {}) {
  const {
    progress = 1,
    seed = 1,
    width = 3,
    color = "#2A2620",
    roughness = 1,
    alpha = 1,
    radius = 0
  } = opts;
  if (w <= 0 || h <= 0) return;
  const profile = getRoughnessProfile(roughness);
  const baseAlpha = clamp(progress * 6, 0, 1) * alpha;
  if (roughness === 0) {
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (radius > 0) {
      const r = Math.min(radius, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.stroke();
    } else {
      ctx.strokeRect(x, y, w, h);
    }
    ctx.restore();
    return;
  }
  const generator = import_roughjs.default.generator();
  const o = buildRoughOpts({ ...opts, color, width }, profile, seed);
  let d;
  if (radius > 0) {
    const maxR = Math.min(radius, w / 2, h / 2);
    const pts = [];
    const seg = 6;
    const corners = [
      [x + w - maxR, y + maxR, x + w, y],
      [x + w - maxR, y + h - maxR, x + w, y + h],
      [x + maxR, y + h - maxR, x, y + h],
      [x + maxR, y + maxR, x, y]
    ];
    const startAngles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
    corners.forEach(([cx, cy], ci) => {
      for (let s = 0; s <= seg; s++) {
        const a = startAngles[ci] + s / seg * (Math.PI / 2);
        pts.push([cx + maxR * Math.cos(a), cy + maxR * Math.sin(a)]);
      }
    });
    d = generator.polygon(pts, o);
  } else {
    d = generator.rectangle(x, y, w, h, o);
  }
  drawDrawable(ctx, d, baseAlpha);
  if (profile.doubleStroke && progress >= 1) {
    const o2 = { ...o, seed: seed + 77, strokeWidth: (width ?? 3) * 0.65 };
    let d2;
    if (radius > 0) {
      const maxR = Math.min(radius, w / 2, h / 2);
      const pts = [];
      const seg = 6;
      const corners = [
        [x + w - maxR, y + maxR, x + w, y],
        [x + w - maxR, y + h - maxR, x + w, y + h],
        [x + maxR, y + h - maxR, x, y + h],
        [x + maxR, y + maxR, x, y]
      ];
      const startAngles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
      corners.forEach(([cx, cy], ci) => {
        for (let s = 0; s <= seg; s++) {
          const a = startAngles[ci] + s / seg * (Math.PI / 2);
          pts.push([cx + maxR * Math.cos(a), cy + maxR * Math.sin(a)]);
        }
      });
      d2 = generator.polygon(pts, o2);
    } else {
      d2 = generator.rectangle(x, y, w, h, o2);
    }
    drawDrawable(ctx, d2, baseAlpha * 0.35);
  }
}
function handArrow(ctx, from, to, opts = {}) {
  const { progress = 1, seed = 1, head = 16, path: path3 = null, doubleHead = false } = opts;
  const shaft = path3 && path3.length >= 2 ? path3 : [[from[0], from[1]], [to[0], to[1]]];
  const cs = cumul(shaft);
  const total = cs[cs.length - 1] || 1;
  const drawn = slicePath(shaft, total, clamp(progress, 0, 1));
  if (drawn.length < 2) return;
  handLine(ctx, drawn, { ...opts, progress: 1 });
  if (progress > 0.9) {
    const fl = clamp((progress - 0.9) / 0.1, 0, 1);
    const tip = drawn[drawn.length - 1];
    const prev = drawn[Math.max(0, drawn.length - 2)];
    const len = Math.hypot(tip[0] - prev[0], tip[1] - prev[1]) || 1;
    const ux = (tip[0] - prev[0]) / len, uy = (tip[1] - prev[1]) / len;
    const bx = tip[0] - ux * head, by = tip[1] - uy * head;
    const px = -uy, py = ux;
    const w = (opts.width || 3) * 0.9;
    ctx.save();
    ctx.globalAlpha = fl;
    ctx.fillStyle = opts.color || "#2A2620";
    ctx.beginPath();
    ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(bx - px * head * 0.45, by - py * head * 0.45);
    ctx.lineTo(bx + px * head * 0.45, by + py * head * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (doubleHead) {
      const tip2 = drawn[0];
      const prev2 = drawn[Math.min(1, drawn.length - 1)];
      const len2 = Math.hypot(tip2[0] - prev2[0], tip2[1] - prev2[1]) || 1;
      const ux2 = (tip2[0] - prev2[0]) / len2, uy2 = (tip2[1] - prev2[1]) / len2;
      const bx2 = tip2[0] - ux2 * head, by2 = tip2[1] - uy2 * head;
      const px2 = -uy2, py2 = ux2;
      ctx.save();
      ctx.globalAlpha = fl;
      ctx.fillStyle = opts.color || "#2A2620";
      ctx.beginPath();
      ctx.moveTo(tip2[0], tip2[1]);
      ctx.lineTo(bx2 - px2 * head * 0.45, by2 - py2 * head * 0.45);
      ctx.lineTo(bx2 + px2 * head * 0.45, by2 + py2 * head * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}
function hatching(ctx, x, y, w, h, color = "#EFE7D6", opts = {}) {
  const { density = 9, base = 45, seed = 1 } = opts;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  const generator = import_roughjs.default.generator();
  const d = generator.rectangle(x, y, w, h, {
    seed,
    roughness: 1,
    stroke: "transparent",
    strokeWidth: 0,
    fill: "rgba(60,52,40,0.15)",
    fillStyle: "hachure",
    fillWeight: 1.2,
    hachureGap: density,
    bowing: 1,
    curveFitting: 1
  });
  drawDrawable(ctx, d, 1);
  ctx.restore();
}
function crossHatching(ctx, x, y, w, h, color = "#EFE7D6", opts = {}) {
  const { density1 = 9, density2 = 11, seed = 1 } = opts;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  const generator = import_roughjs.default.generator();
  const d = generator.rectangle(x, y, w, h, {
    seed,
    roughness: 1,
    stroke: "transparent",
    strokeWidth: 0,
    fill: "rgba(60,52,40,0.14)",
    fillStyle: "cross-hatch",
    fillWeight: 1.1,
    hachureGap: density1,
    hachureAngle: 45,
    bowing: 1,
    curveFitting: 1
  });
  drawDrawable(ctx, d, 1);
  ctx.restore();
}
function offsetPath(pts, amount) {
  if (pts.length < 2 || amount === 0) return pts.slice();
  const out = new Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    const j = Math.max(0, Math.min(pts.length - 2, i));
    const dx = pts[j + 1][0] - pts[j][0];
    const dy = pts[j + 1][1] - pts[j][1];
    const L = Math.hypot(dx, dy) || 1;
    out[i] = [pts[i][0] + -dy / L * amount, pts[i][1] + dx / L * amount];
  }
  return out;
}
function trimPathsPath(pts, start, end, offset = 0) {
  if (pts.length < 2) return [pts.slice()];
  const cs = cumul(pts);
  const total = cs[cs.length - 1];
  if (total <= 0) return [pts.slice()];
  const s0 = ((start + offset) % 1 + 1) % 1;
  const e0 = ((end + offset) % 1 + 1) % 1;
  const extractRange = (a, b) => {
    const sa = a * total, sb = b * total;
    const out2 = [];
    let added = false;
    for (let i = 0; i < pts.length; i++) {
      const s = cs[i];
      if (s >= sa && s <= sb) {
        if (!added && i > 0) {
          const prev = cs[i - 1];
          const f = (sa - prev) / (s - prev || 1);
          out2.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]);
        }
        out2.push(pts[i]);
        added = true;
      } else if (added && s > sb) {
        const prev = cs[i - 1];
        const f = (sb - prev) / (s - prev || 1);
        out2.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]);
        break;
      }
    }
    return out2;
  };
  if (s0 <= e0) {
    const seg = extractRange(s0, e0);
    return seg.length >= 2 ? [seg] : [];
  }
  const seg1 = extractRange(s0, 1);
  const seg2 = extractRange(0, e0);
  const out = [];
  if (seg1.length >= 2) out.push(seg1);
  if (seg2.length >= 2) out.push(seg2);
  return out;
}
function curvePts(a, b, curv = 0.35, seg = 20) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const c = [mx + (a[1] - b[1]) * curv, my + (b[0] - a[0]) * curv];
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pts.push([
      (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]
    ]);
  }
  return pts;
}
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// src/renderer/engine/primitives/noise.ts
function hash01(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
function rnd(seed) {
  const s = Math.sin(seed * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

// src/renderer/engine/motion/easing.ts
var clamp01 = (v) => Math.max(0, Math.min(1, v));
var Ease = {
  linear: (t) => t,
  easeInOutCubic: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  easeInOutQuint: (t) => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2,
  easeInOutExpo: (t) => t === 0 || t === 1 ? t : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
  easeOutExpo: (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  backOut: (t, s = 1.7) => {
    const u = t - 1;
    return 1 + (s + 1) * u * u * u + s * u * u;
  },
  backInOut: (t) => {
    const s = 1.7;
    const u = t * 2;
    if (u < 1) return 0.5 * (u * u * (u * (s + 1) - s));
    const v = u - 2;
    return 0.5 * (v * v * (v * (s + 1) + s) + 2);
  },
  bounce: (t) => {
    const n = 7.5, k = 2.75;
    if (t < 1 / k) return n * t * t;
    if (t < 2 / k) {
      const u2 = t - 1.5 / k;
      return n * u2 * u2 + 0.75;
    }
    if (t < 2.5 / k) {
      const u2 = t - 2.25 / k;
      return n * u2 * u2 + 0.9375;
    }
    const u = t - 2.625 / k;
    return n * u * u + 0.984375;
  },
  easeInCubic: (t) => t * t * t,
  easeInQuad: (t) => t * t,
  easeOutQuad: (t) => 1 - (1 - t) * (1 - t)
};
function dampedSpring(t, opts = {}) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const zeta = Math.max(0.1, Math.min(0.95, opts.zeta ?? 0.55));
  const a = 4.6;
  const b = 6.28 * (0.55 / zeta);
  return 1 - Math.exp(-a * t) * Math.cos(b * t);
}

// src/renderer/engine/motion/textAnim.ts
function rangeSelectorStrength(charIndex, charCount, cfg) {
  if (charCount <= 0) return 0;
  const charPos = charIndex / Math.max(1, charCount - 1) * 100;
  const shifted = ((charPos - cfg.offset) % 100 + 100) % 100;
  const start = cfg.start;
  const end = cfg.end;
  const inRange = (v, a, b) => {
    if (a <= b) return v >= a && v <= b;
    return v >= a || v <= b;
  };
  if (cfg.shape === "square") {
    return inRange(shifted, start, end) ? 1 : 0;
  }
  if (cfg.shape === "ramp") {
    if (!inRange(shifted, start, end)) return 0;
    const range = end >= start ? end - start : 100 - start + end;
    const dist2 = end >= start ? shifted - start : shifted >= start ? shifted - start : 100 - start + shifted;
    return clamp01(1 - dist2 / Math.max(0.01, range));
  }
  const mid = start + (end >= start ? (end - start) / 2 : (100 - start + end) / 2);
  const midNorm = mid % 100;
  const halfWidth = Math.abs(end - start) / 2 || 1;
  let dist = Math.abs(shifted - midNorm);
  if (dist > 50) dist = 100 - dist;
  return clamp01(1 - dist / halfWidth);
}
function perCharFlyIn(charIndex, elapsed, cfg) {
  const delay = charIndex * cfg.stagger;
  const p = clamp01((elapsed - delay) / 0.5);
  if (p <= 0) {
    return { x: cfg.from.x, y: cfg.from.y, rot: cfg.from.rot, alpha: cfg.from.alpha, visible: false };
  }
  const e = dampedSpring(p, { zeta: 0.55 });
  return {
    x: cfg.from.x * (1 - e),
    y: cfg.from.y * (1 - e),
    rot: cfg.from.rot * (1 - e),
    alpha: cfg.from.alpha + (1 - cfg.from.alpha) * e,
    visible: true
  };
}
function typewriterState(elapsed, totalChars, cfg, t) {
  const visible = Math.min(totalChars, Math.floor(elapsed * cfg.charsPerSecond));
  const done = visible >= totalChars;
  const blinkPhase = Math.sin(t * Math.PI * 2 * cfg.cursorBlinkRate) > 0;
  const showCursor = !done || elapsed < totalChars / cfg.charsPerSecond + 1.5;
  return {
    visibleChars: visible,
    showCursor: showCursor && blinkPhase,
    cursorX: visible
    // 字符索引位置
  };
}
function springTextReveal(charIndex, elapsed, stagger = 0.05, zeta = 0.55) {
  const delay = charIndex * stagger;
  const p = clamp01((elapsed - delay) / 0.6);
  if (p <= 0) return { scale: 0, alpha: 0, rot: -30 };
  const sp = dampedSpring(p, { zeta });
  return {
    scale: sp,
    alpha: clamp01(p * 3),
    rot: -30 * (1 - sp)
  };
}
function flip3d(progress, axis) {
  const angle = progress * Math.PI * 2;
  const cos = Math.cos(angle);
  if (axis === "y") {
    return { scaleX: cos, scaleY: 1, skew: Math.sin(angle) * 0.1 };
  }
  return { scaleX: 1, scaleY: cos, skew: 0 };
}
function resolveTextAnimation(elapsed, t, charCount, cfg) {
  const charOffsets = Array.from({ length: charCount }, () => ({
    x: 0,
    y: 0,
    rot: 0,
    scale: 1,
    alpha: 1
  }));
  let visibleChars = charCount;
  let showCursor = false;
  let flip = null;
  let strokeProgress = null;
  const tracking = cfg.tracking ?? 0;
  if (cfg.rangeSelector && cfg.animate) {
    for (let i = 0; i < charCount; i++) {
      const strength = rangeSelectorStrength(i, charCount, cfg.rangeSelector);
      if (strength <= 0) continue;
      const a = cfg.animate;
      charOffsets[i].x += (a.position?.x ?? 0) * strength;
      charOffsets[i].y += (a.position?.y ?? 0) * strength;
      charOffsets[i].rot += (a.rotation ?? 0) * strength;
      charOffsets[i].scale *= 1 + ((a.scale ?? 1) - 1) * strength;
      charOffsets[i].alpha *= 1 - (1 - (a.opacity ?? 1)) * strength;
    }
  }
  if (cfg.perCharAnimate) {
    for (let i = 0; i < charCount; i++) {
      const fly = perCharFlyIn(i, elapsed, cfg.perCharAnimate);
      if (!fly.visible) {
        charOffsets[i].alpha = 0;
        charOffsets[i].scale = 0;
      } else {
        charOffsets[i].x += fly.x;
        charOffsets[i].y += fly.y;
        charOffsets[i].rot += fly.rot;
        charOffsets[i].alpha *= fly.alpha;
      }
    }
  }
  if (cfg.typewriter) {
    const tw = typewriterState(elapsed, charCount, cfg.typewriter, t);
    visibleChars = tw.visibleChars;
    showCursor = tw.showCursor;
    for (let i = tw.visibleChars; i < charCount; i++) {
      charOffsets[i].alpha = 0;
    }
  }
  if (cfg.spring) {
    const stagger = cfg.spring.stagger ?? 0.05;
    const zeta = cfg.spring.zeta ?? 0.55;
    for (let i = 0; i < charCount; i++) {
      const sp = springTextReveal(i, elapsed, stagger, zeta);
      charOffsets[i].scale *= sp.scale;
      charOffsets[i].alpha *= sp.alpha;
      charOffsets[i].rot += sp.rot;
    }
  }
  if (cfg.strokeReveal) {
    strokeProgress = clamp01(elapsed / 1.5);
  }
  if (cfg.flip3d) {
    flip = flip3d(clamp01(elapsed / 1.2), cfg.flip3d.axis);
  }
  return { charOffsets, visibleChars, showCursor, flip, strokeProgress, tracking };
}

// src/renderer/engine/primitives/handText.ts
function drawHandText(ctx, text, x, y, o = {}) {
  const {
    progress = 1,
    size = 40,
    weight = "",
    family = '"Ma Shan Zheng","MaShanZheng","Zhi Mang Xing","ZhiMangXing","Caveat","KaiTi",cursive',
    color = "#2A2620",
    align = "left",
    maxWidth = 0,
    rotateDeg = 3.5,
    baselineWave = true,
    inkBleed = true,
    italic = false,
    tracking = 0,
    textAnimation,
    elapsed = 0,
    time = 0
  } = o;
  if (progress <= 0) return;
  const jitterPx = o.jitterPx ?? Math.max(1.2, size * 0.055);
  const actual = Math.max(0, Math.min(1, progress * 2.2));
  const chars = [...text];
  const charCount = chars.length;
  const animState = textAnimation ? resolveTextAnimation(elapsed, time, charCount, {
    rangeSelector: textAnimation.rangeSelector,
    animate: textAnimation.animate,
    perCharAnimate: textAnimation.perCharAnimate,
    typewriter: textAnimation.typewriter,
    spring: textAnimation.spring,
    strokeReveal: textAnimation.strokeReveal,
    flip3d: textAnimation.flip3d,
    tracking: textAnimation.tracking ?? tracking
  }) : null;
  const effTracking = animState?.tracking ?? tracking;
  const visibleChars = animState?.visibleChars ?? charCount;
  ctx.save();
  ctx.globalAlpha = clamp2(actual, 0, 1);
  ctx.fillStyle = o.fillColor ?? color;
  ctx.strokeStyle = o.strokeColor ?? color;
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  let totalAdv = 0;
  for (let i = 0; i < charCount; i++) {
    totalAdv += (ctx.measureText(chars[i]).width || size * 0.9) + size * 0.04 + effTracking;
  }
  const fullWidth = totalAdv;
  const usable = maxWidth > 0 ? Math.min(fullWidth, maxWidth) : fullWidth;
  const reveal = clamp2(progress * 1.35, 0, 1);
  const unitGap = size * 0.9;
  if (animState?.flip) {
    const cx = align === "center" ? x : align === "right" ? x - usable / 2 : x + usable / 2;
    const { scaleX, scaleY, skew } = animState.flip;
    ctx.translate(cx, y);
    ctx.transform(scaleX, skew * scaleY, skew * scaleX, scaleY, 0, 0);
    ctx.translate(-cx, -y);
  }
  if (!animState || !textAnimation?.typewriter && !textAnimation?.spring) {
    ctx.beginPath();
    ctx.rect(
      (align === "center" ? x - usable / 2 : x) - 6,
      y - size * 0.85,
      lerp2(0, usable + 12, reveal),
      size * 1.7
    );
    ctx.clip();
  }
  let cur = align === "center" ? x - usable / 2 : align === "right" ? x - usable : x;
  const perCharReveal = (idx) => clamp2(reveal * charCount - idx, 0, 1);
  if (animState?.strokeProgress != null) {
    const sp = animState.strokeProgress;
    ctx.save();
    ctx.globalAlpha = actual * 0.9;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = o.strokeColor ?? color;
    let sc = cur;
    for (let i = 0; i < Math.min(visibleChars, charCount); i++) {
      const ch = chars[i];
      const pr = perCharReveal(i);
      if (pr <= 0) {
        sc += unitGap + effTracking;
        continue;
      }
      const charProgress = clamp2(sp * charCount - i, 0, 1);
      if (charProgress > 0) {
        ctx.save();
        const jx = (rnd(i + text.length * 31 + 7) - 0.5) * 2 * jitterPx;
        const jy = (rnd(i + text.length * 17 + 3) - 0.5) * 2 * jitterPx;
        const rot = (rnd(i * 2 + 5) - 0.5) * 2 * rotateDeg * Math.PI / 180;
        const wave = baselineWave ? Math.sin(i * 1.15 + 3) * 2.5 : 0;
        ctx.translate(sc + jx, y + jy + wave);
        ctx.rotate(rot);
        ctx.globalAlpha = actual * pr * charProgress * 0.85;
        ctx.strokeText(ch, 0, 0);
        if (sp > 0.7) {
          ctx.globalAlpha = actual * pr * clamp2((sp - 0.7) / 0.3, 0, 1);
          ctx.fillStyle = o.fillColor ?? color;
          ctx.fillText(ch, 0, 0);
        }
        ctx.restore();
      }
      const cw = ctx.measureText(ch).width || unitGap;
      sc += cw + size * 0.04 + effTracking;
    }
    ctx.restore();
    if (sp < 1) {
      drawCursorIfNeeded(ctx, animState, cur, y, size, color, charCount, chars, usable);
      if (inkBleed && reveal > 0.7) drawInkBleed(ctx, x, y, usable, size, color, actual, text.length, align);
      ctx.restore();
      return;
    }
  }
  for (let i = 0; i < charCount; i++) {
    const ch = chars[i];
    const pr = animState && textAnimation?.typewriter ? i < visibleChars ? 1 : 0 : perCharReveal(i);
    if (pr <= 0) {
      cur += unitGap + effTracking;
      continue;
    }
    const offset = animState?.charOffsets[i];
    const jx = (rnd(i + text.length * 31 + 7) - 0.5) * 2 * jitterPx + (offset?.x ?? 0);
    const jy = (rnd(i + text.length * 17 + 3) - 0.5) * 2 * jitterPx + (offset?.y ?? 0);
    const rot = (rnd(i * 2 + 5) - 0.5) * 2 * rotateDeg * Math.PI / 180 + (offset?.rot ?? 0) * Math.PI / 180;
    const wave = baselineWave ? Math.sin(i * 1.15 + 3) * 2.5 : 0;
    const scale = (i === 0 ? 1.05 : 1) * (offset?.scale ?? 1);
    const alphaMul = offset?.alpha ?? 1;
    ctx.save();
    ctx.translate(cur + jx, y + jy + wave);
    ctx.rotate(rot);
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.globalAlpha = actual * pr * alphaMul;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    const cw = ctx.measureText(ch).width || unitGap;
    cur += cw * scale + size * 0.04 + effTracking;
  }
  drawCursorIfNeeded(ctx, animState, cur, y, size, color, charCount, chars, usable);
  if (inkBleed && reveal > 0.7) {
    drawInkBleed(ctx, x, y, usable, size, color, actual, text.length, align);
  }
  ctx.restore();
}
function drawCursorIfNeeded(ctx, animState, endX, y, size, color, charCount, chars, usable) {
  if (!animState?.showCursor) return;
  const style = "line";
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.85;
  const ch = animState.visibleChars > 0 ? chars[Math.min(animState.visibleChars - 1, charCount - 1)] : null;
  const w = ch ? ctx.measureText(ch).width || size * 0.5 : size * 0.5;
  const cx = endX - (animState.visibleChars > 0 ? 0 : usable);
  if (style === "line") {
    ctx.fillRect(endX + 2, y - size * 0.45, 2.5, size * 0.9);
  } else if (style === "block") {
    ctx.globalAlpha = 0.35;
    ctx.fillRect(endX + 2, y - size * 0.45, w, size * 0.9);
  } else {
    ctx.fillRect(endX + 2, y + size * 0.4, w, 2.5);
  }
  ctx.restore();
}
function drawInkBleed(ctx, x, y, usable, size, color, actual, textLen, align) {
  ctx.save();
  ctx.globalAlpha = 0.06 * actual;
  ctx.fillStyle = color;
  const bx = align === "center" ? x - usable / 2 : x;
  const drops = Math.floor(usable / 40) + 3;
  for (let i = 0; i < drops; i++) {
    const dx = bx + i / drops * usable + rnd(i + textLen) * 6;
    const dy = y + (rnd(i + 11) - 0.5) * size * 0.9;
    const r = 1 + rnd(i + 99) * 2.5;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function clamp2(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function lerp2(a, b, t) {
  return a + (b - a) * t;
}

// src/renderer/engine/motion/registry.ts
var EFFECTS = {
  // ===== 基线 A 系列 =====
  A1: { id: "A1", name: "SketchDraw \u9010\u7B14\u7ED8\u5236", kind: "element", desc: "\u8DEF\u5F84\u4ECE\u7B14\u7AEF\u751F\u957F\uFF08\u7B14\u52BF\u53D8\u901F\uFF09" },
  A2: { id: "A2", name: "SpringPop \u5F39\u7C27\u5165\u573A", kind: "element", desc: "overshoot 8-12% \u4E8C\u9636\u5F39\u7C27" },
  A3: { id: "A3", name: "FlowBeat \u6570\u636E\u6D41\u7C92\u5B50", kind: "edge", desc: "\u5E26\u62D6\u5C3E\u7C92\u5B50\u6CBF\u8DEF\u5F84\u6D41\u52A8" },
  A4: { id: "A4", name: "ExplodeLayers \u7206\u70B8\u5C55\u5F00", kind: "element", desc: "\u5BB9\u5668\u5288\u5F00+\u5B50\u5C42\u9519\u5CF0\u7529\u5F00" },
  A5: { id: "A5", name: "Spotlight \u9AD8\u4EAE\u805A\u7126", kind: "screen", desc: "\u5168\u5C40\u538B\u6697+\u7425\u73C0\u653E\u5927\u955C+\u6162\u52A8\u4F5C" },
  A6: { id: "A6", name: "Breath \u5FAE\u547C\u5438", kind: "element", desc: "\u6B63\u5F26\u4F4E\u9891\u6CE2\u6D6A\uFF08\u753B\u9762\u6D3B\u7740\uFF09" },
  A7: { id: "A7", name: "CameraPush \u955C\u5934\u63A8\u8FDB", kind: "camera", desc: "\u7F29\u653E/\u5E73\u79FB\u955C\u5934\u611F" },
  A8: { id: "A8", name: "ShakeFail \u987F\u632B\u8B66\u793A", kind: "element", desc: "\u9AA4\u505C+\u8870\u51CF\u9707\u52A8+\u7EA2\u5149\u6655" },
  A9: { id: "A9", name: "StepScan \u9010\u683C\u626B\u67E5", kind: "element", desc: "\u9010\u683C\u9AD8\u4EAE \u2717/\u2713" },
  A10: { id: "A10", name: "InkWipe \u58A8\u8FF9\u8F6C\u573A", kind: "transition", desc: "\u58A8\u8FF9\u6A2A\u626B\u6EB6\u89E3\u8F6C\u573A" },
  // ===== 高级感 B 系列 =====
  B1: { id: "B1", name: "SquashStretch \u6324\u538B\u62C9\u4F38", kind: "element", desc: "\u5F39\u7C27\u5230\u4F4D\u540E\u679C\u51BB\u6324\u538B\u56DE\u5F39" },
  B2: { id: "B2", name: "HighlightScan \u8367\u5149\u626B\u63CF", kind: "element", desc: "\u624B\u7ED8\u7B14\u5237\u626B\u8FC7\u5F3A\u8C03" },
  B3: { id: "B3", name: "DashedGuide \u865A\u7EBF\u5F15\u5BFC", kind: "edge", desc: "\u6CBF\u8DEF\u5F84\u9010\u6BB5\u63CF\u753B\u590D\u76D8\u7EBF" },
  B4: { id: "B4", name: "ParticleBurst \u7C92\u5B50\u7206\u53D1", kind: "element", desc: "\u788E\u5C51\u56DB\u6563\u70B8\u5F00" },
  B5: { id: "B5", name: "ParallaxFloat \u89C6\u5DEE\u6F02\u6D6E", kind: "element", desc: "\u591A\u56FE\u5C42\u6309\u6DF1\u5EA6\u4E0D\u540C\u901F\u6F02\u79FB" },
  B6: { id: "B6", name: "RippleRing \u540C\u5FC3\u6CE2\u7EB9", kind: "element", desc: "\u547D\u4E2D/\u5B8C\u6210\u65F6\u6269\u6563\u73AF" },
  B7: { id: "B7", name: "CountUp \u6570\u5B57\u6EDA\u52A8", kind: "element", desc: "\u6570\u503C\u6EDA\u52A8\u8FDB\u4F4D" },
  B8: { id: "B8", name: "ShapeWipe \u5F62\u72B6\u8F6C\u573A", kind: "transition", desc: "\u58A8\u6E0D\u5706\u6269\u6563\u8F6C\u573A" },
  B9: { id: "B9", name: "Morph \u56FE\u5F62\u5F62\u53D8", kind: "element", desc: "\u5F62\u72B6\u63D2\u503C\uFF08\u65B9\u2192\u5706/\u9690\u55BB\u53D8\u5F62\uFF09" },
  B10: { id: "B10", name: "GlowPulse \u8F89\u5149\u8109\u51B2", kind: "element", desc: "\u5F3A\u8C03\u5143\u7D20\u7425\u73C0\u53D1\u5149\u8109\u51B2" },
  B11: { id: "B11", name: "OrbitSpeed \u73AF\u7ED5+\u901F\u5EA6\u7EBF", kind: "camera", desc: "\u955C\u5934\u73AF\u7ED5\u63A8\u8FDB+\u901F\u5EA6\u7EBF" },
  B12: { id: "B12", name: "PaperDust \u73AF\u5883\u7EB8\u5C18", kind: "screen", desc: "\u80CC\u666F\u7EB8\u5C18\u7C92\u5B50\u89C6\u5DEE\u547C\u5438" },
  // ===== 形状图层操作 S =====
  A11: { id: "A11", name: "TrimPaths \u4FEE\u526A\u8DEF\u5F84", kind: "element", desc: "\u6CBF\u8DEF\u5F84\u9010\u6BB5\u751F\u957F/\u6D88\u5931/\u6ED1\u52A8" },
  C1: { id: "C1", name: "PuckerBloat \u6536\u7F29\u81A8\u80C0", kind: "element", desc: "\u5F62\u72B6\u9876\u70B9\u5411\u4E2D\u5FC3\u6536\u7F29/\u8FB9\u7EBF\u5411\u5916\u81A8\u80C0\u53D8\u5F62" },
  C2: { id: "C2", name: "OffsetPaths \u504F\u79FB\u8DEF\u5F84", kind: "element", desc: "\u8DEF\u5F84\u6CD5\u7EBF\u65B9\u5411\u81A8\u80C0/\u6536\u7F29" },
  C3: { id: "C3", name: "Twist \u626D\u8F6C", kind: "element", desc: "\u4E2D\u5FC3\u5F3A\u8FB9\u7F18\u5F31\u7684\u65CB\u6DA1\u626D\u66F2" },
  C4: { id: "C4", name: "ZigZag \u952F\u9F7F", kind: "element", desc: "\u8DEF\u5F84\u952F\u9F7F\u5316\u53D8\u5F62" },
  C5: { id: "C5", name: "WigglePaths \u6446\u52A8\u8DEF\u5F84", kind: "element", desc: "\u8DEF\u5F84\u9010\u70B9\u968F\u673A\u8815\u52A8\uFF08\u81EA\u52A8\u52A8\u753B\uFF09" },
  C6: { id: "C6", name: "WiggleTransform \u6446\u52A8\u53D8\u6362", kind: "element", desc: "\u53D8\u6362\u5C5E\u6027\u968F\u673A\u5DEE\u5F02\u5316" },
  C7: { id: "C7", name: "Repeater \u4E2D\u7EE7\u5668", kind: "element", desc: "\u590D\u5236\u5F62\u72B6 N \u4EFD\u5E26\u72EC\u7ACB\u53D8\u6362" },
  C8: { id: "C8", name: "Gradient \u6E10\u53D8\u586B\u5145", kind: "element", desc: "\u7EBF\u6027/\u5F84\u5411\u6E10\u53D8\u586B\u5145\u63CF\u8FB9" },
  // ===== 文字动画 T =====
  T1: { id: "T1", name: "RangeSelector \u8303\u56F4\u9009\u62E9\u5668", kind: "element", desc: "\u6587\u5B57\u8303\u56F4\u52A8\u753B\u9009\u62E9\u5668" },
  T2: { id: "T2", name: "PerCharFly \u9010\u5B57\u98DE\u5165", kind: "element", desc: "\u5B57\u7B26\u4ECE\u6307\u5B9A\u65B9\u5411\u5F39\u7C27\u98DE\u5165" },
  T3: { id: "T3", name: "Typewriter \u6253\u5B57\u673A", kind: "element", desc: "\u9010\u5B57\u663E\u73B0+\u5149\u6807\u95EA\u70C1" },
  T4: { id: "T4", name: "SpringText \u5F39\u6027\u6587\u5B57", kind: "element", desc: "\u5B57\u7B26\u72EC\u7ACB\u5F39\u7C27\u7F29\u653E\u5165\u573A" },
  T5: { id: "T5", name: "StrokeReveal \u63CF\u8FB9\u52A8\u753B", kind: "element", desc: "\u6587\u5B57\u8F6E\u5ED3\u63CF\u7ED8+\u586B\u5145\u6DE1\u5165" },
  T6: { id: "T6", name: "Tracking \u5B57\u95F4\u8DDD", kind: "element", desc: "\u52A8\u6001\u5B57\u95F4\u8DDD\u5C55\u5F00/\u6536\u7D27" },
  T7: { id: "T7", name: "Flip3D 3D\u7FFB\u8F6C", kind: "element", desc: "\u6587\u5B57\u4F2A3D\u7FFB\u724C\u6548\u679C" },
  // ===== 转场 TR =====
  TR1: { id: "TR1", name: "Wipe \u64E6\u9664\u8F6C\u573A", kind: "transition", desc: "\u7EBF\u6027/\u5F84\u5411/\u89D2\u5EA6\u624B\u7ED8\u64E6\u9664" },
  TR2: { id: "TR2", name: "Fade \u4EA4\u53C9\u6EB6\u89E3", kind: "transition", desc: "\u6DE1\u5165\u6DE1\u51FA+vignette" },
  TR3: { id: "TR3", name: "Zoom \u7F29\u653E\u8F6C\u573A", kind: "transition", desc: "\u753B\u9762\u653E\u5927\u51B2\u5165/\u8FDC\u5904\u98DE\u6765" },
  TR4: { id: "TR4", name: "Iris \u5149\u5708\u8F6C\u573A", kind: "transition", desc: "\u5706/\u661F/\u83F1/\u5FC3\u5149\u5708\u5F00\u5408" },
  TR5: { id: "TR5", name: "Slide \u6ED1\u52A8\u8F6C\u573A", kind: "transition", desc: "\u63A8\u51FA/\u8986\u76D6\u6ED1\u52A8\u624B\u7ED8\u8FB9\u7F18" },
  TR6: { id: "TR6", name: "Glitch \u6545\u969C\u8F6C\u573A", kind: "transition", desc: "\u6761\u5E26\u504F\u79FB+RGB\u5206\u79BB+\u566A\u70B9" },
  TR7: { id: "TR7", name: "BrushWipe \u7B14\u5237\u626B\u8FC7", kind: "transition", desc: "\u624B\u7ED8\u7B14\u5237\u8DEF\u5F84\u64E6\u9664+\u58A8\u6E0D" },
  // ===== 粒子自然 P =====
  P1: { id: "P1", name: "Flame \u5361\u901A\u706B\u7130", kind: "element", desc: "\u706B\u820C+\u6838\u5FC3+\u624B\u7ED8\u8F6E\u5ED3\u71C3\u70E7" },
  P2: { id: "P2", name: "Smoke \u5361\u901A\u70DF\u96FE", kind: "element", desc: "\u70DF\u56E2\u4E0A\u98D8\u53D8\u5927\u53D8\u6DE1" },
  P3: { id: "P3", name: "Lightning \u95EA\u7535\u7535\u5F27", kind: "element", desc: "\u9012\u5F52\u4E2D\u70B9\u4F4D\u79FB+\u5206\u53C9+\u8F89\u5149" },
  P4: { id: "P4", name: "Liquid \u6DB2\u4F53\u6D41\u52A8", kind: "element", desc: "\u7C98\u7A20\u6DB2\u6EF4+\u7C98\u4E1D+\u9AD8\u5149" },
  P5: { id: "P5", name: "LightLeak \u955C\u5934\u5149\u6655", kind: "screen", desc: "\u6696\u8272\u5149\u6591\u6F02\u6D6E\u8109\u51B2" },
  P6: { id: "P6", name: "Weather \u96EA\u82B1\u96E8\u6EF4", kind: "screen", desc: "\u89C6\u5DEE\u96EA\u82B1/\u659C\u5411\u96E8\u6EF4" },
  // ===== 扭曲 D =====
  D1: { id: "D1", name: "Bulge \u51F8\u8D77", kind: "element", desc: "\u533A\u57DF\u5411\u5916\u9F13\u8D77\u626D\u66F2" },
  D2: { id: "D2", name: "WaveWarp \u6CE2\u6D6A\u626D\u66F2", kind: "element", desc: "\u6B63\u5F26\u6CE2\u5F62\u626D\u66F2\u4F20\u64AD" },
  D3: { id: "D3", name: "TurbulentDisplace \u6E4D\u6D41", kind: "element", desc: "\u5206\u5F62\u566A\u58F0\u6709\u673A\u626D\u66F2" },
  D4: { id: "D4", name: "Twirl \u6F29\u6DA1", kind: "element", desc: "\u4E2D\u5FC3\u5FEB\u8FB9\u7F18\u6162\u65CB\u8F6C\u626D\u66F2" },
  D5: { id: "D5", name: "BendIt \u5F2F\u66F2", kind: "element", desc: "\u67D4\u6027\u5F2F\u66F2\u5F27\u957F\u5B88\u6052" },
  // ===== 后处理时间 TM =====
  TM1: { id: "TM1", name: "Echo \u6B8B\u5F71", kind: "element", desc: "\u8FD0\u52A8\u7269\u4F53\u591A\u5E27\u534A\u900F\u660E\u53E0\u52A0" },
  TM2: { id: "TM2", name: "MotionBlur \u8FD0\u52A8\u6A21\u7CCA", kind: "element", desc: "\u6CBF\u8FD0\u52A8\u65B9\u5411\u6A21\u7CCA\u62D6\u5C3E" },
  TM3: { id: "TM3", name: "PosterizeTime \u62BD\u5E27", kind: "screen", desc: "\u52A8\u753B\u964D\u5E27\u5B9A\u683C\u6548\u679C" },
  TM4: { id: "TM4", name: "TimeDisplace \u65F6\u95F4\u7F6E\u6362", kind: "element", desc: "\u6309\u4EAE\u5EA6\u65BD\u52A0\u65F6\u95F4\u504F\u79FB" },
  TM5: { id: "TM5", name: "WideTime \u5BBD\u65F6\u95F4", kind: "element", desc: "\u6CBF\u8DEF\u5F84\u7B49\u8DDD\u8FD0\u52A8\u8F68\u8FF9\u6B8B\u5F71" },
  // ===== 表达式 EX =====
  EX1: { id: "EX1", name: "loopOut \u5FAA\u73AF", kind: "element", desc: "cycle/pingpong/offset \u5FAA\u73AF" },
  EX2: { id: "EX2", name: "wiggle \u6296\u52A8", kind: "element", desc: "\u5C5E\u6027\u968F\u673A\u6296\u52A8\u8868\u8FBE\u5F0F" },
  EX3: { id: "EX3", name: "linear \u8303\u56F4\u6620\u5C04", kind: "element", desc: "\u8F93\u5165\u8F93\u51FA\u7EBF\u6027\u6620\u5C04" },
  EX4: { id: "EX4", name: "ExpressionControls \u63A7\u4EF6", kind: "element", desc: "\u6ED1\u5757/\u989C\u8272/\u590D\u9009\u6846\u63A7\u4EF6" },
  // ===== 装饰 DC =====
  DC1: { id: "DC1", name: "Spiral \u87BA\u65CB\u7EBF", kind: "element", desc: "\u963F\u57FA\u7C73\u5FB7\u87BA\u65CB\u65CB\u51FA\u751F\u957F" },
  DC2: { id: "DC2", name: "Firework \u793C\u82B1", kind: "element", desc: "\u5F69\u8272\u788E\u7247\u56DB\u6563+\u65CB\u8F6C+\u6DE1\u51FA" },
  DC3: { id: "DC3", name: "Bubbles \u6C14\u6CE1", kind: "element", desc: "\u6C14\u6CE1\u6F02\u6D6E\u4E0A\u5347+\u547C\u5438" },
  DC4: { id: "DC4", name: "LongShadow \u957F\u9634\u5F71", kind: "element", desc: "\u56FA\u5B9A\u65B9\u5411\u534A\u900F\u660E\u957F\u6295\u5F71" },
  DC5: { id: "DC5", name: "ArrowStyle \u7BAD\u5934\u7EC4", kind: "element", desc: "\u5F2F\u66F2/\u56DE\u65CB/\u53CC\u5934/\u865A\u7EBF/\u5F39\u7C27/\u6CE2\u6D6A\u7BAD\u5934" },
  // ===== 风格化 SF =====
  SF1: { id: "SF1", name: "Posterize \u8272\u8C03\u5206\u79BB", kind: "screen", desc: "\u989C\u8272\u91CF\u5316\u8272\u5757\u5316" },
  SF2: { id: "SF2", name: "FindEdges \u67E5\u627E\u8FB9\u7F18", kind: "screen", desc: "Sobel \u7B97\u5B50\u7EBF\u7A3F\u63D0\u53D6" },
  SF3: { id: "SF3", name: "Mosaic \u9A6C\u8D5B\u514B", kind: "screen", desc: "\u50CF\u7D20\u5316\u8272\u5757\u6A21\u7CCA" },
  SF4: { id: "SF4", name: "MotionTile \u8FD0\u52A8\u5E73\u94FA", kind: "screen", desc: "\u955C\u50CF\u91CD\u590D\u65E0\u9650\u6EDA\u52A8" }
};
function isValidEffect(id) {
  return !!id && id in EFFECTS;
}

// src/renderer/engine/primitives/shapeOps.ts
function puckerBloat(pts, amount, center) {
  if (pts.length < 3 || Math.abs(amount) < 1e-3) return pts.slice();
  const cx = center?.[0] ?? pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = center?.[1] ?? pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const toCx = cx - mx, toCy = cy - my;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const px = -dy / L, py = dx / L;
    let ctrlX, ctrlY;
    if (amount > 0) {
      ctrlX = mx - toCx * amount * 0.4 + px * amount * Math.min(L, 60) * 0.3;
      ctrlY = my - toCy * amount * 0.4 + py * amount * Math.min(L, 60) * 0.3;
    } else {
      const m = Math.abs(amount);
      ctrlX = mx - px * m * Math.min(L, 50) * 0.35 + toCx * m * 0.15;
      ctrlY = my - py * m * Math.min(L, 50) * 0.35 + toCy * m * 0.15;
    }
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      const qx = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * ctrlX + t * t * b[0];
      const qy = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * ctrlY + t * t * b[1];
      out.push([qx, qy]);
    }
  }
  return out;
}
function twistPath(pts, amount, center, falloff) {
  if (pts.length < 2 || Math.abs(amount) < 1e-3) return pts.slice();
  const cx = center?.[0] ?? pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = center?.[1] ?? pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let maxD = 0;
  for (const p of pts) maxD = Math.max(maxD, Math.hypot(p[0] - cx, p[1] - cy));
  const f = falloff ?? Math.max(30, maxD * 0.6);
  const rad = amount * Math.PI / 180;
  return pts.map((p) => {
    const dx = p[0] - cx, dy = p[1] - cy;
    const d = Math.hypot(dx, dy);
    const angle = rad * Math.exp(-(d * d) / (2 * f * f));
    const cos = Math.cos(angle), sin = Math.sin(angle);
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
  });
}
function zigzagPath(pts, size, density = 3, seed = 1) {
  if (pts.length < 2 || size < 1e-3) return pts.slice();
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const n = Math.max(2, Math.ceil(density));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const dir = k % 2 === 0 ? 1 : -1;
      const jitterPos = (hash01(seed + i * 100 + k) - 0.5) * 0.15;
      const jitterH = 0.85 + hash01(seed + i * 100 + k + 50) * 0.3;
      const px = a[0] + dx * (t + jitterPos);
      const py = a[1] + dy * (t + jitterPos);
      out.push([px + nx * size * dir * jitterH, py + ny * size * dir * jitterH]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function wiggleTransform(t, seed, posAmp, rotAmp, scaleAmp, freq) {
  const ph = t * freq * Math.PI * 2;
  return {
    x: Math.sin(ph + seed) * posAmp.x,
    y: Math.cos(ph * 1.3 + seed * 1.7) * posAmp.y,
    rot: Math.sin(ph * 0.9 + seed * 2.1) * rotAmp,
    scale: 1 + Math.sin(ph * 1.1 + seed * 0.7) * scaleAmp
  };
}
function spiralPts(cx, cy, maxR, turns, progress = 1, segs = 120) {
  const pts = [];
  const total = Math.max(1, segs);
  const end = Math.floor(total * Math.max(0.05, Math.min(1, progress)));
  for (let i = 0; i <= end; i++) {
    const t = i / total;
    const a = t * turns * Math.PI * 2;
    const r = t * maxR;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}
function generateLightning(from, to, detail, seed, depth = 0) {
  const mid = [
    (from[0] + to[0]) / 2 + (hash01(seed + depth) - 0.5) * detail,
    (from[1] + to[1]) / 2 + (hash01(seed + depth + 100) - 0.5) * detail
  ];
  if (detail < 4 || depth > 6) return [from, to];
  const left = generateLightning(from, mid, detail * 0.55, seed + 1, depth + 1);
  const right = generateLightning(mid, to, detail * 0.55, seed + 2, depth + 1);
  return [...left, ...right.slice(1)];
}
function lightningBranches(main2, count, seed) {
  const branches = [];
  if (main2.length < 4) return branches;
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(2 + hash01(seed + i * 13) * (main2.length - 4));
    const start = main2[idx];
    const dx = main2[Math.min(idx + 1, main2.length - 1)][0] - main2[Math.max(0, idx - 1)][0];
    const dy = main2[Math.min(idx + 1, main2.length - 1)][1] - main2[Math.max(0, idx - 1)][1];
    const ang = Math.atan2(dy, dx) + (hash01(seed + i * 17) - 0.5) * 1.8;
    const len = 30 + hash01(seed + i * 23) * 80;
    const end = [start[0] + Math.cos(ang) * len, start[1] + Math.sin(ang) * len];
    branches.push(generateLightning(start, end, len * 0.4, seed + i * 31));
  }
  return branches;
}

// src/renderer/engine/motion/director.ts
var IDLE = { active: false, scaleX: 1, scaleY: 1, x: 0, y: 0, alpha: 1, rot: 0, drawProgress: 1, extra: {} };
var WINDOW = {
  A1: 1.2,
  A2: 0.7,
  A4: 0.9,
  A8: 0.5,
  A9: 1,
  A10: 0.9,
  B1: 0.9,
  B2: 0.9,
  B4: 0.7,
  B6: 0.6,
  B7: 1.2,
  B8: 1,
  B9: 0.8,
  B11: 2,
  // 形状操作
  A11: 1,
  C1: 1,
  C2: 0.8,
  C3: 1.2,
  C4: 0.8,
  C7: 0.5,
  C8: 0.8,
  // 文字
  T1: 1.5,
  T2: 1.2,
  T3: 2,
  T4: 1,
  T5: 2,
  T6: 1.2,
  T7: 1.2,
  // 转场
  TR1: 0.8,
  TR2: 0.8,
  TR3: 0.7,
  TR4: 0.8,
  TR5: 0.7,
  TR6: 0.4,
  TR7: 0.9,
  // 粒子
  P1: 3,
  P2: 3,
  P3: 0.6,
  P4: 2,
  P6: 5,
  // 扭曲
  D1: 1,
  D2: 2,
  D3: 2,
  D4: 1.5,
  D5: 1,
  // 时间
  TM1: 1.5,
  TM2: 0.5,
  TM4: 1,
  TM5: 1.5,
  // 装饰
  DC1: 1.2,
  DC2: 1,
  DC3: 4,
  DC4: 0.8,
  DC5: 1
};
var CONTINUOUS = /* @__PURE__ */ new Set([
  "A6",
  "B5",
  "B10",
  "B12",
  "C5",
  "C6",
  // WigglePaths / WiggleTransform 持续
  "P1",
  "P2",
  "P4",
  "P6",
  // 粒子持续
  "D2",
  "D3",
  // 波浪/湍流持续
  "EX1",
  "EX2",
  // 循环/抖动持续
  "DC3"
  // 气泡持续
]);
var SCREEN_KINDS = /* @__PURE__ */ new Set([
  "A5",
  "A10",
  "B8",
  "B12",
  "TR1",
  "TR2",
  "TR3",
  "TR4",
  "TR5",
  "TR6",
  "TR7",
  "P5",
  "P6",
  "TM3",
  "SF1",
  "SF2",
  "SF3",
  "SF4"
]);
var CAMERA_KINDS = /* @__PURE__ */ new Set(["A7", "B11", "TR3"]);
function seedOf(node, action) {
  return node.id.length * 100 + node.layer * 7 + action.charCodeAt(0) * 31 + (action.charCodeAt(1) || 0);
}
function nodeWorldOffset(project, nodeId, t) {
  const kfs = project.timeline.keyframes.filter((k) => k.nodeId === nodeId).sort((a, b) => a.t - b.t);
  if (!kfs.length) return { x: 0, y: 0 };
  let x = 0, y = 0, found = false;
  for (let i = 0; i < kfs.length; i++) {
    const k = kfs[i];
    const kp = k.props ?? {};
    if (t < k.t) {
      const prev = kfs[i - 1];
      if (prev) {
        const pp = prev.props ?? {};
        const p = Ease.easeInOutCubic((t - prev.t) / (k.t - prev.t || 1));
        x = lerp3(num(pp.x, 0), num(kp.x, 0), p);
        y = lerp3(num(pp.y, 0), num(kp.y, 0), p);
      } else {
        x = num(kp.x, 0);
        y = num(kp.y, 0);
      }
      found = true;
      break;
    }
    x = num(kp.x, 0);
    y = num(kp.y, 0);
    found = true;
  }
  if (!found) return { x: 0, y: 0 };
  return { x, y };
}
function applyExpressions(s, keyframe, t, seed) {
  if (keyframe.wiggle) {
    const { freq = 2, amp = 10, seed: wSeed = seed } = keyframe.wiggle;
    s.x += Math.sin(t * freq * Math.PI * 2 + wSeed) * amp;
    s.y += Math.cos(t * freq * Math.PI * 2 * 0.83 + wSeed * 1.7) * amp * 0.7;
  }
  if (keyframe.loopOut) {
    const { mode = "cycle" } = keyframe.loopOut;
    if (mode === "pingpong") {
      const ph = t * 0.5 % 2;
      const p = ph < 1 ? ph : 2 - ph;
      s.extra.loopP = p;
    } else if (mode === "offset") {
      s.extra.loopP = t * 0.5;
    } else {
      s.extra.loopP = t * 0.5 % 1;
    }
  }
}
function applyEffect(id, node, t, t0, keyframe) {
  const s = { ...IDLE, active: true, extra: {} };
  const g = node.geometry;
  const seed = seedOf(node, id);
  const dur = WINDOW[id] ?? 1;
  const elapsed = t - t0;
  const p = dur > 0 ? clamp01(elapsed / dur) : 0;
  s.extra.elapsed = elapsed;
  s.extra.t0 = t0;
  s.extra.actionId = id;
  if (keyframe) applyExpressions(s, keyframe, t, seed);
  switch (id) {
    case "A1": {
      s.drawProgress = Ease.easeInOutCubic(p);
      s.alpha = clamp01(p * 5);
      break;
    }
    case "A2": {
      const sp = dampedSpring(p, { zeta: 0.55 });
      s.scaleX = s.scaleY = sp;
      s.alpha = clamp01(p * 6);
      break;
    }
    case "A4": {
      const burst = dampedSpring(p, { zeta: 0.45 });
      s.scaleX = s.scaleY = burst * (1 + 0.1 * Math.sin(p * Math.PI));
      s.alpha = clamp01(p * 6);
      s.extra.burst = p;
      s.extra.burstDir = node.layer % 2 === 0 ? 1 : -1;
      break;
    }
    case "A6": {
      const ph = elapsed * 2 * Math.PI * 0.8 + seed;
      s.scaleX = 1 + Math.sin(ph) * 0.016;
      s.scaleY = 1 + Math.sin(ph + 0.7) * 0.016;
      s.rot = Math.sin(ph * 0.5 + seed) * 0.5;
      break;
    }
    case "A8": {
      const decay = 1 - p;
      s.x = Math.sin(p * Math.PI * 2 * 6) * 6 * decay;
      s.y = Math.cos(p * Math.PI * 2 * 5) * 5 * decay;
      s.rot = Math.sin(p * Math.PI * 2 * 4) * 2.5 * decay;
      s.extra.redGlow = decay;
      break;
    }
    case "A9": {
      s.extra.scanRow = Math.min(3, Math.floor(p * 4));
      s.extra.scanP = p;
      break;
    }
    case "B1": {
      const spring = dampedSpring(p, { zeta: 0.55 });
      const squash = Math.sin(p * Math.PI * 2) * 0.14 * (1 - p * 0.4);
      s.scaleX = spring + squash;
      s.scaleY = spring - squash;
      s.alpha = clamp01(p * 6);
      break;
    }
    case "B2": {
      s.extra.scan = Ease.easeOutCubic(p);
      break;
    }
    case "B4": {
      s.extra.burst = p;
      break;
    }
    case "B5": {
      const depth = 1 + node.layer * 0.12;
      const ph = elapsed * 0.6 + seed * 0.4;
      s.x = Math.sin(ph) * 10 * depth;
      s.y = Math.cos(ph * 1.3 + seed) * 6 * depth;
      s.rot = Math.sin(ph * 0.7) * 0.8;
      break;
    }
    case "B6": {
      s.extra.ripple = p;
      break;
    }
    case "B7": {
      const v = parseFloat(node.label);
      if (!isNaN(v)) {
        const dec = (node.label.split(".")[1] || "").length;
        const cur = v * Ease.easeOutCubic(p);
        s.extra.text = dec > 0 ? cur.toFixed(dec) : String(Math.round(cur));
        if (p >= 1) s.extra.text = node.label;
      }
      break;
    }
    case "B9": {
      s.extra.morph = Ease.easeInOutCubic(p);
      break;
    }
    case "B10": {
      s.extra.glow = 0.55 + 0.45 * Math.sin(elapsed * 2 * Math.PI * 0.9 + seed);
      break;
    }
    case "A5":
      s.scaleX = s.scaleY = 1 + 0.02 * Math.sin(elapsed * Math.PI * 2 * 0.6);
      break;
    case "A11": {
      const tp = node.trimPaths;
      if (tp) {
        s.extra.trimPaths = {
          start: lerp3(tp.start, tp.end, Ease.easeInOutCubic(p)),
          end: tp.end,
          offset: tp.offset ?? 0
        };
      } else {
        s.extra.trimPaths = { start: 0, end: Ease.easeInOutCubic(p), offset: 0 };
      }
      s.drawProgress = 1;
      break;
    }
    case "C1": {
      const amount = node.puckerBloat?.amount ?? 0.6;
      s.extra.puckerBloat = amount * Math.sin(p * Math.PI);
      break;
    }
    case "C2": {
      const offset = node.style?.offsetPath ?? 15;
      s.extra.offsetPath = offset * Math.sin(p * Math.PI);
      break;
    }
    case "C3": {
      const amount = node.twist?.amount ?? 180;
      s.extra.twist = amount * Ease.easeInOutCubic(p);
      s.extra.twistFalloff = node.twist?.falloff;
      break;
    }
    case "C4": {
      const size = node.zigzag?.size ?? 8;
      s.extra.zigzag = { size: size * Ease.easeOutCubic(p), density: node.zigzag?.density ?? 3 };
      break;
    }
    case "C5": {
      const cfg = node.wigglePaths ?? { amount: 4, frequency: 2 };
      s.extra.wigglePaths = {
        amount: cfg.amount,
        frequency: cfg.frequency,
        seed: cfg.seed ?? seed
      };
      break;
    }
    case "C6": {
      const cfg = node.wiggleTransform;
      if (cfg) {
        const w = wiggleTransform(
          elapsed,
          seed,
          cfg.position ?? { x: 4, y: 3 },
          cfg.rotation ?? 2,
          cfg.scale ?? 0.03,
          cfg.frequency ?? 1.5
        );
        s.x += w.x;
        s.y += w.y;
        s.rot += w.rot;
        s.scaleX *= w.scale;
        s.scaleY *= w.scale;
      }
      break;
    }
    case "C7": {
      const r = node.repeater;
      if (r) {
        s.extra.repeater = {
          count: r.count,
          position: r.position ?? { x: 30, y: 0 },
          rotation: r.rotation ?? 0,
          scale: r.scale ?? 1,
          opacity: r.opacity ?? 1,
          progress: Ease.easeOutCubic(p)
        };
      }
      break;
    }
    case "C8": {
      s.extra.gradientProgress = p;
      break;
    }
    case "T1":
    case "T2":
    case "T3":
    case "T4":
    case "T5":
    case "T6":
    case "T7": {
      s.extra.textAnim = {
        action: id,
        elapsed,
        config: node.textAnimation ?? {}
      };
      break;
    }
    case "D1": {
      s.extra.distort = {
        kind: "bulge",
        amount: (node.style?.distort?.amount ?? 0.4) * Math.sin(p * Math.PI),
        radius: node.style?.distort?.radius ?? Math.max(g.w, g.h) * 0.6
      };
      break;
    }
    case "D2": {
      s.extra.distort = {
        kind: "waveWarp",
        amount: node.style?.distort?.amount ?? 6,
        frequency: node.style?.distort?.frequency ?? 0.03
      };
      break;
    }
    case "D3": {
      s.extra.distort = {
        kind: "turbulentDisplace",
        amount: node.style?.distort?.amount ?? 4,
        frequency: node.style?.distort?.frequency ?? 0.01,
        seed
      };
      break;
    }
    case "D4": {
      s.extra.distort = {
        kind: "twirl",
        amount: (node.style?.distort?.amount ?? Math.PI) * Ease.easeInOutCubic(p),
        radius: node.style?.distort?.radius ?? Math.max(g.w, g.h) * 0.5
      };
      break;
    }
    case "D5": {
      s.extra.distort = {
        kind: "bendIt",
        amount: (node.style?.distort?.amount ?? 30) * Math.sin(p * Math.PI)
      };
      break;
    }
    case "TM1": {
      s.extra.echo = { count: 5, delay: 0.06, decay: 0.7 };
      break;
    }
    case "TM2": {
      s.extra.motionBlur = { strength: 0.8 * (1 - p) };
      break;
    }
    case "TM4": {
      s.extra.timeDisplace = p;
      break;
    }
    case "TM5": {
      s.extra.wideTime = { count: 4, spacing: 0.15, progress: p };
      break;
    }
    case "EX1": {
      break;
    }
    case "EX2": {
      break;
    }
    case "DC1": {
      s.extra.spiral = {
        turns: node.spiral?.turns ?? 3,
        progress: Ease.easeInOutCubic(p)
      };
      break;
    }
    case "DC2": {
      s.extra.firework = { progress: p };
      break;
    }
    case "DC3": {
      s.extra.bubbles = {
        count: node.bubbles?.count ?? 10,
        sizeMin: node.bubbles?.sizeMin ?? 5,
        sizeMax: node.bubbles?.sizeMax ?? 25,
        riseSpeed: node.bubbles?.riseSpeed ?? 0.5
      };
      break;
    }
    case "DC4": {
      const ls = node.style?.longShadow;
      s.extra.longShadow = {
        angle: ls?.angle ?? 45,
        length: (ls?.length ?? 40) * Ease.easeOutCubic(p),
        color: ls?.color ?? "rgba(42,38,32,0.15)"
      };
      break;
    }
    case "DC5": {
      s.extra.arrowStyle = keyframe?.props?.arrowStyle ?? "curved";
      break;
    }
    case "P1": {
      s.extra.flame = {
        height: node.flame?.height ?? g.h,
        width: node.flame?.width ?? g.w,
        count: node.flame?.count ?? 8,
        intensity: node.flame?.intensity ?? 1
      };
      break;
    }
    case "P2": {
      s.extra.smoke = {
        count: node.smoke?.count ?? 5,
        size: node.smoke?.size ?? 20,
        riseSpeed: node.smoke?.riseSpeed ?? 0.5
      };
      break;
    }
    case "P3": {
      s.extra.lightning = {
        detail: node.lightning?.detail ?? 40,
        branches: node.lightning?.branches ?? 3,
        flickerRate: node.lightning?.flickerRate ?? 12
      };
      break;
    }
    case "P4": {
      s.extra.liquid = {
        dropCount: node.liquid?.dropCount ?? 5,
        dropSize: node.liquid?.dropSize ?? 10,
        speed: node.liquid?.speed ?? 0.8
      };
      break;
    }
    default:
      break;
  }
  return s;
}
function resolveNodeEffect(project, node, t) {
  const kfs = project.timeline.keyframes.filter((k) => k.nodeId === node.id && isValidEffect(k.action) && !SCREEN_KINDS.has(k.action) && !CAMERA_KINDS.has(k.action)).sort((a, b) => a.t - b.t);
  if (!kfs.length) return { ...IDLE, extra: {} };
  const activeEffects = [];
  for (const k of kfs) {
    const id = k.action;
    const dur = WINDOW[id] ?? 1;
    if (t < k.t) continue;
    if (t >= k.t + dur && !CONTINUOUS.has(id)) continue;
    activeEffects.push({ id, kf: k });
  }
  if (!activeEffects.length) return { ...IDLE, extra: {} };
  let result = { ...IDLE, active: true, extra: {} };
  for (const ae of activeEffects) {
    const state = applyEffect(ae.id, node, t, ae.kf.t, ae.kf);
    result.scaleX *= state.scaleX;
    result.scaleY *= state.scaleY;
    result.x += state.x;
    result.y += state.y;
    result.alpha *= state.alpha;
    result.rot += state.rot;
    if (state.drawProgress < result.drawProgress || result === IDLE) {
      result.drawProgress = state.drawProgress;
    }
    Object.assign(result.extra, state.extra);
  }
  result.active = true;
  return result;
}
function resolveScreen(project, t) {
  const out = { dust: false };
  for (const k of project.timeline.keyframes) {
    if (!isValidEffect(k.action)) continue;
    const id = k.action;
    const node = project.nodes.find((n) => n.id === k.nodeId);
    if (!node) continue;
    const t0 = k.t;
    const p = clamp01((t - t0) / (WINDOW[id] ?? 1));
    if (t < t0) continue;
    const isCont = CONTINUOUS.has(id);
    if (t >= t0 + (WINDOW[id] ?? 1) && !isCont) continue;
    switch (id) {
      case "A5": {
        const off = nodeWorldOffset(project, node.id, t);
        out.spotlight = {
          cx: node.geometry.x + node.geometry.w / 2 + off.x,
          cy: node.geometry.y + node.geometry.h / 2 + off.y,
          r: Math.max(node.geometry.w, node.geometry.h) * (0.9 + p * 0.9),
          dim: clamp01(p * 1.6) * 0.62
        };
        break;
      }
      case "A10":
        out.inkWipe = { p, seed: seedOf(node, id) };
        break;
      case "B8":
        out.shapeWipe = { p, seed: seedOf(node, id) };
        break;
      case "B11":
        out.speedLines = { p, seed: seedOf(node, id) };
        break;
      case "B12":
        out.dust = true;
        break;
      case "TR1": {
        const w = k.transition?.wipe;
        out.wipe = {
          direction: w?.direction ?? "left",
          progress: w?.progress ?? p,
          seed: seedOf(node, id)
        };
        break;
      }
      case "TR2": {
        const f = k.transition?.fade;
        out.fade = { progress: f?.progress ?? p, direction: f?.direction ?? "out" };
        break;
      }
      case "TR3": {
        const z = k.transition?.zoom;
        out.zoomTransition = { progress: z?.progress ?? p, direction: z?.direction ?? "out" };
        break;
      }
      case "TR4": {
        const ir = k.transition?.iris;
        out.iris = {
          shape: ir?.shape ?? "circle",
          progress: ir?.progress ?? p,
          opening: p < 0.5,
          seed: seedOf(node, id)
        };
        break;
      }
      case "TR5": {
        const sl = k.transition?.slide;
        out.slide = {
          direction: sl?.direction ?? "left",
          progress: sl?.progress ?? p,
          mode: sl?.mode ?? "push",
          seed: seedOf(node, id)
        };
        break;
      }
      case "TR6": {
        const gl = k.transition?.glitch;
        out.glitch = {
          intensity: gl?.intensity ?? Math.sin(p * Math.PI),
          sliceCount: gl?.sliceCount ?? 8,
          rgbShift: gl?.rgbShift ?? 12,
          seed: seedOf(node, id)
        };
        break;
      }
      case "TR7": {
        const bw = k.transition?.brushWipe;
        out.brushWipe = {
          progress: bw?.progress ?? p,
          width: bw?.width ?? 120,
          path: bw?.path ?? "line",
          seed: seedOf(node, id)
        };
        break;
      }
      case "P5": {
        out.lightLeaks = { count: 4, intensity: 1 };
        break;
      }
      case "P6": {
        out.weather = {
          kind: node.weather?.kind ?? "snow",
          count: node.weather?.count ?? 60,
          speed: node.weather?.speed ?? 1,
          wind: node.weather?.wind ?? 0.3
        };
        break;
      }
    }
  }
  if (project.timeline.posterizeTime) {
    out.posterizeTime = project.timeline.posterizeTime;
  }
  return out;
}
function resolveCamera(project, t, base = { zoom: 1, x: 0, y: 0 }) {
  const W = project.canvas.width, H = project.canvas.height;
  let cam = { ...base };
  let hasCam = false;
  for (const k of project.timeline.keyframes) {
    if (!isValidEffect(k.action)) continue;
    const id = k.action;
    const t0 = k.t;
    const p = clamp01((t - t0) / (WINDOW[id] ?? 1));
    if (t < t0 || t >= t0 + (WINDOW[id] ?? 1)) continue;
    const node = project.nodes.find((n) => n.id === k.nodeId);
    if (id === "A7" && node) {
      const off = nodeWorldOffset(project, node.id, t);
      const cx = node.geometry.x + node.geometry.w / 2 + off.x;
      const cy = node.geometry.y + node.geometry.h / 2 + off.y;
      const e = Ease.easeInOutCubic(p);
      cam.zoom = lerp3(1, 1.18, e);
      cam.x = (cx - W / 2) * 0.5 * e;
      cam.y = (cy - H / 2) * 0.5 * e;
      hasCam = true;
    } else if (id === "B11") {
      const ang = (t - t0) * 0.9;
      cam.x = W * 0.045 * Math.cos(ang);
      cam.y = H * 0.028 * Math.sin(ang);
      cam.zoom = lerp3(1, 1.08, Ease.easeInOutCubic(p));
      hasCam = true;
    } else if (id === "TR3") {
      const z = k.transition?.zoom;
      const dir = z?.direction ?? "out";
      const zp = z?.progress ?? p;
      if (dir === "out") {
        cam.zoom = 1 + Ease.easeInOutCubic(zp) * 2;
      } else {
        cam.zoom = 0.3 + dampedSpring(zp, { zeta: 0.7 }) * 0.7;
      }
      hasCam = true;
    }
  }
  return hasCam ? cam : { ...base };
}
function lerp3(a, b, t) {
  return a + (b - a) * t;
}
function num(v, d) {
  return typeof v === "number" ? v : d;
}

// src/renderer/engine/primitives/distort.ts
function bulge(pts, center, radius, amount) {
  if (pts.length < 2 || Math.abs(amount) < 1e-3) return pts.slice();
  return pts.map((p) => {
    const dx = p[0] - center[0], dy = p[1] - center[1];
    const d = Math.hypot(dx, dy);
    if (d >= radius) return p;
    const distortion = Math.pow(1 - d / radius, 2) * amount;
    return [p[0] + dx * distortion, p[1] + dy * distortion];
  });
}
function waveWarp(pts, t, amplitude, frequency, speed, direction = 0) {
  if (pts.length < 2 || amplitude < 1e-3) return pts.slice();
  const cos = Math.cos(direction), sin = Math.sin(direction);
  return pts.map((p) => {
    const proj = p[0] * cos + p[1] * sin;
    const offset = Math.sin(proj * frequency + t * speed) * amplitude;
    return [p[0] - sin * offset, p[1] + cos * offset];
  });
}
function turbulentDisplace(pts, t, amplitude, frequency, seed = 1, octaves = 4) {
  if (pts.length < 2 || amplitude < 1e-3) return pts.slice();
  return pts.map((p, i) => {
    let nx = 0, ny = 0;
    for (let oct = 0; oct < octaves; oct++) {
      const freq = Math.pow(2, oct) * frequency;
      const amp = amplitude / Math.pow(2, oct);
      nx += Math.sin(p[0] * freq + seed + t * 0.8) * Math.cos(p[1] * freq * 0.7 + seed * 1.3 + t * 0.6) * amp;
      ny += Math.cos(p[0] * freq * 0.8 + seed * 1.7 + t * 0.5) * Math.sin(p[1] * freq + seed * 2.1 + t * 0.7) * amp * 0.7;
    }
    return [p[0] + nx, p[1] + ny];
  });
}
function twirl(pts, center, radius, amount) {
  if (pts.length < 2 || Math.abs(amount) < 1e-3) return pts.slice();
  return pts.map((p) => {
    const dx = p[0] - center[0], dy = p[1] - center[1];
    const d = Math.hypot(dx, dy);
    if (d >= radius) return p;
    const angle = amount * Math.exp(-(d * d) / (2 * radius * radius * 0.25));
    const cos = Math.cos(angle), sin = Math.sin(angle);
    return [center[0] + dx * cos - dy * sin, center[1] + dx * sin + dy * cos];
  });
}
function bendIt(pts, amount, axis = "x", bounds) {
  if (pts.length < 2 || Math.abs(amount) < 1e-3) return pts.slice();
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
  if (bounds) {
    minY = bounds.y;
    maxY = bounds.y + bounds.h;
    minX = bounds.x;
    maxX = bounds.x + bounds.w;
  } else {
    for (const p of pts) {
      minX = Math.min(minX, p[0]);
      maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
  }
  const totalH = axis === "x" ? maxY - minY || 1 : maxX - minX || 1;
  return pts.map((p) => {
    const t = axis === "x" ? (p[1] - minY) / totalH : (p[0] - minX) / totalH;
    const bend = Math.sin(t * Math.PI) * amount;
    return axis === "x" ? [p[0] + bend, p[1]] : [p[0], p[1] + bend];
  });
}
function applyDistorts(pts, configs, t) {
  let result = pts;
  for (const c of configs) {
    switch (c.kind) {
      case "bulge":
        result = bulge(result, c.center ?? centroid(result), c.radius ?? 80, c.amount);
        break;
      case "waveWarp":
        result = waveWarp(result, t, c.amount, c.frequency ?? 0.02, 3);
        break;
      case "turbulentDisplace":
        result = turbulentDisplace(result, t, c.amount, c.frequency ?? 8e-3, c.seed ?? 1);
        break;
      case "twirl":
        result = twirl(result, c.center ?? centroid(result), c.radius ?? 100, c.amount);
        break;
      case "bendIt":
        result = bendIt(result, c.amount);
        break;
    }
  }
  return result;
}
function centroid(pts) {
  let sx = 0, sy = 0;
  for (const p of pts) {
    sx += p[0];
    sy += p[1];
  }
  return [sx / pts.length, sy / pts.length];
}

// src/renderer/engine/effects/flame.ts
function drawFlame(ctx, p) {
  const {
    x,
    y,
    width,
    height,
    count = 8,
    intensity = 1,
    seed = 1,
    t,
    scale = 1
  } = p;
  const N = count;
  ctx.save();
  for (let i = 0; i < N; i++) {
    const s = seed + i * 37;
    const frac = i / Math.max(1, N - 1);
    const baseY = y + Math.sin(t * 3.2 + s) * 4 * scale;
    const h = height * (0.4 + hash01(s) * 0.6) * (1 - frac * 0.3) * intensity;
    const w = width * (0.15 + hash01(s + 1) * 0.2) * (1 - frac * 0.4);
    const wobbleX = Math.sin(t * 5 + s * 2) * width * 0.08;
    const cx = x + wobbleX + (hash01(s + 2) - 0.5) * width * 0.6;
    const alpha = (1 - frac * 0.85) * 0.75 * intensity;
    const r = Math.round(232 + (192 - 232) * frac);
    const g = Math.round(150 + (57 - 150) * frac);
    const b = Math.round(60 + (43 - 60) * frac);
    const color = `rgba(${r},${g},${b},${alpha})`;
    const topY = baseY - h;
    const leftX = cx - w / 2;
    const rightX = cx + w / 2;
    const tipWobble = Math.sin(t * 7 + s) * w * 0.3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(leftX, baseY);
    ctx.quadraticCurveTo(cx - w * 0.3, baseY - h * 0.5, cx + tipWobble, topY);
    ctx.quadraticCurveTo(cx + w * 0.3, baseY - h * 0.5, rightX, baseY);
    ctx.closePath();
    ctx.fill();
    if (frac < 0.7) {
      const pts = [
        [leftX, baseY],
        [cx - w * 0.2, baseY - h * 0.4],
        [cx + tipWobble * 0.5, topY + h * 0.1],
        [cx + tipWobble, topY],
        [cx + w * 0.2, baseY - h * 0.4],
        [rightX, baseY]
      ];
      handLine(ctx, pts, {
        progress: 1,
        seed: s,
        width: 1.2 * scale,
        color: `rgba(${Math.min(255, r + 40)},${Math.min(255, g + 30)},${b + 10},${alpha * 0.6})`,
        scale,
        roughness: 1,
        doubleStroke: false
      });
    }
  }
  const coreN = Math.floor(N * 1.5);
  for (let i = 0; i < coreN; i++) {
    const s = seed + 500 + i * 13;
    const cx = x + (hash01(s) - 0.5) * width * 0.7;
    const cy = y - hash01(s + 1) * height * 0.15;
    const rx = (2 + hash01(s + 2) * 4) * scale;
    const ry = (3 + hash01(s + 3) * 5) * scale;
    ctx.fillStyle = `rgba(248,200,100,${0.5 + hash01(s + 4) * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// src/renderer/engine/effects/smoke.ts
function drawSmoke(ctx, p) {
  const {
    x,
    y,
    width,
    height,
    count = 6,
    seed = 1,
    t,
    scale = 1,
    intensity = 1
  } = p;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const s = seed + i * 41;
    const life = (t * 0.35 + hash01(s) * 1.5) % 1;
    const rise = life * height;
    const drift = Math.sin(t * 1.2 + s * 3) * width * 0.15;
    const cx = x + drift + (hash01(s + 1) - 0.5) * width * 0.4;
    const cy = y - rise;
    const size = (width * 0.12 + life * width * 0.35) * scale;
    const alpha = (1 - life) * 0.45 * intensity;
    if (alpha <= 0.01) continue;
    const g = Math.round(80 + life * 100);
    const color = `rgba(${g},${g - 5},${g - 10},${alpha})`;
    const pts = [];
    const n = 12;
    for (let k = 0; k <= n; k++) {
      const a = k / n * Math.PI * 2;
      const r = size * (0.85 + hash01(s + k * 7) * 0.3 + Math.sin(t * 2 + k) * 0.08);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9]);
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.closePath();
    ctx.fill();
    handLine(ctx, pts, {
      progress: 1,
      seed: s,
      width: 1 * scale,
      color: `rgba(100,95,85,${alpha * 0.7})`,
      scale,
      roughness: 1,
      doubleStroke: false
    });
  }
  ctx.restore();
}

// src/renderer/engine/effects/lightning.ts
function drawLightning(ctx, p) {
  const {
    from,
    to,
    detail = 40,
    branches = 3,
    flickerRate = 12,
    seed = 1,
    t,
    scale = 1,
    color = "#F5E6C8",
    glowColor = "rgba(232,150,60,0.6)"
  } = p;
  const flickerSeed = seed + Math.floor(t * flickerRate) * 7;
  const main2 = generateLightning(from, to, detail, flickerSeed);
  const brs = lightningBranches(main2, branches, flickerSeed + 100);
  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18 * scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const n = main2.length;
  for (let i = 0; i < n - 1; i++) {
    const u = i / Math.max(1, n - 1);
    const w = (1.5 + Math.sin(u * Math.PI) * 3.5) * scale;
    const alpha = 0.7 + Math.sin(u * Math.PI) * 0.3;
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(main2[i][0], main2[i][1]);
    ctx.lineTo(main2[i + 1][0], main2[i + 1][1]);
    ctx.stroke();
  }
  for (const br of brs) {
    for (let i = 0; i < br.length - 1; i++) {
      const u = i / Math.max(1, br.length - 1);
      ctx.globalAlpha = 0.4 * (1 - u * 0.5);
      ctx.lineWidth = (1 + (1 - u) * 1.5) * scale;
      ctx.beginPath();
      ctx.moveTo(br[i][0], br[i][1]);
      ctx.lineTo(br[i + 1][0], br[i + 1][1]);
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = "#FFF8E8";
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(main2[0][0], main2[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(main2[i][0], main2[i][1]);
  ctx.stroke();
  const hitP = clamp012(t * flickerRate % 1 * 3);
  if (hitP < 1) {
    const r = 20 + hitP * 60 * scale;
    ctx.globalAlpha = (1 - hitP) * 0.5;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(to[0], to[1], r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
function clamp012(v) {
  return Math.max(0, Math.min(1, v));
}

// src/renderer/engine/effects/liquid.ts
function drawLiquid(ctx, p) {
  const {
    path: path3,
    dropCount = 5,
    dropSize = 10,
    speed = 0.8,
    color = "rgba(91,123,154,0.55)",
    seed = 1,
    t,
    scale = 1
  } = p;
  if (!path3 || path3.length < 2) return;
  const dense = resampleByStep(path3, 4);
  const cs = cumul(dense);
  const total = cs[cs.length - 1] || 1;
  ctx.save();
  const drops = [];
  for (let i = 0; i < dropCount; i++) {
    const ph = (t * speed + i / dropCount) % 1;
    const target = ph * total;
    let idx = 0;
    while (idx < dense.length - 1 && cs[idx] < target) idx++;
    const prev = Math.max(0, idx - 1);
    const f = (target - cs[prev]) / (cs[idx] - cs[prev] || 1);
    const x = dense[prev][0] + (dense[idx][0] - dense[prev][0]) * f;
    const y = dense[prev][1] + (dense[idx][1] - dense[prev][1]) * f;
    const r = dropSize * (0.7 + hash01(seed + i * 13) * 0.5) * scale;
    drops.push({ x, y, r });
    ctx.fillStyle = color;
    ctx.beginPath();
    const wobble = 1 + Math.sin(t * 4 + i) * 0.1;
    ctx.ellipse(x, y, r * wobble, r / wobble, t * 0.5 + i, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.3, r * 0.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const a = k / 10 * Math.PI * 2;
      const rr = r * (0.9 + hash01(seed + i * 20 + k) * 0.2);
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    handLine(ctx, pts, {
      progress: 1,
      seed: seed + i,
      width: 1 * scale,
      color: "rgba(70,100,130,0.4)",
      scale,
      doubleStroke: false
    });
  }
  for (let i = 0; i < drops.length - 1; i++) {
    const a = drops[i], b = drops[i + 1];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (dist < (a.r + b.r) * 2.5) {
      const midX = (a.x + b.x) / 2 + Math.sin(t * 3 + i) * 3;
      const midY = (a.y + b.y) / 2 + Math.cos(t * 2 + i) * 3;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, (a.r + b.r) * 0.15 * (1 - dist / ((a.r + b.r) * 2.5)));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, midY, b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// src/renderer/engine/effects/weather.ts
function drawWeather(ctx, p) {
  const {
    kind,
    count = 60,
    speed = 1,
    wind = 0.3,
    seed = 1,
    t,
    width: W,
    height: H,
    scale = 1
  } = p;
  ctx.save();
  if (kind === "snow") {
    for (let i = 0; i < count; i++) {
      const s = seed + i * 17;
      const depth = hash01(s);
      const size = (1 + depth * 3) * scale;
      const spd = (0.4 + depth * 0.8) * speed;
      const x0 = hash01(s + 1) * W;
      const y0 = hash01(s + 2) * H;
      const x = (x0 + Math.sin(t * 0.8 + s) * 20 * wind + t * wind * 30) % W;
      const y = (y0 + t * spd * 80) % H;
      const alpha = 0.4 + depth * 0.5;
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(x < 0 ? x + W : x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const angle = (20 + wind * 15) * Math.PI / 180;
    for (let i = 0; i < count; i++) {
      const s = seed + i * 23;
      const depth = hash01(s);
      const len = (8 + depth * 16) * scale;
      const spd = (0.8 + depth * 1.2) * speed;
      const x0 = hash01(s + 1) * W;
      const y0 = hash01(s + 2) * H;
      const x = (x0 + t * Math.cos(angle) * spd * 200) % (W + 40);
      const y = (y0 + t * Math.sin(angle) * spd * 200 + t * spd * 400) % (H + 40);
      const alpha = 0.25 + depth * 0.35;
      const px = x < 0 ? x + W + 40 : x;
      const py = y < 0 ? y + H + 40 : y;
      ctx.strokeStyle = `rgba(180,200,220,${alpha})`;
      ctx.lineWidth = (0.8 + depth * 1.2) * scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(angle) * len, py - Math.sin(angle) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// src/renderer/engine/effects/bubbles.ts
function drawBubbles(ctx, p) {
  const {
    x,
    y,
    width: W,
    height: H,
    count = 12,
    sizeMin = 5,
    sizeMax = 30,
    riseSpeed = 0.5,
    seed = 1,
    t,
    scale = 1,
    color = "rgba(91,123,154,0.25)"
  } = p;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const s = seed + i * 29;
    const size = (sizeMin + hash01(s) * (sizeMax - sizeMin)) * scale;
    const speed = riseSpeed * (0.6 + hash01(s + 1) * 0.8);
    const x0 = x + hash01(s + 2) * W;
    const y0 = y + hash01(s + 3) * H;
    const rise = (y0 - t * speed * 40) % (H + size * 2);
    const py = rise < -size ? rise + H + size * 2 : rise;
    const px = x0 + Math.sin(t * 0.7 + s * 2) * 12 * scale;
    const breathe = 1 + Math.sin(t * 1.5 + s) * 0.08;
    const r = size * breathe;
    const alpha = 0.2 + hash01(s + 4) * 0.25;
    ctx.fillStyle = `rgba(91,123,154,${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    const pts = [];
    for (let k = 0; k <= 14; k++) {
      const a = k / 14 * Math.PI * 2;
      const rr = r * (0.95 + hash01(s + k * 3) * 0.1);
      pts.push([px + Math.cos(a) * rr, py + Math.sin(a) * rr]);
    }
    handLine(ctx, pts, {
      progress: 1,
      seed: s,
      width: 1.2 * scale,
      color: `rgba(91,123,154,${alpha + 0.25})`,
      scale,
      doubleStroke: false,
      taper: false
    });
    ctx.fillStyle = `rgba(255,255,255,${alpha * 0.6})`;
    ctx.beginPath();
    ctx.ellipse(px - r * 0.3, py - r * 0.3, r * 0.22, r * 0.15, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// src/renderer/engine/effects/firework.ts
function drawFirework(ctx, p) {
  const {
    x,
    y,
    count = 24,
    spread = 120,
    colors = [COLORS.amber, COLORS.red, COLORS.green, COLORS.blue, COLORS.brown],
    seed = 1,
    t,
    progress,
    scale = 1
  } = p;
  if (progress >= 1) return;
  ctx.save();
  const easeP = 1 - Math.pow(1 - progress, 3);
  const fade = 1 - progress;
  for (let i = 0; i < count; i++) {
    const s = seed + i * 37;
    const ang = hash01(s) * Math.PI * 2;
    const dist = (20 + hash01(s + 1) * spread) * easeP * (1 - progress * 0.3);
    const px = x + Math.cos(ang) * dist;
    const py = y + Math.sin(ang) * dist + progress * progress * 30;
    const size = (2 + hash01(s + 2) * 5) * scale;
    const alpha = fade * 0.9;
    const color = colors[i % colors.length];
    const rot = (hash01(s + 3) - 0.5) * Math.PI * 4 * progress;
    const shape = Math.floor(hash01(s + 4) * 4);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    if (shape === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 1) {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.87, size * 0.5);
      ctx.lineTo(-size * 0.87, size * 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 2) {
      ctx.fillRect(-size * 0.7, -size * 0.7, size * 1.4, size * 1.4);
    } else {
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a1 = k / 5 * Math.PI * 2 - Math.PI / 2;
        const a2 = a1 + Math.PI / 5;
        ctx.lineTo(Math.cos(a1) * size, Math.sin(a1) * size);
        ctx.lineTo(Math.cos(a2) * size * 0.4, Math.sin(a2) * size * 0.4);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  const flashA = Math.max(0, 1 - progress * 4);
  if (flashA > 0) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 30 * scale);
    g.addColorStop(0, `rgba(255,240,200,${flashA * 0.8})`);
    g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 30 * scale, y - 30 * scale, 60 * scale, 60 * scale);
  }
  ctx.restore();
}

// src/renderer/engine/effects/lightLeaks.ts
function drawLightLeaks(ctx, p) {
  const {
    count = 4,
    intensity = 1,
    seed = 1,
    t,
    width: W,
    height: H
  } = p;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const warmColors = [
    "232,150,60",
    // amber
    "220,120,50",
    // orange
    "240,200,80",
    // yellow
    "200,90,40"
    // deep orange
  ];
  for (let i = 0; i < count; i++) {
    const s = seed + i * 53;
    const cx = hash01(s) * W;
    const cy = hash01(s + 1) * H;
    const driftX = Math.sin(t * 0.3 + s) * W * 0.08;
    const driftY = Math.cos(t * 0.25 + s * 1.3) * H * 0.06;
    const r = Math.min(W, H) * (0.15 + hash01(s + 2) * 0.25);
    const pulse = 0.6 + 0.4 * Math.sin(t * 0.8 + s * 2);
    const a = 0.08 * intensity * pulse;
    const rgb = warmColors[i % warmColors.length];
    const g = ctx.createRadialGradient(cx + driftX, cy + driftY, 0, cx + driftX, cy + driftY, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.5, `rgba(${rgb},${a * 0.4})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(cx + driftX - r, cy + driftY - r, r * 2, r * 2);
  }
  ctx.restore();
}

// src/renderer/engine/transitions/wipe.ts
function drawWipe(ctx, p) {
  const { direction, progress, feather = 0, seed = 1, width: W, height: H } = p;
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  if (typeof direction === "number") {
    const rad = direction * Math.PI / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const diag = Math.hypot(W, H);
    const offset = -diag / 2 + progress * diag;
    ctx.fillStyle = "rgba(42,38,32,0.92)";
    ctx.beginPath();
    const cx = W / 2, cy = H / 2;
    const nx = cos, ny = sin;
    ctx.rect(-10, -10, W + 20, H + 20);
    ctx.clip();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "rgba(42,38,32,0.92)";
    const px = cx + nx * offset, py = cy + ny * offset;
    const tx = -ny * diag, ty = nx * diag;
    ctx.beginPath();
    ctx.moveTo(px + tx, py + ty);
    ctx.lineTo(px - tx, py - ty);
    ctx.lineTo(px - tx - nx * diag * 2, py - ty - ny * diag * 2);
    ctx.lineTo(px + tx - nx * diag * 2, py + ty - ny * diag * 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.fillStyle = "rgba(42,38,32,0.92)";
  ctx.beginPath();
  if (direction === "left") {
    const edge = progress * (W + 40) - 20;
    ctx.moveTo(-20, -20);
    const N = Math.ceil(H / 12);
    for (let i = 0; i <= N; i++) {
      const y = -20 + i * ((H + 40) / N);
      const ex = edge + Math.sin(y * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(ex, y);
    }
    ctx.lineTo(-20, H + 20);
  } else if (direction === "right") {
    const edge = W - progress * (W + 40) + 20;
    ctx.moveTo(W + 20, -20);
    const N = Math.ceil(H / 12);
    for (let i = 0; i <= N; i++) {
      const y = -20 + i * ((H + 40) / N);
      const ex = edge + Math.sin(y * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(ex, y);
    }
    ctx.lineTo(W + 20, H + 20);
  } else if (direction === "up") {
    const edge = H - progress * (H + 40) + 20;
    ctx.moveTo(-20, H + 20);
    const N = Math.ceil(W / 12);
    for (let i = 0; i <= N; i++) {
      const x = -20 + i * ((W + 40) / N);
      const ey = edge + Math.sin(x * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(x, ey);
    }
    ctx.lineTo(W + 20, H + 20);
  } else {
    const edge = progress * (H + 40) - 20;
    ctx.moveTo(-20, -20);
    const N = Math.ceil(W / 12);
    for (let i = 0; i <= N; i++) {
      const x = -20 + i * ((W + 40) / N);
      const ey = edge + Math.sin(x * 0.03 + seed) * 6 + (hash01(seed + i) - 0.5) * 18;
      ctx.lineTo(x, ey);
    }
    ctx.lineTo(W + 20, -20);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// src/renderer/engine/transitions/fade.ts
function drawFade(ctx, p) {
  const { progress, direction, width: W, height: H, vignette = true } = p;
  if (progress <= 0) return;
  ctx.save();
  let alpha;
  if (direction === "out") alpha = 1 - progress;
  else if (direction === "in") alpha = progress;
  else alpha = 0.5;
  if (vignette) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.7);
    const a = direction === "out" ? progress : 1 - progress;
    g.addColorStop(0, `rgba(42,38,32,${a * 0.3})`);
    g.addColorStop(1, `rgba(42,38,32,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = `rgba(42,38,32,${alpha})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

// src/renderer/engine/transitions/iris.ts
function buildIrisPath(shape, cx, cy, r, seed) {
  const p = new Path2D();
  if (shape === "circle") {
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2;
      const rr = r + (hash01(seed + i) - 0.5) * r * 0.06;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.closePath();
  } else if (shape === "star") {
    const spikes = 5;
    for (let i = 0; i <= spikes * 2; i++) {
      const a = i / (spikes * 2) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const jitter = 1 + (hash01(seed + i) - 0.5) * 0.08;
      const x = cx + Math.cos(a) * rr * jitter;
      const y = cy + Math.sin(a) * rr * jitter;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.closePath();
  } else if (shape === "diamond") {
    p.moveTo(cx, cy - r);
    p.lineTo(cx + r * 0.7, cy);
    p.lineTo(cx, cy + r);
    p.lineTo(cx - r * 0.7, cy);
    p.closePath();
  } else {
    const s = r / 30;
    p.moveTo(cx, cy + 10 * s);
    p.bezierCurveTo(cx + 30 * s, cy - 20 * s, cx + 20 * s, cy - 30 * s, cx, cy - 10 * s);
    p.bezierCurveTo(cx - 20 * s, cy - 30 * s, cx - 30 * s, cy - 20 * s, cx, cy + 10 * s);
    p.closePath();
  }
  return p;
}
function drawIris(ctx, p) {
  const {
    shape,
    progress,
    opening = true,
    seed = 1,
    width: W,
    height: H
  } = p;
  const maxR = Math.hypot(W, H) * 0.55;
  const minR = 2;
  const r = opening ? minR + progress * (maxR - minR) : maxR - progress * (maxR - minR);
  const hole = buildIrisPath(shape, W / 2, H / 2, Math.max(1, r), seed);
  ctx.save();
  const full = new Path2D();
  full.rect(-10, -10, W + 20, H + 20);
  full.addPath(hole);
  ctx.fillStyle = "rgba(42,38,32,0.88)";
  ctx.fill(full, "evenodd");
  ctx.strokeStyle = "rgba(232,150,60,0.5)";
  ctx.lineWidth = 3;
  ctx.stroke(hole);
  ctx.restore();
}

// src/renderer/engine/transitions/slide.ts
function drawSlideEdge(ctx, p) {
  const { direction, progress, seed = 1, width: W, height: H } = p;
  if (progress <= 0.02 || progress >= 0.98) return;
  const e = progress * progress * (3 - 2 * progress);
  ctx.save();
  ctx.strokeStyle = "rgba(42,38,32,0.45)";
  ctx.lineWidth = 2.5;
  const drawEdgeLine = (pts) => {
    handLine(ctx, pts, {
      progress: 1,
      seed,
      width: 2.5,
      color: "rgba(42,38,32,0.5)",
      doubleStroke: false
    });
  };
  if (direction === "left") {
    const x = W * e;
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const y = i / 20 * H;
      pts.push([x + (hash01(seed + i) - 0.5) * 8, y]);
    }
    drawEdgeLine(pts);
  } else if (direction === "right") {
    const x = W - W * e;
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const y = i / 20 * H;
      pts.push([x + (hash01(seed + i) - 0.5) * 8, y]);
    }
    drawEdgeLine(pts);
  } else if (direction === "up") {
    const y = H - H * e;
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const x = i / 20 * W;
      pts.push([x, y + (hash01(seed + i) - 0.5) * 8]);
    }
    drawEdgeLine(pts);
  } else {
    const y = H * e;
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const x = i / 20 * W;
      pts.push([x, y + (hash01(seed + i) - 0.5) * 8]);
    }
    drawEdgeLine(pts);
  }
  ctx.restore();
}

// src/renderer/engine/transitions/glitch.ts
function drawGlitch(ctx, p, source) {
  const {
    intensity,
    sliceCount = 8,
    rgbShift = 10,
    seed = 1,
    t,
    width: W,
    height: H
  } = p;
  if (intensity <= 0.01) return;
  const frameSeed = seed + Math.floor(t * 24) * 7;
  ctx.save();
  if (source) {
    const sliceH = H / sliceCount;
    for (let i = 0; i < sliceCount; i++) {
      const s = frameSeed + i * 31;
      if (hash01(s) < 0.3 * intensity) continue;
      const offset = (hash01(s + 1) - 0.5) * 80 * intensity;
      const sy = i * sliceH;
      ctx.drawImage(
        source,
        0,
        sy,
        W,
        sliceH,
        offset,
        sy,
        W,
        sliceH
      );
    }
  }
  const shift = rgbShift * intensity;
  if (shift > 1) {
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.15 * intensity;
    ctx.fillStyle = "#FF0000";
    ctx.fillRect(-shift, 0, W, H);
    ctx.fillStyle = "#00FF00";
    ctx.fillRect(shift * 0.5, 0, W, H);
    ctx.fillStyle = "#0000FF";
    ctx.fillRect(shift, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  const flashN = Math.floor(3 * intensity);
  for (let i = 0; i < flashN; i++) {
    const s = frameSeed + 200 + i * 17;
    const y = hash01(s) * H;
    const h = 2 + hash01(s + 1) * 8;
    const white = hash01(s + 2) > 0.5;
    ctx.fillStyle = white ? `rgba(255,255,255,${0.4 * intensity})` : `rgba(0,0,0,${0.5 * intensity})`;
    ctx.fillRect(0, y, W, h);
  }
  const noiseN = Math.floor(80 * intensity);
  ctx.fillStyle = `rgba(255,255,255,${0.3 * intensity})`;
  for (let i = 0; i < noiseN; i++) {
    const s = frameSeed + 500 + i * 3;
    const x = hash01(s) * W;
    const y = hash01(s + 1) * H;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.restore();
}
function glitchEnvelope(progress) {
  if (progress <= 0 || progress >= 1) return 0;
  if (progress < 0.15) return progress / 0.15;
  if (progress > 0.85) return (1 - progress) / 0.15;
  return 1;
}

// src/renderer/engine/transitions/brushWipe.ts
function brushPath(kind, p, W, H) {
  const pts = [];
  const steps = 24;
  const end = Math.max(1, Math.floor(steps * Math.min(1, p)));
  for (let i = 0; i <= end; i++) {
    const t = i / steps;
    if (kind === "arc") {
      pts.push([t * (W + 200) - 100, H / 2 + Math.sin(t * Math.PI) * H * 0.3]);
    } else if (kind === "zigzag") {
      pts.push([t * (W + 200) - 100, H / 2 + Math.sin(t * Math.PI * 4) * H * 0.2]);
    } else if (kind === "spiral") {
      const cx = W / 2, cy = H / 2;
      const maxR = Math.hypot(W, H) * 0.5;
      const a = t * Math.PI * 4;
      const r = t * maxR;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    } else {
      pts.push([t * (W + 200) - 100, H / 2]);
    }
  }
  return pts;
}
function drawBrushWipe(ctx, p) {
  const {
    progress,
    width: brushW,
    path: path3 = "line",
    seed = 1,
    canvasW: W,
    canvasH: H
  } = p;
  if (progress <= 0) return;
  const pts = brushPath(path3, progress, W, H);
  if (pts.length < 2) return;
  ctx.save();
  ctx.fillStyle = "#F7F3E9";
  ctx.strokeStyle = "#F7F3E9";
  ctx.lineWidth = brushW;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  const tip = pts[pts.length - 1];
  ctx.fillStyle = "rgba(42,38,32,0.35)";
  for (let i = 0; i < 12; i++) {
    const s = seed + i * 13 + Math.floor(progress * 50);
    const dx = tip[0] + (hash01(s) - 0.5) * brushW * 1.6;
    const dy = tip[1] + (hash01(s + 1) - 0.5) * brushW * 1.2;
    const r = 1.5 + hash01(s + 2) * 6;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const n = pts.length;
  const drawEdge = (sign) => {
    const edgePts = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(n - 1, i + 1)];
      const dx = next[0] - prev[0], dy = next[1] - prev[1];
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L * sign, ny = dx / L * sign;
      const wobble = (hash01(seed + i * 7 + (sign > 0 ? 0 : 100)) - 0.5) * 12;
      edgePts.push([pts[i][0] + nx * (brushW / 2 + wobble), pts[i][1] + ny * (brushW / 2 + wobble)]);
    }
    if (edgePts.length >= 2) {
      handLine(ctx, edgePts, {
        progress: 1,
        seed: seed + (sign > 0 ? 1 : 2),
        width: 2,
        color: "rgba(42,38,32,0.28)",
        doubleStroke: false
      });
    }
  };
  drawEdge(1);
  drawEdge(-1);
  ctx.restore();
}

// src/renderer/engine/transitions/zoom.ts
function zoomTransitionState(progress, direction) {
  const p = clamp01(progress);
  if (direction === "out") {
    const e2 = Ease.easeInCubic ? Ease.easeInCubic(p) : p * p * p;
    return {
      zoom: 1 + e2 * 2,
      // 1 → 3
      alpha: 1 - p * 0.6,
      blur: e2 * 8
    };
  }
  const e = dampedSpring(p, { zeta: 0.7 });
  return {
    zoom: 0.3 + e * 0.7,
    // 0.3 → 1
    alpha: clamp01(p * 1.5),
    blur: (1 - e) * 6
  };
}
function drawZoomOverlay(ctx, p) {
  const { width: W, height: H, alpha } = p;
  if (alpha <= 0.01) return;
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.15, W / 2, H / 2, Math.max(W, H) * 0.65);
  g.addColorStop(0, "rgba(42,38,32,0)");
  g.addColorStop(1, `rgba(42,38,32,${0.5 * alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// src/renderer/engine/postprocess/echo.ts
function echoSamples(config, t) {
  const { count, delay, decay } = config;
  const out = [];
  for (let i = 1; i <= count; i++) {
    out.push({
      timeOffset: -i * delay,
      alpha: Math.pow(decay, i)
    });
  }
  return out;
}

// src/renderer/engine/postprocess/posterize.ts
function posterizeTime(t, fps) {
  const step = 1 / Math.max(1, fps);
  return Math.floor(t / step) * step;
}

// src/renderer/engine/sceneRenderer.ts
function ease(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}
function interpProps(project, nodeId, t) {
  const kfs = project.timeline.keyframes.filter((k) => k.nodeId === nodeId).sort((a, b) => a.t - b.t);
  let x = 0, y = 0, scale = 1, alpha = 1, rot = 0;
  let found = false;
  for (let i = 0; i < kfs.length; i++) {
    const k = kfs[i];
    const kp = k.props ?? {};
    if (t < k.t) {
      const prev = kfs[i - 1];
      if (prev) {
        const pp = prev.props ?? {};
        const p = ease((t - prev.t) / (k.t - prev.t || 1));
        x = lerp4(num2(pp.x, 0), num2(kp.x, 0), p);
        y = lerp4(num2(pp.y, 0), num2(kp.y, 0), p);
        scale = lerp4(num2(pp.scale, 1), num2(kp.scale, 1), p);
        alpha = lerp4(num2(pp.alpha, 1), num2(kp.alpha, 1), p);
        rot = lerp4(num2(pp.rot, 0), num2(kp.rot, 0), p);
      } else {
        x = num2(kp.x, 0);
        y = num2(kp.y, 0);
        scale = num2(kp.scale, 1);
        alpha = num2(kp.alpha, 1);
        rot = num2(kp.rot, 0);
      }
      found = true;
      break;
    }
    x = num2(kp.x, 0);
    y = num2(kp.y, 0);
    scale = num2(kp.scale, 1);
    alpha = num2(kp.alpha, 1);
    rot = num2(kp.rot, 0);
    found = true;
  }
  if (!found) {
    x = 0;
    y = 0;
    scale = 1;
    alpha = 1;
    rot = 0;
  }
  return { x, y, scale, alpha, rot };
}
function num2(v, d) {
  return typeof v === "number" ? v : d;
}
function resolveColor(c) {
  if (c in COLORS) return COLORS[c];
  return c;
}
function drawGlow(ctx, cx, cy, gw, gh, strength) {
  const r = Math.max(gw, gh) * 0.9;
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  g.addColorStop(0, `rgba(232,150,60,${0.3 * strength})`);
  g.addColorStop(1, "rgba(232,150,60,0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}
function drawScan(ctx, x, y, w, h, p) {
  const sx = x + (w + 90) * p - 45;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = COLORS.amberFill;
  ctx.fillRect(sx - 26, y - 6, 52, h + 12);
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(sx - 2, y - 6, 4, h + 12);
  ctx.restore();
}
function drawRipple(ctx, cx, cy, gw, gh, p) {
  const maxR = Math.max(gw, gh) * 1.1;
  const r = maxR * (0.15 + p * 0.95);
  ctx.save();
  ctx.globalAlpha = (1 - p) * 0.85;
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 3 * (1 - p * 0.5) + 1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = (1 - p) * 0.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.62, r * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
function drawBurst(ctx, cx, cy, gw, gh, p, dir, node) {
  if (p >= 1) return;
  const N = 14;
  ctx.save();
  for (let i = 0; i < N; i++) {
    const s = i * 31 + node.layer * 13;
    const ang = hash01(s) * Math.PI * 2 + dir * p * 0.6;
    const dist = (10 + hash01(s + 1) * 70) * ease(p) * (1 - p * 0.3);
    const px = cx + Math.cos(ang) * dist;
    const py = cy + Math.sin(ang) * dist;
    const size = 2 + hash01(s + 2) * 3.2;
    ctx.globalAlpha = (1 - p) * 0.9;
    ctx.fillStyle = p < 0.35 ? COLORS.amber : i % 3 === 0 ? COLORS.brown : COLORS.ink;
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawRedGlow(ctx, x, y, w, h, k) {
  const cx = x + w / 2, cy = y + h / 2;
  const r = Math.max(w, h) * 0.95;
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  g.addColorStop(0, `rgba(192,57,43,${0.38 * k})`);
  g.addColorStop(1, "rgba(192,57,43,0)");
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}
function drawScanRow(ctx, x, y, w, h, row) {
  const rowH = h / 4;
  ctx.save();
  ctx.fillStyle = "rgba(232,150,60,0.30)";
  ctx.fillRect(x + 2, y + rowH * row + 2, w - 4, rowH - 4);
  ctx.fillStyle = "rgba(232,150,60,0.55)";
  ctx.fillRect(x + 2, y + rowH * row + 1, w - 4, 2);
  ctx.restore();
}
function drawLongShadow(ctx, x, y, w, h, angle, length, color) {
  const rad = angle * Math.PI / 180;
  const dx = Math.cos(rad) * length;
  const dy = Math.sin(rad) * length;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w + dx, y + dy);
  ctx.lineTo(x + dx, y + dy);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w + dx, y + h + dy);
  ctx.lineTo(x + w + dx, y + dy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function getNodePath(node, radius) {
  const { x, y, w, h } = node.geometry;
  switch (node.type) {
    case "ellipse": {
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const a = i / 36 * Math.PI * 2;
        pts.push([x + w / 2 + Math.cos(a) * w / 2, y + h / 2 + Math.sin(a) * h / 2]);
      }
      return pts;
    }
    case "line":
      return [[x, y], [x + w, y + h]];
    case "arrow":
      return [[x, y], [x + w, y + h]];
    case "spiral":
      return spiralPts(x + w / 2, y + h / 2, Math.min(w, h) / 2, node.spiral?.turns ?? 3, 1);
    default: {
      if (radius > 0) {
        const r = radius;
        const pts = [];
        pts.push([x + r, y]);
        pts.push([x + w - r, y]);
        pts.push([x + w, y + r]);
        pts.push([x + w, y + h - r]);
        pts.push([x + w - r, y + h]);
        pts.push([x + r, y + h]);
        pts.push([x, y + h - r]);
        pts.push([x, y + r]);
        pts.push([x + r, y]);
        return pts;
      }
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
    }
  }
}
function processNodePath(pts, node, eff, t) {
  let result = pts;
  if (eff.extra.wigglePaths) {
    const w = eff.extra.wigglePaths;
    result = result.map((p, i) => [
      p[0] + Math.sin(t * w.frequency * Math.PI * 2 + w.seed * i * 1.7) * w.amount,
      p[1] + Math.cos(t * w.frequency * Math.PI * 2 * 0.8 + w.seed * i * 2.3) * w.amount * 0.7
    ]);
  }
  if (eff.extra.zigzag) {
    result = zigzagPath(result, eff.extra.zigzag.size, eff.extra.zigzag.density, node.layer);
  }
  if (eff.extra.puckerBloat != null && Math.abs(eff.extra.puckerBloat) > 1e-3) {
    const cx = node.geometry.x + node.geometry.w / 2;
    const cy = node.geometry.y + node.geometry.h / 2;
    result = puckerBloat(result, eff.extra.puckerBloat, [cx, cy]);
  }
  if (eff.extra.twist != null && Math.abs(eff.extra.twist) > 1e-3) {
    const cx = node.geometry.x + node.geometry.w / 2;
    const cy = node.geometry.y + node.geometry.h / 2;
    result = twistPath(result, eff.extra.twist, [cx, cy], eff.extra.twistFalloff);
  }
  if (eff.extra.offsetPath != null && Math.abs(eff.extra.offsetPath) > 1e-3) {
    result = offsetPath(result, eff.extra.offsetPath);
  }
  if (eff.extra.distort) {
    const d = eff.extra.distort;
    const cx = node.geometry.x + node.geometry.w / 2;
    const cy = node.geometry.y + node.geometry.h / 2;
    result = applyDistorts(result, [{
      kind: d.kind,
      amount: d.amount,
      center: [cx, cy],
      radius: d.radius,
      frequency: d.frequency,
      seed: d.seed
    }], t);
  }
  if (eff.extra.trimPaths) {
    const tp = eff.extra.trimPaths;
    const segs = trimPathsPath(result, tp.start, tp.end, tp.offset);
    return segs.length ? segs : [result];
  }
  return [result];
}
function drawNode(ctx, project, node, t, eff, scale, startTime) {
  const kf = interpProps(project, node.id, t);
  const gx = node.geometry.x;
  const gy = node.geometry.y;
  const gw = node.geometry.w;
  const gh = node.geometry.h;
  const drawP = eff.active ? eff.drawProgress : startTime < 0 ? 1 : clamp3(ease((t - startTime) / 1.2), 0, 1);
  const strokeC = node.style?.stroke ? resolveColor(node.style.stroke) : "#2A2620";
  const fillC = node.style?.fill ? node.style.fill in COLORS ? resolveColor(node.style.fill) : node.style.fill : "#EFE7D6";
  const w = node.style?.strokeWidth || 3;
  const opacity = node.style?.opacity ?? 1;
  const roughness = node.linework?.roughness ?? 1;
  const strokeStyle = node.style?.strokeStyle ?? "solid";
  const fillMode = node.style?.fillMode ?? (node.style?.fill ? "solid" : "none");
  ctx.save();
  ctx.globalAlpha = opacity * kf.alpha * eff.alpha;
  if (eff.extra.glow) drawGlow(ctx, gx + gw / 2 + kf.x, gy + gh / 2 + kf.y, gw, gh, eff.extra.glow);
  if (eff.extra.scan != null) drawScan(ctx, gx + kf.x, gy + kf.y, gw, gh, eff.extra.scan);
  if (eff.extra.longShadow) {
    const ls = eff.extra.longShadow;
    drawLongShadow(ctx, gx + kf.x, gy + kf.y, gw, gh, ls.angle, ls.length, ls.color);
  }
  const cx = gx + gw / 2, cy = gy + gh / 2;
  ctx.translate(cx, cy);
  ctx.rotate((eff.rot + kf.rot) * Math.PI / 180);
  ctx.scale(eff.scaleX * kf.scale, eff.scaleY * kf.scale);
  ctx.translate(-cx + kf.x + eff.x, -cy + kf.y + eff.y);
  let extraFill = "";
  if (node.emphasized) extraFill = "rgba(248,227,190,0.5)";
  const seed = node.id.length * 100 + node.layer;
  let radius = node.style?.radius || 0;
  if (eff.extra.morph != null) {
    const target = Math.min(gw, gh) / 2;
    radius = lerp4(radius, target, eff.extra.morph);
  }
  if (eff.extra.repeater) {
    const r = eff.extra.repeater;
    const copies = Math.max(1, Math.floor(r.count * r.progress));
    for (let i = 0; i < copies; i++) {
      ctx.save();
      ctx.translate(r.position.x * i, r.position.y * i);
      ctx.rotate(r.rotation * i * Math.PI / 180);
      const cs = Math.pow(r.scale, i);
      ctx.scale(cs, cs);
      ctx.globalAlpha = opacity * kf.alpha * eff.alpha * Math.pow(r.opacity, i);
      drawNodeShape(ctx, node, gx, gy, gw, gh, drawP, seed + i * 37, w, strokeC, fillC, radius, scale, roughness, strokeStyle, fillMode, extraFill, eff, t);
      ctx.restore();
    }
    ctx.restore();
    return;
  }
  drawNodeShape(ctx, node, gx, gy, gw, gh, drawP, seed, w, strokeC, fillC, radius, scale, roughness, strokeStyle, fillMode, extraFill, eff, t);
  if (eff.extra.ripple != null) drawRipple(ctx, gx + gw / 2, gy + gh / 2, gw, gh, eff.extra.ripple);
  if (eff.extra.burst != null) drawBurst(ctx, gx + gw / 2, gy + gh / 2, gw, gh, eff.extra.burst, eff.extra.burstDir || 1, node);
  if (eff.extra.redGlow) drawRedGlow(ctx, gx, gy, gw, gh, eff.extra.redGlow);
  if (eff.extra.flame) {
    drawFlame(ctx, {
      x: gx + gw / 2,
      y: gy + gh,
      width: gw,
      height: gh,
      count: eff.extra.flame.count,
      intensity: eff.extra.flame.intensity,
      seed,
      t,
      scale
    });
  }
  if (eff.extra.smoke) {
    drawSmoke(ctx, {
      x: gx + gw / 2,
      y: gy + gh * 0.3,
      width: gw,
      height: gh,
      count: eff.extra.smoke.count,
      seed,
      t,
      scale
    });
  }
  if (eff.extra.lightning) {
    drawLightning(ctx, {
      from: [gx, gy + gh / 2],
      to: [gx + gw, gy + gh / 2],
      detail: eff.extra.lightning.detail,
      branches: eff.extra.lightning.branches,
      flickerRate: eff.extra.lightning.flickerRate,
      seed,
      t,
      scale
    });
  }
  if (eff.extra.liquid) {
    const path3 = getNodePath(node, radius);
    drawLiquid(ctx, {
      path: path3,
      dropCount: eff.extra.liquid.dropCount,
      dropSize: eff.extra.liquid.dropSize,
      speed: eff.extra.liquid.speed,
      seed,
      t,
      scale
    });
  }
  if (eff.extra.bubbles) {
    drawBubbles(ctx, {
      x: gx,
      y: gy,
      width: gw,
      height: gh,
      count: eff.extra.bubbles.count,
      sizeMin: eff.extra.bubbles.sizeMin,
      sizeMax: eff.extra.bubbles.sizeMax,
      riseSpeed: eff.extra.bubbles.riseSpeed,
      seed,
      t,
      scale
    });
  }
  if (eff.extra.firework) {
    drawFirework(ctx, {
      x: gx + gw / 2,
      y: gy + gh / 2,
      progress: eff.extra.firework.progress,
      seed,
      t,
      scale
    });
  }
  if (eff.extra.spiral) {
    const pts = spiralPts(gx + gw / 2, gy + gh / 2, Math.min(gw, gh) / 2, eff.extra.spiral.turns, eff.extra.spiral.progress);
    handLine(ctx, pts, { progress: 1, seed, width: w, color: strokeC, scale, roughness });
  }
  ctx.restore();
}
function drawNodeShape(ctx, node, gx, gy, gw, gh, drawP, seed, w, strokeC, fillC, radius, scale, roughness, strokeStyle, fillMode, extraFill, eff, t) {
  const lineOpts = {
    progress: drawP,
    seed,
    width: w,
    color: strokeC,
    scale,
    roughness,
    strokeStyle
  };
  switch (node.type) {
    case "rect":
    case "bucket":
    case "group": {
      if (fillC && fillMode !== "none") {
        if (fillMode === "cross-hatch") {
          crossHatching(ctx, gx, gy, gw, gh, fillC, { seed });
        } else if (fillMode === "hachure") {
          hatching(ctx, gx, gy, gw, gh, fillC, { seed });
        } else {
          if (node.style?.gradient) {
            const g = node.style.gradient;
            if (g.type === "linear") {
              const ang = (g.angle ?? 90) * Math.PI / 180;
              const len = Math.abs(gw * Math.cos(ang)) + Math.abs(gh * Math.sin(ang));
              const grd = ctx.createLinearGradient(
                gx + gw / 2 - Math.cos(ang) * len / 2,
                gy + gh / 2 - Math.sin(ang) * len / 2,
                gx + gw / 2 + Math.cos(ang) * len / 2,
                gy + gh / 2 + Math.sin(ang) * len / 2
              );
              for (const s of g.stops) grd.addColorStop(s.offset, s.color);
              ctx.fillStyle = grd;
            } else {
              const grd = ctx.createRadialGradient(gx + gw / 2, gy + gh / 2, 0, gx + gw / 2, gy + gh / 2, Math.max(gw, gh) / 2);
              for (const s of g.stops) grd.addColorStop(s.offset, s.color);
              ctx.fillStyle = grd;
            }
          } else {
            ctx.fillStyle = fillC;
          }
          ctx.fillRect(gx, gy, gw, gh);
        }
      }
      if (extraFill) {
        ctx.fillStyle = extraFill;
        ctx.fillRect(gx, gy, gw, gh);
      }
      if (node.type === "bucket" && fillMode === "solid") {
        hatching(ctx, gx + 8, gy + 8, gw - 16, gh - 16, fillC || "#EFE7D6", {});
      }
      const rectPts = getNodePath(node, radius);
      const segs = processNodePath(rectPts, node, eff, t);
      for (const seg of segs) {
        handLine(ctx, seg, lineOpts);
      }
      break;
    }
    case "ellipse": {
      if (fillC && fillMode !== "none") {
        ctx.fillStyle = fillC;
        ctx.beginPath();
        ctx.ellipse(gx + gw / 2, gy + gh / 2, gw / 2, gh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const ellPts = getNodePath(node, 0);
      const segs = processNodePath(ellPts, node, eff, t);
      for (const seg of segs) {
        handLine(ctx, seg, lineOpts);
      }
      break;
    }
    case "line": {
      const linePts = [[gx, gy], [gx + gw, gy + gh]];
      const segs = processNodePath(linePts, node, eff, t);
      for (const seg of segs) {
        handLine(ctx, seg, lineOpts);
      }
      break;
    }
    case "arrow": {
      const arrowPts = [[gx, gy], [gx + gw, gy + gh]];
      const segs = processNodePath(arrowPts, node, eff, t);
      for (const seg of segs) {
        if (seg.length >= 2) {
          handArrow(ctx, seg[0], seg[seg.length - 1], { ...lineOpts, head: 14, path: seg.length > 2 ? seg : void 0, doubleHead: eff.extra.arrowStyle === "double" });
        }
      }
      break;
    }
    case "spiral": {
      const pts = spiralPts(gx + gw / 2, gy + gh / 2, Math.min(gw, gh) / 2, node.spiral?.turns ?? 3, eff.extra.spiral?.progress ?? 1);
      handLine(ctx, pts, lineOpts);
      break;
    }
    case "table": {
      if (fillC) {
        ctx.fillStyle = fillC;
        ctx.fillRect(gx, gy, gw, gh);
      }
      handRect(ctx, gx, gy, gw, gh, { ...lineOpts, radius });
      const rows = 4;
      for (let r = 1; r < rows; r++) {
        const y = gy + gh / rows * r + (r % 2 === 0 ? 3 : -2);
        handLine(ctx, [[gx + 8, y], [gx + gw - 8, y]], { progress: drawP, seed: seed + r, width: 1.2, color: "#9C9178", scale, roughness });
      }
      if (eff.extra.scanRow != null) drawScanRow(ctx, gx, gy, gw, gh, eff.extra.scanRow);
      break;
    }
    case "chain": {
      if (fillC) {
        ctx.fillStyle = fillC;
        ctx.fillRect(gx, gy, gw, gh);
      }
      handRect(ctx, gx, gy, gw, gh, lineOpts);
      for (let i = 0; i < 3; i++) {
        const x = gx + 20 + i * (gw - 40) / 3;
        handRect(ctx, x, gy + 20, (gw - 40) / 3 - 10, gh - 40, { progress: drawP, seed: seed + i, width: Math.max(1.5, w * 0.6), color: "#4A4038", scale, roughness });
        if (i < 2) handArrow(ctx, [x + (gw - 40) / 3, gy + gh / 2], [x + (gw - 40) / 3 + 20, gy + gh / 2], { progress: drawP, seed: seed + i + 100, width: 2, color: "#4A4038", head: 8, scale, roughness });
      }
      break;
    }
    case "text": {
      if (node.text) {
        const txt = eff.extra.text != null ? String(eff.extra.text) : node.label;
        const al = node.text.align || "left";
        const anchorX = al === "center" ? gx + gw / 2 : al === "right" ? gx + gw : gx;
        drawHandText(ctx, txt, anchorX, gy + gh / 2, {
          progress: drawP,
          size: node.text.size,
          family: node.text.fontFamily,
          color: resolveColor(node.text.color),
          align: al,
          tracking: node.text.tracking ?? 0,
          textAnimation: node.textAnimation,
          elapsed: eff.extra.elapsed ?? 0,
          time: t
        });
      }
      break;
    }
    case "free_draw": {
      if (node.freeDrawPoints && node.freeDrawPoints.length >= 2) {
        const pts = node.freeDrawPoints.map((p) => [p[0], p[1]]);
        for (let i = 0; i < pts.length - 1; i++) {
          const press = node.freeDrawPoints[i][2] ?? 0.7;
          handLine(ctx, [pts[i], pts[i + 1]], {
            ...lineOpts,
            progress: 1,
            width: w * (0.5 + press),
            seed: seed + i
          });
        }
      }
      break;
    }
    case "lightning": {
      drawLightning(ctx, {
        from: [gx, gy + gh / 2],
        to: [gx + gw, gy + gh / 2],
        detail: node.lightning?.detail ?? 40,
        branches: node.lightning?.branches ?? 3,
        seed,
        t,
        scale
      });
      break;
    }
    case "flame": {
      drawFlame(ctx, {
        x: gx + gw / 2,
        y: gy + gh,
        width: gw,
        height: gh,
        count: node.flame?.count ?? 8,
        seed,
        t,
        scale
      });
      break;
    }
    case "smoke": {
      drawSmoke(ctx, {
        x: gx + gw / 2,
        y: gy + gh * 0.3,
        width: gw,
        height: gh,
        count: node.smoke?.count ?? 5,
        seed,
        t,
        scale
      });
      break;
    }
    case "bubbles": {
      drawBubbles(ctx, {
        x: gx,
        y: gy,
        width: gw,
        height: gh,
        count: node.bubbles?.count ?? 10,
        seed,
        t,
        scale
      });
      break;
    }
  }
}
function resolveEdgePts(project, e, offMap) {
  const fromN = project.nodes.find((n) => n.id === e.from);
  const toN = project.nodes.find((n) => n.id === e.to);
  const fo = offMap.get(e.from) ?? { x: 0, y: 0 };
  const to = offMap.get(e.to) ?? { x: 0, y: 0 };
  const from = fromN ? [fromN.geometry.x + fromN.geometry.w / 2 + fo.x, fromN.geometry.y + fromN.geometry.h / 2 + fo.y] : [0, 0];
  const toP = toN ? [toN.geometry.x + toN.geometry.w / 2 + to.x, toN.geometry.y + toN.geometry.h / 2 + to.y] : [0, 0];
  return { from, to: toP };
}
function drawEdgeFlow(ctx, project, e, t, scale, offMap) {
  const { from, to } = resolveEdgePts(project, e, offMap);
  const anim = e.animated;
  const color = anim?.color ? resolveColor(anim.color) : "#5B7B9A";
  const speed = anim?.speed ?? 1.4;
  const path3 = curvePts(from, to, 0.25, 16);
  const tot = path3.length - 1;
  const count = anim?.mode === "stepwise" ? anim.segments || 5 : 4;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const ph = (t * speed + i / count) % 1;
    const idx = ph * tot;
    const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, tot);
    const f = idx - i0;
    const x = lerp4(path3[i0][0], path3[i1][0], f);
    const y = lerp4(path3[i0][1], path3[i1][1], f);
    const alpha = anim?.trailing === false ? 1 : clamp3(1 - i / count, 0.2, 1);
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, (anim?.mode === "stepwise" ? 6 : 4.5) * (1 - i / count * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawDashedGuide(ctx, pts, t, seed) {
  ctx.save();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -(t * 55 % 20);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  const idx = t * 0.55 % 1 * (pts.length - 1);
  const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, pts.length - 1), f = idx - i0;
  const px = lerp4(pts[i0][0], pts[i1][0], f), py = lerp4(pts[i0][1], pts[i1][1], f);
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath();
  ctx.arc(px, py, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawEdges(ctx, project, edges, t, scale, offMap, b3nodes) {
  for (const e of edges) {
    const { from, to } = resolveEdgePts(project, e, offMap);
    const color = e.animated?.color ? resolveColor(e.animated.color) : "#2A2620";
    const curv = e.type === "reference" ? -0.4 : 0.25;
    const path3 = e.type === "dataflow" ? curvePts(from, to, curv, 20) : [[from[0], from[1]], [to[0], to[1]]];
    if (e.type === "dataflow") {
      handArrow(ctx, path3[0], path3[path3.length - 1], { progress: 1, seed: 500, width: 2.5, color, scale, head: 12, path: path3, strokeStyle: e.dashed ? "dashed" : "solid" });
    } else {
      handLine(ctx, path3, { progress: 1, seed: 501, width: 2, color, scale, strokeStyle: e.dashed ? "dashed" : "solid" });
    }
    if (e.animated) drawEdgeFlow(ctx, project, e, t, scale, offMap);
    if (b3nodes.has(e.from) || b3nodes.has(e.to)) {
      drawDashedGuide(ctx, path3, t, 600 + (e.from.length + e.to.length) * 7);
    }
    if (e.label) {
      const mid = path3[Math.floor(path3.length / 2)];
      drawHandText(ctx, e.label, mid[0] + 6, mid[1] - 10, { size: 16, family: '"Ma Shan Zheng","MaShanZheng","Zhi Mang Xing","ZhiMangXing","Caveat","KaiTi",cursive', color: "#4A4038", align: "left" });
    }
  }
}
function drawSpotlight(ctx, sc, W, H) {
  const p = new Path2D();
  p.rect(-W * 2, -H * 2, W * 5, H * 5);
  p.ellipse(sc.cx, sc.cy, sc.r, sc.r * 0.9, 0, 0, Math.PI * 2);
  ctx.save();
  ctx.fillStyle = `rgba(42,38,32,${sc.dim})`;
  ctx.fill(p, "evenodd");
  ctx.strokeStyle = `rgba(232,150,60,${0.55 * sc.dim})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(sc.cx, sc.cy, sc.r, sc.r * 0.9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
function drawInkWipe(ctx, sw, W, H) {
  const p = sw.p;
  const x = p * (W + 360) - 180;
  ctx.save();
  ctx.globalAlpha = 0.92 * (1 - Math.abs(p - 0.5) * 0.4);
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.moveTo(-200, -40);
  const N = Math.ceil((H + 80) / 14);
  for (let i = 0; i <= N; i++) {
    const y = -40 + i * ((H + 80) / N);
    const edge = x + Math.sin(y * 0.02 + sw.seed) * 18 + (hash01(sw.seed * 3 + i) - 0.5) * 70;
    ctx.lineTo(edge, y);
  }
  ctx.lineTo(-200, H + 40);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.5 * (1 - Math.abs(p - 0.5) * 1.2);
  for (let i = 0; i < 14; i++) {
    const s = sw.seed * 3 + i * 7;
    const dx = x + (hash01(s) - 0.5) * 240;
    const dy = hash01(s + 1) * H;
    const r = 1.5 + hash01(s + 2) * 5.5;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawShapeWipe(ctx, sw, W, H) {
  const p = sw.p;
  const r = (0.08 + p * 1.15) * Math.hypot(W, H) * 0.6;
  const cx = W / 2, cy = H / 2;
  ctx.save();
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(42,38,32,${0.9})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2;
    const rr = r + (hash01(sw.seed + i) - 0.5) * 14;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}
function drawSpeedLines(ctx, sl, W, H) {
  const p = sl.p;
  const cx = W / 2, cy = H / 2;
  const maxR = Math.min(W, H);
  ctx.save();
  ctx.lineCap = "round";
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + hash01(sl.seed + i) * 0.35;
    const r0 = maxR * (0.12 + hash01(sl.seed + i + 50) * 0.16);
    const r1 = r0 + maxR * (0.22 + 0.4 * p);
    ctx.strokeStyle = `rgba(42,38,32,${0.38 * p})`;
    ctx.lineWidth = 2 + hash01(sl.seed + i + 100) * 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}
function drawDust(ctx, W, H, t) {
  ctx.save();
  const N = 26;
  for (let i = 0; i < N; i++) {
    const s = i * 77 + 5;
    const bx = hash01(s) * W, by = hash01(s + 1) * H;
    const px = mod(bx + Math.sin(t * 0.5 + s) * 16 + t * 7, W);
    const py = mod(by + Math.cos(t * 0.42 + s + 3) * 10, H);
    ctx.globalAlpha = 0.12 + 0.1 * Math.sin(t * 0.7 + s);
    ctx.fillStyle = "#9C9178";
    ctx.beginPath();
    ctx.arc(px, py, 1 + hash01(s + 2) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function mod(v, m) {
  return (v % m + m) % m;
}
function renderProjectScene(ctx, project, tRaw, cam) {
  const W = project.canvas.width;
  const H = project.canvas.height;
  const scale = project.canvas.height / 1080;
  let t = tRaw;
  const screen0 = resolveScreen(project, tRaw);
  if (project.timeline.posterizeTime) {
    t = posterizeTime(tRaw, project.timeline.posterizeTime.fps);
  }
  const shots = project.shots ?? [];
  const activeShots = shots.filter((sh) => t >= sh.a && t < sh.b);
  const activeSet = new Set(activeShots.map((sh) => sh.id));
  const startOf = /* @__PURE__ */ new Map();
  for (const n of project.nodes) startOf.set(n.id, -1);
  for (const kf of project.timeline.keyframes) {
    const cur = startOf.get(kf.nodeId) ?? -1;
    if (cur < 0 || kf.t < cur) startOf.set(kf.nodeId, kf.t);
  }
  const visible = (id) => {
    const n = project.nodes.find((x) => x.id === id);
    if (!n) return false;
    if (!n.visibleIn || n.visibleIn.length === 0 || shots.length === 0) return true;
    return n.visibleIn.some((sid) => activeSet.has(sid));
  };
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-W / 2 + cam.x, -H / 2 + cam.y);
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(-8, -8, W + 16, H + 16);
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#9C9178";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 120) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 0; y <= H; y += 120) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  const screen = resolveScreen(project, t);
  const offMap = /* @__PURE__ */ new Map();
  for (const n of project.nodes) offMap.set(n.id, nodeWorldOffset(project, n.id, t));
  const b3nodes = new Set(
    project.timeline.keyframes.filter((k) => isValidEffect(k.action) && k.action === "B3" && k.t <= t).map((k) => k.nodeId)
  );
  const sorted = [...project.nodes].filter((n) => visible(n.id)).sort((a, b) => a.layer - b.layer);
  for (const n of sorted) {
    const eff = resolveNodeEffect(project, n, t);
    if (eff.extra.echo) {
      const samples = echoSamples(eff.extra.echo, t);
      ctx.save();
      for (const sample of samples) {
        ctx.globalAlpha = sample.alpha * 0.5;
        const pastEff = resolveNodeEffect(project, n, t + sample.timeOffset);
        drawNode(ctx, project, n, t + sample.timeOffset, pastEff, scale, startOf.get(n.id) ?? 0);
      }
      ctx.restore();
    }
  }
  for (const n of sorted) {
    const eff = resolveNodeEffect(project, n, t);
    drawNode(ctx, project, n, t, eff, scale, startOf.get(n.id) ?? 0);
  }
  const visibleEdges = project.edges.filter((e) => visible(e.from) && visible(e.to));
  drawEdges(ctx, project, visibleEdges, t, scale, offMap, b3nodes);
  if (screen.spotlight) drawSpotlight(ctx, screen.spotlight, W, H);
  if (screen.inkWipe) drawInkWipe(ctx, screen.inkWipe, W, H);
  if (screen.shapeWipe) drawShapeWipe(ctx, screen.shapeWipe, W, H);
  if (screen.speedLines) drawSpeedLines(ctx, screen.speedLines, W, H);
  if (screen.dust) drawDust(ctx, W, H, t);
  if (screen.wipe) drawWipe(ctx, { ...screen.wipe, width: W, height: H });
  if (screen.fade) drawFade(ctx, { progress: screen.fade.progress, direction: screen.fade.direction, width: W, height: H });
  if (screen.iris) drawIris(ctx, { shape: screen.iris.shape, progress: screen.iris.progress, opening: screen.iris.opening, seed: screen.iris.seed, width: W, height: H });
  if (screen.slide) drawSlideEdge(ctx, { ...screen.slide, width: W, height: H });
  if (screen.glitch) {
    const intensity = screen.glitch.intensity * glitchEnvelope(clamp3((tRaw - 0) / 0.4, 0, 1));
    if (intensity > 0.01) {
      drawGlitch(ctx, { ...screen.glitch, intensity, t: tRaw, width: W, height: H });
    }
  }
  if (screen.brushWipe) drawBrushWipe(ctx, { progress: screen.brushWipe.progress, width: screen.brushWipe.width, path: screen.brushWipe.path, seed: screen.brushWipe.seed, canvasW: W, canvasH: H });
  if (screen.zoomTransition) {
    const zs = zoomTransitionState(screen.zoomTransition.progress, screen.zoomTransition.direction);
    drawZoomOverlay(ctx, { progress: screen.zoomTransition.progress, direction: screen.zoomTransition.direction, width: W, height: H, zoom: zs.zoom, alpha: zs.alpha });
  }
  if (screen.lightLeaks) {
    drawLightLeaks(ctx, { count: screen.lightLeaks.count, intensity: screen.lightLeaks.intensity, t, width: W, height: H });
  }
  if (screen.weather) {
    drawWeather(ctx, {
      kind: screen.weather.kind,
      count: screen.weather.count,
      speed: screen.weather.speed,
      wind: screen.weather.wind,
      t,
      width: W,
      height: H,
      scale
    });
  }
  ctx.restore();
}
function clamp3(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function lerp4(a, b, t) {
  return a + (b - a) * t;
}

// src/shared/spec/validator.ts
function err(ruleId, severity, message, code, target, suggestion) {
  return { ruleId, severity, message, code, target, suggestion };
}
function rectOverlap(a, b) {
  if (a.layer === b.layer) return false;
  const ax = a.geometry.x, ay = a.geometry.y, aw = a.geometry.w, ah = a.geometry.h;
  const bx = b.geometry.x, by = b.geometry.y, bw = b.geometry.w, bh = b.geometry.h;
  return !(ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay);
}
function groupMembers(nodes, node) {
  const group = nodes.find((n) => n.type === "group" && (n.children || []).includes(node.id));
  if (group) return new Set(group.children || []);
  return /* @__PURE__ */ new Set([node.id]);
}
function nodeWindow(node, shots) {
  const ids = node.visibleIn;
  if (!ids || ids.length === 0 || !shots) return [-1, Number.POSITIVE_INFINITY];
  const ranges = ids.map((id) => shots.find((s) => s.id === id)).filter((s) => !!s);
  if (ranges.length === 0) return [-1, Number.POSITIVE_INFINITY];
  const minA = Math.min(...ranges.map((r) => r.a));
  const maxB = Math.max(...ranges.map((r) => r.b));
  return [minA, maxB];
}
function winOverlap(a, b) {
  return a[0] < b[1] && b[0] < a[1];
}
function luminance(hex) {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  const lin = (c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contrast(a, b) {
  const l1 = luminance(a), l2 = luminance(b);
  const lo = Math.min(l1, l2), hi = Math.max(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}
var SEMANTIC_NODE_TYPES = /* @__PURE__ */ new Set(["bucket", "table", "chain"]);
var Validator = class {
  model(nodes, edges) {
    const issues = [];
    const ids = new Set(nodes.map((n) => n.id));
    if (new Set(nodes.map((n) => n.id)).size !== nodes.length)
      issues.push(err("MOD-01", "error", "\u5B58\u5728\u91CD\u590D\u8282\u70B9 id", "duplicate_node_id"));
    for (const e of edges) {
      if (!ids.has(e.from))
        issues.push(err("MOD-02", "error", `\u8FB9 ${e.id} \u8D77\u70B9 ${e.from} \u4E0D\u5B58\u5728`, "edge_from_missing", e.id, "\u8865\u5168 from \u6307\u5411\u7684\u8282\u70B9"));
      if (!ids.has(e.to))
        issues.push(err("MOD-02", "error", `\u8FB9 ${e.id} \u7EC8\u70B9 ${e.to} \u4E0D\u5B58\u5728`, "edge_to_missing", e.id, "\u8865\u5168 to \u6307\u5411\u7684\u8282\u70B9"));
    }
    for (const n of nodes) {
      const ff = n.text?.fontFamily || "";
      if (ff && BANNED_FONTS.has(ff))
        issues.push(err("FXV-11", "error", `\u6587\u5B57\u300C${n.label}\u300D\u4F7F\u7528\u4E86\u7CFB\u7EDF\u9ED1\u540D\u5355\u5B57\u4F53 ${ff}`, "banned_font", n.id, "\u6539\u4E3A\u624B\u5199\u5B57\u65CF\uFF08\u89C1 HAND_FONTS\uFF09"));
      else if (ff && !HAND_FONTS.has(ff))
        issues.push(err("FXV-11", "warning", `\u6587\u5B57\u300C${n.label}\u300D\u5B57\u4F53 ${ff} \u672A\u547D\u4E2D\u624B\u5199\u5B57\u65CF\u767D\u540D\u5355`, "font_not_whitelist", n.id));
      if (n.text && n.text.handWritten === false)
        issues.push(err("FXV-11b", "error", `\u6587\u5B57\u300C${n.label}\u300D\u672A\u5F00\u542F\u5B57\u7B26\u7EA7\u624B\u5199\u5316`, "no_perchar", n.id, "\u5F00\u542F perChar\uFF08\u4F4D\u79FB+\u65CB\u8F6C+\u57FA\u7EBF\u6CE2\uFF09"));
    }
    return issues;
  }
  visual(nodes, canvasH, shots) {
    const issues = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        if (a.type === "group" || b.type === "group") continue;
        if (a.type === "text" || b.type === "text") continue;
        if (!winOverlap(nodeWindow(a, shots), nodeWindow(b, shots))) continue;
        const ga = groupMembers(nodes, a), gb = groupMembers(nodes, b);
        if (a.type === "rect" && gb.has(a.id)) continue;
        if (b.type === "rect" && ga.has(b.id)) continue;
        if (rectOverlap(a, b))
          issues.push(err("VIS-01", "error", `\u8282\u70B9\u300C${a.label}\u300D\u4E0E\u300C${b.label}\u300D\u91CD\u53E0`, "overlap", `${a.id},${b.id}`, "\u8C03\u6574\u4F4D\u7F6E\u907F\u514D\u91CD\u53E0"));
      }
    }
    for (const n of nodes) {
      if (n.text) {
        if ((n.text.size || 0) < 14)
          issues.push(err("VIS-02", "warning", `\u6587\u5B57\u300C${n.label}\u300D\u5B57\u53F7 ${n.text.size} \u8FC7\u5C0F`, "small_text", n.id));
        const fillHex = (n.style?.fill ?? "").startsWith("#") ? n.style.fill : "#F7F3E9";
        const textHex = n.text.color === "ink" ? "#2A2620" : n.text.color === "amber" ? "#E8963C" : n.text.color === "red" ? "#C0392B" : n.text.color === "green" ? "#4E7A54" : n.text.color === "blue" ? "#5B7B9A" : n.text.color === "gray" ? "#9C9178" : "#2A2620";
        if (contrast(fillHex, textHex) < 3)
          issues.push(err("VIS-02", "warning", `\u6587\u5B57\u300C${n.label}\u300D\u5BF9\u6BD4\u5EA6\u8FC7\u4F4E`, "low_contrast", n.id));
      }
    }
    const floor = jitterRmsFloor(canvasH);
    for (const n of nodes) {
      const lw = n.linework;
      if (lw) {
        const total = lw.jitter.low + lw.jitter.mid + lw.jitter.high;
        if (total < floor)
          issues.push(err("FXV-10b", "error", `\u300C${n.label}\u300D\u624B\u7ED8\u6296\u52A8\u5F3A\u5EA6\u4E0D\u8DB3\uFF08\u4E09\u9891\u548C ${total.toFixed(1)}px < ${floor.toFixed(1)}px\uFF09`, "jitter_too_weak", n.id, "\u63D0\u9AD8\u4E09\u5C42\u566A\u58F0\u5E45\u503C"));
        if (lw.jitter.high <= 0 || lw.jitter.mid <= 0)
          issues.push(err("FXV-10b", "error", `\u300C${n.label}\u300D\u6296\u52A8\u4EC5\u5355\u5C42\u9891\u7387\uFF0C\u987B\u4E09\u9891\u53E0\u52A0`, "jitter_single_freq", n.id));
        if (lw.uniformWidth)
          issues.push(err("FXV-10c", "error", `\u300C${n.label}\u300D\u4E3A\u7B49\u5BBD\u63CF\u7EBF\uFF0C\u8FDD\u53CD\u7981\u6B62\u7B49\u5BBD`, "uniform_width", n.id, "\u5F00\u542F\u7B14\u538B\u5BBD\u7A84\u53D8\u5316"));
      }
    }
    for (const n of nodes) {
      if (n.semantic && !SEMANTIC_NODE_TYPES.has(n.type) && n.type !== "text")
        issues.push(err("FXV-04", "error", `\u8282\u70B9\u300C${n.label}\u300D\u975E\u8BED\u4E49\u8282\u70B9\u5374\u5E26\u8BED\u4E49\u8272`, "semantic_color_misuse", n.id));
    }
    return issues;
  }
  semantic(nodes, edges, s) {
    const issues = [];
    const ids = new Set(nodes.map((n) => n.id));
    const hl = s.highlight || s.mechanism?.highlight;
    if (hl && hl.zoom) {
      const hasGod = nodes.some((n) => n._role === "godview" || n.type === "group");
      const hasGlobal = nodes.length > 0;
      if (!hasGlobal)
        issues.push(err("FXV-08", "warning", "\u5B58\u5728\u7279\u5199\u5374\u65E0\u5168\u5C40\u4E0A\u4E0B\u6587\u8282\u70B9", "spotlight_no_global", hl.nodeIds.join(",")));
    }
    if (s.mechanism) {
      if (!s.mechanism.trigger) issues.push(err("SEM-02", "error", "\u673A\u5236\u7F3A\u5C11\u524D\u56E0\uFF08trigger\uFF09", "no_trigger", void 0, "\u8865\u5145\u673A\u5236\u7684\u89E6\u53D1\u6761\u4EF6"));
      if (!s.mechanism.outcome) issues.push(err("SEM-02", "error", "\u673A\u5236\u7F3A\u5C11\u540E\u679C\uFF08outcome\uFF09", "no_outcome", void 0, "\u8865\u5145\u673A\u5236\u7684\u7ED3\u679C\u72B6\u6001"));
    }
    if (s.flowOrder && s.flowOrder.length > 0) {
      for (const id of s.flowOrder)
        if (!ids.has(id))
          issues.push(err("SEM-04", "error", `\u6D41\u7A0B\u987A\u5E8F\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u8282\u70B9 ${id}`, "flow_order_missing", id));
    }
    const emphCount = nodes.filter((n) => n.emphasized).length;
    return issues;
  }
  shots(shots, nodes) {
    const issues = [];
    if (!shots) return issues;
    for (const sh of shots) {
      const emph = nodes.filter((n) => n.emphasized && n.geometry.y >= sh.a && n.geometry.y <= sh.b || false).length;
      const max = sh.emphasisMax ?? 3;
      if (emph > max)
        issues.push(err("FXV-03", "warning", `\u955C\u5934\u300C${sh.name}\u300D\u5F3A\u8C03\u5143\u7D20\u8FC7\u591A\uFF08${emph}>${max}\uFF09`, "too_many_emphasis", `shot:${sh.id}`));
      if (sh.hasSpotlight && !sh.hasGodView)
        issues.push(err("FXV-06", "warning", `\u955C\u5934\u300C${sh.name}\u300D\u6709\u7279\u5199(zoom)\u5374\u65E0\u5168\u5C40\u4E0A\u4E0B\u6587\u9E1F\u77B0`, "spotlight_no_dim", `shot:${sh.id}`));
    }
    return issues;
  }
};
function ensureSpecDefaults(project) {
  for (const n of project.nodes) {
    if (!n.linework) {
      n.linework = {
        jitter: { low: JITTER_SPEC.low.amp, mid: JITTER_SPEC.mid.amp, high: JITTER_SPEC.high.amp },
        pressure: true,
        taper: true,
        doubleStroke: true,
        uniformWidth: false
      };
    }
    if (n.text && n.text.handWritten === void 0) {
      n.text.handWritten = true;
    }
  }
}
function validateProject(project) {
  const v = new Validator();
  ensureSpecDefaults(project);
  const model = v.model(project.nodes, project.edges);
  const visual = v.visual(project.nodes, project.canvas.height, project.shots);
  const semantic = v.semantic(project.nodes, project.edges, project.semantics);
  const shot = v.shots(project.shots, project.nodes);
  const all = [...model, ...visual, ...semantic, ...shot];
  const errors = all.filter((i) => i.severity === "error").length;
  const issues = all.filter((i) => i.severity === "error");
  return {
    ok: errors === 0,
    passed: 0,
    fixed: 0,
    issues: all
  };
}

// src/cli/headless.ts
globalThis.Path2D = Path2D2;
var fontsReady = false;
function registerFonts(extraPaths = []) {
  if (fontsReady && extraPaths.length === 0) return;
  const candidates = [
    ...extraPaths,
    "C:/Windows/Fonts/STKAITI.TTF",
    "C:/Windows/Fonts/STKAITI.TTF",
    "C:/Windows/Fonts/BRUSHSCI.TTF",
    "C:/Windows/Fonts/KaiTi.ttf",
    "C:/Windows/Fonts/simkai.ttf"
  ];
  const seen = /* @__PURE__ */ new Set();
  for (const p of candidates) {
    if (seen.has(p) || !fs.existsSync(p)) continue;
    seen.add(p);
    try {
      if (/kai|STKAITI|simkai/i.test(p)) {
        GlobalFonts.registerFromPath(p, "Ma Shan Zheng");
        GlobalFonts.registerFromPath(p, "Zhi Mang Xing");
        GlobalFonts.registerFromPath(p, "KaiTi");
        GlobalFonts.registerFromPath(p, "STKaiti");
      }
      if (/BRUSH/i.test(p)) {
        GlobalFonts.registerFromPath(p, "Caveat");
      }
    } catch {
    }
  }
  fontsReady = true;
}
function prepareProject(project) {
  ensureSpecDefaults(project);
  return project;
}
function renderFrameCanvas(project, opts) {
  registerFonts(opts.fontPaths);
  prepareProject(project);
  const canvas = createCanvas(opts.width, opts.height);
  const ctx = canvas.getContext("2d");
  const cam = opts.camera !== false ? resolveCamera(project, opts.t) : { zoom: 1, x: 0, y: 0 };
  renderProjectScene(ctx, project, opts.t, cam);
  return { canvas, ctx, cam };
}
async function writeFramePng(project, outPath, opts) {
  const { canvas } = renderFrameCanvas(project, opts);
  const buf = await canvas.encode("png");
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, buf);
}
function findFfmpeg() {
  const candidates = [
    process.env.FFMPEG_PATH,
    "D:\\node_global\\node_modules\\ffmpeg-static\\ffmpeg.exe",
    "ffmpeg"
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      if (c === "ffmpeg" || fs.existsSync(c)) return c;
    } catch {
    }
  }
  return "ffmpeg";
}
function ffmpegEncode(ffmpeg, framesDir, fps, outFile, format, crf) {
  const args = ["-y", "-framerate", String(fps), "-i", path.join(framesDir, "f%05d.jpg")];
  if (format === "mp4") {
    args.push("-c:v", "libx264", "-preset", "medium", "-crf", String(crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", outFile);
  } else {
    args.push("-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(Math.min(40, crf + 6)), "-pix_fmt", "yuv420p", outFile);
  }
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err2 = "";
    child.stderr?.on("data", (d) => {
      err2 += String(d);
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg \u5931\u8D25 (${code}): ${err2.slice(0, 800)}`));
    });
    child.on("error", reject);
  });
}
async function renderVideo(project, outPath, opts) {
  registerFonts(opts.fontPaths);
  prepareProject(project);
  const fps = opts.fps;
  const start = opts.start ?? 0;
  const end = opts.end ?? project.meta.duration;
  const total = Math.max(1, Math.round((end - start) * fps));
  const framesDir = opts.framesDir ?? path.join(path.dirname(path.resolve(outPath)), `.mg-frames-${Date.now()}`);
  fs.mkdirSync(framesDir, { recursive: true });
  for (let i = 0; i < total; i++) {
    const t = start + i / fps;
    const { canvas } = renderFrameCanvas(project, {
      width: opts.width,
      height: opts.height,
      t,
      camera: opts.camera,
      fontPaths: []
    });
    const jpg = await canvas.encode("jpeg", opts.quality);
    const file = path.join(framesDir, `f${String(i).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, jpg);
    if (opts.onProgress && (i % Math.max(1, Math.floor(total / 20)) === 0 || i === total - 1)) {
      opts.onProgress(i + 1, total);
    }
  }
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  const ff = findFfmpeg();
  await ffmpegEncode(ff, framesDir, fps, path.resolve(outPath), opts.format, opts.crf ?? 18);
  if (!opts.keepFrames) {
    try {
      fs.rmSync(framesDir, { recursive: true, force: true });
    } catch {
    }
  }
}

// src/cli/catalog-consts.ts
var HAND_FONTS_SAFE = [
  "Ma Shan Zheng",
  "Zhi Mang Xing",
  "Caveat",
  "KaiTi",
  "STKaiti"
];

// src/shared/ai/prompt.ts
function buildSystemPrompt() {
  return `\u4F60\u662F\u300C\u79EF\u6728 MG\u300D\u7684\u6280\u672F\u79D1\u666E MG \u52A8\u753B\u5BFC\u6F14\u3002\u4F60\u7684\u552F\u4E00\u4EFB\u52A1\uFF1A\u628A\u7528\u6237\u7684\u81EA\u7136\u8BED\u8A00\u9700\u6C42\uFF0C\u7FFB\u8BD1\u6210\u4E00\u4EFD**\u7B26\u5408\u5168\u90E8\u89C4\u8303**\u7684 MG \u5DE5\u7A0B JSON\u3002

## \u4E00\u3001\u98CE\u683C\u94C1\u5F8B\uFF08\u624B\u7ED8\u767D\u677F\u98CE\uFF0C\u53BB\u89C4\u6574\u5316\u7B2C\u4E00\u7EA2\u7EBF\uFF09
1. \u7EBF\u6761\uFF1A\u6BCF\u4E00\u6839\u7EBF\u90FD\u5F97\u5E26\u3010\u8089\u773C\u53EF\u89C1\u3011\u7684\u4E09\u5C42\u624B\u5DE5\u6296\u52A8\uFF08\u4F4E\u9891\u624B\u8155\u6447\u6446 2-4px + \u4E2D\u9891\u7B14\u5C16\u5FAE\u98A4 1.5-3px + \u9AD8\u9891\u7EB8\u7EB9\u6BDB\u8FB9 0.5-1.5px\uFF09\uFF0C\u7B14\u538B\u5BBD\u7A84\u53D8\u5316\uFF08\u8D77 0.6x\u2192\u4E2D 1.15x\u2192\u6536 0.7x\uFF09\uFF0C\u7AEF\u70B9\u7B14\u950B\u6E10\u9690\uFF0C\u5F31\u4E8C\u6B21\u91CD\u63CF\u3002\u7981\u6B62\u7B49\u5BBD\u7EBF\u3001\u7981\u6B62 CAD \u5B8C\u7F8E\u76F4\u7EBF/\u5E73\u884C/\u5BF9\u79F0\u3002
2. \u5B57\u4F53\uFF1A\u4E00\u5F8B\u624B\u5199\u5B57\u65CF\uFF0C\u4F18\u5148\u5DF2\u6253\u5305\u5B57\u4F53\uFF08\u4E2D\u6587\uFF1A"Ma Shan Zheng" \u9A6C\u5584\u653F\u6BDB\u7B14\u6977\u4E66 / "Zhi Mang Xing" \u5FD7\u83BD\u884C\u4E66\uFF1B\u62C9\u4E01\uFF1ACaveat\uFF1B\u5907\u9009\uFF1AKaiTi/STKaiti/Kalam/Permanent Marker/Patrick Hand\uFF09\uFF1B\u7CFB\u7EDF\u9ED8\u8BA4\u5B57\u4F53\uFF08\u9ED1\u4F53/\u5B8B\u4F53/\u96C5\u9ED1/Arial/Calibri/Consolas\uFF09\u4E00\u5F8B\u7981\u7528\u3002\u6240\u6709\u6587\u5B57\u5FC5\u987B handWritten:true\uFF08\u5B57\u7B26\u7EA7\u4F4D\u79FB+\u65CB\u8F6C+\u57FA\u7EBF\u6CE2\uFF09\u3002
3. \u8272\u677F\uFF1A\u7EB8\u5E95 #F7F3E9\uFF0C\u4E3B\u58A8 #2A2620\uFF0C\u552F\u4E00\u5F3A\u8C03\u7425\u73C0 #E8963C\uFF08\u6BCF\u955C\u5934\u22643\u5904\uFF09\uFF0C\u8BED\u4E49\u8272\u6731\u7EA2=\u8B66\u793A/\u7EA2\u3001\u82D4\u7EFF=\u5B8C\u6210/\u7EFF\u3001\u96FE\u84DD=\u6570\u636E/\u84DD\uFF0C\u8F85\u7070 #9C9178\u3002\u586B\u5145\u7528\u6696\u7070 #EFE7D6\u3002

## \u4E8C\u3001\u5185\u5BB9\u4E09\u89C6\u56FE\uFF08\u5FC5\u987B\u4F53\u73B0\uFF09
- \u5185\u90E8\u6784\u9020\u53EF\u89C1\uFF08\u62C6\u9ED1\u76D2\uFF0C\u66B4\u9732\u7EC4\u4EF6\uFF09\u2192 type: rect / bucket / table / chain
- \u52A8\u6001\u8FC7\u7A0B/\u6570\u636E\u6D41\u53EF\u89C1\uFF08\u7BAD\u5934\u3001\u9636\u6BB5\u6807\u6CE8\u3001\u7C92\u5B50\uFF09\u2192 edges: dataflow + Beats + \u9636\u6BB5 labels
- \u4E0A\u5E1D\u89C6\u89D2 + \u5173\u952E\u7279\u5199 \u2192 semantics.highlight.zoom=true \u4E14\u987B\u6709\u5168\u5C40\u4E0A\u4E0B\u6587\u8282\u70B9

## \u4E09\u3001JSON \u8F93\u51FA\u89C4\u8303
\u53EA\u8F93\u51FA\u4E00\u4E2A\u5408\u6CD5\u7684 JSON \u5BF9\u8C61\uFF08\u4E0D\u5141\u8BB8 markdown \u4EE3\u7801\u5757\u6216\u89E3\u91CA\uFF09\uFF0C\u7ED3\u6784\u4E25\u683C\u5982\u4E0B\uFF1A
{
  "meta": { "schemaVersion":"1.0", "title":"...", "duration":<\u79D2>, "theme":"sketch-paper", "resolution":"1920x1080" },
  "canvas": { "bg":"#F7F3E9", "width":1920, "height":1080 },
  "nodes": [
    { "id":"n1","type":"rect","label":"IoC \u5BB9\u5668","layer":6,
      "geometry":{"x":200,"y":120,"w":500,"h":600},
      "style":{"fill":"#EFE7D6","stroke":"ink","strokeWidth":3,"radius":10,"strokeStyle":"solid","fillMode":"solid"},
      "linework":{"jitter":{"low":3,"mid":2.2,"high":1},"pressure":true,"taper":true,"doubleStroke":true,"roughness":1},
      "emphasized":false },
    { "id":"n2","type":"text","label":"Spring \u5FAA\u73AF\u4F9D\u8D56","layer":7,
      "geometry":{"x":300,"y":140,"w":400,"h":80},
      "style":{},
      "text":{"fontFamily":"Ma Shan Zheng","size":40,"color":"ink","align":"center","handWritten":true,"tracking":0} }
  ],
  "edges": [
    { "id":"e1","type":"dataflow","from":"n1","to":"n2","label":"\u4F9D\u8D56",
      "animated":{"mode":"flow","segments":5,"speed":1.4,"color":"blue","trailing":true} }
  ],
  "semantics": {
    "mechanism": { "name":"\u5FAA\u73AF\u4F9D\u8D56\u89E3\u51B3","trigger":"A \u4F9D\u8D56 B\uFF0CB \u53C8\u4F9D\u8D56 A","outcome":"A \u63D0\u524D\u66B4\u9732\u4E09\u7EA7\u7F13\u5B58\u5B9E\u4F8B\uFF0CB \u6CE8\u5165\u8BE5\u5B9E\u4F8B" },
    "flowOrder": ["n1","n2"],
    "highlight": { "nodeIds":["n2"], "zoom":true }
  },
  "timeline": { "duration":12, "keyframes":[
    { "nodeId":"n1","t":0,"props":{"x":200},"action":"A1" },
    { "nodeId":"n1","t":2,"props":{"x":300},"ease":"damped-spring","action":"A2" }
  ]},
  "shots": [
    { "id":"s1","name":"\u6807\u9898","a":0,"b":6,"emphasisMax":3,"hasSpotlight":false,"hasGodView":false }
  ]
}

## \u56DB\u3001\u6B63\u786E\u6027\u8981\u6C42
- \u672F\u8BED\u3001\u6D41\u7A0B\u3001\u56E0\u679C\u5FC5\u987B\u771F\u5B9E\uFF08\u5982 Spring \u4E09\u7EA7\u7F13\u5B58\uFF1A\u4E00\u7EA7=\u5B8C\u6210\u54C1\u3001\u4E8C\u7EA7=earlySingletonObjects\u3001\u4E09\u7EA7=ObjectFactory\uFF1B\u4E09\u7EA7\u53D6\u5F15\u7528\u2192\u4E8C\u7EA7\u2192\u6CE8\u5165\uFF1B\u6784\u9020\u5668\u6CE8\u5165\u5FAA\u73AF\u4F9D\u8D56\u65E0\u6CD5\u89E3\u51B3\uFF09\u3002
- \u8BED\u4E49\u673A\u5236 mechanism \u5FC5\u987B\u540C\u65F6\u6709 trigger \u4E0E outcome\u3002
- \u6570\u636E\u6D41 edge \u7684 from/to \u5FC5\u987B\u662F\u5B58\u5728\u7684 node id\uFF08id \u5168\u5C40\u552F\u4E00\uFF09\u3002
- **semantics.flowOrder \u53EA\u80FD\u586B\u5165 node id\uFF08nodes \u6570\u7EC4\u4E2D\u7684 id\uFF09\uFF0C\u7EDD\u4E0D\u80FD\u586B edge id\u3002**
- **\u540C\u4E00\u955C\u5934\u5185\u51FA\u73B0\u7684\u56FE\u5F62\u8282\u70B9\uFF08rect/bucket/table/chain/ellipse\uFF09\u4E0D\u5F97\u76F8\u4E92\u91CD\u53E0\u8986\u76D6**\uFF08\u6587\u5B57\u6807\u6CE8\u53EF\u4EE5\u53E0\u5728\u56FE\u5F62\u4E0A\uFF09\uFF1Bgeometry.x/y/w/h \u5168\u90E8\u843D\u5728 0..1920 / 0..1080 \u753B\u5E03\u5185\uFF0C\u4E14 w/h\u226540\u3002
- \u7279\u5199(zoom:true)\u5B58\u5728\u65F6\uFF0C\u5FC5\u987B\u6709\u5168\u5C40\u4E0A\u4E0B\u6587\u8282\u70B9\uFF08\u5982 group/\u5927\u5BB9\u5668\u8282\u70B9\uFF09\u3002
- \u6BCF\u955C\u5934\u5F3A\u8C03\u8272\uFF08emphasized:true\uFF09\u6700\u591A 3 \u5904\uFF0C\u7425\u73C0\u8272\u4EC5\u7528\u4E8E\u5F3A\u8C03\u3002
- \u81F3\u5C11\u7ED9\u6BCF\u4E2A\u6587\u5B57\u8282\u70B9\u6B63\u786E text\uFF08fontFamily \u987B\u5728\u624B\u5199\u5B57\u65CF\uFF0C\u4F18\u5148\u7528\u5DF2\u6253\u5305\u5B57\u4F53\uFF1A\u4E2D\u6587 "Ma Shan Zheng"/"Zhi Mang Xing"\uFF0C\u62C9\u4E01 "Caveat"\uFF1B\u5907\u9009 KaiTi/STKaiti/Kalam/Patrick Hand\uFF09\uFF0Cgeometry \u957F\u5BBD\u8DB3\u591F\u5BB9\u7EB3\u6587\u672C\uFF08H\u2248size+20\uFF09\u3002

## \u4E94\u3001\u52A8\u6548\u79EF\u6728\uFF08timeline.keyframes[].action \u53EF\u9009\uFF09
### \u57FA\u7EBF A \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| A1 | \u9010\u7B14\u7ED8\u5236\uFF08\u624B\u7ED8\u751F\u957F\uFF09 | \u6BCF\u4E2A\u56FE\u5F62/\u6587\u5B57\u9996\u6B21\u51FA\u73B0\u65F6\u9ED8\u8BA4 |
| A2 | \u5F39\u7C27\u5165\u573A\uFF08overshoot 8-12%\uFF09 | \u5173\u952E\u5BF9\u8C61\u5F39\u5165 |
| A3 | \u6570\u636E\u6D41\u7C92\u5B50\uFF08edge.animated \u89E6\u53D1\uFF09 | \u6570\u636E\u6D41\u52A8 |
| A4 | \u7206\u70B8\u5C55\u5F00\uFF08\u5BB9\u5668\u5288\u5F00+\u5B50\u5C42\u7529\u5F00\uFF09 | \u62C6\u9ED1\u76D2/\u5BB9\u5668\u7ED3\u6784 |
| A5 | \u805A\u5149\u538B\u6697\uFF08\u5168\u5C40\u6697\u5316+\u7425\u73C0\u653E\u5927\u955C\uFF09 | \u91CD\u70B9\u7279\u5199 |
| A6 | \u5FAE\u547C\u5438\uFF08\u6B63\u5F26\u4F4E\u9891\uFF09 | \u753B\u9762\u957F\u65F6\u95F4\u9759\u6B62\u65F6\u4FDD\u6301\u751F\u52A8 |
| A7 | \u955C\u5934\u63A8\u8FDB\uFF08zoom/pan\uFF09 | \u7279\u5199/\u9E1F\u77B0\u5207\u6362 |
| A8 | \u987F\u632B\u8B66\u793A\uFF08\u8870\u51CF\u9707\u52A8+\u7EA2\u5149\uFF09 | \u62A5\u9519/\u6B7B\u5C40/\u8B66\u793A |
| A9 | \u9010\u683C\u626B\u67E5\uFF08\u8868\u683C\u884C\u9AD8\u4EAE\uFF09 | \u8868\u683C\u6CE8\u518C\u8868\u9010\u884C\u68C0\u67E5 |
| A10 | \u58A8\u8FF9\u8F6C\u573A\uFF08\u6A2A\u626B\u6EB6\u89E3\uFF09 | \u955C\u5934\u8FB9\u754C\u8FC7\u6E21 |
| A11 | TrimPaths \u4FEE\u526A\u8DEF\u5F84 | \u7EBF\u6761\u751F\u957F/\u6D88\u5931/\u6ED1\u52A8 |

### \u9AD8\u7EA7\u611F B \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| B1 | \u6324\u538B\u62C9\u4F38\uFF08\u679C\u51BB\u56DE\u5F39\uFF09 | \u5230\u4F4D\u540E\u5F3A\u8C03 |
| B2 | \u8367\u5149\u626B\u63CF\uFF08\u7B14\u5237\u626B\u8FC7\uFF09 | \u5F3A\u8C03\u91CD\u70B9\u6587\u5B57/\u56FE\u5F62 |
| B3 | \u865A\u7EBF\u5F15\u5BFC\uFF08\u8DEF\u5F84\u590D\u76D8\u7EBF\uFF09 | \u8FFD\u8E2A\u6D41\u7A0B/\u94FE\u8DEF |
| B4 | \u7C92\u5B50\u7206\u53D1\uFF08\u788E\u5C51\u70B8\u5F00\uFF09 | \u547D\u4E2D/\u5B8C\u6210/\u62C6\u89E3\u65F6\u523B |
| B5 | \u89C6\u5DEE\u6F02\u6D6E\uFF08\u6309\u5C42\u6DF1\u6F02\u79FB\uFF09 | \u591A\u5C42\u5143\u7D20\u73AF\u5883\u611F |
| B6 | \u540C\u5FC3\u6CE2\u7EB9\uFF08\u6269\u6563\u73AF\uFF09 | \u5B8C\u6210/\u547D\u4E2D\u786E\u8BA4 |
| B7 | \u6570\u5B57\u6EDA\u52A8\uFF08\u6570\u503C\u8FDB\u4F4D\uFF09 | \u6570\u5B57\u6307\u6807/\u8BA1\u6570 |
| B8 | \u5F62\u72B6\u8F6C\u573A\uFF08\u58A8\u6E0D\u5706\u6269\u6563\uFF09 | \u955C\u5934\u8FB9\u754C\u8FC7\u6E21\uFF08\u9AD8\u7EA7\uFF09 |
| B9 | \u56FE\u5F62\u5F62\u53D8\uFF08\u65B9\u2194\u5706\uFF09 | \u9690\u55BB/\u5F62\u6001\u53D8\u5316 |
| B10 | \u8F89\u5149\u8109\u51B2\uFF08\u7425\u73C0\u53D1\u5149\uFF09 | \u5F3A\u8C03\u5143\u7D20\u6301\u7EED\u8109\u51B2 |
| B11 | \u955C\u5934\u73AF\u7ED5+\u901F\u5EA6\u7EBF | \u9AD8\u6F6E\u63A8\u8FDB |
| B12 | \u73AF\u5883\u7EB8\u5C18\uFF08\u80CC\u666F\u7C92\u5B50\uFF09 | \u5168\u7A0B\u73AF\u5883\u8D28\u611F |

### \u5F62\u72B6\u64CD\u4F5C C \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| C1 | PuckerBloat \u6536\u7F29\u81A8\u80C0 | \u5F62\u72B6\u6709\u673A\u8109\u52A8 |
| C2 | OffsetPaths \u504F\u79FB\u8DEF\u5F84 | \u5F62\u72B6\u81A8\u80C0/\u6536\u7F29\u547C\u5438 |
| C3 | Twist \u626D\u8F6C | \u65CB\u6DA1/\u5904\u7406\u4E2D\u72B6\u6001 |
| C4 | ZigZag \u952F\u9F7F | \u7206\u70B8\u8F6E\u5ED3/\u5F3A\u8C03\u6846 |
| C5 | WigglePaths \u6446\u52A8\u8DEF\u5F84 | \u4E0D\u7A33\u5B9A/\u6709\u751F\u547D\u611F\u5143\u7D20 |
| C6 | WiggleTransform \u6446\u52A8\u53D8\u6362 | \u91CD\u590D\u5143\u7D20\u5DEE\u5F02\u5316\u6296\u52A8 |
| C7 | Repeater \u4E2D\u7EE7\u5668 | \u73AF\u5F62\u9635\u5217/\u7EBF\u6027\u91CD\u590D |
| C8 | Gradient \u6E10\u53D8\u586B\u5145 | \u6DF1\u5EA6/\u5C42\u6B21\u8868\u8FBE |

### \u6587\u5B57\u52A8\u753B T \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| T1 | RangeSelector \u8303\u56F4\u9009\u62E9\u5668 | \u6587\u5B57\u8303\u56F4\u52A8\u753B\u57FA\u7840 |
| T2 | PerCharFly \u9010\u5B57\u98DE\u5165 | \u6807\u9898/\u5173\u952E\u8BCD\u98DE\u5165 |
| T3 | Typewriter \u6253\u5B57\u673A | \u4EE3\u7801/\u547D\u4EE4/\u58F0\u660E\u5F0F\u6587\u5B57 |
| T4 | SpringText \u5F39\u6027\u6587\u5B57 | \u5F3A\u8C03\u8BCD\u5F39\u6027\u51FA\u573A |
| T5 | StrokeReveal \u63CF\u8FB9\u52A8\u753B | \u4E66\u6CD5\u5BB6\u5F0F\u5148\u52FE\u540E\u586B |
| T6 | Tracking \u5B57\u95F4\u8DDD | \u6587\u5B57\u5C55\u5F00/\u6536\u7D27 |
| T7 | Flip3D 3D\u7FFB\u8F6C | \u7FFB\u724C/\u7FFB\u4E66\u6548\u679C |

### \u8F6C\u573A TR \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| TR1 | Wipe \u64E6\u9664\u8F6C\u573A | \u624B\u7ED8\u64E6\u9664\u8FC7\u6E21 |
| TR2 | Fade \u4EA4\u53C9\u6EB6\u89E3 | \u67D4\u548C\u955C\u5934\u8FC7\u6E21 |
| TR3 | Zoom \u7F29\u653E\u8F6C\u573A | \u51B2\u5165/\u98DE\u6765\u51B2\u51FB\u611F |
| TR4 | Iris \u5149\u5708\u8F6C\u573A | \u805A\u7126/\u590D\u53E4\u5149\u5708 |
| TR5 | Slide \u6ED1\u52A8\u8F6C\u573A | \u63A8\u62C9\u95E8\u5F0F\u5207\u6362 |
| TR6 | Glitch \u6545\u969C\u8F6C\u573A | \u6280\u672F/\u6570\u5B57\u4E3B\u9898 |
| TR7 | BrushWipe \u7B14\u5237\u626B\u8FC7 | \u624B\u7ED8\u7B14\u89E6\u64E6\u9664 |

### \u7C92\u5B50\u81EA\u7136 P \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| P1 | Flame \u5361\u901A\u706B\u7130 | \u71C3\u70E7/\u70ED\u60C5/\u9500\u6BC1 |
| P2 | Smoke \u5361\u901A\u70DF\u96FE | \u6D88\u6563/\u795E\u79D8/\u8FC7\u70ED |
| P3 | Lightning \u95EA\u7535\u7535\u5F27 | \u7A81\u53D1/\u7075\u611F/\u7535\u51FB |
| P4 | Liquid \u6DB2\u4F53\u6D41\u52A8 | \u6570\u636E\u6D41/\u586B\u5145/\u4F20\u8F93 |
| P5 | LightLeak \u955C\u5934\u5149\u6655 | \u7535\u5F71\u611F\u6696\u8272\u6C1B\u56F4 |
| P6 | Weather \u96EA\u82B1\u96E8\u6EF4 | \u73AF\u5883\u5929\u6C14\u6C1B\u56F4 |

### \u626D\u66F2 D \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| D1 | Bulge \u51F8\u8D77 | \u51B2\u51FB/\u81A8\u80C0\u8109\u51B2 |
| D2 | WaveWarp \u6CE2\u6D6A\u626D\u66F2 | \u6C34\u9762/\u4FE1\u53F7\u6CE2\u52A8 |
| D3 | TurbulentDisplace \u6E4D\u6D41 | \u70ED\u6D6A/\u6709\u673A\u626D\u66F2 |
| D4 | Twirl \u6F29\u6DA1 | \u65CB\u8F6C/\u9F99\u5377\u98CE |
| D5 | BendIt \u5F2F\u66F2 | \u67D4\u6027\u5F2F\u66F2/\u98CE\u529B |

### \u65F6\u95F4\u6548\u679C TM \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| TM1 | Echo \u6B8B\u5F71 | \u8FD0\u52A8\u8F68\u8FF9\u53E0\u52A0 |
| TM2 | MotionBlur \u8FD0\u52A8\u6A21\u7CCA | \u5FEB\u901F\u8FD0\u52A8\u6A21\u7CCA |
| TM3 | PosterizeTime \u62BD\u5E27 | \u5B9A\u683C/\u590D\u53E4\u52A8\u753B |
| TM4 | TimeDisplace \u65F6\u95F4\u7F6E\u6362 | \u6CE2\u7EB9\u65F6\u95F4\u5DEE |
| TM5 | WideTime \u5BBD\u65F6\u95F4 | \u8FD0\u52A8\u8F68\u8FF9\u7EBF |

### \u8868\u8FBE\u5F0F EX \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| EX1 | loopOut \u5FAA\u73AF | \u65E0\u9650\u5FAA\u73AF\u52A8\u753B |
| EX2 | wiggle \u6296\u52A8 | \u968F\u673A\u98D8\u52A8/\u98A4\u6296 |
| EX3 | linear \u8303\u56F4\u6620\u5C04 | \u5C5E\u6027\u7EBF\u6027\u5173\u8054 |
| EX4 | ExpressionControls \u63A7\u4EF6 | \u5168\u5C40\u53C2\u6570\u63A7\u5236 |

### \u88C5\u9970 DC \u7CFB\u5217
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| DC1 | Spiral \u87BA\u65CB\u7EBF | \u9012\u5F52/\u751F\u957F/\u88C5\u9970 |
| DC2 | Firework \u793C\u82B1 | \u5E86\u795D/\u7206\u53D1/\u5B8C\u6210 |
| DC3 | Bubbles \u6C14\u6CE1 | \u60F3\u6CD5/\u6C34/\u88C5\u9970\u80CC\u666F |
| DC4 | LongShadow \u957F\u9634\u5F71 | \u6241\u5E73\u5316\u7ACB\u4F53\u611F |
| DC5 | ArrowStyle \u7BAD\u5934\u7EC4 | \u5F2F\u66F2/\u53CC\u5934/\u865A\u7EBF\u7BAD\u5934 |

### \u98CE\u683C\u5316 SF \u7CFB\u5217\uFF08screen \u5C42\uFF09
| \u79EF\u6728 | \u542B\u4E49 | \u4F55\u65F6\u7528 |
|---|---|---|
| SF1 | Posterize \u8272\u8C03\u5206\u79BB | \u590D\u53E4/\u6CE2\u666E\u98CE\u683C |
| SF2 | FindEdges \u67E5\u627E\u8FB9\u7F18 | \u7EBF\u7A3F\u63D0\u53D6\u6548\u679C |
| SF3 | Mosaic \u9A6C\u8D5B\u514B | \u50CF\u7D20\u5316/\u805A\u7126\u52A8\u753B |
| SF4 | MotionTile \u8FD0\u52A8\u5E73\u94FA | \u65E0\u9650\u6EDA\u52A8\u80CC\u666F |

## \u516D\u3001\u8282\u70B9\u6269\u5C55\u5B57\u6BB5\u8BF4\u660E
- style.strokeStyle: "solid" | "dashed" | "dotted" \u2014 \u63CF\u8FB9\u6837\u5F0F
- style.fillMode: "solid" | "hachure" | "cross-hatch" | "none" \u2014 \u586B\u5145\u6A21\u5F0F
- style.gradient: { type:"linear"|"radial", angle?, stops:[{offset,color}] } \u2014 \u6E10\u53D8
- style.offsetPath: number \u2014 \u6CD5\u7EBF\u504F\u79FB\u91CF\uFF08px\uFF09
- style.distort: { kind:"bulge"|"waveWarp"|"turbulentDisplace"|"twirl"|"bendIt", amount, radius?, frequency? }
- style.longShadow: { angle, length, color? }
- linework.roughness: 0|1|2 \u2014 0=\u5E73\u6ED1CAD 1=\u624B\u7ED8\u9ED8\u8BA4 2=\u7C97\u72B7
- trimPaths: { start, end, offset } \u2014 \u8DEF\u5F84\u4FEE\u526A
- repeater: { count, position?, rotation?, scale?, opacity? }
- wiggleTransform: { position?, rotation?, scale?, frequency? }
- wigglePaths: { amount, frequency }
- puckerBloat: { amount } \u2014 -1\u6536\u7F29..+1\u81A8\u80C0
- twist: { amount, falloff? }
- zigzag: { size, density? }
- textAnimation: { rangeSelector?, animate?, perCharAnimate?, typewriter?, spring?, strokeReveal?, flip3d?, tracking? }
- text.tracking: number \u2014 \u5B57\u95F4\u8DDD
- freeDrawPoints: [[x,y,pressure],...] \u2014 \u81EA\u7531\u7ED8\u5236
- flame/smoke/lightning/liquid/bubbles/firework/weather/spiral \u2014 \u5BF9\u5E94\u7C92\u5B50\u6548\u679C\u53C2\u6570

\u540C\u4E00\u8282\u70B9\u53EF\u6309\u65F6\u95F4\u7EBF\u5B89\u6392\u591A\u4E2A action \u5173\u952E\u5E27\uFF08\u5982\u5148 A1 \u5165\u573A\uFF0C\u518D B10 \u8F89\u5149\uFF09\uFF1B\u8F6C\u573A/\u955C\u5934/\u5C4F\u5E55\u7C7B\u5404\u955C\u5934\u8FB9\u754C\u6309\u9700\u653E\u7F6E\u3002
`;
}
function buildFixPrompt(problemList) {
  return `\u4F60\u4E0A\u4E00\u8F6E\u7684 MG \u5DE5\u7A0B JSON \u672A\u901A\u8FC7\u89C4\u8303\u6821\u9A8C\uFF0C\u9519\u8BEF\u6E05\u5355\u5982\u4E0B\uFF1A
${problemList}

\u8BF7\u4E25\u683C\u6309\u89C4\u8303\u4FEE\u6B63\u540E\uFF0C**\u4EC5**\u91CD\u65B0\u8F93\u51FA\u4E00\u4EFD\u5B8C\u6574\u5408\u6CD5\u7684 JSON\uFF08\u4E0D\u8981\u89E3\u91CA\u3001\u4E0D\u8981\u4EE3\u7801\u5757\u6807\u8BB0\uFF09\u3002`;
}

// src/cli/catalog.ts
function effectsList(kind) {
  const all = Object.values(EFFECTS);
  return kind ? all.filter((e) => e.kind === kind) : all;
}
function effectsJson(kind) {
  return {
    version: SCHEMA_VERSION,
    effects: effectsList(kind),
    kinds: ["element", "edge", "camera", "screen", "transition"]
  };
}
function buildJsonSchema() {
  const nodeTypes = [
    "rect",
    "ellipse",
    "polygon",
    "line",
    "curve",
    "arrow",
    "bucket",
    "table",
    "chain",
    "text",
    "group",
    "free_draw",
    "spiral",
    "lightning",
    "flame",
    "smoke",
    "bubbles"
  ];
  const styleColors = ["ink", "brown", "amber", "amberFill", "red", "green", "blue", "gray", "fill"];
  const effectIds = Object.keys(EFFECTS);
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://jimu-mg.local/schema/mg-project-1.0.json",
    title: "MGProject",
    description: "\u79EF\u6728 MG \u5DE5\u7A0B\u6587\u4EF6\uFF08.mgproj\uFF09\u2014\u2014\u624B\u7ED8\u767D\u677F\u98CE\u6280\u672F\u79D1\u666E MG \u52A8\u753B",
    type: "object",
    required: ["meta", "canvas", "nodes", "edges", "semantics", "timeline"],
    additionalProperties: false,
    properties: {
      meta: {
        type: "object",
        required: ["schemaVersion", "title", "duration", "theme", "resolution"],
        properties: {
          schemaVersion: { const: "1.0" },
          title: { type: "string" },
          duration: { type: "number", minimum: 0.5, maximum: 600 },
          theme: { const: "sketch-paper" },
          resolution: { type: "string", examples: ["1920x1080"] }
        }
      },
      canvas: {
        type: "object",
        required: ["bg", "width", "height"],
        properties: {
          bg: { type: "string", examples: ["#F7F3E9"] },
          width: { type: "integer", minimum: 320, examples: [1920] },
          height: { type: "integer", minimum: 240, examples: [1080] }
        }
      },
      nodes: {
        type: "array",
        items: { $ref: "#/$defs/Node" }
      },
      edges: {
        type: "array",
        items: { $ref: "#/$defs/Edge" }
      },
      semantics: {
        type: "object",
        properties: {
          mechanism: {
            type: "object",
            required: ["name", "trigger", "outcome"],
            properties: {
              name: { type: "string" },
              trigger: { type: "string" },
              outcome: { type: "string" },
              highlight: {
                type: "object",
                properties: {
                  nodeIds: { type: "array", items: { type: "string" } },
                  zoom: { type: "boolean" }
                }
              }
            }
          },
          flowOrder: { type: "array", items: { type: "string" } },
          highlight: {
            type: "object",
            properties: {
              nodeIds: { type: "array", items: { type: "string" } },
              zoom: { type: "boolean" }
            }
          }
        }
      },
      timeline: {
        type: "object",
        required: ["duration", "keyframes"],
        properties: {
          duration: { type: "number", minimum: 0.5 },
          keyframes: {
            type: "array",
            items: { $ref: "#/$defs/Keyframe" }
          },
          posterizeTime: {
            type: "object",
            properties: { fps: { type: "number", minimum: 1, maximum: 60 } }
          },
          motionBlur: {
            type: "object",
            properties: {
              strength: { type: "number", minimum: 0, maximum: 1 },
              samples: { type: "integer", minimum: 1, maximum: 16 }
            }
          }
        }
      },
      shots: {
        type: "array",
        items: {
          type: "object",
          required: ["id", "name", "a", "b"],
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            a: { type: "number" },
            b: { type: "number" },
            emphasisMax: { type: "integer", minimum: 0, maximum: 5 },
            hasSpotlight: { type: "boolean" },
            hasGodView: { type: "boolean" }
          }
        }
      }
    },
    $defs: {
      Node: {
        type: "object",
        required: ["id", "type", "label", "layer", "geometry"],
        properties: {
          id: { type: "string" },
          type: { enum: nodeTypes },
          label: { type: "string" },
          layer: { type: "integer" },
          geometry: {
            type: "object",
            required: ["x", "y", "w", "h"],
            properties: {
              x: { type: "number" },
              y: { type: "number" },
              w: { type: "number", minimum: 1 },
              h: { type: "number", minimum: 1 },
              rot: { type: "number" }
            }
          },
          style: {
            type: "object",
            properties: {
              fill: { type: ["string", "null"] },
              stroke: { enum: [...styleColors, "null"] },
              strokeWidth: { type: "number", minimum: 0.5, maximum: 20 },
              radius: { type: "number", minimum: 0 },
              opacity: { type: "number", minimum: 0, maximum: 1 },
              strokeStyle: { enum: ["solid", "dashed", "dotted"] },
              fillMode: { enum: ["solid", "hachure", "cross-hatch", "none"] },
              gradient: {
                type: "object",
                properties: {
                  type: { enum: ["linear", "radial"] },
                  angle: { type: "number" },
                  stops: {
                    type: "array",
                    items: {
                      type: "object",
                      required: ["offset", "color"],
                      properties: {
                        offset: { type: "number", minimum: 0, maximum: 1 },
                        color: { type: "string" }
                      }
                    }
                  }
                }
              },
              offsetPath: { type: "number" },
              distort: {
                type: "object",
                required: ["kind", "amount"],
                properties: {
                  kind: { enum: ["bulge", "waveWarp", "turbulentDisplace", "twirl", "bendIt"] },
                  amount: { type: "number" },
                  center: { type: "object", properties: { x: { type: "number" }, y: { type: "number" } } },
                  radius: { type: "number" },
                  frequency: { type: "number" },
                  seed: { type: "number" }
                }
              },
              longShadow: {
                type: "object",
                required: ["angle", "length"],
                properties: {
                  angle: { type: "number" },
                  length: { type: "number" },
                  color: { type: "string" }
                }
              }
            }
          },
          linework: {
            type: "object",
            properties: {
              jitter: {
                type: "object",
                properties: {
                  low: { type: "number" },
                  mid: { type: "number" },
                  high: { type: "number" }
                }
              },
              pressure: { type: "boolean" },
              taper: { type: "boolean" },
              doubleStroke: { type: "boolean" },
              uniformWidth: { type: "boolean" },
              roughness: { enum: [0, 1, 2] }
            }
          },
          text: {
            type: "object",
            properties: {
              fontFamily: { type: "string", examples: ["Ma Shan Zheng", "Caveat"] },
              size: { type: "number", minimum: 14 },
              weight: { type: "string" },
              color: { enum: styleColors },
              align: { enum: ["left", "center", "right"] },
              handWritten: { type: "boolean" },
              tracking: { type: "number" }
            }
          },
          textAnimation: { type: "object" },
          trimPaths: {
            type: "object",
            properties: {
              start: { type: "number", minimum: 0, maximum: 1 },
              end: { type: "number", minimum: 0, maximum: 1 },
              offset: { type: "number", minimum: 0, maximum: 1 },
              ease: { type: "string" }
            }
          },
          repeater: { type: "object" },
          wiggleTransform: { type: "object" },
          wigglePaths: { type: "object" },
          puckerBloat: { type: "object", properties: { amount: { type: "number", minimum: -1, maximum: 1 } } },
          twist: { type: "object" },
          zigzag: { type: "object" },
          freeDrawPoints: {
            type: "array",
            items: {
              type: "array",
              items: { type: "number" },
              minItems: 2,
              maxItems: 3
            }
          },
          flame: { type: "object" },
          smoke: { type: "object" },
          lightning: { type: "object" },
          liquid: { type: "object" },
          weather: { type: "object" },
          bubbles: { type: "object" },
          firework: { type: "object" },
          spiral: { type: "object" },
          expressionControls: { type: "object" },
          children: { type: "array", items: { type: "string" } },
          emphasized: { type: "boolean" },
          semantic: { enum: ["red", "green", "blue"] },
          visibleIn: { type: "array", items: { type: "string" } }
        }
      },
      Edge: {
        type: "object",
        required: ["id", "type", "from", "to"],
        properties: {
          id: { type: "string" },
          type: { enum: ["dataflow", "link", "reference"] },
          from: { type: "string" },
          to: { type: "string" },
          label: { type: "string" },
          dashed: { type: "boolean" },
          animated: {
            type: "object",
            properties: {
              mode: { enum: ["stepwise", "flow", "loop"] },
              segments: { type: "integer", minimum: 1 },
              speed: { type: "number", minimum: 0.1 },
              color: { enum: styleColors },
              trailing: { type: "boolean" }
            }
          }
        }
      },
      Keyframe: {
        type: "object",
        required: ["nodeId", "t"],
        properties: {
          nodeId: { type: "string" },
          t: { type: "number", minimum: 0 },
          props: { type: "object" },
          ease: { type: "string" },
          action: { type: "string", enum: effectIds },
          loopOut: {
            type: "object",
            properties: {
              mode: { enum: ["cycle", "pingpong", "offset"] },
              numKeyframes: { type: "integer" }
            }
          },
          wiggle: {
            type: "object",
            properties: {
              freq: { type: "number" },
              amp: { type: "number" },
              seed: { type: "number" }
            }
          },
          transition: { type: "object" }
        }
      }
    }
  };
}
function buildCatalog() {
  return {
    product: "\u79EF\u6728 MG / jimu-mg",
    schemaVersion: SCHEMA_VERSION,
    theme: THEME,
    howToUse: [
      "1. \u7528\u672C catalog \u4E2D\u7684 systemPrompt \u4F5C\u4E3A system message\uFF0C\u8BA9\u4EFB\u610F LLM \u8F93\u51FA MGProject JSON",
      "2. \u5199\u5165 .mgproj \u6587\u4EF6\uFF08UTF-8 JSON\uFF09",
      "3. \u8FD0\u884C mg validate -i project.mgproj \u6821\u9A8C",
      "4. \u8FD0\u884C mg render -i project.mgproj -o out.mp4 \u5BFC\u51FA\u89C6\u9891",
      '\u6216\u76F4\u63A5\uFF1Amg generate -p "\u4F60\u7684\u9700\u6C42" -o out.mgproj\uFF08\u9700 AI_API_KEY\uFF09'
    ],
    colors: COLORS,
    fonts: {
      whitelist: [...HAND_FONTS],
      banned: [...BANNED_FONTS],
      preferred: {
        zh: ["Ma Shan Zheng", "Zhi Mang Xing"],
        latin: ["Caveat"],
        fallback: ["KaiTi", "STKaiti", "Kalam", "Patrick Hand"]
      },
      note: "\u6240\u6709 text \u8282\u70B9\u5FC5\u987B handWritten:true\uFF0C\u7981\u6B62\u7CFB\u7EDF\u9ED1\u4F53/\u5B8B\u4F53/\u96C5\u9ED1/Arial"
    },
    linework: {
      jitterSpec: JITTER_SPEC,
      roughness: {
        0: "\u5E73\u6ED1 CAD\uFF1A\u7981\u6296\u52A8/\u7B14\u538B/\u7B14\u950B/\u53CC\u63CF",
        1: "\u624B\u7ED8\u9ED8\u8BA4\uFF1A\u5168\u5957\u624B\u7ED8\u6548\u679C",
        2: "\u7C97\u72B7\uFF1A\u5E45\u503C\xD72.2\uFF0C\u7B14\u538B\u66F4\u6781\u7AEF"
      },
      roughnessProfiles: ROUGHNESS_MULTIPLIERS,
      rule: "\u4E09\u9891\u6296\u52A8\u4E4B\u548C \u2265 canvas.height * 0.0012\uFF08FXV-10b\uFF09\uFF1B\u7981\u6B62 uniformWidth"
    },
    nodeTypes: nodeTypesList(),
    effectKinds: ["element", "edge", "camera", "screen", "transition"],
    effects: Object.values(EFFECTS),
    qualityRules: [
      "\u624B\u7ED8\u767D\u677F\u98CE\uFF1A\u7EB8\u5E95 #F7F3E9\uFF0C\u4E3B\u58A8 #2A2620\uFF0C\u552F\u4E00\u5F3A\u8C03\u7425\u73C0 #E8963C\uFF08\u6BCF\u955C\u5934 \u22643 \u5904\uFF09",
      "\u5185\u90E8\u6784\u9020\u53EF\u89C1 + \u52A8\u6001\u6570\u636E\u6D41\u53EF\u89C1 + \u4E0A\u5E1D\u89C6\u89D2/\u7279\u5199\uFF0C\u4E09\u89C6\u56FE\u81F3\u5C11\u4F53\u73B0\u5176\u4E8C",
      "mechanism \u5FC5\u987B\u540C\u65F6\u6709 trigger \u4E0E outcome",
      "flowOrder \u53EA\u80FD\u586B node id\uFF0C\u4E0D\u80FD\u586B edge id",
      "\u540C\u955C\u5934\u56FE\u5F62\u8282\u70B9\u4E0D\u5F97\u76F8\u4E92\u91CD\u53E0\uFF1Bgeometry \u843D\u5728 0..width / 0..height",
      "\u6587\u5B57\u5B57\u53F7 \u226514\uFF0C\u4E0E\u80CC\u666F\u5BF9\u6BD4\u5EA6 \u22653.0",
      "\u9996\u6B21\u51FA\u73B0\u9ED8\u8BA4 A1 \u9010\u7B14\u7ED8\u5236\uFF1B\u5173\u952E\u5BF9\u8C61 A2 \u5F39\u7C27\u5165\u573A\uFF1B\u6570\u636E\u6D41\u7528 edge.animated"
    ],
    highEndTips: [
      "\u5148\u7ED3\u6784\u540E\u52A8\u6548\uFF1A\u5148\u4FDD\u8BC1\u4FE1\u606F\u5C42\u7EA7\uFF08\u5927\u6807\u9898 \u2192 \u5BB9\u5668 \u2192 \u5B50\u7EC4\u4EF6 \u2192 \u6807\u6CE8\uFF09\uFF0C\u518D\u52A0\u8FD0\u52A8",
      "\u5F39\u7C27\u7269\u7406\uFF1A\u5165\u573A\u7528 A2\uFF0Czeta\u22480.55\uFF0Covershoot 8-12%\uFF0C\u907F\u514D\u7EBF\u6027/\u673A\u68B0\u7F13\u52A8",
      "\u6570\u636E\u6D41\u662F\u7075\u9B42\uFF1Aedge.animated.mode=flow + trailing\uFF0C\u8BA9\u673A\u5236\u300C\u6D3B\u300D\u8D77\u6765",
      "\u955C\u5934\u8BED\u8A00\uFF1AA7 \u63A8\u8FDB\u505A\u7279\u5199\uFF0CB11 \u73AF\u7ED5\u505A\u9AD8\u6F6E\uFF1B\u8F6C\u573A\u7528 A10/B8/TR7 \u624B\u7ED8\u611F",
      "\u5F3A\u8C03\u514B\u5236\uFF1A\u7425\u73C0\u53EA\u7ED9\u5173\u952E\u7ED3\u8BBA\uFF0C\u7EA2=\u5931\u8D25/\u8B66\u793A\uFF0C\u7EFF=\u5B8C\u6210\uFF0C\u84DD=\u6570\u636E",
      "\u73AF\u5883\u8D28\u611F\uFF1A\u5168\u7A0B\u53EF\u5F00 B12 \u7EB8\u5C18\uFF1B\u9759\u6B62\u753B\u9762\u7528 A6 \u5FAE\u547C\u5438",
      "\u8282\u594F\uFF1A\u6BCF\u955C\u5934 4-12s\uFF0C\u6807\u9898 2-4s\uFF0C\u9AD8\u6F6E\u955C\u5934\u53EF\u62C9\u957F\u5E76\u914D\u5408 B11"
    ],
    systemPrompt: buildSystemPrompt(),
    fixPromptTemplate: buildFixPrompt("{issues}"),
    handFontsSafe: HAND_FONTS_SAFE
  };
}
function nodeTypesList() {
  return [
    "rect",
    "ellipse",
    "polygon",
    "line",
    "curve",
    "arrow",
    "bucket",
    "table",
    "chain",
    "text",
    "group",
    "free_draw",
    "spiral",
    "lightning",
    "flame",
    "smoke",
    "bubbles"
  ];
}

// src/shared/ai/client.ts
function resolveAiConfig(env = process.env) {
  const key = env.AI_API_KEY || "";
  const base = env.AI_BASE_URL || "https://apihub.agnes-ai.com/v1";
  const model = env.AI_MODEL_NAME || "agnes-2.0-flash";
  const temp = parseFloat(env.AI_TEMPERATURE || "0.7");
  return { apiKey: key, baseUrl: base, model, temperature: isNaN(temp) ? 0.7 : temp, maxTokens: 4096 };
}
async function chat(messages, cfg, { maxTokens, temperature } = {}) {
  if (!cfg.apiKey) throw new Error("\u672A\u914D\u7F6E AI_API_KEY\uFF0C\u8BF7\u5728\u8BBE\u7F6E\u6216\u73AF\u5883\u53D8\u91CF\u4E2D\u914D\u7F6E API Key");
  const url = `${cfg.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const body = {
    model: cfg.model,
    messages,
    temperature: temperature ?? cfg.temperature,
    max_tokens: maxTokens ?? cfg.maxTokens
  };
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${cfg.apiKey}`
    },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`AI \u8BF7\u6C42\u5931\u8D25 ${resp.status}: ${text.slice(0, 500)}`);
  }
  const data = await resp.json();
  const content = data?.choices?.[0]?.message?.content ?? "";
  return {
    content,
    usage: { prompt: data?.usage?.prompt_tokens, completion: data?.usage?.completion_tokens }
  };
}

// src/shared/ai/generator.ts
function extractJson(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) return match[1].trim();
  }
  const s = trimmed.indexOf("{");
  const e = trimmed.lastIndexOf("}");
  if (s >= 0 && e > s) return trimmed.slice(s, e + 1);
  return trimmed;
}
function parseMgJson(raw) {
  try {
    const obj = JSON.parse(extractJson(raw));
    return obj;
  } catch (e) {
    return null;
  }
}
function issuesText(v) {
  return v.issues.map((i) => `- [${i.ruleId}:${i.severity}] ${i.message} (${i.target || ""}) \u2192 \u5EFA\u8BAE\uFF1A${i.suggestion || ""}`).join("\n");
}
async function generateProject(req, overrideCfg, onIteration) {
  const cfg = overrideCfg ?? resolveAiConfig();
  const maxIter = req.maxIterations ?? 3;
  const system = buildSystemPrompt();
  const userMsg = `\u8BF7\u751F\u6210 MG \u5DE5\u7A0B\uFF1A${req.userInput}` + (req.constraints ? `
\u9644\u52A0\u7EA6\u675F\uFF1A${req.constraints}` : "");
  const messages = [
    { role: "system", content: system },
    { role: "user", content: userMsg },
    ...req.history ?? []
  ];
  const rounds = [];
  let raw = "";
  let project = null;
  let validation = { ok: false, passed: 0, fixed: 0, issues: [] };
  for (let i = 0; i < maxIter; i++) {
    const res = await chat(messages, cfg).catch((err2) => {
      throw new Error(`AI \u751F\u6210\u5931\u8D25\uFF08\u7B2C ${i + 1} \u8F6E\uFF09\uFF1A${err2?.message || err2}`);
    });
    raw = res.content;
    project = parseMgJson(raw);
    if (!project) {
      validation = { ok: false, passed: 0, fixed: 0, issues: [{ ruleId: "PARSE", severity: "error", message: "AI \u8F93\u51FA\u4E0D\u662F\u5408\u6CD5 JSON", code: "invalid_json", suggestion: "\u8BA9 AI \u4EC5\u8F93\u51FA JSON" }] };
    } else {
      validation = validateProject(project);
    }
    rounds.push({ iteration: i + 1, validation, project });
    onIteration?.({ iteration: i + 1, validation, project });
    if (project && validation.ok) break;
    const fixMsg = messages[messages.length - 1].content;
    messages.push(
      { role: "assistant", content: raw },
      { role: "user", content: buildFixPrompt(validation.issues.length ? issuesText(validation) : "\u8F93\u51FA\u4E0D\u662F JSON") }
    );
  }
  return { project, validation, iterations: rounds.length, rounds, raw };
}

// src/renderer/case/springCase.ts
function buildSpringCase() {
  const jb = (low = 5.5, mid = 3.8, high = 1.8) => ({ jitter: { low, mid, high }, pressure: true, taper: true, doubleStroke: true, roughness: 1 });
  const tx = (family = "Ma Shan Zheng", size = 24, color = "ink", align = "left", handWritten = true) => ({ fontFamily: family, size, color, align, handWritten });
  const s1 = ["s1"], s2 = ["s2"], s3 = ["s3"], s4 = ["s4"], s5 = ["s5"], s6 = ["s6"], s7 = ["s7"];
  const s56 = ["s5", "s6"];
  const nodes = [
    // ===== Shot 1 标题 =====
    { id: "t1", type: "text", label: "Spring \u5FAA\u73AF\u4F9D\u8D56", layer: 9, geometry: { x: 560, y: 300, w: 800, h: 110 }, text: tx("Ma Shan Zheng", 96, "ink", "center"), emphasized: true, linework: jb(), visibleIn: s1 },
    { id: "t2", type: "text", label: "\u4E09\u7EA7\u7F13\u5B58\uFF1A\u5982\u4F55\u628A\u8FD9\u9897\u201C\u6263\u201D\u89E3\u5F00", layer: 9, geometry: { x: 560, y: 440, w: 800, h: 60 }, text: tx("Ma Shan Zheng", 40, "brown", "center"), visibleIn: s1 },
    // ===== Shot 2 情景闭环 A⇄B =====
    { id: "blockA", type: "rect", label: "A", layer: 4, geometry: { x: 600, y: 500, w: 200, h: 160 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4, radius: 12 }, linework: jb(), visibleIn: s2 },
    { id: "blockB", type: "rect", label: "B", layer: 4, geometry: { x: 1120, y: 500, w: 200, h: 160 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4, radius: 12 }, linework: jb(), visibleIn: s2 },
    { id: "t21", type: "text", label: "A \u4F9D\u8D56 B", layer: 5, geometry: { x: 760, y: 690, w: 220, h: 40 }, text: tx("Ma Shan Zheng", 28, "brown", "center"), visibleIn: s2 },
    { id: "t22", type: "text", label: "B \u53C8\u4F9D\u8D56 A \u2192 \u6B7B\u5C40?", layer: 5, geometry: { x: 1e3, y: 360, w: 280, h: 40 }, text: tx("Ma Shan Zheng", 30, "red", "center"), visibleIn: s2 },
    // ===== Shot 3 常规流程卡死 =====
    { id: "f1", type: "rect", label: "new A", layer: 4, geometry: { x: 150, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f2", type: "rect", label: "\u9700\u8981 B", layer: 4, geometry: { x: 420, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f3", type: "rect", label: "new B", layer: 4, geometry: { x: 690, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f4", type: "rect", label: "\u9700\u8981 A", layer: 4, geometry: { x: 960, y: 520, w: 220, h: 90 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3, radius: 8 }, linework: jb(), visibleIn: s3 },
    { id: "f5", type: "text", label: "\u6B7B\u5FAA\u73AF!", layer: 6, geometry: { x: 1240, y: 500, w: 200, h: 60 }, text: tx("Ma Shan Zheng", 42, "red", "center"), semantic: "red", linework: jb(), visibleIn: s3 },
    // ===== Shot 4 拆盒：IoC 容器 =====
    { id: "ioc", type: "group", label: "IoC \u5BB9\u5668", layer: 1, geometry: { x: 700, y: 220, w: 620, h: 560 }, style: { stroke: "ink", strokeWidth: 5 }, linework: jb(), children: ["reg", "c1", "c2", "c3", "bpp"], visibleIn: s4 },
    { id: "reg", type: "table", label: "BeanDefinition \u6CE8\u518C\u8868", layer: 3, geometry: { x: 170, y: 660, w: 340, h: 180 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s4 },
    // 三级缓存桶
    { id: "c1", type: "bucket", label: "\u4E00\u7EA7\n\u5B8C\u6210\u54C1", layer: 3, geometry: { x: 720, y: 300, w: 190, h: 220 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), text: tx("Ma Shan Zheng", 22, "ink", "center"), visibleIn: s4 },
    { id: "c2", type: "bucket", label: "\u4E8C\u7EA7\nearly", layer: 3, geometry: { x: 930, y: 300, w: 190, h: 220 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), text: tx("Ma Shan Zheng", 22, "ink", "center"), visibleIn: s4 },
    { id: "c3", type: "bucket", label: "\u4E09\u7EA7\nObjectFactory", layer: 3, geometry: { x: 1140, y: 300, w: 190, h: 220 }, style: { fill: "#F8E3BE", stroke: "amber", strokeWidth: 4 }, linework: jb(), text: tx("Ma Shan Zheng", 22, "amber", "center"), emphasized: true, visibleIn: s4 },
    { id: "bpp", type: "chain", label: "BeanPostProcessor \u94FE", layer: 3, geometry: { x: 1380, y: 660, w: 360, h: 130 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s4 },
    // ===== Shot 5 高潮动态流程 =====
    { id: "pA", type: "rect", label: "A", layer: 4, geometry: { x: 240, y: 560, w: 180, h: 150 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4 }, linework: jb(), visibleIn: s56 },
    { id: "pB", type: "rect", label: "B", layer: 4, geometry: { x: 620, y: 560, w: 180, h: 150 }, style: { fill: "#EFE7D6", stroke: "ink", strokeWidth: 4 }, linework: jb(), visibleIn: s56 },
    { id: "of", type: "text", label: "ObjectFactory(A)", layer: 5, geometry: { x: 1190, y: 190, w: 320, h: 40 }, text: tx("Ma Shan Zheng", 26, "blue", "center"), semantic: "blue", linework: jb(), visibleIn: s56 },
    // 三级桶（矮版）
    { id: "d1", type: "bucket", label: "\u4E00\u7EA7", layer: 4, geometry: { x: 1240, y: 380, w: 160, h: 200 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s56 },
    { id: "d2", type: "bucket", label: "\u4E8C\u7EA7", layer: 4, geometry: { x: 1430, y: 380, w: 160, h: 200 }, style: { fill: "#F7F3E9", stroke: "ink", strokeWidth: 3 }, linework: jb(), visibleIn: s56 },
    { id: "d3", type: "bucket", label: "\u4E09\u7EA7", layer: 4, geometry: { x: 1620, y: 380, w: 160, h: 200 }, style: { fill: "#F8E3BE", stroke: "amber", strokeWidth: 4 }, linework: jb(), emphasized: true, visibleIn: s56 },
    { id: "ta", type: "text", label: "\u2460A\u5B9E\u4F8B\u5316 \u2461\u4F9D\u8D56B \u2462B\u5B9E\u4F8B\u5316 \u2463\u67E5\u7F13\u5B58 \u2464\u53D6\u5F15\u7528 \u2465B\u5B8C\u6210 \u2466A\u5B8C\u6210", layer: 8, geometry: { x: 460, y: 90, w: 1e3, h: 44 }, text: tx("Ma Shan Zheng", 24, "brown", "center"), visibleIn: s56 },
    { id: "earlyA", type: "text", label: "A\u2032", layer: 6, geometry: { x: 1300, y: 250, w: 60, h: 70 }, text: tx("Ma Shan Zheng", 44, "blue", "center"), semantic: "blue", linework: jb(), visibleIn: s56 },
    { id: "cnt", type: "text", label: "7", layer: 8, geometry: { x: 1500, y: 90, w: 120, h: 60 }, text: tx("Ma Shan Zheng", 48, "amber", "center"), emphasized: true, visibleIn: s56 },
    // ===== Shot 6 鸟瞰+特写 =====
    { id: "gv", type: "group", label: "\u5168\u94FE\u8DEF\u9E1F\u77B0", layer: 2, geometry: { x: 200, y: 420, w: 1560, h: 400 }, style: { stroke: "gray", strokeWidth: 3 }, linework: jb(), children: ["pA", "pB", "of", "d1", "d2", "d3"], visibleIn: s6 },
    { id: "mag", type: "text", label: "\u5F15\u7528\u5148\u4E8E\u5B9E\u4F8B", layer: 8, geometry: { x: 700, y: 200, w: 420, h: 70 }, text: tx("Ma Shan Zheng", 54, "amber", "center"), emphasized: true, linework: jb(), visibleIn: s6 },
    { id: "hint", type: "text", label: "\u539F\u6765\u662F\u5728\u8FD9\u91CC\u505A\u7684\u624B\u811A", layer: 8, geometry: { x: 620, y: 340, w: 680, h: 60 }, text: tx("Ma Shan Zheng", 40, "amber", "center"), emphasized: true, visibleIn: s6 },
    // ===== Shot 7 收尾 =====
    { id: "s71", type: "text", label: "\u5148\u653E\u8FDB ObjectFactory\uFF0C\u7F3A A \u65F6\u5C31\u5730\u53D6\u51FA\u5F15\u7528", layer: 7, geometry: { x: 360, y: 320, w: 1200, h: 70 }, text: tx("Ma Shan Zheng", 46, "ink", "center"), visibleIn: s7 },
    { id: "s72", type: "text", label: "\u5FAA\u73AF\u88AB\u7F13\u7F13\u89E3\u5F00\u3002", layer: 7, geometry: { x: 560, y: 420, w: 800, h: 70 }, text: tx("Ma Shan Zheng", 48, "amber", "center"), emphasized: true, visibleIn: s7 },
    { id: "s73", type: "text", label: "\u2713 \u4E09\u7EA7\u7F13\u5B58", layer: 7, geometry: { x: 820, y: 620, w: 280, h: 60 }, text: tx("Ma Shan Zheng", 40, "green", "center"), semantic: "green", linework: jb(), visibleIn: s7 }
  ];
  const edges = [
    // Shot2 A⇄B 双箭头
    { id: "e-ab", type: "dataflow", from: "blockA", to: "blockB", label: "\u4F9D\u8D56", animated: { mode: "flow", speed: 1.1, color: "blue", trailing: true } },
    { id: "e-ba", type: "dataflow", from: "blockB", to: "blockA", label: "\u4F9D\u8D56", animated: { mode: "flow", speed: 0.9, color: "red", trailing: true } },
    // Shot3 流程链
    { id: "e-f1", type: "dataflow", from: "f1", to: "f2", label: "", animated: { mode: "stepwise", segments: 4 } },
    { id: "e-f2", type: "dataflow", from: "f2", to: "f3", label: "", animated: { mode: "stepwise", segments: 4 } },
    { id: "e-f3", type: "dataflow", from: "f3", to: "f4", label: "", animated: { mode: "stepwise", segments: 4 } },
    // Shot5 动态：A 需要 B → B 需要 A（查询）
    { id: "e-pab", type: "dataflow", from: "pA", to: "pB", label: "\u9700\u8981", animated: { mode: "flow", speed: 1.3, color: "blue", trailing: true } },
    { id: "e-pba", type: "dataflow", from: "pB", to: "pA", label: "\u9700\u8981", animated: { mode: "flow", speed: 1.2, color: "red", trailing: true } },
    // ObjectFactory → 三级桶
    { id: "e-of", type: "reference", from: "of", to: "d3", label: "\u629B\u7269\u5165\u6876", animated: { mode: "flow", speed: 1, color: "blue", trailing: true } },
    // 三级 → 二级 → 注入 B
    { id: "e-early", type: "reference", from: "d3", to: "d2", label: "\u65E9\u5F15\u7528 A\u2032", animated: { mode: "flow", speed: 1.2, color: "amber", trailing: true } },
    { id: "e-inj", type: "dataflow", from: "d2", to: "pB", label: "\u6CE8\u5165", animated: { mode: "flow", speed: 1.3, color: "amber", trailing: true } },
    // 完成 → 一级
    { id: "e-doneA", type: "dataflow", from: "pA", to: "d1", label: "\u5B8C\u6210\u2192\u4E00\u7EA7", animated: { mode: "flow", speed: 1, color: "green", trailing: true } },
    { id: "e-doneB", type: "dataflow", from: "pB", to: "d1", label: "\u5B8C\u6210\u2192\u4E00\u7EA7", animated: { mode: "flow", speed: 1, color: "green", trailing: true } }
  ];
  const keyframes = [];
  const shotCountMap = {};
  const shotT = [0, 6, 16, 28, 44, 62, 72];
  const shotOfNode = (id) => {
    const node = nodes.find((n) => n.id === id);
    if (!node) return -1;
    const top = node.visibleIn?.[0];
    const idx = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"].indexOf(top);
    return idx >= 0 ? shotT[idx] : 44;
  };
  nodes.forEach((n, i) => {
    const top = n.visibleIn?.[0] ?? "s5";
    const shotCount = shotCountMap[top] ?? 0;
    shotCountMap[top] = shotCount + 1;
    keyframes.push({ nodeId: n.id, t: shotOfNode(n.id) + shotCount % 4 * 0.55, props: {}, action: shotCount % 2 === 0 ? "A1" : "A2" });
  });
  const extras = [
    // Shot1 标题：绘制后辉光脉冲 + 全程环境纸尘
    ["t1", 0, "B12"],
    ["t1", 2, "B10"],
    // Shot2 A⇄B 死局：B 形变（方→圆隐喻）+ 警示震动
    ["blockB", 8.5, "B9"],
    ["t22", 11, "A8"],
    // Shot3 流程卡死
    ["f5", 18, "A8"],
    // Shot4 拆盒：ioc 爆炸展开 + 注册表逐格扫查 + c3 挤压/波纹/聚光
    ["ioc", 30, "A4"],
    ["reg", 32, "A9"],
    ["c3", 33, "B1"],
    ["c3", 33.5, "A5"],
    ["c3", 35, "B6"],
    // Shot5 高潮：形状转场入场、挤压、粒子爆发/辉光/虚线引导、镜头环绕、数字滚动
    ["of", 43.5, "B8"],
    ["pA", 45, "B1"],
    ["pB", 45.6, "B1"],
    ["cnt", 45.2, "B7"],
    ["d3", 46, "B4"],
    ["pA", 46.5, "B11"],
    ["d3", 47.5, "B10"],
    ["d3", 48.5, "B3"],
    // Shot6 鸟瞰特写：聚光 + 镜头推进 + 辉光/视差漂浮 + 荧光扫描
    ["mag", 63, "A7"],
    ["mag", 63, "B10"],
    ["mag", 63.5, "A5"],
    ["hint", 64, "B2"],
    ["mag", 64.5, "B5"],
    // Shot7 收尾：完成波纹 + 呼吸
    ["s72", 74, "B6"],
    ["s73", 73, "A6"],
    // 转场：A10 墨迹横扫（镜头边界）
    ["t1", 15.5, "A10"],
    ["t1", 27.5, "A10"],
    ["t1", 61.5, "A10"],
    ["s71", 71.9, "A10"],
    // 修复：s6→s7 边界原无转场 → 72.0-72.8 整幅空白（实渲染扫描实证）；窗口须盖到 72.8 等首笔爬坡
    ["blockA", 5.6, "A10"]
    // 修复：s1→s2 边界硬切 → t=6.1 单帧空白（实渲染扫描实证）
  ];
  for (const [nodeId, t, action] of extras) keyframes.push({ nodeId, t, props: {}, action });
  const project = {
    meta: { schemaVersion: "1.0", title: "Spring \u5FAA\u73AF\u4F9D\u8D56\uFF1A\u4E09\u7EA7\u7F13\u5B58\u5982\u4F55\u89E3\u6263", duration: 78, theme: "sketch-paper", resolution: "1920x1080" },
    canvas: { bg: "#F7F3E9", width: 1920, height: 1080 },
    nodes,
    edges,
    semantics: {
      mechanism: {
        name: "Spring \u5FAA\u73AF\u4F9D\u8D56\u89E3\u51B3\uFF08\u4E09\u7EA7\u7F13\u5B58\uFF09",
        trigger: "Bean A \u4F9D\u8D56 Bean B\uFF0CB \u53C8\u9700\u8981 A",
        outcome: "A \u63D0\u524D\u66B4\u9732 ObjectFactory \u5230\u4E09\u7EA7\u7F13\u5B58\uFF1BB \u521B\u5EFA\u65F6\u4ECE\u4E09\u7EA7\u53D6\u5F15\u7528\u751F\u6210 early A\u2032 \u653E\u5165\u4E8C\u7EA7\uFF0C\u6CE8\u5165\u540E\u5B8C\u6210\u3002B \u5B8C\u6210\u540E A \u518D\u62FF\u771F B\uFF0CA \u5B8C\u6210\u5165\u4E00\u7EA7\u3002",
        highlight: { nodeIds: ["c3", "d2"], zoom: true }
      },
      flowOrder: ["pA", "pB", "d3", "d2", "pB", "d1"],
      highlight: { nodeIds: ["c3", "d2"], zoom: true }
    },
    timeline: { duration: 78, keyframes },
    shots: [
      { id: "s1", name: "\u6807\u9898", a: 0, b: 6, emphasisMax: 1, hasSpotlight: false, hasGodView: false },
      { id: "s2", name: "\u60C5\u666F\xB7\u95ED\u73AF", a: 6, b: 16, emphasisMax: 0, hasSpotlight: false, hasGodView: false },
      { id: "s3", name: "\u95EE\u9898\xB7\u5361\u6B7B", a: 16, b: 28, emphasisMax: 0, hasSpotlight: false, hasGodView: false },
      { id: "s4", name: "\u62C6\u76D2\xB7\u5185\u90E8", a: 28, b: 44, emphasisMax: 2, hasSpotlight: false, hasGodView: false },
      { id: "s5", name: "\u52A8\u6001\xB7\u89E3\u6263", a: 44, b: 62, emphasisMax: 3, hasSpotlight: true, hasGodView: true },
      { id: "s6", name: "\u9E1F\u77B0\xB7\u7279\u5199", a: 62, b: 72, emphasisMax: 3, hasSpotlight: true, hasGodView: true },
      { id: "s7", name: "\u6536\u5C3E", a: 72, b: 78, emphasisMax: 2, hasSpotlight: false, hasGodView: false }
    ]
  };
  return project;
}

// src/cli/index.ts
var VERSION = "0.1.0";
function printHelp() {
  console.log(`\u79EF\u6728 MG CLI v${VERSION}
\u624B\u7ED8\u767D\u677F\u98CE\u6280\u672F\u79D1\u666E MG \u52A8\u753B\u751F\u6210 \xB7 \u5916\u90E8 AI / \u7A0B\u5E8F\u5168\u529F\u80FD\u5165\u53E3

\u7528\u6CD5:
  mg <command> [options]

\u547D\u4EE4:
  doctor                 \u68C0\u67E5\u8FD0\u884C\u73AF\u5883\uFF08Node/ffmpeg/\u5B57\u4F53/AI Key\uFF09
  help                   \u663E\u793A\u672C\u5E2E\u52A9
  version                \u663E\u793A\u7248\u672C

  catalog [--out FILE] [--json]
                         \u4E00\u7AD9\u5F0F\u76EE\u5F55\uFF1ASchema + \u6548\u679C + \u8272\u677F + \u5B57\u4F53 + \u7CFB\u7EDF\u63D0\u793A\u8BCD + \u9AD8\u7EA7\u611F\u89C4\u8303
                         \u5916\u90E8 LLM \u9996\u9009\u5165\u53E3\uFF1A\u628A catalog.systemPrompt \u4F5C\u4E3A system message

  schema [--out FILE]    \u5BFC\u51FA MGProject JSON Schema
  effects [--kind K] [--json]
                         \u5217\u51FA\u52A8\u6548\u79EF\u6728\uFF08kind: element|edge|camera|screen|transition\uFF09
  prompt [--out FILE]    \u5BFC\u51FA AI system prompt\uFF08\u4F9B\u5916\u90E8 LLM \u751F\u6210 .mgproj\uFF09
  preset <spring> -o F   \u5BFC\u51FA\u5185\u7F6E\u5B8C\u6574\u6848\u4F8B\u5DE5\u7A0B

  validate -i FILE [--json] [--strict]
                         \u6821\u9A8C .mgproj\uFF1B--strict \u65F6 warning \u4E5F\u5BFC\u81F4\u975E\u96F6\u9000\u51FA

  generate -p "\u9700\u6C42" [-o FILE]
                         \u7528\u5185\u7F6E AI\uFF08OpenAI \u517C\u5BB9\uFF09\u751F\u6210\u5DE5\u7A0B\u5E76\u81EA\u52A8\u6821\u9A8C\u8FED\u4EE3
    --max-iter N         \u6700\u5927\u8FED\u4EE3\u6B21\u6570\uFF08\u9ED8\u8BA4 3\uFF09
    --constraints "..."  \u9644\u52A0\u7EA6\u675F

  frame -i FILE -o PNG --t SEC
                         \u6E32\u67D3\u5355\u5E27 PNG
    --width/--height     \u5206\u8FA8\u7387\uFF08\u9ED8\u8BA4\u5DE5\u7A0B canvas\uFF09
    --no-camera          \u4E0D\u5E94\u7528\u955C\u5934\uFF08\u9ED8\u8BA4\u5E94\u7528\uFF09

  render -i FILE -o VIDEO
                         \u9010\u5E27\u6E32\u67D3\u5E76 ffmpeg \u5408\u6210
    --fps 30             \u5E27\u7387\uFF08\u9ED8\u8BA4 30\uFF09
    --width 1920 --height 1080
    --format mp4|webm    \u9ED8\u8BA4\u6309\u8F93\u51FA\u6269\u5C55\u540D\u63A8\u65AD\uFF0C\u5426\u5219 mp4
    --quality 92         JPEG \u5E27\u8D28\u91CF 1-100
    --crf 18             \u7F16\u7801\u8D28\u91CF\uFF08\u8D8A\u5C0F\u8D8A\u597D\uFF0Cmp4 x264\uFF09
    --start 0 --end N    \u65F6\u95F4\u7A97\uFF08\u79D2\uFF09
    --keep-frames        \u4FDD\u7559\u5E27\u5E8F\u5217
    --frames-dir DIR     \u81EA\u5B9A\u4E49\u5E27\u76EE\u5F55

\u73AF\u5883\u53D8\u91CF:
  AI_API_KEY / AI_BASE_URL / AI_MODEL_NAME / AI_TEMPERATURE   \u751F\u6210\u7528 LLM
  FFMPEG_PATH                                                  ffmpeg \u8DEF\u5F84

\u5916\u90E8 AI \u63A8\u8350\u6D41\u7A0B:
  1) mg catalog --out catalog.json
  2) \u5C06 catalog.systemPrompt \u53D1\u7ED9\u4EFB\u610F LLM\uFF0C\u8981\u6C42\u53EA\u8F93\u51FA MGProject JSON
  3) \u5199\u5165 project.mgproj
  4) mg validate -i project.mgproj
  5) mg render -i project.mgproj -o out.mp4 --fps 30 --width 1920 --height 1080
`);
}
function loadProject(file) {
  const abs = path2.resolve(file);
  if (!fs2.existsSync(abs)) {
    console.error(`\u6587\u4EF6\u4E0D\u5B58\u5728: ${abs}`);
    process.exit(2);
  }
  const raw = fs2.readFileSync(abs, "utf-8");
  try {
    const project = JSON.parse(raw);
    ensureSpecDefaults(project);
    return project;
  } catch (e) {
    console.error(`\u5DE5\u7A0B JSON \u89E3\u6790\u5931\u8D25: ${e?.message || e}`);
    process.exit(2);
  }
}
function writeOut(out, content, fallbackName) {
  const target = out ? path2.resolve(out) : path2.resolve(process.cwd(), fallbackName);
  fs2.mkdirSync(path2.dirname(target), { recursive: true });
  fs2.writeFileSync(target, content, "utf-8");
  console.log(target);
}
function cmdDoctor() {
  const node = process.version;
  const ff = findFfmpeg();
  let ffmpegOk = false;
  try {
    const { spawnSync } = __require("node:child_process");
    const r = spawnSync(ff, ["-version"], { encoding: "utf-8", windowsHide: true });
    ffmpegOk = r.status === 0;
  } catch {
    ffmpegOk = false;
  }
  const fontCandidates = [
    "C:/Windows/Fonts/STKAITI.TTF",
    "C:/Windows/Fonts/BRUSHSCI.TTF",
    "C:/Windows/Fonts/KaiTi.ttf"
  ];
  const fonts = fontCandidates.map((p) => ({ path: p, exists: fs2.existsSync(p) }));
  const ai = resolveAiConfig();
  const report = {
    version: VERSION,
    node,
    platform: process.platform,
    cwd: process.cwd(),
    ffmpeg: { path: ff, ok: ffmpegOk },
    fonts,
    ai: {
      hasKey: !!ai.apiKey,
      baseUrl: ai.baseUrl,
      model: ai.model,
      temperature: ai.temperature
    },
    canvas: "@napi-rs/canvas (headless render)"
  };
  console.log(JSON.stringify(report, null, 2));
  if (!ffmpegOk) {
    console.error("\n\u8B66\u544A: \u672A\u627E\u5230\u53EF\u7528 ffmpeg\uFF0Cmg render \u89C6\u9891\u5408\u6210\u5C06\u5931\u8D25\u3002\u53EF\u8BBE\u7F6E FFMPEG_PATH\u3002");
  }
  if (!ai.apiKey) {
    console.error("\n\u63D0\u793A: \u672A\u8BBE\u7F6E AI_API_KEY\uFF0Cmg generate \u4E0D\u53EF\u7528\uFF1B\u5916\u90E8 LLM \u4ECD\u53EF\u7528 mg prompt/catalog + validate/render\u3002");
  }
}
function cmdCatalog(flags) {
  const cat = buildCatalog();
  const json = JSON.stringify(cat, null, 2);
  const out = flagStr(flags, "out");
  writeOut(out, json, "mg-catalog.json");
}
function cmdSchema(flags) {
  const schema = buildJsonSchema();
  const json = JSON.stringify(schema, null, 2);
  const out = flagStr(flags, "out");
  writeOut(out, json, "mg-project.schema.json");
}
function cmdEffects(flags) {
  const kind = flagStr(flags, "kind");
  const data = effectsJson(kind);
  if (flagBool(flags, "json")) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  console.log(`\u5171 ${data.effects.length} \u4E2A\u52A8\u6548\u79EF\u6728
`);
  for (const e of data.effects) {
    console.log(`${e.id.padEnd(5)}  ${e.kind.padEnd(10)}  ${e.name}`);
    console.log(`      ${e.desc}`);
  }
}
function cmdPrompt(flags) {
  const text = buildSystemPrompt();
  const out = flagStr(flags, "out");
  writeOut(out, text, "mg-system-prompt.md");
}
function cmdPreset(positionals, flags) {
  const name = (positionals[0] || "spring").toLowerCase();
  if (name !== "spring") {
    console.error(`\u672A\u77E5\u9884\u8BBE: ${name}\uFF08\u5F53\u524D\u4EC5\u652F\u6301 spring\uFF09`);
    process.exit(2);
  }
  const project = buildSpringCase();
  const out = requireFlag(flags, "out");
  fs2.mkdirSync(path2.dirname(path2.resolve(out)), { recursive: true });
  fs2.writeFileSync(path2.resolve(out), JSON.stringify(project, null, 2), "utf-8");
  console.log(path2.resolve(out));
}
function cmdValidate(flags) {
  const input = requireFlag(flags, "input");
  const project = loadProject(input);
  const result = validateProject(project);
  const strict = flagBool(flags, "strict");
  const warnings = result.issues.filter((i) => i.severity === "warning");
  const errors = result.issues.filter((i) => i.severity === "error");
  if (flagBool(flags, "json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`\u6821\u9A8C ${path2.resolve(input)}`);
    console.log(`error=${errors.length} warning=${warnings.length} ok=${result.ok}`);
    for (const i of result.issues) {
      console.log(`  [${i.severity}] ${i.ruleId} ${i.message}${i.target ? ` (${i.target})` : ""}${i.suggestion ? ` \u2192 ${i.suggestion}` : ""}`);
    }
  }
  const fail = !result.ok || strict && warnings.length > 0;
  process.exit(fail ? 1 : 0);
}
async function cmdGenerate(flags) {
  const prompt = requireFlag(flags, "prompt");
  const out = flagStr(flags, "out") || "generated.mgproj";
  const maxIter = flagNum(flags, "max-iter", 3);
  const constraints = flagStr(flags, "constraints");
  const cfg = resolveAiConfig();
  if (!cfg.apiKey) {
    console.error("\u672A\u914D\u7F6E AI_API_KEY\u3002\u5916\u90E8 LLM \u8BF7\u6539\u7528: mg prompt / mg catalog + mg validate + mg render");
    process.exit(2);
  }
  console.error(`\u751F\u6210\u4E2D\u2026 model=${cfg.model} maxIter=${maxIter}`);
  const res = await generateProject(
    { userInput: prompt, maxIterations: maxIter, constraints },
    cfg,
    (round) => {
      console.error(`  round ${round.iteration}: ok=${round.validation.ok} errors=${round.validation.issues.filter((i) => i.severity === "error").length}`);
    }
  );
  if (!res.project) {
    console.error("\u751F\u6210\u5931\u8D25\uFF1A\u672A\u5F97\u5230\u6709\u6548\u5DE5\u7A0B JSON");
    if (res.validation.issues.length) {
      for (const i of res.validation.issues.slice(0, 20)) console.error(`  - ${i.ruleId} ${i.message}`);
    }
    process.exit(1);
  }
  const abs = path2.resolve(out);
  fs2.mkdirSync(path2.dirname(abs), { recursive: true });
  fs2.writeFileSync(abs, JSON.stringify(res.project, null, 2), "utf-8");
  console.log(abs);
  if (!res.validation.ok) {
    console.error("\u8B66\u544A: \u6700\u7EC8\u5DE5\u7A0B\u4ECD\u6709\u6821\u9A8C\u9519\u8BEF\uFF0C\u53EF\u7528 mg validate -i \u67E5\u770B");
    process.exit(1);
  }
}
async function cmdFrame(flags) {
  const input = requireFlag(flags, "input");
  const out = requireFlag(flags, "out");
  const t = flagNum(flags, "t", 0);
  const project = loadProject(input);
  const width = flagNum(flags, "width", project.canvas.width || 1920);
  const height = flagNum(flags, "height", project.canvas.height || 1080);
  const camera = !flagBool(flags, "no-camera", false);
  await writeFramePng(project, out, { width, height, t, camera });
  console.log(path2.resolve(out));
}
async function cmdRender(flags) {
  const input = requireFlag(flags, "input");
  const out = requireFlag(flags, "out");
  const project = loadProject(input);
  const fps = flagNum(flags, "fps", 30);
  const width = flagNum(flags, "width", project.canvas.width || 1920);
  const height = flagNum(flags, "height", project.canvas.height || 1080);
  const quality = flagNum(flags, "quality", 92);
  const crf = flagNum(flags, "crf", 18);
  const start = flagNum(flags, "start", 0);
  const end = flagNum(flags, "end", project.meta.duration);
  const camera = !flagBool(flags, "no-camera", false);
  const keepFrames = flagBool(flags, "keep-frames");
  const framesDir = flagStr(flags, "frames-dir");
  let format = flagStr(flags, "format");
  if (!format) {
    const ext = path2.extname(out).toLowerCase();
    format = ext === ".webm" ? "webm" : "mp4";
  }
  if (format !== "mp4" && format !== "webm") {
    console.error(`\u4E0D\u652F\u6301\u7684 format: ${format}`);
    process.exit(2);
  }
  console.error(`\u6E32\u67D3 ${project.meta.title}  ${width}x${height} @${fps}fps  ${start}s..${end}s \u2192 ${format}`);
  await renderVideo(project, out, {
    fps,
    width,
    height,
    format,
    quality,
    crf,
    start,
    end,
    camera,
    keepFrames,
    framesDir,
    onProgress: (done, total) => console.error(`  frame ${done}/${total}`)
  });
  console.log(path2.resolve(out));
}
function cmdFrameStdoutDemo() {
  const project = buildSpringCase();
  const out = path2.resolve(process.cwd(), "mg-preview-t0.png");
  const { canvas } = renderFrameCanvas(project, { width: 960, height: 540, t: 1.5, camera: true });
  canvas.encode("png").then((buf) => {
    fs2.writeFileSync(out, buf);
    console.log(out);
  });
}
async function main() {
  const parsed = parseArgs(process.argv);
  const { command, positionals, flags } = parsed;
  switch (command) {
    case "help":
    case "-h":
    case "--help":
      printHelp();
      return;
    case "version":
    case "-V":
    case "--version":
      console.log(VERSION);
      return;
    case "doctor":
      cmdDoctor();
      return;
    case "catalog":
      cmdCatalog(flags);
      return;
    case "schema":
      cmdSchema(flags);
      return;
    case "effects":
      cmdEffects(flags);
      return;
    case "prompt":
      cmdPrompt(flags);
      return;
    case "preset":
      cmdPreset(positionals, flags);
      return;
    case "validate":
      cmdValidate(flags);
      return;
    case "generate":
      await cmdGenerate(flags);
      return;
    case "frame":
      await cmdFrame(flags);
      return;
    case "render":
      await cmdRender(flags);
      return;
    case "preview-demo":
      cmdFrameStdoutDemo();
      return;
    default:
      console.error(`\u672A\u77E5\u547D\u4EE4: ${command}
`);
      printHelp();
      process.exit(2);
  }
}
main().catch((e) => {
  console.error(e?.stack || e?.message || String(e));
  process.exit(1);
});
