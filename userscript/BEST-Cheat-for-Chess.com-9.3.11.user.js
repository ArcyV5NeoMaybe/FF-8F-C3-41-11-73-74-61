// ==UserScript==
// @name          BEST Chess.com Analysis (Stockfish + Drawfish + Patricia + Human Magnus + Witty Alien + Vortex + Addicted Caro Kann)
// @namespace     http://tampermonkey.net/
// @version       9.3.19
// @description   Chess.com analysis userscript with Stockfish, Drawfish, Patricia, Human Magnus R4, Witty Alien, Vortex 1.0, and Addicted Caro Kann.
// @author        Ech0
// @copyright     2025, Ech0
// @license       MIT
// @match         https://www.chess.com/play/*
// @match         https://www.chess.com/game/*
// @match         https://www.chess.com/analysis
// @match         https://www.chess.com/analysis/*
// @match         https://www.chess.com/puzzles/*
// @match         https://www.chess.com/daily
// @connect       chess-api.com
// @connect       stockfish.online
// @connect       unpkg.com
// @connect       *
// @grant         GM_getResourceText
// @grant         GM_getValue
// @grant         GM_setValue
// @grant         GM_xmlhttpRequest
// @resource      stockfish.js https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.js
// @run-at        document-idle
// ==/UserScript==
(function () {
    "use strict";
    // --- CONFIGURATION ---
    const CONFIG = {
        BOARD_SEL: "chess-board, wc-chess-board",
        LOOP_MS: 50,
        API: { MAX_DEPTH: 18, MAX_TIME: 2000 }
    };
    const DRAWFISH_RANK_MOVETIME_MS = 2500;
    const PIECE_IMGS = {
        p: "https://upload.wikimedia.org/wikipedia/commons/c/c7/Chess_pdt45.svg",
        r: "https://upload.wikimedia.org/wikipedia/commons/f/ff/Chess_rdt45.svg",
        n: "https://upload.wikimedia.org/wikipedia/commons/e/ef/Chess_ndt45.svg",
        b: "https://upload.wikimedia.org/wikipedia/commons/9/98/Chess_bdt45.svg",
        q: "https://upload.wikimedia.org/wikipedia/commons/4/47/Chess_qdt45.svg",
        k: "https://upload.wikimedia.org/wikipedia/commons/f/f0/Chess_kdt45.svg",
        P: "https://upload.wikimedia.org/wikipedia/commons/4/45/Chess_plt45.svg",
        R: "https://upload.wikimedia.org/wikipedia/commons/7/72/Chess_rlt45.svg",
        N: "https://upload.wikimedia.org/wikipedia/commons/7/70/Chess_nlt45.svg",
        B: "https://upload.wikimedia.org/wikipedia/commons/b/b1/Chess_blt45.svg",
        Q: "https://upload.wikimedia.org/wikipedia/commons/1/15/Chess_qlt45.svg",
        K: "https://upload.wikimedia.org/wikipedia/commons/4/42/Chess_klt45.svg",
    };
    const STOCKFISH_ICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAACXBIWXMAAAsTAAALEwEAmpwYAAAEGklEQVR4nO2ZW2gcVRjH/9+Z3ewm22xMNtVGU9RIxNqmFxF8sC0iFhF8UF980QcFL1jwaRELXnwQBC94UfBBEQtK0Yqi1LwgaL0k0DQm2zapm2az2d1kd2bO8f/M7Gw22U12052lB34wzMzO+Z/vO+d85ztnlkQIIYQQQgghhBBCSKtQSt1BCHmOEDKplLqD53n7x8fH9xBCfC2U0r2EkNcIIY/xPG9rIR4F8CGl9EEA+wghG5s9+yGl9F0A+9sKEEJ8B+A5AMcIIb6W/v8B4BCl9AkA+1oK8Ty/m1L6LID9hJCNzb7ZhRL6IoD9bQcopc8SQp4ghExt9mw/pfR5APtbcwH1C68W/l8B3wO463+xAOu5gH2EkG2EENSX8F4A+wkhG7mA+l3gVwD3tBCAUvoYIeQpQkh/s2f7KaVPAthfFw/4HsA+QsjGZt/sJ5Q+01oArvN9Qkh/s2f7KaWPE0L2112Au8D3AO4jhGxs9u0+SulTAPbXFfA9gP2EkI3NvttPKX0KwP66Ar4HsJ8QsrHZd/sppU8C2F9XwPcA9hNCNjb7bj+l9CkA++sK+B7AfYSQjc2+208pfQrA/rYClNI9hJCnCCHTmz3bTyl9CsD+tgOU0mcIIU8RQqY3e7afUvo0gP1tBSilz1BKnwGwv60A/H8uQAh5DsB+QsjGZt98Qil9DsD+1gKU0ucIIc8QQqY2e7afUvo8gP2tBaij0N8A7iOEbGz23X5K6fMA9tcV8D2A+wghG5t9t59S+iSA/XUFfA9gPyFkY7Pv9lNKTwLYX1fA9wDuI4RsbPbd/v8U4H/fA0II8Ty/mxDiA7C/Lh7wPID9hJCNzb7dTyl9EcD+ungA8Ty/mxDiA7C/pQCldC+l9EUA+1sK8Ty/hxDya0rpCwD2txTg/7kAIeR5APtbut8ghBBC2pZ/ALy683b5qZ2oAAAAAElFTkSuQmCC";

    const DEFAULT_WASM_URL = "https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.wasm";

    const VORTEX_WORKER_SOURCE = "(() => {\n  var __create = Object.create;\n  var __defProp = Object.defineProperty;\n  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;\n  var __getOwnPropNames = Object.getOwnPropertyNames;\n  var __getProtoOf = Object.getPrototypeOf;\n  var __hasOwnProp = Object.prototype.hasOwnProperty;\n  var __require = /* @__PURE__ */ ((x) => typeof require !== \"undefined\" ? require : typeof Proxy !== \"undefined\" ? new Proxy(x, {\n    get: (a, b) => (typeof require !== \"undefined\" ? require : a)[b]\n  }) : x)(function(x) {\n    if (typeof require !== \"undefined\") return require.apply(this, arguments);\n    throw Error('Dynamic require of \"' + x + '\" is not supported');\n  });\n  var __copyProps = (to, from, except, desc) => {\n    if (from && typeof from === \"object\" || typeof from === \"function\") {\n      for (let key of __getOwnPropNames(from))\n        if (!__hasOwnProp.call(to, key) && key !== except)\n          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });\n    }\n    return to;\n  };\n  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(\n    // If the importer is in node compatibility mode or this is not an ESM\n    // file that has been converted to a CommonJS file using a Babel-\n    // compatible transform (i.e. \"__esModule\" has not been set), then set\n    // \"default\" to the CommonJS \"module.exports\" for node compatibility.\n    isNodeMode || !mod || !mod.__esModule ? __defProp(target, \"default\", { value: mod, enumerable: true }) : target,\n    mod\n  ));\n\n  // node_modules/chess.js/dist/esm/chess.js\n  function rootNode(comment) {\n    return comment !== null ? { comment, variations: [] } : { variations: [] };\n  }\n  function node(move, suffix, nag, comment, variations) {\n    const node2 = { move, variations };\n    if (suffix) {\n      node2.suffix = suffix;\n    }\n    if (nag) {\n      node2.nag = nag;\n    }\n    if (comment !== null) {\n      node2.comment = comment;\n    }\n    return node2;\n  }\n  function lineToTree(...nodes) {\n    const [root, ...rest] = nodes;\n    let parent = root;\n    for (const child of rest) {\n      if (child !== null) {\n        parent.variations = [child, ...child.variations];\n        child.variations = [];\n        parent = child;\n      }\n    }\n    return root;\n  }\n  function pgn(headers, game) {\n    if (game.marker && game.marker.comment) {\n      let node2 = game.root;\n      while (true) {\n        const next = node2.variations[0];\n        if (!next) {\n          node2.comment = game.marker.comment;\n          break;\n        }\n        node2 = next;\n      }\n    }\n    return {\n      headers,\n      root: game.root,\n      result: (game.marker && game.marker.result) ?? void 0\n    };\n  }\n  function peg$subclass(child, parent) {\n    function C() {\n      this.constructor = child;\n    }\n    C.prototype = parent.prototype;\n    child.prototype = new C();\n  }\n  function peg$SyntaxError(message, expected, found, location) {\n    var self2 = Error.call(this, message);\n    if (Object.setPrototypeOf) {\n      Object.setPrototypeOf(self2, peg$SyntaxError.prototype);\n    }\n    self2.expected = expected;\n    self2.found = found;\n    self2.location = location;\n    self2.name = \"SyntaxError\";\n    return self2;\n  }\n  peg$subclass(peg$SyntaxError, Error);\n  function peg$padEnd(str, targetLength, padString) {\n    padString = padString || \" \";\n    if (str.length > targetLength) {\n      return str;\n    }\n    targetLength -= str.length;\n    padString += padString.repeat(targetLength);\n    return str + padString.slice(0, targetLength);\n  }\n  peg$SyntaxError.prototype.format = function(sources) {\n    var str = \"Error: \" + this.message;\n    if (this.location) {\n      var src = null;\n      var k;\n      for (k = 0; k < sources.length; k++) {\n        if (sources[k].source === this.location.source) {\n          src = sources[k].text.split(/\\r\\n|\\n|\\r/g);\n          break;\n        }\n      }\n      var s = this.location.start;\n      var offset_s = this.location.source && typeof this.location.source.offset === \"function\" ? this.location.source.offset(s) : s;\n      var loc = this.location.source + \":\" + offset_s.line + \":\" + offset_s.column;\n      if (src) {\n        var e = this.location.end;\n        var filler = peg$padEnd(\"\", offset_s.line.toString().length, \" \");\n        var line = src[s.line - 1];\n        var last = s.line === e.line ? e.column : line.length + 1;\n        var hatLen = last - s.column || 1;\n        str += \"\\n --> \" + loc + \"\\n\" + filler + \" |\\n\" + offset_s.line + \" | \" + line + \"\\n\" + filler + \" | \" + peg$padEnd(\"\", s.column - 1, \" \") + peg$padEnd(\"\", hatLen, \"^\");\n      } else {\n        str += \"\\n at \" + loc;\n      }\n    }\n    return str;\n  };\n  peg$SyntaxError.buildMessage = function(expected, found) {\n    var DESCRIBE_EXPECTATION_FNS = {\n      literal: function(expectation) {\n        return '\"' + literalEscape(expectation.text) + '\"';\n      },\n      class: function(expectation) {\n        var escapedParts = expectation.parts.map(function(part) {\n          return Array.isArray(part) ? classEscape(part[0]) + \"-\" + classEscape(part[1]) : classEscape(part);\n        });\n        return \"[\" + (expectation.inverted ? \"^\" : \"\") + escapedParts.join(\"\") + \"]\";\n      },\n      any: function() {\n        return \"any character\";\n      },\n      end: function() {\n        return \"end of input\";\n      },\n      other: function(expectation) {\n        return expectation.description;\n      }\n    };\n    function hex(ch) {\n      return ch.charCodeAt(0).toString(16).toUpperCase();\n    }\n    function literalEscape(s) {\n      return s.replace(/\\\\/g, \"\\\\\\\\\").replace(/\"/g, '\\\\\"').replace(/\\0/g, \"\\\\0\").replace(/\\t/g, \"\\\\t\").replace(/\\n/g, \"\\\\n\").replace(/\\r/g, \"\\\\r\").replace(/[\\x00-\\x0F]/g, function(ch) {\n        return \"\\\\x0\" + hex(ch);\n      }).replace(/[\\x10-\\x1F\\x7F-\\x9F]/g, function(ch) {\n        return \"\\\\x\" + hex(ch);\n      });\n    }\n    function classEscape(s) {\n      return s.replace(/\\\\/g, \"\\\\\\\\\").replace(/\\]/g, \"\\\\]\").replace(/\\^/g, \"\\\\^\").replace(/-/g, \"\\\\-\").replace(/\\0/g, \"\\\\0\").replace(/\\t/g, \"\\\\t\").replace(/\\n/g, \"\\\\n\").replace(/\\r/g, \"\\\\r\").replace(/[\\x00-\\x0F]/g, function(ch) {\n        return \"\\\\x0\" + hex(ch);\n      }).replace(/[\\x10-\\x1F\\x7F-\\x9F]/g, function(ch) {\n        return \"\\\\x\" + hex(ch);\n      });\n    }\n    function describeExpectation(expectation) {\n      return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);\n    }\n    function describeExpected(expected2) {\n      var descriptions = expected2.map(describeExpectation);\n      var i, j;\n      descriptions.sort();\n      if (descriptions.length > 0) {\n        for (i = 1, j = 1; i < descriptions.length; i++) {\n          if (descriptions[i - 1] !== descriptions[i]) {\n            descriptions[j] = descriptions[i];\n            j++;\n          }\n        }\n        descriptions.length = j;\n      }\n      switch (descriptions.length) {\n        case 1:\n          return descriptions[0];\n        case 2:\n          return descriptions[0] + \" or \" + descriptions[1];\n        default:\n          return descriptions.slice(0, -1).join(\", \") + \", or \" + descriptions[descriptions.length - 1];\n      }\n    }\n    function describeFound(found2) {\n      return found2 ? '\"' + literalEscape(found2) + '\"' : \"end of input\";\n    }\n    return \"Expected \" + describeExpected(expected) + \" but \" + describeFound(found) + \" found.\";\n  };\n  function peg$parse(input, options) {\n    options = options !== void 0 ? options : {};\n    var peg$FAILED = {};\n    var peg$source = options.grammarSource;\n    var peg$startRuleFunctions = { pgn: peg$parsepgn };\n    var peg$startRuleFunction = peg$parsepgn;\n    var peg$c0 = \"[\";\n    var peg$c1 = '\"';\n    var peg$c2 = \"]\";\n    var peg$c3 = \".\";\n    var peg$c4 = \"O-O-O\";\n    var peg$c5 = \"O-O\";\n    var peg$c6 = \"0-0-0\";\n    var peg$c7 = \"0-0\";\n    var peg$c8 = \"$\";\n    var peg$c9 = \"{\";\n    var peg$c10 = \"}\";\n    var peg$c11 = \";\";\n    var peg$c12 = \"(\";\n    var peg$c13 = \")\";\n    var peg$c14 = \"1-0\";\n    var peg$c15 = \"0-1\";\n    var peg$c16 = \"1/2-1/2\";\n    var peg$c17 = \"*\";\n    var peg$r0 = /^[a-zA-Z]/;\n    var peg$r1 = /^[^\"]/;\n    var peg$r2 = /^[0-9]/;\n    var peg$r3 = /^[.]/;\n    var peg$r4 = /^[a-zA-Z1-8\\-=]/;\n    var peg$r5 = /^[+#]/;\n    var peg$r6 = /^[!?]/;\n    var peg$r7 = /^[^}]/;\n    var peg$r8 = /^[^\\r\\n]/;\n    var peg$r9 = /^[ \\t\\r\\n]/;\n    var peg$e0 = peg$otherExpectation(\"tag pair\");\n    var peg$e1 = peg$literalExpectation(\"[\", false);\n    var peg$e2 = peg$literalExpectation('\"', false);\n    var peg$e3 = peg$literalExpectation(\"]\", false);\n    var peg$e4 = peg$otherExpectation(\"tag name\");\n    var peg$e5 = peg$classExpectation([[\"a\", \"z\"], [\"A\", \"Z\"]], false, false);\n    var peg$e6 = peg$otherExpectation(\"tag value\");\n    var peg$e7 = peg$classExpectation(['\"'], true, false);\n    var peg$e8 = peg$otherExpectation(\"move number\");\n    var peg$e9 = peg$classExpectation([[\"0\", \"9\"]], false, false);\n    var peg$e10 = peg$literalExpectation(\".\", false);\n    var peg$e11 = peg$classExpectation([\".\"], false, false);\n    var peg$e12 = peg$otherExpectation(\"standard algebraic notation\");\n    var peg$e13 = peg$literalExpectation(\"O-O-O\", false);\n    var peg$e14 = peg$literalExpectation(\"O-O\", false);\n    var peg$e15 = peg$literalExpectation(\"0-0-0\", false);\n    var peg$e16 = peg$literalExpectation(\"0-0\", false);\n    var peg$e17 = peg$classExpectation([[\"a\", \"z\"], [\"A\", \"Z\"], [\"1\", \"8\"], \"-\", \"=\"], false, false);\n    var peg$e18 = peg$classExpectation([\"+\", \"#\"], false, false);\n    var peg$e19 = peg$otherExpectation(\"suffix annotation\");\n    var peg$e20 = peg$classExpectation([\"!\", \"?\"], false, false);\n    var peg$e21 = peg$otherExpectation(\"NAG\");\n    var peg$e22 = peg$literalExpectation(\"$\", false);\n    var peg$e23 = peg$otherExpectation(\"brace comment\");\n    var peg$e24 = peg$literalExpectation(\"{\", false);\n    var peg$e25 = peg$classExpectation([\"}\"], true, false);\n    var peg$e26 = peg$literalExpectation(\"}\", false);\n    var peg$e27 = peg$otherExpectation(\"rest of line comment\");\n    var peg$e28 = peg$literalExpectation(\";\", false);\n    var peg$e29 = peg$classExpectation([\"\\r\", \"\\n\"], true, false);\n    var peg$e30 = peg$otherExpectation(\"variation\");\n    var peg$e31 = peg$literalExpectation(\"(\", false);\n    var peg$e32 = peg$literalExpectation(\")\", false);\n    var peg$e33 = peg$otherExpectation(\"game termination marker\");\n    var peg$e34 = peg$literalExpectation(\"1-0\", false);\n    var peg$e35 = peg$literalExpectation(\"0-1\", false);\n    var peg$e36 = peg$literalExpectation(\"1/2-1/2\", false);\n    var peg$e37 = peg$literalExpectation(\"*\", false);\n    var peg$e38 = peg$otherExpectation(\"whitespace\");\n    var peg$e39 = peg$classExpectation([\" \", \"\t\", \"\\r\", \"\\n\"], false, false);\n    var peg$f0 = function(headers, game) {\n      return pgn(headers, game);\n    };\n    var peg$f1 = function(tagPairs) {\n      return Object.fromEntries(tagPairs);\n    };\n    var peg$f2 = function(tagName, tagValue) {\n      return [tagName, tagValue];\n    };\n    var peg$f3 = function(root, marker) {\n      return { root, marker };\n    };\n    var peg$f4 = function(comment, moves) {\n      return lineToTree(rootNode(comment), ...moves.flat());\n    };\n    var peg$f5 = function(san, suffix, nag, comment, variations) {\n      return node(san, suffix, nag, comment, variations);\n    };\n    var peg$f6 = function(nag) {\n      return nag;\n    };\n    var peg$f7 = function(comment) {\n      return comment.replace(/[\\r\\n]+/g, \" \");\n    };\n    var peg$f8 = function(comment) {\n      return comment.trim();\n    };\n    var peg$f9 = function(line) {\n      return line;\n    };\n    var peg$f10 = function(result, comment) {\n      return { result, comment };\n    };\n    var peg$currPos = options.peg$currPos | 0;\n    var peg$posDetailsCache = [{ line: 1, column: 1 }];\n    var peg$maxFailPos = peg$currPos;\n    var peg$maxFailExpected = options.peg$maxFailExpected || [];\n    var peg$silentFails = options.peg$silentFails | 0;\n    var peg$result;\n    if (options.startRule) {\n      if (!(options.startRule in peg$startRuleFunctions)) {\n        throw new Error(`Can't start parsing from rule \"` + options.startRule + '\".');\n      }\n      peg$startRuleFunction = peg$startRuleFunctions[options.startRule];\n    }\n    function peg$literalExpectation(text, ignoreCase) {\n      return { type: \"literal\", text, ignoreCase };\n    }\n    function peg$classExpectation(parts, inverted, ignoreCase) {\n      return { type: \"class\", parts, inverted, ignoreCase };\n    }\n    function peg$endExpectation() {\n      return { type: \"end\" };\n    }\n    function peg$otherExpectation(description) {\n      return { type: \"other\", description };\n    }\n    function peg$computePosDetails(pos) {\n      var details = peg$posDetailsCache[pos];\n      var p;\n      if (details) {\n        return details;\n      } else {\n        if (pos >= peg$posDetailsCache.length) {\n          p = peg$posDetailsCache.length - 1;\n        } else {\n          p = pos;\n          while (!peg$posDetailsCache[--p]) {\n          }\n        }\n        details = peg$posDetailsCache[p];\n        details = {\n          line: details.line,\n          column: details.column\n        };\n        while (p < pos) {\n          if (input.charCodeAt(p) === 10) {\n            details.line++;\n            details.column = 1;\n          } else {\n            details.column++;\n          }\n          p++;\n        }\n        peg$posDetailsCache[pos] = details;\n        return details;\n      }\n    }\n    function peg$computeLocation(startPos, endPos, offset) {\n      var startPosDetails = peg$computePosDetails(startPos);\n      var endPosDetails = peg$computePosDetails(endPos);\n      var res = {\n        source: peg$source,\n        start: {\n          offset: startPos,\n          line: startPosDetails.line,\n          column: startPosDetails.column\n        },\n        end: {\n          offset: endPos,\n          line: endPosDetails.line,\n          column: endPosDetails.column\n        }\n      };\n      return res;\n    }\n    function peg$fail(expected) {\n      if (peg$currPos < peg$maxFailPos) {\n        return;\n      }\n      if (peg$currPos > peg$maxFailPos) {\n        peg$maxFailPos = peg$currPos;\n        peg$maxFailExpected = [];\n      }\n      peg$maxFailExpected.push(expected);\n    }\n    function peg$buildStructuredError(expected, found, location) {\n      return new peg$SyntaxError(\n        peg$SyntaxError.buildMessage(expected, found),\n        expected,\n        found,\n        location\n      );\n    }\n    function peg$parsepgn() {\n      var s0, s1, s2;\n      s0 = peg$currPos;\n      s1 = peg$parsetagPairSection();\n      s2 = peg$parsemoveTextSection();\n      s0 = peg$f0(s1, s2);\n      return s0;\n    }\n    function peg$parsetagPairSection() {\n      var s0, s1, s2;\n      s0 = peg$currPos;\n      s1 = [];\n      s2 = peg$parsetagPair();\n      while (s2 !== peg$FAILED) {\n        s1.push(s2);\n        s2 = peg$parsetagPair();\n      }\n      s2 = peg$parse_();\n      s0 = peg$f1(s1);\n      return s0;\n    }\n    function peg$parsetagPair() {\n      var s0, s2, s4, s6, s7, s8, s10;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      peg$parse_();\n      if (input.charCodeAt(peg$currPos) === 91) {\n        s2 = peg$c0;\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e1);\n        }\n      }\n      if (s2 !== peg$FAILED) {\n        peg$parse_();\n        s4 = peg$parsetagName();\n        if (s4 !== peg$FAILED) {\n          peg$parse_();\n          if (input.charCodeAt(peg$currPos) === 34) {\n            s6 = peg$c1;\n            peg$currPos++;\n          } else {\n            s6 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e2);\n            }\n          }\n          if (s6 !== peg$FAILED) {\n            s7 = peg$parsetagValue();\n            if (input.charCodeAt(peg$currPos) === 34) {\n              s8 = peg$c1;\n              peg$currPos++;\n            } else {\n              s8 = peg$FAILED;\n              if (peg$silentFails === 0) {\n                peg$fail(peg$e2);\n              }\n            }\n            if (s8 !== peg$FAILED) {\n              peg$parse_();\n              if (input.charCodeAt(peg$currPos) === 93) {\n                s10 = peg$c2;\n                peg$currPos++;\n              } else {\n                s10 = peg$FAILED;\n                if (peg$silentFails === 0) {\n                  peg$fail(peg$e3);\n                }\n              }\n              if (s10 !== peg$FAILED) {\n                s0 = peg$f2(s4, s7);\n              } else {\n                peg$currPos = s0;\n                s0 = peg$FAILED;\n              }\n            } else {\n              peg$currPos = s0;\n              s0 = peg$FAILED;\n            }\n          } else {\n            peg$currPos = s0;\n            s0 = peg$FAILED;\n          }\n        } else {\n          peg$currPos = s0;\n          s0 = peg$FAILED;\n        }\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e0);\n        }\n      }\n      return s0;\n    }\n    function peg$parsetagName() {\n      var s0, s1, s2;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      s1 = [];\n      s2 = input.charAt(peg$currPos);\n      if (peg$r0.test(s2)) {\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e5);\n        }\n      }\n      if (s2 !== peg$FAILED) {\n        while (s2 !== peg$FAILED) {\n          s1.push(s2);\n          s2 = input.charAt(peg$currPos);\n          if (peg$r0.test(s2)) {\n            peg$currPos++;\n          } else {\n            s2 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e5);\n            }\n          }\n        }\n      } else {\n        s1 = peg$FAILED;\n      }\n      if (s1 !== peg$FAILED) {\n        s0 = input.substring(s0, peg$currPos);\n      } else {\n        s0 = s1;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e4);\n        }\n      }\n      return s0;\n    }\n    function peg$parsetagValue() {\n      var s0, s1, s2;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      s1 = [];\n      s2 = input.charAt(peg$currPos);\n      if (peg$r1.test(s2)) {\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e7);\n        }\n      }\n      while (s2 !== peg$FAILED) {\n        s1.push(s2);\n        s2 = input.charAt(peg$currPos);\n        if (peg$r1.test(s2)) {\n          peg$currPos++;\n        } else {\n          s2 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e7);\n          }\n        }\n      }\n      s0 = input.substring(s0, peg$currPos);\n      peg$silentFails--;\n      s1 = peg$FAILED;\n      if (peg$silentFails === 0) {\n        peg$fail(peg$e6);\n      }\n      return s0;\n    }\n    function peg$parsemoveTextSection() {\n      var s0, s1, s3;\n      s0 = peg$currPos;\n      s1 = peg$parseline();\n      peg$parse_();\n      s3 = peg$parsegameTerminationMarker();\n      if (s3 === peg$FAILED) {\n        s3 = null;\n      }\n      peg$parse_();\n      s0 = peg$f3(s1, s3);\n      return s0;\n    }\n    function peg$parseline() {\n      var s0, s1, s2, s3;\n      s0 = peg$currPos;\n      s1 = peg$parsecomment();\n      if (s1 === peg$FAILED) {\n        s1 = null;\n      }\n      s2 = [];\n      s3 = peg$parsemove();\n      while (s3 !== peg$FAILED) {\n        s2.push(s3);\n        s3 = peg$parsemove();\n      }\n      s0 = peg$f4(s1, s2);\n      return s0;\n    }\n    function peg$parsemove() {\n      var s0, s4, s5, s6, s7, s8, s9, s10;\n      s0 = peg$currPos;\n      peg$parse_();\n      peg$parsemoveNumber();\n      peg$parse_();\n      s4 = peg$parsesan();\n      if (s4 !== peg$FAILED) {\n        s5 = peg$parsesuffixAnnotation();\n        if (s5 === peg$FAILED) {\n          s5 = null;\n        }\n        s6 = [];\n        s7 = peg$parsenag();\n        while (s7 !== peg$FAILED) {\n          s6.push(s7);\n          s7 = peg$parsenag();\n        }\n        s7 = peg$parse_();\n        s8 = peg$parsecomment();\n        if (s8 === peg$FAILED) {\n          s8 = null;\n        }\n        s9 = [];\n        s10 = peg$parsevariation();\n        while (s10 !== peg$FAILED) {\n          s9.push(s10);\n          s10 = peg$parsevariation();\n        }\n        s0 = peg$f5(s4, s5, s6, s8, s9);\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      return s0;\n    }\n    function peg$parsemoveNumber() {\n      var s0, s1, s2, s3, s4, s5;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      s1 = [];\n      s2 = input.charAt(peg$currPos);\n      if (peg$r2.test(s2)) {\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e9);\n        }\n      }\n      while (s2 !== peg$FAILED) {\n        s1.push(s2);\n        s2 = input.charAt(peg$currPos);\n        if (peg$r2.test(s2)) {\n          peg$currPos++;\n        } else {\n          s2 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e9);\n          }\n        }\n      }\n      if (input.charCodeAt(peg$currPos) === 46) {\n        s2 = peg$c3;\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e10);\n        }\n      }\n      if (s2 !== peg$FAILED) {\n        s3 = peg$parse_();\n        s4 = [];\n        s5 = input.charAt(peg$currPos);\n        if (peg$r3.test(s5)) {\n          peg$currPos++;\n        } else {\n          s5 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e11);\n          }\n        }\n        while (s5 !== peg$FAILED) {\n          s4.push(s5);\n          s5 = input.charAt(peg$currPos);\n          if (peg$r3.test(s5)) {\n            peg$currPos++;\n          } else {\n            s5 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e11);\n            }\n          }\n        }\n        s1 = [s1, s2, s3, s4];\n        s0 = s1;\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e8);\n        }\n      }\n      return s0;\n    }\n    function peg$parsesan() {\n      var s0, s1, s2, s3, s4, s5;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      s1 = peg$currPos;\n      if (input.substr(peg$currPos, 5) === peg$c4) {\n        s2 = peg$c4;\n        peg$currPos += 5;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e13);\n        }\n      }\n      if (s2 === peg$FAILED) {\n        if (input.substr(peg$currPos, 3) === peg$c5) {\n          s2 = peg$c5;\n          peg$currPos += 3;\n        } else {\n          s2 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e14);\n          }\n        }\n        if (s2 === peg$FAILED) {\n          if (input.substr(peg$currPos, 5) === peg$c6) {\n            s2 = peg$c6;\n            peg$currPos += 5;\n          } else {\n            s2 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e15);\n            }\n          }\n          if (s2 === peg$FAILED) {\n            if (input.substr(peg$currPos, 3) === peg$c7) {\n              s2 = peg$c7;\n              peg$currPos += 3;\n            } else {\n              s2 = peg$FAILED;\n              if (peg$silentFails === 0) {\n                peg$fail(peg$e16);\n              }\n            }\n            if (s2 === peg$FAILED) {\n              s2 = peg$currPos;\n              s3 = input.charAt(peg$currPos);\n              if (peg$r0.test(s3)) {\n                peg$currPos++;\n              } else {\n                s3 = peg$FAILED;\n                if (peg$silentFails === 0) {\n                  peg$fail(peg$e5);\n                }\n              }\n              if (s3 !== peg$FAILED) {\n                s4 = [];\n                s5 = input.charAt(peg$currPos);\n                if (peg$r4.test(s5)) {\n                  peg$currPos++;\n                } else {\n                  s5 = peg$FAILED;\n                  if (peg$silentFails === 0) {\n                    peg$fail(peg$e17);\n                  }\n                }\n                if (s5 !== peg$FAILED) {\n                  while (s5 !== peg$FAILED) {\n                    s4.push(s5);\n                    s5 = input.charAt(peg$currPos);\n                    if (peg$r4.test(s5)) {\n                      peg$currPos++;\n                    } else {\n                      s5 = peg$FAILED;\n                      if (peg$silentFails === 0) {\n                        peg$fail(peg$e17);\n                      }\n                    }\n                  }\n                } else {\n                  s4 = peg$FAILED;\n                }\n                if (s4 !== peg$FAILED) {\n                  s3 = [s3, s4];\n                  s2 = s3;\n                } else {\n                  peg$currPos = s2;\n                  s2 = peg$FAILED;\n                }\n              } else {\n                peg$currPos = s2;\n                s2 = peg$FAILED;\n              }\n            }\n          }\n        }\n      }\n      if (s2 !== peg$FAILED) {\n        s3 = input.charAt(peg$currPos);\n        if (peg$r5.test(s3)) {\n          peg$currPos++;\n        } else {\n          s3 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e18);\n          }\n        }\n        if (s3 === peg$FAILED) {\n          s3 = null;\n        }\n        s2 = [s2, s3];\n        s1 = s2;\n      } else {\n        peg$currPos = s1;\n        s1 = peg$FAILED;\n      }\n      if (s1 !== peg$FAILED) {\n        s0 = input.substring(s0, peg$currPos);\n      } else {\n        s0 = s1;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e12);\n        }\n      }\n      return s0;\n    }\n    function peg$parsesuffixAnnotation() {\n      var s0, s1, s2;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      s1 = [];\n      s2 = input.charAt(peg$currPos);\n      if (peg$r6.test(s2)) {\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e20);\n        }\n      }\n      while (s2 !== peg$FAILED) {\n        s1.push(s2);\n        if (s1.length >= 2) {\n          s2 = peg$FAILED;\n        } else {\n          s2 = input.charAt(peg$currPos);\n          if (peg$r6.test(s2)) {\n            peg$currPos++;\n          } else {\n            s2 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e20);\n            }\n          }\n        }\n      }\n      if (s1.length < 1) {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      } else {\n        s0 = s1;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e19);\n        }\n      }\n      return s0;\n    }\n    function peg$parsenag() {\n      var s0, s2, s3, s4, s5;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      peg$parse_();\n      if (input.charCodeAt(peg$currPos) === 36) {\n        s2 = peg$c8;\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e22);\n        }\n      }\n      if (s2 !== peg$FAILED) {\n        s3 = peg$currPos;\n        s4 = [];\n        s5 = input.charAt(peg$currPos);\n        if (peg$r2.test(s5)) {\n          peg$currPos++;\n        } else {\n          s5 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e9);\n          }\n        }\n        if (s5 !== peg$FAILED) {\n          while (s5 !== peg$FAILED) {\n            s4.push(s5);\n            s5 = input.charAt(peg$currPos);\n            if (peg$r2.test(s5)) {\n              peg$currPos++;\n            } else {\n              s5 = peg$FAILED;\n              if (peg$silentFails === 0) {\n                peg$fail(peg$e9);\n              }\n            }\n          }\n        } else {\n          s4 = peg$FAILED;\n        }\n        if (s4 !== peg$FAILED) {\n          s3 = input.substring(s3, peg$currPos);\n        } else {\n          s3 = s4;\n        }\n        if (s3 !== peg$FAILED) {\n          s0 = peg$f6(s3);\n        } else {\n          peg$currPos = s0;\n          s0 = peg$FAILED;\n        }\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e21);\n        }\n      }\n      return s0;\n    }\n    function peg$parsecomment() {\n      var s0;\n      s0 = peg$parsebraceComment();\n      if (s0 === peg$FAILED) {\n        s0 = peg$parserestOfLineComment();\n      }\n      return s0;\n    }\n    function peg$parsebraceComment() {\n      var s0, s1, s2, s3, s4;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      if (input.charCodeAt(peg$currPos) === 123) {\n        s1 = peg$c9;\n        peg$currPos++;\n      } else {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e24);\n        }\n      }\n      if (s1 !== peg$FAILED) {\n        s2 = peg$currPos;\n        s3 = [];\n        s4 = input.charAt(peg$currPos);\n        if (peg$r7.test(s4)) {\n          peg$currPos++;\n        } else {\n          s4 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e25);\n          }\n        }\n        while (s4 !== peg$FAILED) {\n          s3.push(s4);\n          s4 = input.charAt(peg$currPos);\n          if (peg$r7.test(s4)) {\n            peg$currPos++;\n          } else {\n            s4 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e25);\n            }\n          }\n        }\n        s2 = input.substring(s2, peg$currPos);\n        if (input.charCodeAt(peg$currPos) === 125) {\n          s3 = peg$c10;\n          peg$currPos++;\n        } else {\n          s3 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e26);\n          }\n        }\n        if (s3 !== peg$FAILED) {\n          s0 = peg$f7(s2);\n        } else {\n          peg$currPos = s0;\n          s0 = peg$FAILED;\n        }\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e23);\n        }\n      }\n      return s0;\n    }\n    function peg$parserestOfLineComment() {\n      var s0, s1, s2, s3, s4;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      if (input.charCodeAt(peg$currPos) === 59) {\n        s1 = peg$c11;\n        peg$currPos++;\n      } else {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e28);\n        }\n      }\n      if (s1 !== peg$FAILED) {\n        s2 = peg$currPos;\n        s3 = [];\n        s4 = input.charAt(peg$currPos);\n        if (peg$r8.test(s4)) {\n          peg$currPos++;\n        } else {\n          s4 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e29);\n          }\n        }\n        while (s4 !== peg$FAILED) {\n          s3.push(s4);\n          s4 = input.charAt(peg$currPos);\n          if (peg$r8.test(s4)) {\n            peg$currPos++;\n          } else {\n            s4 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e29);\n            }\n          }\n        }\n        s2 = input.substring(s2, peg$currPos);\n        s0 = peg$f8(s2);\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e27);\n        }\n      }\n      return s0;\n    }\n    function peg$parsevariation() {\n      var s0, s2, s3, s5;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      peg$parse_();\n      if (input.charCodeAt(peg$currPos) === 40) {\n        s2 = peg$c12;\n        peg$currPos++;\n      } else {\n        s2 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e31);\n        }\n      }\n      if (s2 !== peg$FAILED) {\n        s3 = peg$parseline();\n        if (s3 !== peg$FAILED) {\n          peg$parse_();\n          if (input.charCodeAt(peg$currPos) === 41) {\n            s5 = peg$c13;\n            peg$currPos++;\n          } else {\n            s5 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e32);\n            }\n          }\n          if (s5 !== peg$FAILED) {\n            s0 = peg$f9(s3);\n          } else {\n            peg$currPos = s0;\n            s0 = peg$FAILED;\n          }\n        } else {\n          peg$currPos = s0;\n          s0 = peg$FAILED;\n        }\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e30);\n        }\n      }\n      return s0;\n    }\n    function peg$parsegameTerminationMarker() {\n      var s0, s1, s3;\n      peg$silentFails++;\n      s0 = peg$currPos;\n      if (input.substr(peg$currPos, 3) === peg$c14) {\n        s1 = peg$c14;\n        peg$currPos += 3;\n      } else {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e34);\n        }\n      }\n      if (s1 === peg$FAILED) {\n        if (input.substr(peg$currPos, 3) === peg$c15) {\n          s1 = peg$c15;\n          peg$currPos += 3;\n        } else {\n          s1 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e35);\n          }\n        }\n        if (s1 === peg$FAILED) {\n          if (input.substr(peg$currPos, 7) === peg$c16) {\n            s1 = peg$c16;\n            peg$currPos += 7;\n          } else {\n            s1 = peg$FAILED;\n            if (peg$silentFails === 0) {\n              peg$fail(peg$e36);\n            }\n          }\n          if (s1 === peg$FAILED) {\n            if (input.charCodeAt(peg$currPos) === 42) {\n              s1 = peg$c17;\n              peg$currPos++;\n            } else {\n              s1 = peg$FAILED;\n              if (peg$silentFails === 0) {\n                peg$fail(peg$e37);\n              }\n            }\n          }\n        }\n      }\n      if (s1 !== peg$FAILED) {\n        peg$parse_();\n        s3 = peg$parsecomment();\n        if (s3 === peg$FAILED) {\n          s3 = null;\n        }\n        s0 = peg$f10(s1, s3);\n      } else {\n        peg$currPos = s0;\n        s0 = peg$FAILED;\n      }\n      peg$silentFails--;\n      if (s0 === peg$FAILED) {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e33);\n        }\n      }\n      return s0;\n    }\n    function peg$parse_() {\n      var s0, s1;\n      peg$silentFails++;\n      s0 = [];\n      s1 = input.charAt(peg$currPos);\n      if (peg$r9.test(s1)) {\n        peg$currPos++;\n      } else {\n        s1 = peg$FAILED;\n        if (peg$silentFails === 0) {\n          peg$fail(peg$e39);\n        }\n      }\n      while (s1 !== peg$FAILED) {\n        s0.push(s1);\n        s1 = input.charAt(peg$currPos);\n        if (peg$r9.test(s1)) {\n          peg$currPos++;\n        } else {\n          s1 = peg$FAILED;\n          if (peg$silentFails === 0) {\n            peg$fail(peg$e39);\n          }\n        }\n      }\n      peg$silentFails--;\n      s1 = peg$FAILED;\n      if (peg$silentFails === 0) {\n        peg$fail(peg$e38);\n      }\n      return s0;\n    }\n    peg$result = peg$startRuleFunction();\n    if (options.peg$library) {\n      return (\n        /** @type {any} */\n        {\n          peg$result,\n          peg$currPos,\n          peg$FAILED,\n          peg$maxFailExpected,\n          peg$maxFailPos\n        }\n      );\n    }\n    if (peg$result !== peg$FAILED && peg$currPos === input.length) {\n      return peg$result;\n    } else {\n      if (peg$result !== peg$FAILED && peg$currPos < input.length) {\n        peg$fail(peg$endExpectation());\n      }\n      throw peg$buildStructuredError(\n        peg$maxFailExpected,\n        peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,\n        peg$maxFailPos < input.length ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1) : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)\n      );\n    }\n  }\n  var MASK64 = 0xffffffffffffffffn;\n  function rotl(x, k) {\n    return (x << k | x >> 64n - k) & 0xffffffffffffffffn;\n  }\n  function wrappingMul(x, y) {\n    return x * y & MASK64;\n  }\n  function xoroshiro128(state) {\n    return function() {\n      let s0 = BigInt(state & MASK64);\n      let s1 = BigInt(state >> 64n & MASK64);\n      const result = wrappingMul(rotl(wrappingMul(s0, 5n), 7n), 9n);\n      s1 ^= s0;\n      s0 = (rotl(s0, 24n) ^ s1 ^ s1 << 16n) & MASK64;\n      s1 = rotl(s1, 37n);\n      state = s1 << 64n | s0;\n      return result;\n    };\n  }\n  var rand = xoroshiro128(0xa187eb39cdcaed8f31c4b365b102e01en);\n  var PIECE_KEYS = Array.from({ length: 2 }, () => Array.from({ length: 6 }, () => Array.from({ length: 128 }, () => rand())));\n  var EP_KEYS = Array.from({ length: 8 }, () => rand());\n  var CASTLING_KEYS = Array.from({ length: 16 }, () => rand());\n  var SIDE_KEY = rand();\n  var WHITE = \"w\";\n  var BLACK = \"b\";\n  var PAWN = \"p\";\n  var KNIGHT = \"n\";\n  var BISHOP = \"b\";\n  var ROOK = \"r\";\n  var QUEEN = \"q\";\n  var KING = \"k\";\n  var DEFAULT_POSITION = \"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1\";\n  var Move = class {\n    color;\n    from;\n    to;\n    piece;\n    captured;\n    promotion;\n    /**\n     * @deprecated This field is deprecated and will be removed in version 2.0.0.\n     * Please use move descriptor functions instead: `isCapture`, `isPromotion`,\n     * `isEnPassant`, `isKingsideCastle`, `isQueensideCastle`, `isCastle`, and\n     * `isBigPawn`\n     */\n    flags;\n    san;\n    lan;\n    before;\n    after;\n    constructor(chess, internal) {\n      const { color, piece, from, to, flags, captured, promotion } = internal;\n      const fromAlgebraic = algebraic(from);\n      const toAlgebraic = algebraic(to);\n      this.color = color;\n      this.piece = piece;\n      this.from = fromAlgebraic;\n      this.to = toAlgebraic;\n      this.san = chess[\"_moveToSan\"](internal, chess[\"_moves\"]({ legal: true }));\n      this.lan = fromAlgebraic + toAlgebraic;\n      this.before = chess.fen();\n      chess[\"_makeMove\"](internal);\n      this.after = chess.fen();\n      chess[\"_undoMove\"]();\n      this.flags = \"\";\n      for (const flag in BITS) {\n        if (BITS[flag] & flags) {\n          this.flags += FLAGS[flag];\n        }\n      }\n      if (captured) {\n        this.captured = captured;\n      }\n      if (promotion) {\n        this.promotion = promotion;\n        this.lan += promotion;\n      }\n    }\n    isCapture() {\n      return this.flags.indexOf(FLAGS[\"CAPTURE\"]) > -1;\n    }\n    isPromotion() {\n      return this.flags.indexOf(FLAGS[\"PROMOTION\"]) > -1;\n    }\n    isEnPassant() {\n      return this.flags.indexOf(FLAGS[\"EP_CAPTURE\"]) > -1;\n    }\n    isKingsideCastle() {\n      return this.flags.indexOf(FLAGS[\"KSIDE_CASTLE\"]) > -1;\n    }\n    isQueensideCastle() {\n      return this.flags.indexOf(FLAGS[\"QSIDE_CASTLE\"]) > -1;\n    }\n    isBigPawn() {\n      return this.flags.indexOf(FLAGS[\"BIG_PAWN\"]) > -1;\n    }\n  };\n  var EMPTY = -1;\n  var FLAGS = {\n    NORMAL: \"n\",\n    CAPTURE: \"c\",\n    BIG_PAWN: \"b\",\n    EP_CAPTURE: \"e\",\n    PROMOTION: \"p\",\n    KSIDE_CASTLE: \"k\",\n    QSIDE_CASTLE: \"q\",\n    NULL_MOVE: \"-\"\n  };\n  var BITS = {\n    NORMAL: 1,\n    CAPTURE: 2,\n    BIG_PAWN: 4,\n    EP_CAPTURE: 8,\n    PROMOTION: 16,\n    KSIDE_CASTLE: 32,\n    QSIDE_CASTLE: 64,\n    NULL_MOVE: 128\n  };\n  var SEVEN_TAG_ROSTER = {\n    Event: \"?\",\n    Site: \"?\",\n    Date: \"????.??.??\",\n    Round: \"?\",\n    White: \"?\",\n    Black: \"?\",\n    Result: \"*\"\n  };\n  var SUPLEMENTAL_TAGS = {\n    WhiteTitle: null,\n    BlackTitle: null,\n    WhiteElo: null,\n    BlackElo: null,\n    WhiteUSCF: null,\n    BlackUSCF: null,\n    WhiteNA: null,\n    BlackNA: null,\n    WhiteType: null,\n    BlackType: null,\n    EventDate: null,\n    EventSponsor: null,\n    Section: null,\n    Stage: null,\n    Board: null,\n    Opening: null,\n    Variation: null,\n    SubVariation: null,\n    ECO: null,\n    NIC: null,\n    Time: null,\n    UTCTime: null,\n    UTCDate: null,\n    TimeControl: null,\n    SetUp: null,\n    FEN: null,\n    Termination: null,\n    Annotator: null,\n    Mode: null,\n    PlyCount: null\n  };\n  var HEADER_TEMPLATE = {\n    ...SEVEN_TAG_ROSTER,\n    ...SUPLEMENTAL_TAGS\n  };\n  var Ox88 = {\n    a8: 0,\n    b8: 1,\n    c8: 2,\n    d8: 3,\n    e8: 4,\n    f8: 5,\n    g8: 6,\n    h8: 7,\n    a7: 16,\n    b7: 17,\n    c7: 18,\n    d7: 19,\n    e7: 20,\n    f7: 21,\n    g7: 22,\n    h7: 23,\n    a6: 32,\n    b6: 33,\n    c6: 34,\n    d6: 35,\n    e6: 36,\n    f6: 37,\n    g6: 38,\n    h6: 39,\n    a5: 48,\n    b5: 49,\n    c5: 50,\n    d5: 51,\n    e5: 52,\n    f5: 53,\n    g5: 54,\n    h5: 55,\n    a4: 64,\n    b4: 65,\n    c4: 66,\n    d4: 67,\n    e4: 68,\n    f4: 69,\n    g4: 70,\n    h4: 71,\n    a3: 80,\n    b3: 81,\n    c3: 82,\n    d3: 83,\n    e3: 84,\n    f3: 85,\n    g3: 86,\n    h3: 87,\n    a2: 96,\n    b2: 97,\n    c2: 98,\n    d2: 99,\n    e2: 100,\n    f2: 101,\n    g2: 102,\n    h2: 103,\n    a1: 112,\n    b1: 113,\n    c1: 114,\n    d1: 115,\n    e1: 116,\n    f1: 117,\n    g1: 118,\n    h1: 119\n  };\n  var PAWN_OFFSETS = {\n    b: [16, 32, 17, 15],\n    w: [-16, -32, -17, -15]\n  };\n  var PIECE_OFFSETS = {\n    n: [-18, -33, -31, -14, 18, 33, 31, 14],\n    b: [-17, -15, 17, 15],\n    r: [-16, 1, 16, -1],\n    q: [-17, -16, -15, 1, 17, 16, 15, -1],\n    k: [-17, -16, -15, 1, 17, 16, 15, -1]\n  };\n  var ATTACKS = [\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    24,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    2,\n    24,\n    2,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    2,\n    53,\n    56,\n    53,\n    2,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    24,\n    24,\n    24,\n    24,\n    24,\n    24,\n    56,\n    0,\n    56,\n    24,\n    24,\n    24,\n    24,\n    24,\n    24,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    2,\n    53,\n    56,\n    53,\n    2,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    2,\n    24,\n    2,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    24,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20,\n    0,\n    0,\n    20,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    24,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    20\n  ];\n  var RAYS = [\n    17,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    16,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    15,\n    0,\n    0,\n    17,\n    0,\n    0,\n    0,\n    0,\n    0,\n    16,\n    0,\n    0,\n    0,\n    0,\n    0,\n    15,\n    0,\n    0,\n    0,\n    0,\n    17,\n    0,\n    0,\n    0,\n    0,\n    16,\n    0,\n    0,\n    0,\n    0,\n    15,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    17,\n    0,\n    0,\n    0,\n    16,\n    0,\n    0,\n    0,\n    15,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    17,\n    0,\n    0,\n    16,\n    0,\n    0,\n    15,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    17,\n    0,\n    16,\n    0,\n    15,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    17,\n    16,\n    15,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    1,\n    1,\n    1,\n    1,\n    1,\n    1,\n    1,\n    0,\n    -1,\n    -1,\n    -1,\n    -1,\n    -1,\n    -1,\n    -1,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -15,\n    -16,\n    -17,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -15,\n    0,\n    -16,\n    0,\n    -17,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -15,\n    0,\n    0,\n    -16,\n    0,\n    0,\n    -17,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -15,\n    0,\n    0,\n    0,\n    -16,\n    0,\n    0,\n    0,\n    -17,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -15,\n    0,\n    0,\n    0,\n    0,\n    -16,\n    0,\n    0,\n    0,\n    0,\n    -17,\n    0,\n    0,\n    0,\n    0,\n    -15,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -16,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -17,\n    0,\n    0,\n    -15,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -16,\n    0,\n    0,\n    0,\n    0,\n    0,\n    0,\n    -17\n  ];\n  var PIECE_MASKS = { p: 1, n: 2, b: 4, r: 8, q: 16, k: 32 };\n  var SYMBOLS = \"pnbrqkPNBRQK\";\n  var PROMOTIONS = [KNIGHT, BISHOP, ROOK, QUEEN];\n  var RANK_1 = 7;\n  var RANK_2 = 6;\n  var RANK_7 = 1;\n  var RANK_8 = 0;\n  var SIDES = {\n    [KING]: BITS.KSIDE_CASTLE,\n    [QUEEN]: BITS.QSIDE_CASTLE\n  };\n  var ROOKS = {\n    w: [\n      { square: Ox88.a1, flag: BITS.QSIDE_CASTLE },\n      { square: Ox88.h1, flag: BITS.KSIDE_CASTLE }\n    ],\n    b: [\n      { square: Ox88.a8, flag: BITS.QSIDE_CASTLE },\n      { square: Ox88.h8, flag: BITS.KSIDE_CASTLE }\n    ]\n  };\n  var SECOND_RANK = { b: RANK_7, w: RANK_2 };\n  var SAN_NULLMOVE = \"--\";\n  function rank(square) {\n    return square >> 4;\n  }\n  function file(square) {\n    return square & 15;\n  }\n  function isDigit(c) {\n    return \"0123456789\".indexOf(c) !== -1;\n  }\n  function algebraic(square) {\n    const f = file(square);\n    const r = rank(square);\n    return \"abcdefgh\".substring(f, f + 1) + \"87654321\".substring(r, r + 1);\n  }\n  function swapColor(color) {\n    return color === WHITE ? BLACK : WHITE;\n  }\n  function validateFen(fen2) {\n    const tokens = fen2.split(/\\s+/);\n    if (tokens.length !== 6) {\n      return {\n        ok: false,\n        error: \"Invalid FEN: must contain six space-delimited fields\"\n      };\n    }\n    const moveNumber = parseInt(tokens[5], 10);\n    if (isNaN(moveNumber) || moveNumber <= 0) {\n      return {\n        ok: false,\n        error: \"Invalid FEN: move number must be a positive integer\"\n      };\n    }\n    const halfMoves = parseInt(tokens[4], 10);\n    if (isNaN(halfMoves) || halfMoves < 0) {\n      return {\n        ok: false,\n        error: \"Invalid FEN: half move counter number must be a non-negative integer\"\n      };\n    }\n    if (!/^(-|[abcdefgh][36])$/.test(tokens[3])) {\n      return { ok: false, error: \"Invalid FEN: en-passant square is invalid\" };\n    }\n    if (/[^kKqQ-]/.test(tokens[2])) {\n      return { ok: false, error: \"Invalid FEN: castling availability is invalid\" };\n    }\n    if (!/^(w|b)$/.test(tokens[1])) {\n      return { ok: false, error: \"Invalid FEN: side-to-move is invalid\" };\n    }\n    const rows = tokens[0].split(\"/\");\n    if (rows.length !== 8) {\n      return {\n        ok: false,\n        error: \"Invalid FEN: piece data does not contain 8 '/'-delimited rows\"\n      };\n    }\n    for (let i = 0; i < rows.length; i++) {\n      let sumFields = 0;\n      let previousWasNumber = false;\n      for (let k = 0; k < rows[i].length; k++) {\n        if (isDigit(rows[i][k])) {\n          if (previousWasNumber) {\n            return {\n              ok: false,\n              error: \"Invalid FEN: piece data is invalid (consecutive number)\"\n            };\n          }\n          sumFields += parseInt(rows[i][k], 10);\n          previousWasNumber = true;\n        } else {\n          if (!/^[prnbqkPRNBQK]$/.test(rows[i][k])) {\n            return {\n              ok: false,\n              error: \"Invalid FEN: piece data is invalid (invalid piece)\"\n            };\n          }\n          sumFields += 1;\n          previousWasNumber = false;\n        }\n      }\n      if (sumFields !== 8) {\n        return {\n          ok: false,\n          error: \"Invalid FEN: piece data is invalid (too many squares in rank)\"\n        };\n      }\n    }\n    if (tokens[3][1] == \"3\" && tokens[1] == \"w\" || tokens[3][1] == \"6\" && tokens[1] == \"b\") {\n      return { ok: false, error: \"Invalid FEN: illegal en-passant square\" };\n    }\n    const kings = [\n      { color: \"white\", regex: /K/g },\n      { color: \"black\", regex: /k/g }\n    ];\n    for (const { color, regex } of kings) {\n      if (!regex.test(tokens[0])) {\n        return { ok: false, error: `Invalid FEN: missing ${color} king` };\n      }\n      if ((tokens[0].match(regex) || []).length > 1) {\n        return { ok: false, error: `Invalid FEN: too many ${color} kings` };\n      }\n    }\n    if (Array.from(rows[0] + rows[7]).some((char) => char.toUpperCase() === \"P\")) {\n      return {\n        ok: false,\n        error: \"Invalid FEN: some pawns are on the edge rows\"\n      };\n    }\n    return { ok: true };\n  }\n  function getDisambiguator(move, moves) {\n    const from = move.from;\n    const to = move.to;\n    const piece = move.piece;\n    let ambiguities = 0;\n    let sameRank = 0;\n    let sameFile = 0;\n    for (let i = 0, len = moves.length; i < len; i++) {\n      const ambigFrom = moves[i].from;\n      const ambigTo = moves[i].to;\n      const ambigPiece = moves[i].piece;\n      if (piece === ambigPiece && from !== ambigFrom && to === ambigTo) {\n        ambiguities++;\n        if (rank(from) === rank(ambigFrom)) {\n          sameRank++;\n        }\n        if (file(from) === file(ambigFrom)) {\n          sameFile++;\n        }\n      }\n    }\n    if (ambiguities > 0) {\n      if (sameRank > 0 && sameFile > 0) {\n        return algebraic(from);\n      } else if (sameFile > 0) {\n        return algebraic(from).charAt(1);\n      } else {\n        return algebraic(from).charAt(0);\n      }\n    }\n    return \"\";\n  }\n  function addMove(moves, color, from, to, piece, captured = void 0, flags = BITS.NORMAL) {\n    const r = rank(to);\n    if (piece === PAWN && (r === RANK_1 || r === RANK_8)) {\n      for (let i = 0; i < PROMOTIONS.length; i++) {\n        const promotion = PROMOTIONS[i];\n        moves.push({\n          color,\n          from,\n          to,\n          piece,\n          captured,\n          promotion,\n          flags: flags | BITS.PROMOTION\n        });\n      }\n    } else {\n      moves.push({\n        color,\n        from,\n        to,\n        piece,\n        captured,\n        flags\n      });\n    }\n  }\n  function inferPieceType(san) {\n    let pieceType = san.charAt(0);\n    if (pieceType >= \"a\" && pieceType <= \"h\") {\n      const matches = san.match(/[a-h]\\d.*[a-h]\\d/);\n      if (matches) {\n        return void 0;\n      }\n      return PAWN;\n    }\n    pieceType = pieceType.toLowerCase();\n    if (pieceType === \"o\") {\n      return KING;\n    }\n    return pieceType;\n  }\n  function strippedSan(move) {\n    return move.replace(/=/, \"\").replace(/[+#]?[?!]*$/, \"\");\n  }\n  var Chess = class {\n    _board = new Array(128);\n    _turn = WHITE;\n    _header = {};\n    _kings = { w: EMPTY, b: EMPTY };\n    _epSquare = -1;\n    _halfMoves = 0;\n    _moveNumber = 0;\n    _history = [];\n    _comments = {};\n    _castling = { w: 0, b: 0 };\n    _hash = 0n;\n    // tracks number of times a position has been seen for repetition checking\n    _positionCount = /* @__PURE__ */ new Map();\n    constructor(fen2 = DEFAULT_POSITION, { skipValidation = false } = {}) {\n      this.load(fen2, { skipValidation });\n    }\n    clear({ preserveHeaders = false } = {}) {\n      this._board = new Array(128);\n      this._kings = { w: EMPTY, b: EMPTY };\n      this._turn = WHITE;\n      this._castling = { w: 0, b: 0 };\n      this._epSquare = EMPTY;\n      this._halfMoves = 0;\n      this._moveNumber = 1;\n      this._history = [];\n      this._comments = {};\n      this._header = preserveHeaders ? this._header : { ...HEADER_TEMPLATE };\n      this._hash = this._computeHash();\n      this._positionCount = /* @__PURE__ */ new Map();\n      this._header[\"SetUp\"] = null;\n      this._header[\"FEN\"] = null;\n    }\n    load(fen2, { skipValidation = false, preserveHeaders = false } = {}) {\n      let tokens = fen2.split(/\\s+/);\n      if (tokens.length >= 2 && tokens.length < 6) {\n        const adjustments = [\"-\", \"-\", \"0\", \"1\"];\n        fen2 = tokens.concat(adjustments.slice(-(6 - tokens.length))).join(\" \");\n      }\n      tokens = fen2.split(/\\s+/);\n      if (!skipValidation) {\n        const { ok, error } = validateFen(fen2);\n        if (!ok) {\n          throw new Error(error);\n        }\n      }\n      const position = tokens[0];\n      let square = 0;\n      this.clear({ preserveHeaders });\n      for (let i = 0; i < position.length; i++) {\n        const piece = position.charAt(i);\n        if (piece === \"/\") {\n          square += 8;\n        } else if (isDigit(piece)) {\n          square += parseInt(piece, 10);\n        } else {\n          const color = piece < \"a\" ? WHITE : BLACK;\n          this._put({ type: piece.toLowerCase(), color }, algebraic(square));\n          square++;\n        }\n      }\n      this._turn = tokens[1];\n      if (tokens[2].indexOf(\"K\") > -1) {\n        this._castling.w |= BITS.KSIDE_CASTLE;\n      }\n      if (tokens[2].indexOf(\"Q\") > -1) {\n        this._castling.w |= BITS.QSIDE_CASTLE;\n      }\n      if (tokens[2].indexOf(\"k\") > -1) {\n        this._castling.b |= BITS.KSIDE_CASTLE;\n      }\n      if (tokens[2].indexOf(\"q\") > -1) {\n        this._castling.b |= BITS.QSIDE_CASTLE;\n      }\n      this._epSquare = tokens[3] === \"-\" ? EMPTY : Ox88[tokens[3]];\n      this._halfMoves = parseInt(tokens[4], 10);\n      this._moveNumber = parseInt(tokens[5], 10);\n      this._hash = this._computeHash();\n      this._updateSetup(fen2);\n      this._incPositionCount();\n    }\n    fen({ forceEnpassantSquare = false } = {}) {\n      let empty = 0;\n      let fen2 = \"\";\n      for (let i = Ox88.a8; i <= Ox88.h1; i++) {\n        if (this._board[i]) {\n          if (empty > 0) {\n            fen2 += empty;\n            empty = 0;\n          }\n          const { color, type: piece } = this._board[i];\n          fen2 += color === WHITE ? piece.toUpperCase() : piece.toLowerCase();\n        } else {\n          empty++;\n        }\n        if (i + 1 & 136) {\n          if (empty > 0) {\n            fen2 += empty;\n          }\n          if (i !== Ox88.h1) {\n            fen2 += \"/\";\n          }\n          empty = 0;\n          i += 8;\n        }\n      }\n      let castling = \"\";\n      if (this._castling[WHITE] & BITS.KSIDE_CASTLE) {\n        castling += \"K\";\n      }\n      if (this._castling[WHITE] & BITS.QSIDE_CASTLE) {\n        castling += \"Q\";\n      }\n      if (this._castling[BLACK] & BITS.KSIDE_CASTLE) {\n        castling += \"k\";\n      }\n      if (this._castling[BLACK] & BITS.QSIDE_CASTLE) {\n        castling += \"q\";\n      }\n      castling = castling || \"-\";\n      let epSquare = \"-\";\n      if (this._epSquare !== EMPTY) {\n        if (forceEnpassantSquare) {\n          epSquare = algebraic(this._epSquare);\n        } else {\n          const bigPawnSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);\n          const squares = [bigPawnSquare + 1, bigPawnSquare - 1];\n          for (const square of squares) {\n            if (square & 136) {\n              continue;\n            }\n            const color = this._turn;\n            if (this._board[square]?.color === color && this._board[square]?.type === PAWN) {\n              this._makeMove({\n                color,\n                from: square,\n                to: this._epSquare,\n                piece: PAWN,\n                captured: PAWN,\n                flags: BITS.EP_CAPTURE\n              });\n              const isLegal = !this._isKingAttacked(color);\n              this._undoMove();\n              if (isLegal) {\n                epSquare = algebraic(this._epSquare);\n                break;\n              }\n            }\n          }\n        }\n      }\n      return [\n        fen2,\n        this._turn,\n        castling,\n        epSquare,\n        this._halfMoves,\n        this._moveNumber\n      ].join(\" \");\n    }\n    _pieceKey(i) {\n      if (!this._board[i]) {\n        return 0n;\n      }\n      const { color, type } = this._board[i];\n      const colorIndex = {\n        w: 0,\n        b: 1\n      }[color];\n      const typeIndex = {\n        p: 0,\n        n: 1,\n        b: 2,\n        r: 3,\n        q: 4,\n        k: 5\n      }[type];\n      return PIECE_KEYS[colorIndex][typeIndex][i];\n    }\n    _epKey() {\n      return this._epSquare === EMPTY ? 0n : EP_KEYS[this._epSquare & 7];\n    }\n    _castlingKey() {\n      const index = this._castling.w >> 5 | this._castling.b >> 3;\n      return CASTLING_KEYS[index];\n    }\n    _computeHash() {\n      let hash = 0n;\n      for (let i = Ox88.a8; i <= Ox88.h1; i++) {\n        if (i & 136) {\n          i += 7;\n          continue;\n        }\n        if (this._board[i]) {\n          hash ^= this._pieceKey(i);\n        }\n      }\n      hash ^= this._epKey();\n      hash ^= this._castlingKey();\n      if (this._turn === \"b\") {\n        hash ^= SIDE_KEY;\n      }\n      return hash;\n    }\n    /*\n     * Called when the initial board setup is changed with put() or remove().\n     * modifies the SetUp and FEN properties of the header object. If the FEN\n     * is equal to the default position, the SetUp and FEN are deleted the setup\n     * is only updated if history.length is zero, ie moves haven't been made.\n     */\n    _updateSetup(fen2) {\n      if (this._history.length > 0)\n        return;\n      if (fen2 !== DEFAULT_POSITION) {\n        this._header[\"SetUp\"] = \"1\";\n        this._header[\"FEN\"] = fen2;\n      } else {\n        this._header[\"SetUp\"] = null;\n        this._header[\"FEN\"] = null;\n      }\n    }\n    reset() {\n      this.load(DEFAULT_POSITION);\n    }\n    get(square) {\n      return this._board[Ox88[square]];\n    }\n    findPiece(piece) {\n      const squares = [];\n      for (let i = Ox88.a8; i <= Ox88.h1; i++) {\n        if (i & 136) {\n          i += 7;\n          continue;\n        }\n        if (!this._board[i] || this._board[i]?.color !== piece.color) {\n          continue;\n        }\n        if (this._board[i].color === piece.color && this._board[i].type === piece.type) {\n          squares.push(algebraic(i));\n        }\n      }\n      return squares;\n    }\n    put({ type, color }, square) {\n      if (this._put({ type, color }, square)) {\n        this._updateCastlingRights();\n        this._updateEnPassantSquare();\n        this._updateSetup(this.fen());\n        return true;\n      }\n      return false;\n    }\n    _set(sq, piece) {\n      this._hash ^= this._pieceKey(sq);\n      this._board[sq] = piece;\n      this._hash ^= this._pieceKey(sq);\n    }\n    _put({ type, color }, square) {\n      if (SYMBOLS.indexOf(type.toLowerCase()) === -1) {\n        return false;\n      }\n      if (!(square in Ox88)) {\n        return false;\n      }\n      const sq = Ox88[square];\n      if (type == KING && !(this._kings[color] == EMPTY || this._kings[color] == sq)) {\n        return false;\n      }\n      const currentPieceOnSquare = this._board[sq];\n      if (currentPieceOnSquare && currentPieceOnSquare.type === KING) {\n        this._kings[currentPieceOnSquare.color] = EMPTY;\n      }\n      this._set(sq, { type, color });\n      if (type === KING) {\n        this._kings[color] = sq;\n      }\n      return true;\n    }\n    _clear(sq) {\n      this._hash ^= this._pieceKey(sq);\n      delete this._board[sq];\n    }\n    remove(square) {\n      const piece = this.get(square);\n      this._clear(Ox88[square]);\n      if (piece && piece.type === KING) {\n        this._kings[piece.color] = EMPTY;\n      }\n      this._updateCastlingRights();\n      this._updateEnPassantSquare();\n      this._updateSetup(this.fen());\n      return piece;\n    }\n    _updateCastlingRights() {\n      this._hash ^= this._castlingKey();\n      const whiteKingInPlace = this._board[Ox88.e1]?.type === KING && this._board[Ox88.e1]?.color === WHITE;\n      const blackKingInPlace = this._board[Ox88.e8]?.type === KING && this._board[Ox88.e8]?.color === BLACK;\n      if (!whiteKingInPlace || this._board[Ox88.a1]?.type !== ROOK || this._board[Ox88.a1]?.color !== WHITE) {\n        this._castling.w &= -65;\n      }\n      if (!whiteKingInPlace || this._board[Ox88.h1]?.type !== ROOK || this._board[Ox88.h1]?.color !== WHITE) {\n        this._castling.w &= -33;\n      }\n      if (!blackKingInPlace || this._board[Ox88.a8]?.type !== ROOK || this._board[Ox88.a8]?.color !== BLACK) {\n        this._castling.b &= -65;\n      }\n      if (!blackKingInPlace || this._board[Ox88.h8]?.type !== ROOK || this._board[Ox88.h8]?.color !== BLACK) {\n        this._castling.b &= -33;\n      }\n      this._hash ^= this._castlingKey();\n    }\n    _updateEnPassantSquare() {\n      if (this._epSquare === EMPTY) {\n        return;\n      }\n      const startSquare = this._epSquare + (this._turn === WHITE ? -16 : 16);\n      const currentSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);\n      const attackers = [currentSquare + 1, currentSquare - 1];\n      if (this._board[startSquare] !== null || this._board[this._epSquare] !== null || this._board[currentSquare]?.color !== swapColor(this._turn) || this._board[currentSquare]?.type !== PAWN) {\n        this._hash ^= this._epKey();\n        this._epSquare = EMPTY;\n        return;\n      }\n      const canCapture = (square) => !(square & 136) && this._board[square]?.color === this._turn && this._board[square]?.type === PAWN;\n      if (!attackers.some(canCapture)) {\n        this._hash ^= this._epKey();\n        this._epSquare = EMPTY;\n      }\n    }\n    _attacked(color, square, verbose) {\n      const attackers = [];\n      for (let i = Ox88.a8; i <= Ox88.h1; i++) {\n        if (i & 136) {\n          i += 7;\n          continue;\n        }\n        if (this._board[i] === void 0 || this._board[i].color !== color) {\n          continue;\n        }\n        const piece = this._board[i];\n        const difference = i - square;\n        if (difference === 0) {\n          continue;\n        }\n        const index = difference + 119;\n        if (ATTACKS[index] & PIECE_MASKS[piece.type]) {\n          if (piece.type === PAWN) {\n            if (difference > 0 && piece.color === WHITE || difference <= 0 && piece.color === BLACK) {\n              if (!verbose) {\n                return true;\n              } else {\n                attackers.push(algebraic(i));\n              }\n            }\n            continue;\n          }\n          if (piece.type === \"n\" || piece.type === \"k\") {\n            if (!verbose) {\n              return true;\n            } else {\n              attackers.push(algebraic(i));\n              continue;\n            }\n          }\n          const offset = RAYS[index];\n          let j = i + offset;\n          let blocked = false;\n          while (j !== square) {\n            if (this._board[j] != null) {\n              blocked = true;\n              break;\n            }\n            j += offset;\n          }\n          if (!blocked) {\n            if (!verbose) {\n              return true;\n            } else {\n              attackers.push(algebraic(i));\n              continue;\n            }\n          }\n        }\n      }\n      if (verbose) {\n        return attackers;\n      } else {\n        return false;\n      }\n    }\n    attackers(square, attackedBy) {\n      if (!attackedBy) {\n        return this._attacked(this._turn, Ox88[square], true);\n      } else {\n        return this._attacked(attackedBy, Ox88[square], true);\n      }\n    }\n    _isKingAttacked(color) {\n      const square = this._kings[color];\n      return square === -1 ? false : this._attacked(swapColor(color), square);\n    }\n    hash() {\n      return this._hash.toString(16);\n    }\n    isAttacked(square, attackedBy) {\n      return this._attacked(attackedBy, Ox88[square]);\n    }\n    isCheck() {\n      return this._isKingAttacked(this._turn);\n    }\n    inCheck() {\n      return this.isCheck();\n    }\n    isCheckmate() {\n      return this.isCheck() && this._moves().length === 0;\n    }\n    isStalemate() {\n      return !this.isCheck() && this._moves().length === 0;\n    }\n    isInsufficientMaterial() {\n      const pieces = {\n        b: 0,\n        n: 0,\n        r: 0,\n        q: 0,\n        k: 0,\n        p: 0\n      };\n      const bishops = [];\n      let numPieces = 0;\n      let squareColor = 0;\n      for (let i = Ox88.a8; i <= Ox88.h1; i++) {\n        squareColor = (squareColor + 1) % 2;\n        if (i & 136) {\n          i += 7;\n          continue;\n        }\n        const piece = this._board[i];\n        if (piece) {\n          pieces[piece.type] = piece.type in pieces ? pieces[piece.type] + 1 : 1;\n          if (piece.type === BISHOP) {\n            bishops.push(squareColor);\n          }\n          numPieces++;\n        }\n      }\n      if (numPieces === 2) {\n        return true;\n      } else if (\n        // k vs. kn .... or .... k vs. kb\n        numPieces === 3 && (pieces[BISHOP] === 1 || pieces[KNIGHT] === 1)\n      ) {\n        return true;\n      } else if (numPieces === pieces[BISHOP] + 2) {\n        let sum = 0;\n        const len = bishops.length;\n        for (let i = 0; i < len; i++) {\n          sum += bishops[i];\n        }\n        if (sum === 0 || sum === len) {\n          return true;\n        }\n      }\n      return false;\n    }\n    isThreefoldRepetition() {\n      return this._getPositionCount(this._hash) >= 3;\n    }\n    isDrawByFiftyMoves() {\n      return this._halfMoves >= 100;\n    }\n    isDraw() {\n      return this.isDrawByFiftyMoves() || this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition();\n    }\n    isGameOver() {\n      return this.isCheckmate() || this.isDraw();\n    }\n    moves({ verbose = false, square = void 0, piece = void 0 } = {}) {\n      const moves = this._moves({ square, piece });\n      if (verbose) {\n        return moves.map((move) => new Move(this, move));\n      } else {\n        return moves.map((move) => this._moveToSan(move, moves));\n      }\n    }\n    _moves({ legal = true, piece = void 0, square = void 0 } = {}) {\n      const forSquare = square ? square.toLowerCase() : void 0;\n      const forPiece = piece?.toLowerCase();\n      const moves = [];\n      const us = this._turn;\n      const them = swapColor(us);\n      let firstSquare = Ox88.a8;\n      let lastSquare = Ox88.h1;\n      let singleSquare = false;\n      if (forSquare) {\n        if (!(forSquare in Ox88)) {\n          return [];\n        } else {\n          firstSquare = lastSquare = Ox88[forSquare];\n          singleSquare = true;\n        }\n      }\n      for (let from = firstSquare; from <= lastSquare; from++) {\n        if (from & 136) {\n          from += 7;\n          continue;\n        }\n        if (!this._board[from] || this._board[from].color === them) {\n          continue;\n        }\n        const { type } = this._board[from];\n        let to;\n        if (type === PAWN) {\n          if (forPiece && forPiece !== type)\n            continue;\n          to = from + PAWN_OFFSETS[us][0];\n          if (!this._board[to]) {\n            addMove(moves, us, from, to, PAWN);\n            to = from + PAWN_OFFSETS[us][1];\n            if (SECOND_RANK[us] === rank(from) && !this._board[to]) {\n              addMove(moves, us, from, to, PAWN, void 0, BITS.BIG_PAWN);\n            }\n          }\n          for (let j = 2; j < 4; j++) {\n            to = from + PAWN_OFFSETS[us][j];\n            if (to & 136)\n              continue;\n            if (this._board[to]?.color === them) {\n              addMove(moves, us, from, to, PAWN, this._board[to].type, BITS.CAPTURE);\n            } else if (to === this._epSquare) {\n              addMove(moves, us, from, to, PAWN, PAWN, BITS.EP_CAPTURE);\n            }\n          }\n        } else {\n          if (forPiece && forPiece !== type)\n            continue;\n          for (let j = 0, len = PIECE_OFFSETS[type].length; j < len; j++) {\n            const offset = PIECE_OFFSETS[type][j];\n            to = from;\n            while (true) {\n              to += offset;\n              if (to & 136)\n                break;\n              if (!this._board[to]) {\n                addMove(moves, us, from, to, type);\n              } else {\n                if (this._board[to].color === us)\n                  break;\n                addMove(moves, us, from, to, type, this._board[to].type, BITS.CAPTURE);\n                break;\n              }\n              if (type === KNIGHT || type === KING)\n                break;\n            }\n          }\n        }\n      }\n      if (forPiece === void 0 || forPiece === KING) {\n        if (!singleSquare || lastSquare === this._kings[us]) {\n          if (this._castling[us] & BITS.KSIDE_CASTLE) {\n            const castlingFrom = this._kings[us];\n            const castlingTo = castlingFrom + 2;\n            if (!this._board[castlingFrom + 1] && !this._board[castlingTo] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom + 1) && !this._attacked(them, castlingTo)) {\n              addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.KSIDE_CASTLE);\n            }\n          }\n          if (this._castling[us] & BITS.QSIDE_CASTLE) {\n            const castlingFrom = this._kings[us];\n            const castlingTo = castlingFrom - 2;\n            if (!this._board[castlingFrom - 1] && !this._board[castlingFrom - 2] && !this._board[castlingFrom - 3] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom - 1) && !this._attacked(them, castlingTo)) {\n              addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.QSIDE_CASTLE);\n            }\n          }\n        }\n      }\n      if (!legal || this._kings[us] === -1) {\n        return moves;\n      }\n      const legalMoves = [];\n      for (let i = 0, len = moves.length; i < len; i++) {\n        this._makeMove(moves[i]);\n        if (!this._isKingAttacked(us)) {\n          legalMoves.push(moves[i]);\n        }\n        this._undoMove();\n      }\n      return legalMoves;\n    }\n    move(move, { strict = false } = {}) {\n      let moveObj = null;\n      if (typeof move === \"string\") {\n        moveObj = this._moveFromSan(move, strict);\n      } else if (move === null) {\n        moveObj = this._moveFromSan(SAN_NULLMOVE, strict);\n      } else if (typeof move === \"object\") {\n        const moves = this._moves();\n        for (let i = 0, len = moves.length; i < len; i++) {\n          if (move.from === algebraic(moves[i].from) && move.to === algebraic(moves[i].to) && (!(\"promotion\" in moves[i]) || move.promotion === moves[i].promotion)) {\n            moveObj = moves[i];\n            break;\n          }\n        }\n      }\n      if (!moveObj) {\n        if (typeof move === \"string\") {\n          throw new Error(`Invalid move: ${move}`);\n        } else {\n          throw new Error(`Invalid move: ${JSON.stringify(move)}`);\n        }\n      }\n      if (this.isCheck() && moveObj.flags & BITS.NULL_MOVE) {\n        throw new Error(\"Null move not allowed when in check\");\n      }\n      const prettyMove = new Move(this, moveObj);\n      this._makeMove(moveObj);\n      this._incPositionCount();\n      return prettyMove;\n    }\n    _push(move) {\n      this._history.push({\n        move,\n        kings: { b: this._kings.b, w: this._kings.w },\n        turn: this._turn,\n        castling: { b: this._castling.b, w: this._castling.w },\n        epSquare: this._epSquare,\n        halfMoves: this._halfMoves,\n        moveNumber: this._moveNumber\n      });\n    }\n    _movePiece(from, to) {\n      this._hash ^= this._pieceKey(from);\n      this._board[to] = this._board[from];\n      delete this._board[from];\n      this._hash ^= this._pieceKey(to);\n    }\n    _makeMove(move) {\n      const us = this._turn;\n      const them = swapColor(us);\n      this._push(move);\n      if (move.flags & BITS.NULL_MOVE) {\n        if (us === BLACK) {\n          this._moveNumber++;\n        }\n        this._halfMoves++;\n        this._turn = them;\n        this._epSquare = EMPTY;\n        return;\n      }\n      this._hash ^= this._epKey();\n      this._hash ^= this._castlingKey();\n      if (move.captured) {\n        this._hash ^= this._pieceKey(move.to);\n      }\n      this._movePiece(move.from, move.to);\n      if (move.flags & BITS.EP_CAPTURE) {\n        if (this._turn === BLACK) {\n          this._clear(move.to - 16);\n        } else {\n          this._clear(move.to + 16);\n        }\n      }\n      if (move.promotion) {\n        this._clear(move.to);\n        this._set(move.to, { type: move.promotion, color: us });\n      }\n      if (this._board[move.to].type === KING) {\n        this._kings[us] = move.to;\n        if (move.flags & BITS.KSIDE_CASTLE) {\n          const castlingTo = move.to - 1;\n          const castlingFrom = move.to + 1;\n          this._movePiece(castlingFrom, castlingTo);\n        } else if (move.flags & BITS.QSIDE_CASTLE) {\n          const castlingTo = move.to + 1;\n          const castlingFrom = move.to - 2;\n          this._movePiece(castlingFrom, castlingTo);\n        }\n        this._castling[us] = 0;\n      }\n      if (this._castling[us]) {\n        for (let i = 0, len = ROOKS[us].length; i < len; i++) {\n          if (move.from === ROOKS[us][i].square && this._castling[us] & ROOKS[us][i].flag) {\n            this._castling[us] ^= ROOKS[us][i].flag;\n            break;\n          }\n        }\n      }\n      if (this._castling[them]) {\n        for (let i = 0, len = ROOKS[them].length; i < len; i++) {\n          if (move.to === ROOKS[them][i].square && this._castling[them] & ROOKS[them][i].flag) {\n            this._castling[them] ^= ROOKS[them][i].flag;\n            break;\n          }\n        }\n      }\n      this._hash ^= this._castlingKey();\n      if (move.flags & BITS.BIG_PAWN) {\n        let epSquare;\n        if (us === BLACK) {\n          epSquare = move.to - 16;\n        } else {\n          epSquare = move.to + 16;\n        }\n        if (!(move.to - 1 & 136) && this._board[move.to - 1]?.type === PAWN && this._board[move.to - 1]?.color === them || !(move.to + 1 & 136) && this._board[move.to + 1]?.type === PAWN && this._board[move.to + 1]?.color === them) {\n          this._epSquare = epSquare;\n          this._hash ^= this._epKey();\n        } else {\n          this._epSquare = EMPTY;\n        }\n      } else {\n        this._epSquare = EMPTY;\n      }\n      if (move.piece === PAWN) {\n        this._halfMoves = 0;\n      } else if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {\n        this._halfMoves = 0;\n      } else {\n        this._halfMoves++;\n      }\n      if (us === BLACK) {\n        this._moveNumber++;\n      }\n      this._turn = them;\n      this._hash ^= SIDE_KEY;\n    }\n    undo() {\n      const hash = this._hash;\n      const move = this._undoMove();\n      if (move) {\n        const prettyMove = new Move(this, move);\n        this._decPositionCount(hash);\n        return prettyMove;\n      }\n      return null;\n    }\n    _undoMove() {\n      const old = this._history.pop();\n      if (old === void 0) {\n        return null;\n      }\n      this._hash ^= this._epKey();\n      this._hash ^= this._castlingKey();\n      const move = old.move;\n      this._kings = old.kings;\n      this._turn = old.turn;\n      this._castling = old.castling;\n      this._epSquare = old.epSquare;\n      this._halfMoves = old.halfMoves;\n      this._moveNumber = old.moveNumber;\n      this._hash ^= this._epKey();\n      this._hash ^= this._castlingKey();\n      this._hash ^= SIDE_KEY;\n      const us = this._turn;\n      const them = swapColor(us);\n      if (move.flags & BITS.NULL_MOVE) {\n        return move;\n      }\n      this._movePiece(move.to, move.from);\n      if (move.piece) {\n        this._clear(move.from);\n        this._set(move.from, { type: move.piece, color: us });\n      }\n      if (move.captured) {\n        if (move.flags & BITS.EP_CAPTURE) {\n          let index;\n          if (us === BLACK) {\n            index = move.to - 16;\n          } else {\n            index = move.to + 16;\n          }\n          this._set(index, { type: PAWN, color: them });\n        } else {\n          this._set(move.to, { type: move.captured, color: them });\n        }\n      }\n      if (move.flags & (BITS.KSIDE_CASTLE | BITS.QSIDE_CASTLE)) {\n        let castlingTo, castlingFrom;\n        if (move.flags & BITS.KSIDE_CASTLE) {\n          castlingTo = move.to + 1;\n          castlingFrom = move.to - 1;\n        } else {\n          castlingTo = move.to - 2;\n          castlingFrom = move.to + 1;\n        }\n        this._movePiece(castlingFrom, castlingTo);\n      }\n      return move;\n    }\n    pgn({ newline = \"\\n\", maxWidth = 0 } = {}) {\n      const result = [];\n      let headerExists = false;\n      for (const i in this._header) {\n        const headerTag = this._header[i];\n        if (headerTag)\n          result.push(`[${i} \"${this._header[i]}\"]` + newline);\n        headerExists = true;\n      }\n      if (headerExists && this._history.length) {\n        result.push(newline);\n      }\n      const appendComment = (moveString2) => {\n        const comment = this._comments[this.fen()];\n        if (typeof comment !== \"undefined\") {\n          const delimiter = moveString2.length > 0 ? \" \" : \"\";\n          moveString2 = `${moveString2}${delimiter}{${comment}}`;\n        }\n        return moveString2;\n      };\n      const reversedHistory = [];\n      while (this._history.length > 0) {\n        reversedHistory.push(this._undoMove());\n      }\n      const moves = [];\n      let moveString = \"\";\n      if (reversedHistory.length === 0) {\n        moves.push(appendComment(\"\"));\n      }\n      while (reversedHistory.length > 0) {\n        moveString = appendComment(moveString);\n        const move = reversedHistory.pop();\n        if (!move) {\n          break;\n        }\n        if (!this._history.length && move.color === \"b\") {\n          const prefix = `${this._moveNumber}. ...`;\n          moveString = moveString ? `${moveString} ${prefix}` : prefix;\n        } else if (move.color === \"w\") {\n          if (moveString.length) {\n            moves.push(moveString);\n          }\n          moveString = this._moveNumber + \".\";\n        }\n        moveString = moveString + \" \" + this._moveToSan(move, this._moves({ legal: true }));\n        this._makeMove(move);\n      }\n      if (moveString.length) {\n        moves.push(appendComment(moveString));\n      }\n      moves.push(this._header.Result || \"*\");\n      if (maxWidth === 0) {\n        return result.join(\"\") + moves.join(\" \");\n      }\n      const strip = function() {\n        if (result.length > 0 && result[result.length - 1] === \" \") {\n          result.pop();\n          return true;\n        }\n        return false;\n      };\n      const wrapComment = function(width, move) {\n        for (const token of move.split(\" \")) {\n          if (!token) {\n            continue;\n          }\n          if (width + token.length > maxWidth) {\n            while (strip()) {\n              width--;\n            }\n            result.push(newline);\n            width = 0;\n          }\n          result.push(token);\n          width += token.length;\n          result.push(\" \");\n          width++;\n        }\n        if (strip()) {\n          width--;\n        }\n        return width;\n      };\n      let currentWidth = 0;\n      for (let i = 0; i < moves.length; i++) {\n        if (currentWidth + moves[i].length > maxWidth) {\n          if (moves[i].includes(\"{\")) {\n            currentWidth = wrapComment(currentWidth, moves[i]);\n            continue;\n          }\n        }\n        if (currentWidth + moves[i].length > maxWidth && i !== 0) {\n          if (result[result.length - 1] === \" \") {\n            result.pop();\n          }\n          result.push(newline);\n          currentWidth = 0;\n        } else if (i !== 0) {\n          result.push(\" \");\n          currentWidth++;\n        }\n        result.push(moves[i]);\n        currentWidth += moves[i].length;\n      }\n      return result.join(\"\");\n    }\n    /**\n     * @deprecated Use `setHeader` and `getHeaders` instead. This method will return null header tags (which is not what you want)\n     */\n    header(...args) {\n      for (let i = 0; i < args.length; i += 2) {\n        if (typeof args[i] === \"string\" && typeof args[i + 1] === \"string\") {\n          this._header[args[i]] = args[i + 1];\n        }\n      }\n      return this._header;\n    }\n    // TODO: value validation per spec\n    setHeader(key, value) {\n      this._header[key] = value ?? SEVEN_TAG_ROSTER[key] ?? null;\n      return this.getHeaders();\n    }\n    removeHeader(key) {\n      if (key in this._header) {\n        this._header[key] = SEVEN_TAG_ROSTER[key] || null;\n        return true;\n      }\n      return false;\n    }\n    // return only non-null headers (omit placemarker nulls)\n    getHeaders() {\n      const nonNullHeaders = {};\n      for (const [key, value] of Object.entries(this._header)) {\n        if (value !== null) {\n          nonNullHeaders[key] = value;\n        }\n      }\n      return nonNullHeaders;\n    }\n    loadPgn(pgn2, { strict = false, newlineChar = \"\\r?\\n\" } = {}) {\n      if (newlineChar !== \"\\r?\\n\") {\n        pgn2 = pgn2.replace(new RegExp(newlineChar, \"g\"), \"\\n\");\n      }\n      const parsedPgn = peg$parse(pgn2);\n      this.reset();\n      const headers = parsedPgn.headers;\n      let fen2 = \"\";\n      for (const key in headers) {\n        if (key.toLowerCase() === \"fen\") {\n          fen2 = headers[key];\n        }\n        this.header(key, headers[key]);\n      }\n      if (!strict) {\n        if (fen2) {\n          this.load(fen2, { preserveHeaders: true });\n        }\n      } else {\n        if (headers[\"SetUp\"] === \"1\") {\n          if (!(\"FEN\" in headers)) {\n            throw new Error(\"Invalid PGN: FEN tag must be supplied with SetUp tag\");\n          }\n          this.load(headers[\"FEN\"], { preserveHeaders: true });\n        }\n      }\n      let node2 = parsedPgn.root;\n      while (node2) {\n        if (node2.move) {\n          const move = this._moveFromSan(node2.move, strict);\n          if (move == null) {\n            throw new Error(`Invalid move in PGN: ${node2.move}`);\n          } else {\n            this._makeMove(move);\n            this._incPositionCount();\n          }\n        }\n        if (node2.comment !== void 0) {\n          this._comments[this.fen()] = node2.comment;\n        }\n        node2 = node2.variations[0];\n      }\n      const result = parsedPgn.result;\n      if (result && Object.keys(this._header).length && this._header[\"Result\"] !== result) {\n        this.setHeader(\"Result\", result);\n      }\n    }\n    /*\n     * Convert a move from 0x88 coordinates to Standard Algebraic Notation\n     * (SAN)\n     *\n     * @param {boolean} strict Use the strict SAN parser. It will throw errors\n     * on overly disambiguated moves (see below):\n     *\n     * r1bqkbnr/ppp2ppp/2n5/1B1pP3/4P3/8/PPPP2PP/RNBQK1NR b KQkq - 2 4\n     * 4. ... Nge7 is overly disambiguated because the knight on c6 is pinned\n     * 4. ... Ne7 is technically the valid SAN\n     */\n    _moveToSan(move, moves) {\n      let output = \"\";\n      if (move.flags & BITS.KSIDE_CASTLE) {\n        output = \"O-O\";\n      } else if (move.flags & BITS.QSIDE_CASTLE) {\n        output = \"O-O-O\";\n      } else if (move.flags & BITS.NULL_MOVE) {\n        return SAN_NULLMOVE;\n      } else {\n        if (move.piece !== PAWN) {\n          const disambiguator = getDisambiguator(move, moves);\n          output += move.piece.toUpperCase() + disambiguator;\n        }\n        if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {\n          if (move.piece === PAWN) {\n            output += algebraic(move.from)[0];\n          }\n          output += \"x\";\n        }\n        output += algebraic(move.to);\n        if (move.promotion) {\n          output += \"=\" + move.promotion.toUpperCase();\n        }\n      }\n      this._makeMove(move);\n      if (this.isCheck()) {\n        if (this.isCheckmate()) {\n          output += \"#\";\n        } else {\n          output += \"+\";\n        }\n      }\n      this._undoMove();\n      return output;\n    }\n    // convert a move from Standard Algebraic Notation (SAN) to 0x88 coordinates\n    _moveFromSan(move, strict = false) {\n      let cleanMove = strippedSan(move);\n      if (!strict) {\n        if (cleanMove === \"0-0\") {\n          cleanMove = \"O-O\";\n        } else if (cleanMove === \"0-0-0\") {\n          cleanMove = \"O-O-O\";\n        }\n      }\n      if (cleanMove == SAN_NULLMOVE) {\n        const res = {\n          color: this._turn,\n          from: 0,\n          to: 0,\n          piece: \"k\",\n          flags: BITS.NULL_MOVE\n        };\n        return res;\n      }\n      let pieceType = inferPieceType(cleanMove);\n      let moves = this._moves({ legal: true, piece: pieceType });\n      for (let i = 0, len = moves.length; i < len; i++) {\n        if (cleanMove === strippedSan(this._moveToSan(moves[i], moves))) {\n          return moves[i];\n        }\n      }\n      if (strict) {\n        return null;\n      }\n      let piece = void 0;\n      let matches = void 0;\n      let from = void 0;\n      let to = void 0;\n      let promotion = void 0;\n      let overlyDisambiguated = false;\n      matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h][1-8])x?-?([a-h][1-8])([qrbnQRBN])?/);\n      if (matches) {\n        piece = matches[1];\n        from = matches[2];\n        to = matches[3];\n        promotion = matches[4];\n        if (from.length == 1) {\n          overlyDisambiguated = true;\n        }\n      } else {\n        matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h]?[1-8]?)x?-?([a-h][1-8])([qrbnQRBN])?/);\n        if (matches) {\n          piece = matches[1];\n          from = matches[2];\n          to = matches[3];\n          promotion = matches[4];\n          if (from.length == 1) {\n            overlyDisambiguated = true;\n          }\n        }\n      }\n      pieceType = inferPieceType(cleanMove);\n      moves = this._moves({\n        legal: true,\n        piece: piece ? piece : pieceType\n      });\n      if (!to) {\n        return null;\n      }\n      for (let i = 0, len = moves.length; i < len; i++) {\n        if (!from) {\n          if (cleanMove === strippedSan(this._moveToSan(moves[i], moves)).replace(\"x\", \"\")) {\n            return moves[i];\n          }\n        } else if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[from] == moves[i].from && Ox88[to] == moves[i].to && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {\n          return moves[i];\n        } else if (overlyDisambiguated) {\n          const square = algebraic(moves[i].from);\n          if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[to] == moves[i].to && (from == square[0] || from == square[1]) && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {\n            return moves[i];\n          }\n        }\n      }\n      return null;\n    }\n    ascii() {\n      let s = \"   +------------------------+\\n\";\n      for (let i = Ox88.a8; i <= Ox88.h1; i++) {\n        if (file(i) === 0) {\n          s += \" \" + \"87654321\"[rank(i)] + \" |\";\n        }\n        if (this._board[i]) {\n          const piece = this._board[i].type;\n          const color = this._board[i].color;\n          const symbol = color === WHITE ? piece.toUpperCase() : piece.toLowerCase();\n          s += \" \" + symbol + \" \";\n        } else {\n          s += \" . \";\n        }\n        if (i + 1 & 136) {\n          s += \"|\\n\";\n          i += 8;\n        }\n      }\n      s += \"   +------------------------+\\n\";\n      s += \"     a  b  c  d  e  f  g  h\";\n      return s;\n    }\n    perft(depth) {\n      const moves = this._moves({ legal: false });\n      let nodes = 0;\n      const color = this._turn;\n      for (let i = 0, len = moves.length; i < len; i++) {\n        this._makeMove(moves[i]);\n        if (!this._isKingAttacked(color)) {\n          if (depth - 1 > 0) {\n            nodes += this.perft(depth - 1);\n          } else {\n            nodes++;\n          }\n        }\n        this._undoMove();\n      }\n      return nodes;\n    }\n    setTurn(color) {\n      if (this._turn == color) {\n        return false;\n      }\n      this.move(\"--\");\n      return true;\n    }\n    turn() {\n      return this._turn;\n    }\n    board() {\n      const output = [];\n      let row = [];\n      for (let i = Ox88.a8; i <= Ox88.h1; i++) {\n        if (this._board[i] == null) {\n          row.push(null);\n        } else {\n          row.push({\n            square: algebraic(i),\n            type: this._board[i].type,\n            color: this._board[i].color\n          });\n        }\n        if (i + 1 & 136) {\n          output.push(row);\n          row = [];\n          i += 8;\n        }\n      }\n      return output;\n    }\n    squareColor(square) {\n      if (square in Ox88) {\n        const sq = Ox88[square];\n        return (rank(sq) + file(sq)) % 2 === 0 ? \"light\" : \"dark\";\n      }\n      return null;\n    }\n    history({ verbose = false } = {}) {\n      const reversedHistory = [];\n      const moveHistory = [];\n      while (this._history.length > 0) {\n        reversedHistory.push(this._undoMove());\n      }\n      while (true) {\n        const move = reversedHistory.pop();\n        if (!move) {\n          break;\n        }\n        if (verbose) {\n          moveHistory.push(new Move(this, move));\n        } else {\n          moveHistory.push(this._moveToSan(move, this._moves()));\n        }\n        this._makeMove(move);\n      }\n      return moveHistory;\n    }\n    /*\n     * Keeps track of position occurrence counts for the purpose of repetition\n     * checking. Old positions are removed from the map if their counts are reduced to 0.\n     */\n    _getPositionCount(hash) {\n      return this._positionCount.get(hash) ?? 0;\n    }\n    _incPositionCount() {\n      this._positionCount.set(this._hash, (this._positionCount.get(this._hash) ?? 0) + 1);\n    }\n    _decPositionCount(hash) {\n      const currentCount = this._positionCount.get(hash) ?? 0;\n      if (currentCount === 1) {\n        this._positionCount.delete(hash);\n      } else {\n        this._positionCount.set(hash, currentCount - 1);\n      }\n    }\n    _pruneComments() {\n      const reversedHistory = [];\n      const currentComments = {};\n      const copyComment = (fen2) => {\n        if (fen2 in this._comments) {\n          currentComments[fen2] = this._comments[fen2];\n        }\n      };\n      while (this._history.length > 0) {\n        reversedHistory.push(this._undoMove());\n      }\n      copyComment(this.fen());\n      while (true) {\n        const move = reversedHistory.pop();\n        if (!move) {\n          break;\n        }\n        this._makeMove(move);\n        copyComment(this.fen());\n      }\n      this._comments = currentComments;\n    }\n    getComment() {\n      return this._comments[this.fen()];\n    }\n    setComment(comment) {\n      this._comments[this.fen()] = comment.replace(\"{\", \"[\").replace(\"}\", \"]\");\n    }\n    /**\n     * @deprecated Renamed to `removeComment` for consistency\n     */\n    deleteComment() {\n      return this.removeComment();\n    }\n    removeComment() {\n      const comment = this._comments[this.fen()];\n      delete this._comments[this.fen()];\n      return comment;\n    }\n    getComments() {\n      this._pruneComments();\n      return Object.keys(this._comments).map((fen2) => {\n        return { fen: fen2, comment: this._comments[fen2] };\n      });\n    }\n    /**\n     * @deprecated Renamed to `removeComments` for consistency\n     */\n    deleteComments() {\n      return this.removeComments();\n    }\n    removeComments() {\n      this._pruneComments();\n      return Object.keys(this._comments).map((fen2) => {\n        const comment = this._comments[fen2];\n        delete this._comments[fen2];\n        return { fen: fen2, comment };\n      });\n    }\n    setCastlingRights(color, rights) {\n      for (const side of [KING, QUEEN]) {\n        if (rights[side] !== void 0) {\n          if (rights[side]) {\n            this._castling[color] |= SIDES[side];\n          } else {\n            this._castling[color] &= ~SIDES[side];\n          }\n        }\n      }\n      this._updateCastlingRights();\n      const result = this.getCastlingRights(color);\n      return (rights[KING] === void 0 || rights[KING] === result[KING]) && (rights[QUEEN] === void 0 || rights[QUEEN] === result[QUEEN]);\n    }\n    getCastlingRights(color) {\n      return {\n        [KING]: (this._castling[color] & SIDES[KING]) !== 0,\n        [QUEEN]: (this._castling[color] & SIDES[QUEEN]) !== 0\n      };\n    }\n    moveNumber() {\n      return this._moveNumber;\n    }\n  };\n\n  // src/opening-book.js\n  var ALIEN_GAMBIT_POSITIONS = /* @__PURE__ */ new Set([\n    \"rnbqkb1r/ppp1ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/RNBQKBNR w KQkq -\"\n  ]);\n  function getAlienGambitBookMove(fen2, legalMoves = []) {\n    const position = fen2.split(\" \").slice(0, 4).join(\" \");\n    if (!ALIEN_GAMBIT_POSITIONS.has(position)) return null;\n    return legalMoves.includes(\"g5f7\") ? \"g5f7\" : null;\n  }\n\n  // src/search.js\n  var VALUE = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };\n  var MATE = 1e5;\n  var INF = 11e4;\n  var MAX_PLY = 96;\n  var MAX_TT = 15e4;\n  function keyOf(game) {\n    return game.fen().split(\" \").slice(0, 5).join(\" \");\n  }\n  function evaluate(game) {\n    const board = game.board();\n    let score = 0;\n    let bishops = { w: 0, b: 0 };\n    let rooks = { w: [], b: [] };\n    let pawns = { w: Array(8).fill(0), b: Array(8).fill(0) };\n    for (let r = 0; r < 8; r++) {\n      for (let f = 0; f < 8; f++) {\n        const piece = board[r][f];\n        if (!piece) continue;\n        const sign = piece.color === \"w\" ? 1 : -1;\n        const advance = piece.color === \"w\" ? 6 - r : r - 1;\n        const centerDistance = Math.abs(3.5 - f) + Math.abs(3.5 - r);\n        const center = 7 - centerDistance;\n        let positional = 0;\n        if (piece.type === \"p\") {\n          positional = advance * 7 + center * 1.5;\n          pawns[piece.color][f]++;\n        }\n        if (piece.type === \"n\") positional = center * 9;\n        if (piece.type === \"b\") {\n          positional = center * 5;\n          bishops[piece.color]++;\n        }\n        if (piece.type === \"r\") {\n          rooks[piece.color].push({ file: f, rank: r });\n          positional = advance * 1.5;\n        }\n        if (piece.type === \"q\") positional = center * 2;\n        if (piece.type === \"k\") {\n          const endgame = board.flat().filter((p) => p && p.type !== \"p\" && p.type !== \"k\").length <= 6;\n          positional = endgame ? center * 5 : -center * 2;\n        }\n        score += sign * (VALUE[piece.type] + positional);\n      }\n    }\n    for (const color of [\"w\", \"b\"]) {\n      const sign = color === \"w\" ? 1 : -1;\n      if (bishops[color] >= 2) score += sign * 28;\n      for (const rook of rooks[color]) {\n        const ownPawns = pawns[color][rook.file];\n        const enemyPawns = pawns[color === \"w\" ? \"b\" : \"w\"][rook.file];\n        if (ownPawns === 0) score += sign * (enemyPawns === 0 ? 22 : 12);\n      }\n      for (let file2 = 0; file2 < 8; file2++) {\n        if (pawns[color][file2] > 1) score -= sign * 12 * (pawns[color][file2] - 1);\n      }\n    }\n    return game.turn() === \"w\" ? score : -score;\n  }\n  function moveKey(move) {\n    return move.from + move.to + (move.promotion || \"\");\n  }\n  function mateToTable(score, ply) {\n    if (score > MATE - MAX_PLY) return score + ply;\n    if (score < -MATE + MAX_PLY) return score - ply;\n    return score;\n  }\n  function mateFromTable(score, ply) {\n    if (score > MATE - MAX_PLY) return score - ply;\n    if (score < -MATE + MAX_PLY) return score + ply;\n    return score;\n  }\n  function orderMoves(moves, ttMove, ply, context, policyScores) {\n    return moves.sort((a, b) => {\n      const score = (move) => {\n        const uci = moveKey(move);\n        if (uci === ttMove) return 2e9;\n        let value = policyScores?.get(uci) ?? 0;\n        if (move.captured) value += 1e5 + VALUE[move.captured] * 10 - VALUE[move.piece];\n        if (move.promotion) value += 9e4 + VALUE[move.promotion];\n        if (move.san?.includes(\"#\")) value += 1e8;\n        if (!move.captured && !move.promotion) {\n          if (context.killers[ply]?.[0] === uci) value += 8e4;\n          else if (context.killers[ply]?.[1] === uci) value += 7e4;\n          value += context.history.get(uci) ?? 0;\n        }\n        return value;\n      };\n      return score(b) - score(a);\n    });\n  }\n  function rememberQuiet(move, ply, depth, context) {\n    const uci = moveKey(move);\n    const killers = context.killers[ply] || (context.killers[ply] = []);\n    if (killers[0] !== uci) {\n      killers[1] = killers[0];\n      killers[0] = uci;\n    }\n    context.history.set(uci, Math.min(1e5, (context.history.get(uci) ?? 0) + depth * depth));\n  }\n  function orderQuiescenceMoves(moves) {\n    return moves.sort((a, b) => {\n      const score = (move) => {\n        let value = 0;\n        if (move.captured) value += 1e5 + VALUE[move.captured] * 10 - VALUE[move.piece];\n        if (move.promotion) value += 9e4 + VALUE[move.promotion];\n        if (move.san?.includes(\"#\")) value += 1e8;\n        return value;\n      };\n      return score(b) - score(a);\n    });\n  }\n  function quiescence(game, alpha, beta, ply, deadline, nodes) {\n    if (Date.now() >= deadline) throw new Error(\"SEARCH_TIMEOUT\");\n    nodes.count++;\n    if (game.isCheckmate()) return -MATE + ply;\n    if (game.isDraw()) return 0;\n    if (ply >= MAX_PLY) return evaluate(game);\n    const inCheck = game.isCheck();\n    const stand = inCheck ? -INF : evaluate(game);\n    if (!inCheck && stand >= beta) return beta;\n    if (!inCheck && stand > alpha) alpha = stand;\n    const moves = game.moves({ verbose: true }).filter((m) => inCheck || m.captured || m.promotion);\n    for (const move of orderQuiescenceMoves(moves)) {\n      game.move(move);\n      let score;\n      try {\n        score = -quiescence(game, -beta, -alpha, ply + 1, deadline, nodes);\n      } finally {\n        game.undo();\n      }\n      if (score >= beta) return beta;\n      if (score > alpha) alpha = score;\n    }\n    return alpha;\n  }\n  function negamax(game, depth, alpha, beta, ply, deadline, table, nodes, context) {\n    if (Date.now() >= deadline) throw new Error(\"SEARCH_TIMEOUT\");\n    nodes.count++;\n    if (game.isCheckmate()) return -MATE + ply;\n    if (game.isDraw()) return 0;\n    if (ply >= MAX_PLY) return evaluate(game);\n    if (depth <= 0) return quiescence(game, alpha, beta, ply, deadline, nodes);\n    const key = keyOf(game);\n    const cached = table.get(key);\n    const originalAlpha = alpha;\n    const originalBeta = beta;\n    if (cached && cached.depth >= depth) {\n      const cachedScore = mateFromTable(cached.score, ply);\n      if (cached.flag === \"exact\") return cachedScore;\n      if (cached.flag === \"lower\") alpha = Math.max(alpha, cachedScore);\n      if (cached.flag === \"upper\") beta = Math.min(beta, cachedScore);\n      if (alpha >= beta) return cachedScore;\n    }\n    const moves = orderMoves(game.moves({ verbose: true }), cached?.bestMove, ply, context, null);\n    let best = -INF;\n    let bestMove = null;\n    let searched = 0;\n    for (const move of moves) {\n      game.move(move);\n      let score;\n      try {\n        if (searched === 0) {\n          score = -negamax(game, depth - 1, -beta, -alpha, ply + 1, deadline, table, nodes, context);\n        } else {\n          score = -negamax(game, depth - 1, -alpha - 1, -alpha, ply + 1, deadline, table, nodes, context);\n          if (score > alpha && score < beta) {\n            score = -negamax(game, depth - 1, -beta, -alpha, ply + 1, deadline, table, nodes, context);\n          }\n        }\n      } finally {\n        game.undo();\n      }\n      searched++;\n      if (score > best) {\n        best = score;\n        bestMove = moveKey(move);\n      }\n      if (score > alpha) alpha = score;\n      if (alpha >= beta) {\n        if (!move.captured && !move.promotion) rememberQuiet(move, ply, depth, context);\n        break;\n      }\n    }\n    const flag = best <= originalAlpha ? \"upper\" : best >= originalBeta ? \"lower\" : \"exact\";\n    table.set(key, { depth, score: mateToTable(best, ply), flag, bestMove });\n    if (table.size > MAX_TT) table.clear();\n    return best;\n  }\n  function effectiveDepthForSkill(requestedDepth, skillLevel2 = 20) {\n    const depth = Math.max(1, Math.min(16, Math.floor(Number(requestedDepth) || 4)));\n    const skill = Math.max(0, Math.min(20, Math.floor(Number(skillLevel2) || 0)));\n    return 1 + Math.round(skill / 20 * (depth - 1));\n  }\n  function searchPosition(fen2, options = {}) {\n    const game = new Chess(fen2);\n    const maxDepth2 = effectiveDepthForSkill(options.depth ?? 4, options.skillLevel ?? 20);\n    const timeMs = Math.max(50, options.timeMs ?? 1500);\n    const deadline = Date.now() + timeMs;\n    const table = /* @__PURE__ */ new Map();\n    const nodes = { count: 0 };\n    const context = { killers: [], history: /* @__PURE__ */ new Map() };\n    const policyScores = options.policyScores instanceof Map ? options.policyScores : null;\n    const legal = game.moves({ verbose: true });\n    if (options.useOpeningBook !== false) {\n      const bookMove = getAlienGambitBookMove(fen2, legal.map(moveKey));\n      if (bookMove) return { bestMove: bookMove, score: evaluate(game), depth: 0, nodes: 0, openingBook: \"alien-gambit\" };\n    }\n    if (!legal.length) {\n      return { bestMove: null, score: game.isCheckmate() ? -MATE : 0, depth: 0, nodes: 0 };\n    }\n    let bestMove = moveKey(legal[0]);\n    let bestScore = -INF;\n    let completedDepth = 0;\n    for (let depth = 1; depth <= maxDepth2; depth++) {\n      try {\n        const window = depth >= 3 && completedDepth > 0 ? 40 : INF;\n        let alpha = window === INF ? -INF : Math.max(-INF, bestScore - window);\n        let beta = window === INF ? INF : Math.min(INF, bestScore + window);\n        let iterationMove = bestMove;\n        let iterationScore = -INF;\n        const searchRoot = (low, high) => {\n          let localMove = bestMove;\n          let localScore = -INF;\n          let first = true;\n          const ordered = orderMoves(game.moves({ verbose: true }), bestMove, 0, context, policyScores);\n          for (const move of ordered) {\n            game.move(move);\n            let score;\n            try {\n              if (first) {\n                score = -negamax(game, depth - 1, -high, -low, 1, deadline, table, nodes, context);\n              } else {\n                score = -negamax(game, depth - 1, -low - 1, -low, 1, deadline, table, nodes, context);\n                if (score > low && score < high) {\n                  score = -negamax(game, depth - 1, -high, -low, 1, deadline, table, nodes, context);\n                }\n              }\n            } finally {\n              game.undo();\n            }\n            first = false;\n            if (score > localScore) {\n              localScore = score;\n              localMove = moveKey(move);\n            }\n            if (score > low) low = score;\n            if (low >= high) break;\n          }\n          return { move: localMove, score: localScore };\n        };\n        let result = searchRoot(alpha, beta);\n        if (result.score <= alpha || result.score >= beta) {\n          result = searchRoot(-INF, INF);\n        }\n        iterationMove = result.move;\n        iterationScore = result.score;\n        bestMove = iterationMove;\n        bestScore = iterationScore;\n        completedDepth = depth;\n      } catch (error) {\n        if (error.message !== \"SEARCH_TIMEOUT\") throw error;\n        break;\n      }\n    }\n    return { bestMove, score: bestScore, depth: completedDepth, nodes: nodes.count };\n  }\n\n  // src/policy.js\n  var MODEL_URL = \"https://github.com/ArcyV5NeoMaybe/-/releases/download/witty-alien-r1/witty-alien-policy.onnx\";\n  var PIECES = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };\n  function encodeBoard(fen2) {\n    const parts = fen2.split(\" \");\n    const planes = new Float32Array(18 * 64);\n    const rows = parts[0].split(\"/\");\n    for (let row = 0; row < 8; row++) {\n      let col = 0;\n      for (const ch of rows[row]) {\n        if (/^[1-8]$/.test(ch)) col += Number(ch);\n        else {\n          const type = PIECES[ch.toLowerCase()];\n          const offset = ch === ch.toLowerCase() ? 6 : 0;\n          if (type !== void 0 && col < 8) planes[(offset + type) * 64 + row * 8 + col] = 1;\n          col++;\n        }\n      }\n    }\n    const rights = parts[2] || \"-\";\n    if (rights.includes(\"K\")) planes.fill(1, 12 * 64, 13 * 64);\n    if (rights.includes(\"Q\")) planes.fill(1, 13 * 64, 14 * 64);\n    if (rights.includes(\"k\")) planes.fill(1, 14 * 64, 15 * 64);\n    if (rights.includes(\"q\")) planes.fill(1, 15 * 64, 16 * 64);\n    if ((parts[1] || \"w\") === \"w\") planes.fill(1, 16 * 64, 17 * 64);\n    const ep = parts[3] || \"-\";\n    if (ep !== \"-\") {\n      const file2 = ep.charCodeAt(0) - 97;\n      const rank2 = Number(ep[1]) - 1;\n      if (file2 >= 0 && file2 < 8 && rank2 >= 0 && rank2 < 8) planes[17 * 64 + (7 - rank2) * 8 + file2] = 1;\n    }\n    return planes;\n  }\n  function moveIndex(uci) {\n    const from = (Number(uci[1]) - 1) * 8 + uci.charCodeAt(0) - 97;\n    const to = (Number(uci[3]) - 1) * 8 + uci.charCodeAt(2) - 97;\n    const promo = { \"\": 0, q: 1, r: 2, b: 3, n: 4 }[uci[4] || \"\"];\n    return promo * 4096 + from * 64 + to;\n  }\n  async function loadPolicy() {\n    const ort = await import(\"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.mjs\");\n    ort.env.wasm.wasmPaths = \"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/\";\n    const response = await fetch(MODEL_URL);\n    if (!response.ok) throw new Error(`Witty Alien R1 download failed: ${response.status}`);\n    const model = await response.arrayBuffer();\n    return ort.InferenceSession.create(model, { executionProviders: [\"wasm\"], graphOptimizationLevel: \"all\" });\n  }\n  async function scorePolicy(session, fen2, legalMoves) {\n    const ort = await import(\"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.mjs\");\n    const tensor = new ort.Tensor(\"float32\", encodeBoard(fen2), [1, 18, 8, 8]);\n    const result = await session.run({ board: tensor });\n    const logits = result.move_logits.data;\n    const scores = /* @__PURE__ */ new Map();\n    for (const move of legalMoves) scores.set(move, logits[moveIndex(move)]);\n    return scores;\n  }\n\n  // src/uci-worker.js\n  var fen = new Chess().fen();\n  var usePolicy = false;\n  var policySession = null;\n  var policyStatus = \"not-loaded\";\n  var maxDepth = 6;\n  var skillLevel = 20;\n  async function initPolicy() {\n    if (!usePolicy || policySession || policyStatus === \"failed\") return;\n    try {\n      policyStatus = \"loading\";\n      policySession = await loadPolicy();\n      policyStatus = \"ready\";\n    } catch (error) {\n      policyStatus = \"failed\";\n      postMessage(`info string Vortex: Witty Alien R1 policy unavailable: ${error.message}`);\n    }\n  }\n  function send(line) {\n    postMessage(line);\n  }\n  async function handle(command) {\n    const parts = command.trim().split(/\\s+/);\n    if (parts[0] === \"uci\") {\n      send(\"id name Vortex Chess Engine 1.0\");\n      send(\"id author Vortex Engine Project\");\n      send(\"option name UsePolicy type check default false\");\n      send(\"option name Depth type spin default 6 min 1 max 12\");\n      send(\"option name Skill Level type spin default 20 min 0 max 20\");\n      send(\"uciok\");\n    } else if (parts[0] === \"isready\") {\n      await initPolicy();\n      send(\"readyok\");\n    } else if (parts[0] === \"setoption\") {\n      const nameAt = parts.indexOf(\"name\");\n      const valueAt = parts.indexOf(\"value\");\n      const name = parts.slice(nameAt + 1, valueAt > -1 ? valueAt : void 0).join(\" \");\n      const value = valueAt > -1 ? parts.slice(valueAt + 1).join(\" \") : \"\";\n      if (name === \"UsePolicy\") usePolicy = value === \"true\";\n      if (name === \"Depth\") maxDepth = Math.max(1, Math.min(12, Number(value) || 6));\n      if (name === \"Skill Level\") skillLevel = Math.max(0, Math.min(20, Number(value) || 0));\n    } else if (parts[0] === \"ucinewgame\") {\n      fen = new Chess().fen();\n    } else if (parts[0] === \"position\") {\n      const start = parts.indexOf(\"startpos\");\n      const fenAt = parts.indexOf(\"fen\");\n      const movesAt = parts.indexOf(\"moves\");\n      if (start > -1) fen = new Chess().fen();\n      else if (fenAt > -1) fen = parts.slice(fenAt + 1, movesAt > -1 ? movesAt : void 0).join(\" \");\n      if (movesAt > -1) {\n        const game = new Chess(fen);\n        for (const uci of parts.slice(movesAt + 1)) {\n          game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || \"q\" });\n        }\n        fen = game.fen();\n      }\n    } else if (parts[0] === \"go\") {\n      await initPolicy();\n      const depthAt = parts.indexOf(\"depth\");\n      const requestedDepth = depthAt > -1 ? Number(parts[depthAt + 1]) : maxDepth;\n      const game = new Chess(fen);\n      const legalMoves = game.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion || \"\"));\n      let policyScores = null;\n      if (usePolicy && policySession && legalMoves.length) {\n        try {\n          policyScores = await scorePolicy(policySession, fen, legalMoves);\n        } catch (error) {\n          send(`info string policy inference failed: ${error.message}`);\n        }\n      }\n      const result = searchPosition(fen, { depth: requestedDepth || maxDepth, skillLevel, timeMs: 4e3, policyScores });\n      send(`info depth ${result.depth} nodes ${result.nodes} score cp ${Math.round(result.score)} string policy ${policyStatus}`);\n      send(`bestmove ${result.bestMove || \"0000\"}`);\n    } else if (parts[0] === \"quit\") {\n      close();\n    }\n  }\n  self.onmessage = (event) => {\n    const command = typeof event.data === \"string\" ? event.data : event.data?.command;\n    if (command) handle(command).catch((error) => send(`info string engine error: ${error.message}`));\n  };\n})();\n/*! Bundled license information:\n\nchess.js/dist/esm/chess.js:\n  (**\n   * @license\n   * Copyright (c) 2025, Jeff Hlywa (jhlywa@gmail.com)\n   * All rights reserved.\n   *\n   * Redistribution and use in source and binary forms, with or without\n   * modification, are permitted provided that the following conditions are met:\n   *\n   * 1. Redistributions of source code must retain the above copyright notice,\n   *    this list of conditions and the following disclaimer.\n   * 2. Redistributions in binary form must reproduce the above copyright notice,\n   *    this list of conditions and the following disclaimer in the documentation\n   *    and/or other materials provided with the distribution.\n   *\n   * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS \"AS IS\"\n   * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE\n   * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE\n   * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE\n   * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR\n   * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF\n   * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS\n   * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN\n   * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)\n   * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE\n   * POSSIBILITY OF SUCH DAMAGE.\n   *)\n*/\n";

    // ─── Local Engine Registry ────────────────────────────────────────────────
    // Each entry describes one loadable local engine variant.
    //
    // format:
    //   "wasm-patched"  → SF 18/17/16/15/14/12 style: fetch JS via GM_getResourceText
    //                     (or fall back to XHR if jsUrl is provided), fetch WASM via
    //                     GM_xmlhttpRequest, patch self.fetch, build Worker from Blob.
    //   "asmjs"         → SF 9/10 style: pure asm.js, load JS via XHR,
    //                     create Worker directly — no WASM involved at all.
    //
    // caps:
    //   maxDepth        → UI depth cap for this model
    //   hasNNUE         → whether UCI_LimitStrength/Elo is supported
    //   hasSkillLevel   → whether Skill Level UCI option exists
    //   hasSlowMover    → whether Slow Mover UCI option exists (removed in SF 16+)
    //   hasWDL          → whether UCI_ShowWDL is supported (SF 12+)
    //   hasHash         → Hash table option (all versions)
    //   hasMoveOverhead → Move Overhead option (SF 14+, replaces Slow Mover in SF16)
    //
    // ── Local Engine Registry ────────────────────────────────────────────────
    // Only 5 confirmed-working models. Each has a complete caps map so every
    // UCI option, UI row, and per-model saved setting is driven from here.
    //
    // format: "wasm"  → JS + WASM fetched via XHR, self.fetch patched, Worker Blob
    //         "asmjs" → single stockfish.js from cdnjs, Worker from JS text only
    //
    // Per-model settings are persisted under keys like "m_sf18_05_hashMB" so
    // each model remembers its own last-used values independently.
    const LOCAL_ENGINES = [
        {
            id:      "sf18_05",
            label:   "Stockfish 18.0.5",
            cdn:     "unpkg",
            format:  "wasm",
            jsUrl:   "https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.js",
            wasmUrl: "https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.wasm",
            // Capabilities
            maxDepth:        25,
            hasHash:         true,
            hasMoveOverhead: true,   // SF 14+
            hasSlowMover:    false,  // removed in SF 16+
            hasSkillLevel:   true,
            hasNNUE:         true,   // UCI_LimitStrength + UCI_Elo
            hasWDL:          true,   // UCI_ShowWDL
            hasContempt:     false,  // removed in SF 12+
            hasMinThink:     true,
            // Per-model defaults
            defaults: { hashMB: 64, moveOverhead: 100, skillLevel: 20,
                        limitStrength: false, elo: 3190, showWDL: false, minThinkTime: 20 },
        },
        {
            id:      "sf16_00",
            label:   "Stockfish 16.0",
            cdn:     "unpkg",
            format:  "wasm",
            jsUrl:   "https://unpkg.com/stockfish@16.0.0/src/stockfish-nnue-16-single.js",
            wasmUrl: "https://unpkg.com/stockfish@16.0.0/src/stockfish-nnue-16-single.wasm",
            maxDepth:        25,
            hasHash:         true,
            hasMoveOverhead: true,
            hasSlowMover:    false,
            hasSkillLevel:   true,
            hasNNUE:         true,
            hasWDL:          true,
            hasContempt:     false,
            hasMinThink:     true,
            defaults: { hashMB: 64, moveOverhead: 100, skillLevel: 20,
                        limitStrength: false, elo: 3190, showWDL: false, minThinkTime: 20 },
        },
        {
            id:      "sf11_00",
            label:   "Stockfish 11.0",
            cdn:     "unpkg",
            format:  "wasm",
            jsUrl:   "https://unpkg.com/stockfish@11.0.0/src/stockfish.js",
            wasmUrl: "https://unpkg.com/stockfish@11.0.0/src/stockfish.wasm",
            maxDepth:        20,
            hasHash:         true,
            hasMoveOverhead: false,  // added in SF 14
            hasSlowMover:    true,
            hasSkillLevel:   true,
            hasNNUE:         false,  // classical HCE eval
            hasWDL:          false,
            hasContempt:     true,   // present up to SF 11
            hasMinThink:     true,
            defaults: { hashMB: 32, slowMover: 100, skillLevel: 20,
                        contempt: 24, minThinkTime: 20 },
        },
        {
            id:      "sf10_02",
            label:   "Stockfish 10.0.2 — asm.js",
            cdn:     "cdnjs",
            format:  "asmjs",
            jsUrl:   "https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js",
            wasmUrl: null,
            maxDepth:        20,
            hasHash:         true,
            hasMoveOverhead: false,
            hasSlowMover:    true,
            hasSkillLevel:   true,
            hasNNUE:         false,
            hasWDL:          false,
            hasContempt:     true,
            hasMinThink:     true,
            defaults: { hashMB: 32, slowMover: 100, skillLevel: 20,
                        contempt: 24, minThinkTime: 20 },
        },
        {
            id:      "sf9_00",
            label:   "Stockfish 9.0.0 — asm.js",
            cdn:     "cdnjs",
            format:  "asmjs",
            jsUrl:   "https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/9.0.0/stockfish.js",
            wasmUrl: null,
            maxDepth:        18,
            hasHash:         true,
            hasMoveOverhead: false,
            hasSlowMover:    true,
            hasSkillLevel:   true,
            hasNNUE:         false,
            hasWDL:          false,
            hasContempt:     true,
            hasMinThink:     true,
            defaults: { hashMB: 16, slowMover: 100, skillLevel: 20,
                        contempt: 24, minThinkTime: 20 },
        },
        {
            id: "drawfish",
            label: "DrawFish (Draw-Seeking)",
            format: "wasm",
            cdn: "unpkg",
            jsUrl: "https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.js",
            wasmUrl: "https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.wasm",
            cacheKey: "drawfish_ranker_sf18",
            drawFishStrategy: true,
            maxDepth: 25,
            hasHash: true, hasMoveOverhead: true,
            hasSlowMover: false, hasSkillLevel: true, skillMin: 0, skillMax: 20,
            hasNNUE: true, hasWDL: true, hasContempt: false, hasMinThink: true,
            defaults: { hashMB: 64, moveOverhead: 100, skillLevel: 20, limitStrength: false, elo: 3190, showWDL: false, minThinkTime: 20 },
        },
        {
            id: "drawfish_stalemate",
            label: "Drawfish (Stalemate Wins)",
            format: "emscripten",
            factoryName: "createDrawfish",
            jsUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/drawfish.js",
            wasmUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/drawfish.wasm",
            cacheKey: "drawfish_worker_1",
            maxDepth: 30,
            hasHash: true, hasMoveOverhead: true, moveOverheadOptionName: "Move Overhead",
            hasSlowMover: true, hasSkillLevel: true, skillOptionName: "Skill Level", skillMin: 0, skillMax: 20,
            hasNNUE: false, hasWDL: false, hasContempt: true, hasMinThink: true,
            defaults: { hashMB: 32, moveOverhead: 30, slowMover: 89, skillLevel: 20, contempt: 0, minThinkTime: 20 },
        },
        {
            id: "patricia",
            label: "Patricia 5.1 (WASM)",
            format: "emscripten",
            factoryName: "createPatricia",
            jsUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia.js",
            wasmUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia.wasm",
            cacheKey: "patricia_51_worker_1",
            maxDepth: 40,
            hasHash: true, hasMoveOverhead: true, moveOverheadOptionName: "Move_Overhead",
            hasSlowMover: false, hasSkillLevel: true, skillOptionName: "Skill_Level", skillMin: 1, skillMax: 21,
            hasNNUE: false, hasWDL: false, hasContempt: false, hasMinThink: false,
            defaults: { hashMB: 32, moveOverhead: 50, skillLevel: 21 },
        },
        {
            id: "patricia_5",
            label: "Patricia 5 (WASM)",
            format: "emscripten",
            factoryName: "createPatricia",
            jsUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia-5.js",
            wasmUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia-5.wasm",
            cacheKey: "patricia_5_worker_1",
            maxDepth: 35,
            hasHash: true, hasMoveOverhead: false,
            hasSlowMover: false, hasSkillLevel: true, skillOptionName: "Skill_Level", skillMin: 1, skillMax: 21,
            hasNNUE: false, hasWDL: false, hasContempt: false, hasMinThink: false,
            defaults: { hashMB: 32, skillLevel: 20 },
        },
        {
            id: "patricia_4",
            label: "Patricia 4 (WASM)",
            format: "emscripten",
            factoryName: "createPatricia",
            jsUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia-4.js",
            wasmUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia-4.wasm",
            cacheKey: "patricia_4_worker_1",
            maxDepth: 30,
            hasHash: true, hasMoveOverhead: false,
            hasSlowMover: false, hasSkillLevel: true, skillOptionName: "Skill_Level", skillMin: 1, skillMax: 20,
            hasNNUE: false, hasWDL: false, hasContempt: false, hasMinThink: false,
            defaults: { hashMB: 32, skillLevel: 20 },
        },
        {
            id: "patricia_31",
            label: "Patricia 3.1 (WASM)",
            format: "emscripten",
            factoryName: "createPatricia",
            jsUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia-3.1.js",
            wasmUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/dist/patricia-3.1.wasm",
            cacheKey: "patricia_31_worker_1",
            maxDepth: 25,
            hasHash: true, hasMoveOverhead: false,
            hasSlowMover: false, hasSkillLevel: true, skillOptionName: "Skill_Level", skillMin: 1, skillMax: 20,
            hasNNUE: false, hasWDL: false, hasContempt: false, hasMinThink: false,
            defaults: { hashMB: 16, skillLevel: 20 },
        },
        {
            id: "carlsen_r4",
            label: "Human Magnus Carlsen — R4 (Carlsen-style)",
            format: "wasm",
            cdn: "unpkg",
            jsUrl: "https://unpkg.com/stockfish@16.0.0/src/stockfish-nnue-16-single.js",
            wasmUrl: "https://unpkg.com/stockfish@16.0.0/src/stockfish-nnue-16-single.wasm",
            cacheKey: "carlsen_r4",
            carlsenStrategy: true,
            maxDepth: 10,
            hasHash: false, hasMoveOverhead: false, hasSlowMover: false,
            hasSkillLevel: false, hasNNUE: false, hasWDL: false,
            hasContempt: false, hasMinThink: false,
            defaults: { hashMB: 16 },
        },
        {
            id: "witty_alien",
            label: "Witty Alien — Alien Gambit Style",
            cdn: "unpkg",
            format: "wasm",
            jsUrl: "https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.js",
            wasmUrl: "https://unpkg.com/stockfish@18.0.5/bin/stockfish-18-single.wasm",
            cacheKey: "witty_alien_sf18",
            wittyAlienStrategy: true,
            maxDepth: 25,
            hasHash: true, hasMoveOverhead: true,
            hasSlowMover: false, hasSkillLevel: true,
            hasNNUE: true, hasWDL: true, hasContempt: false, hasMinThink: true,
            defaults: { hashMB: 64, moveOverhead: 100, skillLevel: 20, limitStrength: false, elo: 3190, showWDL: false, minThinkTime: 20 },
        },
        {
            id: "vortex_1_0",
            label: "Vortex 1.0 — Alien Gambit / General Search",
            format: "inline",
            cacheKey: "vortex_1_0",
            maxDepth: 6,
            hasHash: false,
            hasMoveOverhead: false,
            hasSlowMover: false,
            hasSkillLevel: true,
            hasNNUE: false,
            hasWDL: false,
            hasContempt: false,
            hasMinThink: false,
            defaults: { skillLevel: 20 },
        },
        {
            id: "addicted_caro_kann",
            label: "Addicted Caro Kann — Caro-Kann Specialist (max target 2200)",
            format: "emscripten",
            factoryName: "createAddictedCaroKann",
            jsUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/FF-8F-C3-41-11-73-74-61/main/dist/addicted-caro-kann.js",
            wasmUrl: "https://raw.githubusercontent.com/ArcyV5NeoMaybe/FF-8F-C3-41-11-73-74-61/main/dist/addicted-caro-kann.wasm",
            cacheKey: "addicted_caro_kann_1",
            maxDepth: 64,
            hasHash: true,
            hasMoveOverhead: false,
            hasSlowMover: false,
            hasSkillLevel: true,
            skillOptionName: "Skill Level",
            skillMin: 1,
            skillMax: 9,
            hasNNUE: false,
            hasWDL: false,
            hasContempt: false,
            hasMinThink: false,
            defaults: { hashMB: 64, skillLevel: 9 },
        },
    ];

    const getEngineById = (id) => LOCAL_ENGINES.find(e => e.id === id) || LOCAL_ENGINES[0];
    const WASM_PRESETS = [{ label: "Custom URL...", url: "custom" }]; // legacy compat

    // --- STATE MANAGEMENT ---
    const state = {
        board: null,
        isThinking: !1,
        ui: {},
        lastRawFEN: "N/A",
        lastSentFEN: "",
        lastSanitizedBoardFEN: "",
        lastMoveResult: "Waiting for analysis...",
        lastLiveResult: "Depth | Evaluation: Best move will appear here.",
        lastPayload: "N/A",
        lastResponse: "N/A",
        moveTargetTime: 0,
        calculatedDelay: 0,
        localEngine: null,
        carlsenWorker: null,
        carlsenWorkerUrl: null,
        carlsenLoading: false,
        carlsenModelReady: false,
        carlsenStockfishReady: false,
        carlsenPendingFen: null,
        carlsenFen: "",
        carlsenPositionHistory: [],
        carlsenLastPly: -1,
        carlsenRequestId: 0,
        carlsenStage: null,
        carlsenCandidates: [],
        carlsenSfLines: new Map(),
        wittyWorker: null,
        wittyWorkerUrl: null,
        wittyLoading: false,
        wittyReady: false,
        wittyRequestId: 0,
        wittyActiveFen: "",
        engineLoadingInProgress: !1,
        engineStatus: "not_installed",
        engineStatusMsg: "",
        currentCloudRequest: null,
        currentBestMove: null,
        currentPV: [],
        analysisStartTime: 0,
        h: 180, s: 100, l: 50,
        newGameObserver: null,
        queueTimeout: null,
        localEval: null,
        localMate: null,
        localPV: null,
        localDepth: null,
        drawFishActive: false,
        drawFishCandidates: new Map(),
        drawFishExpectedLines: 0,
        history: [],
        hasSavedCurrentGameResult: !1,
        lastSeenFEN: "",
        playingAs: null,
        visualTab: "move",
        visuals: [],
    };
    const DEFAULT_SETTINGS = {
        engineMode: "cloud",
        depth: 18,
        moveKeybind: "None",
        maxThinkingTime: 0,
        searchMoves: "",
        autoRun: !0,
        autoMove: !0,
        autoQueue: !1,
        hideAfterMove: false,
        showPVArrows: !1,
        pvDepth: 5,
        pvShowNumbers: !1,
        pvCustomGradient: !1,
        pvStartColor: "#FFFF00",
        pvEndColor: "#FF0000",
        minDelay: 0,
        maxDelay: 0,
        highlightColor: "#00eeff",
        visualType: "outline",
        innerOpacity: 0.6,
        outerOpacity: 0.2,
        gradientBias: 0,
        arrowOpacity: 0.8,
        arrowWidth: 15,
        visualOutlineWidth: 5,
        visualOutlineOpacity: 0.5,
        visualOutlineGlow: !0,
        visualOutlineGlowRadius: 50,
        visualDuration: 0.6,
        visualFadeOut: !0,
        themeBg: "#222222",
        themeText: "#eeeeee",
        themeBorder: "#444444",
        themePrimary: "#81b64c",
        menuOpacity: 0.9,
        debugLogs: !1,
        enableHistory: !0,
        menuPosition: "top-right",
        localModelId: "sf18_05",
        // Per-model settings are stored under "m_<modelId>_<key>" via GM_setValue.
        // These flat keys are only used as in-memory working copies (loaded on model select).
        localHashMB: 64,
        localMoveOverhead: 100,
        localSkillLevel: 20,
        localLimitStrength: false,
        localElo: 3190,
        localShowWDL: false,
        localMinThinkTime: 20,
        localSlowMover: 100,
        localContempt: 24,
    };
    const settings = { ...DEFAULT_SETTINGS };
    // --- COLOR HELPERS ---
    const hexToRgb = (hex) => {
        const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return r ? { r: parseInt(r[1], 16), g: parseInt(r[2], 16), b: parseInt(r[3], 16) } : { r: 0, g: 0, b: 0 };
    };
    const rgbToHex = (r, g, b) => "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    const rgbToHsl = (r, g, b) => {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;
        if (max === min) h = s = 0;
        else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
    };
    const hslToRgb = (h, s, l) => {
        let r, g, b;
        h /= 360; s /= 100; l /= 100;
        if (s === 0) r = g = b = l;
        else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1 / 6) return p + (q - p) * 6 * t;
                if (t < 1 / 2) return q;
                if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1 / 3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1 / 3);
        }
        return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    };
    // --- SAVE/LOAD HELPERS ---
    // ── Per-model setting helpers ────────────────────────────────────────────
    // Global settings use "bot_<key>". Per-model settings use "m_<modelId>_<key>".
    // The flat settings.localXxx keys are working copies loaded from the active model.

    function saveSetting(key, val) {
        settings[key] = val;
        GM_setValue(`bot_${key}`, val);
    }

    // Save a per-model setting for the given (or current) model
    function saveModelSetting(key, val, modelId) {
        const mid = modelId || settings.localModelId || "sf18_05";
        settings[key] = val;
        GM_setValue(`m_${mid}_${key}`, val);
    }

    // Load all per-model settings for a given model into settings.localXxx
    function loadModelSettings(modelId) {
        const m = getEngineById(modelId);
        const d = m.defaults;
        const g = (k, def) => { const v = GM_getValue(`m_${modelId}_${k}`); return v !== undefined ? v : def; };
        settings.localHashMB        = g("localHashMB",       d.hashMB       ?? 64);
        settings.localMoveOverhead  = g("localMoveOverhead", d.moveOverhead  ?? 100);
        settings.localSkillLevel    = g("localSkillLevel",   d.skillLevel    ?? 20);
        settings.localLimitStrength = g("localLimitStrength",d.limitStrength ?? false);
        settings.localElo           = g("localElo",          d.elo           ?? 3190);
        settings.localShowWDL       = g("localShowWDL",      d.showWDL       ?? false);
        settings.localMinThinkTime  = g("localMinThinkTime", d.minThinkTime  ?? 20);
        settings.localSlowMover     = g("localSlowMover",    d.slowMover     ?? 100);
        settings.localContempt      = g("localContempt",     d.contempt      ?? 24);
    }

    function loadSettings() {
        Object.keys(DEFAULT_SETTINGS).forEach((k) => {
            const saved = GM_getValue(`bot_${k}`);
            if (saved !== undefined) settings[k] = saved;
        });
        // Load per-model settings for the active model
        loadModelSettings(settings.localModelId || "sf18_05");
        state.history = GM_getValue("bot_history", []);
    }
    // --- BOARD FEN LOGIC ---
    function getRawBoardFEN() {
        if (!state.board?.game) return null;
        try {
            if (typeof state.board.game.getFEN === "function") return state.board.game.getFEN();
            if (typeof state.board.game.fen === "string") return state.board.game.fen;
            if (state.board.game.getPosition) return state.board.game.getPosition();
        } catch (e) {}
        return null;
    }
    function sanitizeFEN(rawFEN) {
        if (!rawFEN) return "";
        let parts = rawFEN.replace(/\s+/g, " ").trim().split(" ");
        if (parts.length < 6) {
            const def = ["w", "-", "-", "0", "1"];
            for (let i = parts.length; i < 6; i++) parts.push(def[i - 1]);
        }
        if (parts[3] && parts[3] !== "-") parts[3] = parts[3].toLowerCase();
        return parts.join(" ");
    }
    function recordCarlsenPosition(rawFEN) {
        const fen = sanitizeFEN(rawFEN);
        if (!fen) return;
        const parts = fen.split(" ");
        const fullmove = Math.max(1, Number(parts[5]) || 1);
        const ply = (fullmove - 1) * 2 + (parts[1] === "b" ? 1 : 0);
        const history = state.carlsenPositionHistory;
        const last = history[history.length - 1];
        if (ply < state.carlsenLastPly || (ply === state.carlsenLastPly && last && last !== fen)) history.length = 0;
        if (!history.length || history[history.length - 1] !== fen) history.push(fen);
        if (history.length > 8) history.splice(0, history.length - 8);
        state.carlsenLastPly = ply;
    }

    // --- VISUAL MANAGER ---
    const Visuals = {
        add: (move, type) => {
            if (!move) return;
            if (type === 'history') {
                Visuals.removeByType('history');
                Visuals.removeByType('analysis');
            } else if (type === 'analysis') {
                Visuals.removeByType('analysis');
            }
            const id = `vis-${type}-${move}`;
            const existingIdx = state.visuals.findIndex(v => v.id === id);
            if (existingIdx !== -1) Visuals.remove(id);

            // NATIVE ARROW HANDLING
            if (settings.visualType === "nativeArrow") {
                state.board = document.querySelector(CONFIG.BOARD_SEL);
                if (state.board?.game?.markings) {
                    state.board.game.markings.addOne({
                        type: "arrow",
                        tags: ["Arrows", id],
                        data: {
                            from: move.substring(0, 2),
                            to: move.substring(2, 4)
                        }
                    });
                }
                state.visuals.push({ id, move, type, interval: null, isFading: false });
                return; // Skips fading/DOM duration logic entirely
            }

            Visuals.draw(id, move);
            const interval = setInterval(() => {
                const vis = state.visuals.find(v => v.id === id);
                if (!vis || vis.isFading) { clearInterval(interval); return; }
                Visuals.draw(id, move);
            }, 50);
            state.visuals.push({ id, move, type, interval, isFading: false });
            if (type === 'history') {
                if (settings.visualDuration === -1) { Visuals.remove(id); return; }
                if (settings.visualDuration > 0) {
                    const ms = settings.visualDuration * 1000;
                    if (settings.visualFadeOut) setTimeout(() => Visuals.fadeOut(id), ms);
                    else setTimeout(() => Visuals.remove(id), ms);
                }
            }
        },
        draw: (id, move) => {
            state.board = document.querySelector(CONFIG.BOARD_SEL);
            if (!state.board) return;
            const existing = document.querySelector(`.${id}`);
            if (existing) {
                if (!state.board.contains(existing)) existing.remove();
                else return;
            }
            const { r, g, b } = hexToRgb(settings.highlightColor);
            const col = (a) => `rgba(${r}, ${g}, ${b}, ${a})`;
            const from = move.substring(0, 2);
            const to = move.substring(2, 4);
            const drawBox = () => {
                [from, to].forEach((alg) => {
                    const sqId = `${alg.charCodeAt(0) - 96}${alg.charAt(1)}`;
                    const div = document.createElement("div");
                    div.className = `square-${sqId} bot-highlight ${id}`;
                    let baseStyle = `position: absolute; pointer-events: none !important; z-index: 1000000 !important; width: 12.5%; height: 12.5%; box-sizing: border-box; transition: none !important; `;
                    if (settings.visualType === "outline") {
                        let glow = settings.visualOutlineGlow ? `box-shadow: 0 0 ${settings.visualOutlineGlowRadius}px ${col(1)}, inset 0 0 ${settings.visualOutlineGlowRadius/2}px ${col(0.5)} !important;` : "";
                        div.style.cssText = baseStyle + `border: ${settings.visualOutlineWidth}px solid ${col(settings.visualOutlineOpacity)} !important; ${glow}`;
                    } else {
                        const bias = settings.gradientBias + "%";
                        div.style.cssText = baseStyle + `background: radial-gradient(closest-side, ${col(settings.innerOpacity)} ${bias}, ${col(settings.outerOpacity)} 100%) !important;`;
                    }
                    state.board.appendChild(div);
                });
            };
            if (settings.visualType === "arrow") drawArrow(move, id);
            else drawBox();
        },
        fadeOut: (id) => {
            const vis = state.visuals.find(v => v.id === id);
            if (!vis) return;
            vis.isFading = true;
            clearInterval(vis.interval);
            const els = document.querySelectorAll(`.${id}`);
            els.forEach(el => {
                el.style.setProperty("transition", `opacity ${settings.visualDuration}s linear`, "important");
                el.style.setProperty("opacity", "0", "important");
            });
            setTimeout(() => Visuals.remove(id), settings.visualDuration * 1000);
        },
        remove: (id) => {
            const idx = state.visuals.findIndex(v => v.id === id);
            if (idx !== -1) { clearInterval(state.visuals[idx].interval); state.visuals.splice(idx, 1); }
            document.querySelectorAll(`.${id}`).forEach(el => el.remove());

            if (settings.visualType === "nativeArrow") {
                const board = document.querySelector(CONFIG.BOARD_SEL);
                if (board?.game?.markings) {
                    board.game.markings.removeAll();
                }
            }
        },
        removeByType: (type) => {
            const toRemove = state.visuals.filter(v => v.type === type);
            toRemove.forEach(v => Visuals.remove(v.id));
        }
    };
    // --- PV MANAGER ---
    const PV = {
        interval: null,
        lastMoves: [],
        update: (pvMoves) => {
            PV.lastMoves = pvMoves || [];
            if (!settings.showPVArrows) { PV.clear(); return; }
            PV.draw();
            if (!PV.interval) PV.interval = setInterval(PV.draw, 100);
        },
        clear: () => { document.querySelectorAll('.pv-arrow').forEach(el => el.remove()); },
        draw: () => {
            state.board = document.querySelector(CONFIG.BOARD_SEL);
            if (!state.board) return;
            if (!settings.showPVArrows || !PV.lastMoves.length) { PV.clear(); return; }
            const existing = document.querySelector('.pv-arrow');
            if (existing && !state.board.contains(existing)) PV.clear();
            const limit = Math.min(PV.lastMoves.length, settings.pvDepth);
            for (let i = 0; i < limit; i++) {
                const move = PV.lastMoves[i];
                const id = `pv-arrow-${i}`;
                const el = document.querySelector(`.${id}`);
                if (el && state.board.contains(el)) {
                    if (el.dataset.move === move) continue;
                    el.remove();
                } else if (el) el.remove();
                let color = settings.highlightColor;
                if (settings.pvCustomGradient) {
                    const start = hexToRgb(settings.pvStartColor);
                    const end = hexToRgb(settings.pvEndColor);
                    const factor = limit === 1 ? 0 : i / (limit - 1);
                    const r = Math.round(start.r + factor * (end.r - start.r));
                    const g = Math.round(start.g + factor * (end.g - start.g));
                    const b = Math.round(start.b + factor * (end.b - start.b));
                    color = `rgb(${r},${g},${b})`;
                }
                drawPVArrow(move, id, color, i + 1);
            }
            let i = limit;
            while (document.querySelector(`.pv-arrow-${i}`)) {
                document.querySelectorAll(`.pv-arrow-${i}`).forEach(e => e.remove());
                i++;
            }
        }
    };
    // --- EVALUATION BAR ---
    // Inject a slight override to force the CSS grid to open up the eval column
    const injectEvalStyles = () => {
        if (document.getElementById('real-eval-styles')) return;
        const style = document.createElement('style');
        style.id = 'real-eval-styles';
        style.innerHTML = `
            .board-layout-chessboard {
                grid-template-columns: [evaluation] 3rem [pieces] 0 [board] 1fr[board-controls] var(--boardControlsWidth) !important;
                column-gap: 1rem;
            }
            .evaluation-bar-color {
                transition: transform 1s ease-in !important;
            }
            /* Hide the old floating bar if it exists from previous script runs */
            #bot-eval-bar { display: none !important; }
        `;
        document.head.appendChild(style);
    };

    const EvalBar = {
        el: null, whiteFill: null, scoreAbbr: null, barInner: null,

        create: () => {
            injectEvalStyles();

            // Force native classes on the body so Chess.com renders the grid properly
            if (!document.body.classList.contains('with-evaluation')) {
                document.body.classList.add('with-evaluation', 'with-visible-evaluation');
            }

            // Find the native grid container
            const boardLayout = document.querySelector('.board-layout-chessboard');
            if (!boardLayout) return;

            if (document.getElementById("custom-eval-wrapper")) {
                EvalBar.el = document.getElementById("custom-eval-wrapper");
                EvalBar.barInner = document.querySelector(".evaluation-bar-bar");
                EvalBar.whiteFill = document.getElementById("custom-eval-fill");
                EvalBar.scoreAbbr = document.getElementById("custom-eval-abbr");
                return;
            }

            // Create the wrapper using Chess.com's grid area class
            const wrapper = document.createElement('div');
            wrapper.id = 'custom-eval-wrapper';
            wrapper.className = 'board-layout-evaluation';
            wrapper.style.cssText = 'display: flex; height: 100%; z-index: 10;';

            // Exact DOM structure from Chess.com's React chunk
            wrapper.innerHTML = `
                <div class="evaluation-bar-bar">
                    <span id="custom-eval-abbr" class="evaluation-bar-scoreAbbreviated evaluation-bar-dark">0.0</span>
                    <div class="evaluation-bar-fill">
                        <div class="evaluation-bar-color evaluation-bar-black"></div>
                        <div id="custom-eval-fill" class="evaluation-bar-color evaluation-bar-white" style="transform: translate3d(0px, 50%, 0px);"></div>
                    </div>
                </div>
            `;

            boardLayout.prepend(wrapper);
            EvalBar.el = wrapper;
            EvalBar.barInner = wrapper.querySelector(".evaluation-bar-bar");
            EvalBar.whiteFill = document.getElementById("custom-eval-fill");
            EvalBar.scoreAbbr = document.getElementById("custom-eval-abbr");
        },

        updatePosition: () => {
            // We no longer need to calculate bounding boxes!
            // Chess.com's native CSS grid handles the positioning and resizing automatically.
        },

        update: (evalScore, mate) => {
            if (!EvalBar.el) EvalBar.create();
            if (!EvalBar.whiteFill || !EvalBar.scoreAbbr) return;

            // Flip the bar if playing as black using Chess.com's native flip class
            const playingAsBlack = (state.playingAs === 2);
            if (playingAsBlack) {
                EvalBar.barInner.classList.add('evaluation-bar-flipped');
            } else {
                EvalBar.barInner.classList.remove('evaluation-bar-flipped');
            }

            let percentage = 50;
            let displayScore = "0.0";

            if (mate !== null && mate !== undefined && mate !== 0) {
                const m = parseInt(mate);
                displayScore = "M" + Math.abs(m);
                // 0% translation = 100% white fill, 100% translation = 0% white fill
                percentage = m > 0 ? 0 : 100;
            } else if (evalScore !== null && evalScore !== undefined) {
                const ev = parseFloat(evalScore);
                displayScore = Math.abs(ev) >= 10 ? Math.round(ev).toString() : ev.toFixed(1);

                if (ev > 0 && displayScore !== "0.0") displayScore = "+" + displayScore;

                // Real Engine Sigmoid math to calculate visual percentage
                percentage = 50 - (Math.atan(ev / 2.5) / (Math.PI / 2) * 50);
                percentage = Math.max(5, Math.min(95, percentage)); // Cap it so it never fully vanishes
            }

            // Apply sliding transformation
            EvalBar.whiteFill.style.transform = `translate3d(0px, ${percentage.toFixed(2)}%, 0px)`;
            EvalBar.scoreAbbr.innerText = displayScore;

            // Adjust text color based on the bar's height overlaying the text
            if (percentage < 50) {
                EvalBar.scoreAbbr.className = 'evaluation-bar-scoreAbbreviated evaluation-bar-dark';
            } else {
                EvalBar.scoreAbbr.className = 'evaluation-bar-scoreAbbreviated evaluation-bar-light';
            }
        },

        reset: () => {
            if (!EvalBar.el) return;
            if (EvalBar.whiteFill) EvalBar.whiteFill.style.transform = "translate3d(0px, 50%, 0px)";
            if (EvalBar.scoreAbbr) {
                EvalBar.scoreAbbr.innerText = "0.0";
                EvalBar.scoreAbbr.className = 'evaluation-bar-scoreAbbreviated evaluation-bar-dark';
            }
        }
    };
    function drawPVArrow(move, id, color, index) {
        if (!state.board) return;
        let isFlipped = state.board.classList.contains("flipped");
        if (!isFlipped && state.board.game && state.board.game.getPlayingAs && state.board.game.getPlayingAs() === "b") isFlipped = true;
        const from = move.substring(0, 2), to = move.substring(2, 4);
        const getCoords = (sq) => {
            const file = sq.charCodeAt(0) - 97, rank = parseInt(sq[1]) - 1;
            return isFlipped ? { x: (7-file)*12.5+6.25, y: rank*12.5+6.25 } : { x: file*12.5+6.25, y: (7-rank)*12.5+6.25 };
        };
        const start = getCoords(from), end = getCoords(to);
        const dx = end.x - start.x, dy = end.y - start.y;
        const len = Math.sqrt(dx*dx + dy*dy);
        if (len === 0) return;
        const scale = (settings.arrowWidth || 15) / 15;
        const headLen = 4*scale, headWidth = 3*scale, lineWidth = 1.0*scale;
        const ux = dx/len, uy = dy/len;
        const endLineX = end.x - ux*headLen, endLineY = end.y - uy*headLen;
        const px = -uy, py = ux;
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("class", `pv-arrow ${id}`);
        svg.dataset.move = move;
        svg.style.cssText = "position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:900;";
        svg.setAttribute("viewBox", "0 0 100 100");
        const line = document.createElementNS(ns, "line");
        line.setAttribute("x1", start.x); line.setAttribute("y1", start.y);
        line.setAttribute("x2", endLineX); line.setAttribute("y2", endLineY);
        line.setAttribute("stroke", color); line.setAttribute("stroke-width", lineWidth);
        line.setAttribute("stroke-opacity", settings.arrowOpacity || 0.8);
        line.setAttribute("stroke-linecap", "round");
        const poly = document.createElementNS(ns, "polygon");
        poly.setAttribute("points", `${end.x},${end.y} ${endLineX+px*(headWidth/2)},${endLineY+py*(headWidth/2)} ${endLineX-px*(headWidth/2)},${endLineY-py*(headWidth/2)}`);
        poly.setAttribute("fill", color); poly.setAttribute("fill-opacity", settings.arrowOpacity || 0.8);
        svg.appendChild(line); svg.appendChild(poly);
        if (settings.pvShowNumbers) {
            const text = document.createElementNS(ns, "text");
            text.setAttribute("x", (start.x+end.x)/2); text.setAttribute("y", (start.y+end.y)/2);
            text.setAttribute("dy", "0.3em"); text.setAttribute("text-anchor", "middle");
            text.setAttribute("fill", "#fff"); text.setAttribute("font-size", "2.5");
            text.setAttribute("font-weight", "bold"); text.setAttribute("stroke", "#000");
            text.setAttribute("stroke-width", "0.1"); text.textContent = index;
            svg.appendChild(text);
        }
        state.board.appendChild(svg);
    }
    function drawArrow(move, id) {
        const color = settings.highlightColor, opacity = settings.arrowOpacity, width = settings.arrowWidth;
        let isFlipped = !1;
        if (state.board.classList.contains("flipped")) isFlipped = !0;
        else if (state.board.game && state.board.game.getPlayingAs && state.board.game.getPlayingAs() === "b") isFlipped = !0;
        const from = move.substring(0, 2), to = move.substring(2, 4);
        const getCoords = (sq) => {
            const file = sq.charCodeAt(0) - 97, rank = parseInt(sq[1]) - 1;
            return isFlipped ? { x: (7-file)*12.5+6.25, y: rank*12.5+6.25 } : { x: file*12.5+6.25, y: (7-rank)*12.5+6.25 };
        };
        const start = getCoords(from), end = getCoords(to);
        const dx = end.x - start.x, dy = end.y - start.y;
        const len = Math.sqrt(dx*dx + dy*dy);
        if (len === 0) return;
        const scale = width/15, headLen = 4*scale, headWidth = 3*scale, lineWidth = 1.2*scale;
        const ux = dx/len, uy = dy/len;
        const endLineX = end.x - ux*headLen, endLineY = end.y - uy*headLen;
        const px = -uy, py = ux;
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("class", `bot-highlight ${id}`);
        svg.style.cssText = "position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:200;";
        svg.setAttribute("viewBox", "0 0 100 100");
        const line = document.createElementNS(ns, "line");
        line.setAttribute("x1", start.x); line.setAttribute("y1", start.y);
        line.setAttribute("x2", endLineX); line.setAttribute("y2", endLineY);
        line.setAttribute("stroke", color); line.setAttribute("stroke-width", lineWidth);
        line.setAttribute("stroke-opacity", opacity);
        const polygon = document.createElementNS(ns, "polygon");
        polygon.setAttribute("points", `${end.x},${end.y} ${endLineX+px*(headWidth/2)},${endLineY+py*(headWidth/2)} ${endLineX-px*(headWidth/2)},${endLineY-py*(headWidth/2)}`);
        polygon.setAttribute("fill", color); polygon.setAttribute("fill-opacity", opacity);
        svg.appendChild(line); svg.appendChild(polygon);
        state.board.appendChild(svg);
    }
    // --- EVAL STATUS LOGIC ---
    function getEvalStatusData(val, isMate) {
        const pa = state.playingAs || 1;
        let relativeScore = (pa === 2) ? -val : val;
        if (isMate) {
            if (relativeScore > 0) return { text: "Significant Advantage (Mate)", color: "#00ff00" };
            return { text: "Significant Disadvantage (Mate)", color: "#ff0000" };
        }
        if (relativeScore > 3) return { text: "Significant Advantage", color: "#00ff00" };
        if (relativeScore > 1.5) return { text: "Clear Advantage", color: "#55ff55" };
        if (relativeScore > 0.5) return { text: "Decisive Advantage", color: "#81b64c" };
        if (relativeScore > 0.25) return { text: "Slight Advantage", color: "#aaffaa" };
        if (relativeScore >= -0.25) return { text: "Equal", color: "#aaaaaa" };
        if (relativeScore >= -0.5) return { text: "Slight Disadvantage", color: "#ffaaaa" };
        if (relativeScore >= -1.5) return { text: "Decisive Disadvantage", color: "#ff7777" };
        if (relativeScore >= -3) return { text: "Clear Disadvantage", color: "#ff4444" };
        return { text: "Significant Disadvantage", color: "#ff0000" };
    }

    // --- SF18 ENGINE CORE ---
    function setEngineStatus(status, msg) {
        state.engineStatus = status;
        state.engineStatusMsg = msg || "";
        updateLocalSettingsUI();
    }

    // ─── MULTI-MODEL ENGINE CORE ──────────────────────────────────────────────

    // Send UCI init commands appropriate for the selected engine model
    function sendEngineInitCommands(eng) {
        const m = getEngineById(eng || settings.localModelId);
        const cmds = ["ucinewgame"];
        if (m.carlsenStrategy) {
            cmds.push("setoption name Threads value 1");
            cmds.push("setoption name Hash value 16");
            cmds.push("setoption name MultiPV value 1");
            cmds.forEach(c => state.localEngine.postMessage(c));
            return;
        }
        if (m.hasHash)         cmds.push(`setoption name Hash value ${settings.localHashMB}`);
        if (m.hasMoveOverhead) cmds.push(`setoption name ${m.moveOverheadOptionName || "Move Overhead"} value ${settings.localMoveOverhead}`);
        if (m.hasSlowMover)    cmds.push(`setoption name Slow Mover value ${settings.localSlowMover}`);
        if (m.hasMinThink)     cmds.push(`setoption name Minimum Thinking Time value ${settings.localMinThinkTime}`);
        if (m.hasWDL)          cmds.push(`setoption name UCI_ShowWDL value ${settings.localShowWDL}`);
        if (m.hasSkillLevel)   cmds.push(`setoption name ${m.skillOptionName || "Skill Level"} value ${settings.localSkillLevel}`);
        if (m.hasNNUE) {
            cmds.push(`setoption name UCI_LimitStrength value ${settings.localLimitStrength}`);
            cmds.push(`setoption name UCI_Elo value ${settings.localElo}`);
        }
        if (m.hasContempt) cmds.push(`setoption name Contempt value ${settings.localContempt}`);
        cmds.push("setoption name MultiPV value 1");
        cmds.forEach(c => state.localEngine.postMessage(c));
    }

    // Build a Worker from a patched JS blob (for WASM-based engines)
    function buildWasmPatchedEngine(jsCode, wasmBytes) {
        let bin = "";
        const chunk = 8192;
        for (let i = 0; i < wasmBytes.length; i += chunk)
            bin += String.fromCharCode.apply(null, wasmBytes.subarray(i, i + chunk));
        const wasmB64 = btoa(bin);
        const patchCode = `
var _wasmB64 = "${wasmB64}";
var _wasmBytes = (function(){
    var b = atob(_wasmB64), a = new Uint8Array(b.length);
    for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i);
    return a;
})();
self.fetch = function(url, opts) {
    return Promise.resolve({ ok:true, arrayBuffer:function(){ return Promise.resolve(_wasmBytes.buffer); } });
};
`;
        const blob = new Blob([patchCode + jsCode], { type: "application/javascript" });
        return new Worker(URL.createObjectURL(blob));
    }

    function buildEmscriptenWorker(jsCode, wasmBytes, factoryName) {
        let bin = "";
        for (let i = 0; i < wasmBytes.length; i += 8192)
            bin += String.fromCharCode.apply(null, wasmBytes.subarray(i, i + 8192));
        const wasmB64 = btoa(bin);
        const prefix = `
var __options = [];
var __position = "position startpos";
var __newGame = true;
var __busy = false;
var __pending = [];
function __runEngine(lines) {
    if (typeof __factory !== "function") {
        postMessage("error: Emscripten factory is unavailable");
        return;
    }
    var input = lines.join("\\n") + "\\n";
    var offset = 0;
    __busy = true;
    __factory({
        wasmBinary: __wasmBytes,
        noInitialRun: true,
        stdin: function() {
            return offset < input.length ? input.charCodeAt(offset++) : null;
        },
        print: function(line) { postMessage(String(line)); },
        printErr: function(line) { postMessage("info string stderr: " + String(line)); }
    }).then(function(module) {
        try {
            module.callMain([]);
        } catch (error) {
            if (!(error && error.name === "ExitStatus" && error.status === 0))
                postMessage("error: " + (error && error.message ? error.message : String(error)));
        }
        __busy = false;
        __drainCommands();
    }).catch(function(error) {
        postMessage("error: " + (error && error.message ? error.message : String(error)));
        __busy = false;
        __drainCommands();
    });
}
function __handleCommand(command) {
    if (command === "uci") {
        __runEngine(["uci"]);
        return;
    }
    if (command.indexOf("setoption ") === 0) {
        __options.push(command);
        return;
    }
    if (command === "ucinewgame") {
        __newGame = true;
        return;
    }
    if (command === "isready") {
        __runEngine(["uci"].concat(__options, ["isready"]));
        return;
    }
    if (command.indexOf("position ") === 0) {
        __position = command;
        return;
    }
    if (command.indexOf("go") === 0) {
        var commands = ["uci"].concat(__options);
        if (__newGame) commands.push("ucinewgame");
        commands.push(__position, command);
        __newGame = false;
        __runEngine(commands);
        return;
    }
    if (command === "stop" || command === "ponderhit") return;
    if (command === "quit") close();
}
function __drainCommands() {
    while (!__busy && __pending.length)
        __handleCommand(__pending.shift());
}
self.addEventListener("message", function(event) {
    var command = typeof event.data === "string" ? event.data : String(event.data);
    if (__busy) __pending.push(command);
    else __handleCommand(command);
});
`;
        const suffix = `
var __rawWasm = atob("${wasmB64}");
var __wasmBytes = new Uint8Array(__rawWasm.length);
for (var __i = 0; __i < __rawWasm.length; __i++)
    __wasmBytes[__i] = __rawWasm.charCodeAt(__i);
var __factory = self["${factoryName}"];
if (typeof __factory !== "function")
    postMessage("error: Emscripten factory ${factoryName} not found");
`;
        const blob = new Blob([prefix, jsCode, suffix], { type: "application/javascript" });
        return new Worker(URL.createObjectURL(blob));
    }

    // Build a Worker from a pure asm.js JS string (for old SF 6/8/10/11)
    function buildAsmJsEngine(jsCode) {
        const blob = new Blob([jsCode], { type: "application/javascript" });
        return new Worker(URL.createObjectURL(blob));
    }

    function buildInlineEngine() {
        const blob = new Blob([VORTEX_WORKER_SOURCE], { type: "application/javascript" });
        return new Worker(URL.createObjectURL(blob));
    }

    function finalizeEngine(modelId) {
        state.engineLoadingInProgress = false;
        setEngineStatus("loading", "Initializing...");
        const m = getEngineById(modelId);
        console.log(`[SF Engine] ${m.label} worker built, sending uci...`);
        state.localEngine.postMessage("uci");
        sendEngineInitCommands(modelId);
        state.localEngine.postMessage("isready");
        if (m.carlsenStrategy) loadCarlsenR4Model();
        updateUI();
        updateLocalSettingsUI();
    }

    function onEngineWorkerError(e) {
        handleError("Engine Worker Error", e);
        setEngineStatus("error", e.message || "Worker error");
        state.localEngine = null;
        state.engineLoadingInProgress = false;
    }

    // ─── Cache helpers ────────────────────────────────────────────────────────
    function openCache(cb) {
        const dbReq = indexedDB.open("sfEngineCache", 2);
        dbReq.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains("engines")) db.createObjectStore("engines");
        };
        dbReq.onsuccess = (e) => cb(null, e.target.result);
        dbReq.onerror = () => cb(new Error("IndexedDB open failed"), null);
    }

    function readCache(db, key, cb) {
        try {
            const req = db.transaction("engines", "readonly").objectStore("engines").get(key);
            req.onsuccess = (e) => cb(null, e.target.result || null);
            req.onerror = () => cb(null, null);
        } catch (e) { cb(null, null); }
    }

    function writeCache(db, key, data) {
        try {
            const tx = db.transaction("engines", "readwrite");
            tx.objectStore("engines").put(data, key);
        } catch (e) {}
    }

    function deleteCache(db, key, cb) {
        try {
            const tx = db.transaction("engines", "readwrite");
            const req = tx.objectStore("engines").delete(key);
            tx.oncomplete = () => cb && cb();
            req.onerror = () => cb && cb();
        } catch (e) { cb && cb(); }
    }

    // ─── Download helpers ─────────────────────────────────────────────────────
    function xhrText(url, cb, errCb) {
        GM_xmlhttpRequest({
            method: "GET", url, timeout: 30000,
            onload: (r) => {
                if (r.status >= 400) { errCb(new Error(`HTTP ${r.status}`)); return; }
                cb(r.responseText);
            },
            onerror: (e) => errCb(new Error("Network error: " + url)),
            ontimeout: () => errCb(new Error("Timeout: " + url)),
        });
    }

    function xhrBinary(url, cb, errCb, timeout = 60000) {
        GM_xmlhttpRequest({
            method: "GET", url, responseType: "arraybuffer", timeout,
            onload: (r) => {
                if (r.status >= 400) { errCb(new Error(`HTTP ${r.status}`)); return; }
                cb(new Uint8Array(r.response));
            },
            onerror: () => errCb(new Error("Binary download failed: " + url)),
            ontimeout: () => errCb(new Error("Binary timeout: " + url)),
        });
    }

    function stopCarlsenWorker() {
        if (state.carlsenWorker) {
            try { state.carlsenWorker.terminate(); } catch (e) {}
        }
        if (state.carlsenWorkerUrl) {
            try { URL.revokeObjectURL(state.carlsenWorkerUrl); } catch (e) {}
        }
        state.carlsenWorker = null;
        state.carlsenWorkerUrl = null;
        state.carlsenLoading = false;
        state.carlsenModelReady = false;
        state.carlsenStockfishReady = false;
        state.carlsenPendingFen = null;
        state.carlsenStage = null;
        state.carlsenCandidates = [];
        state.carlsenSfLines = new Map();
    }

    function loadCarlsenR4Model() {
        const m = getEngineById(settings.localModelId);
        if (!m.carlsenStrategy || state.carlsenWorker || state.carlsenLoading) return;
        state.carlsenLoading = true;
        setEngineStatus("loading", "Downloading Human Magnus R4 models...");
        const priorUrl = "https://raw.githubusercontent.com/eugenecustodio/carlsen-style-maia/main/engine/r4-prior.onnx";
        const rerankerUrl = "https://raw.githubusercontent.com/eugenecustodio/carlsen-style-maia/main/engine/r4-reranker.onnx";
        const workerUrl = "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/userscript/engines/carlsen-r4-worker.js";
        const fail = error => {
            state.carlsenLoading = false;
            setEngineStatus("error", error.message || "Human Magnus download failed");
            state.lastMoveResult = "Human Magnus download failed: " + (error.message || "Unknown error");
            updateUI();
        };
        const loadAsset = (db, key, url, done) => {
            const download = () => xhrBinary(url, bytes => {
                if (db) writeCache(db, key, bytes);
                done(bytes);
            }, fail, 240000);
            if (!db) { download(); return; }
            readCache(db, key, (_, cached) => {
                if (cached && (cached.byteLength || cached.length || 0) > 1024) done(cached);
                else download();
            });
        };
        openCache((_, db) => {
            loadAsset(db, "carlsen_r4_prior", priorUrl, priorBytes => {
                loadAsset(db, "carlsen_r4_reranker", rerankerUrl, rerankerBytes => {
                    xhrText(workerUrl, workerCode => {
                        try {
                            const blob = new Blob([workerCode], { type: "application/javascript" });
                            state.carlsenWorkerUrl = URL.createObjectURL(blob);
                            state.carlsenWorker = new Worker(state.carlsenWorkerUrl);
                            state.carlsenWorker.onmessage = handleCarlsenWorkerMessage;
                            state.carlsenWorker.onerror = error => {
                                state.carlsenLoading = false;
                                state.isThinking = false;
                                setEngineStatus("error", error.message || "Human Magnus worker failed");
                                state.lastMoveResult = "Human Magnus worker failed to start.";
                                updateUI();
                            };
                            const toBuffer = value => value instanceof ArrayBuffer
                                ? value.slice(0)
                                : value.buffer.slice(value.byteOffset || 0, (value.byteOffset || 0) + value.byteLength);
                            const priorBuffer = toBuffer(priorBytes);
                            const rerankerBuffer = toBuffer(rerankerBytes);
                            state.carlsenWorker.postMessage(
                                { type: "init", prior: priorBuffer, reranker: rerankerBuffer },
                                [priorBuffer, rerankerBuffer]
                            );
                        } catch (error) { fail(error); }
                    }, fail);
                });
            });
        });
    }

    function carlsenLichessExpectation(cp) {
        const bounded = Math.max(-1000, Math.min(1000, cp));
        return 1 / (1 + Math.exp(-0.00368208 * bounded));
    }

    function runCarlsenR4(fen) {
        if (!state.carlsenWorker || !state.carlsenModelReady || !state.localEngine) {
            state.carlsenPendingFen = fen;
            return;
        }
        const game = state.board?.game;
        if (!game || typeof game.getLegalMoves !== "function") {
            state.isThinking = false;
            state.lastMoveResult = "Human Magnus needs Chess.com's legal-move list.";
            updateUI();
            return;
        }
        const legalMoves = game.getLegalMoves().map(move => {
            const promotion = move.promotion ? String(move.promotion).toLowerCase().charAt(0) : "";
            return String(move.from) + String(move.to) + promotion;
        }).filter(move => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move));
        if (!legalMoves.length) {
            state.isThinking = false;
            state.lastMoveResult = "Human Magnus: no legal moves.";
            updateUI();
            return;
        }
        state.carlsenPendingFen = null;
        state.carlsenFen = fen;
        state.carlsenRequestId += 1;
        state.carlsenStage = "prior";
        state.carlsenCandidates = [];
        state.carlsenSfLines = new Map();
        state.isThinking = true;
        state.lastLiveResult = "Human Magnus R4: evaluating Carlsen's move policy...";
        state.lastPayload = "R4 prior -> Stockfish 16 depth 10 / MultiPV 12 -> R4 reranker";
        updateUI();
        state.carlsenWorker.postMessage({
            type: "prior",
            id: state.carlsenRequestId,
            fen,
            historyFens: state.carlsenPositionHistory.slice(-8).reverse(),
            legalMoves,
            oppoElo: 2700
        });
    }

    function handleCarlsenWorkerMessage(event) {
        const data = event.data || {};
        if (data.type === "ready") {
            state.carlsenLoading = false;
            state.carlsenModelReady = true;
            if (state.carlsenStockfishReady) setEngineStatus("ready", "");
            state.lastMoveResult = "Human Magnus R4 models ready.";
            updateUI();
            if (state.carlsenPendingFen && state.localEngine && state.carlsenStockfishReady) {
                const fen = state.carlsenPendingFen;
                runCarlsenR4(fen);
            }
            return;
        }
        if (data.type === "candidates") {
            if (data.id !== state.carlsenRequestId || !state.localEngine) return;
            state.carlsenCandidates = data.candidates || [];
            state.carlsenStage = "stockfish";
            state.carlsenSfLines = new Map();
            const commands = [
                "ucinewgame",
                "setoption name Threads value 1",
                "setoption name Hash value 16",
                "setoption name MultiPV value " + Math.max(1, state.carlsenCandidates.length),
                "position fen " + state.carlsenFen,
                "go depth 10 searchmoves " + state.carlsenCandidates.join(" ")
            ];
            state.lastPayload = commands.join("\n");
            state.lastLiveResult = "Human Magnus R4: Stockfish 16 scoring " + state.carlsenCandidates.length + " candidate moves at depth 10...";
            updateUI();
            commands.forEach(command => state.localEngine.postMessage(command));
            return;
        }
        if (data.type === "bestmove") {
            if (data.id !== state.carlsenRequestId) return;
            state.carlsenStage = null;
            state.isThinking = false;
            const duration = ((performance.now() - state.analysisStartTime) / 1000).toFixed(2);
            processBestMove(data.move, data.cp / 100, null, [data.move], null, duration, 10, true);
            state.lastMoveResult = "Human Magnus: " + data.move;
            state.lastLiveResult = "Human Magnus R4 — Carlsen-style move selected (Temperature 1.15, Top-P 0.85).";
            updateUI();
            return;
        }
        if (data.type === "error") {
            if (data.id !== undefined && data.id !== state.carlsenRequestId) return;
            state.carlsenLoading = false;
            state.carlsenStage = null;
            state.isThinking = false;
            setEngineStatus("error", data.message || "Human Magnus inference failed");
            state.lastMoveResult = "Human Magnus error: " + (data.message || "Unknown inference error");
            updateUI();
        }
    }

    // ─── Main load entry point ────────────────────────────────────────────────
    function loadLocalEngine() {
        if (state.localEngine || state.engineLoadingInProgress) return;
        state.engineLoadingInProgress = true;
        state.isThinking = false;
        const modelId = settings.localModelId || "sf18_05";
        const m = getEngineById(modelId);
        const label = m.format === "asmjs" ? `${m.label} (asm.js)` : m.label;
        setEngineStatus("loading", "Checking cache...");
        state.lastMoveResult = `⏳ Loading ${label}...`;
        updateUI();

        openCache((dbErr, db) => {

            if (m.format === "inline") {
                try {
                    state.localEngine = buildInlineEngine();
                    state.localEngine.onerror = onEngineWorkerError;
                    state.localEngine.onmessage = handleLocalMessage;
                    finalizeEngine(modelId);
                } catch (e) {
                    state.engineLoadingInProgress = false;
                    setEngineStatus("error", e.message || "Build failed");
                }
                return;
            }

            if (m.format === "asmjs") {
                // ── asm.js path: XHR the JS text, build Worker directly ──────
                const launch = (jsCode) => {
                    try {
                        state.localEngine = buildAsmJsEngine(jsCode);
                        state.localEngine.onerror = onEngineWorkerError;
                        state.localEngine.onmessage = handleLocalMessage;
                        finalizeEngine(modelId);
                    } catch (e) {
                        state.engineLoadingInProgress = false;
                        setEngineStatus("error", e.message || "Build failed");
                    }
                };
                if (db) {
                    readCache(db, m.cacheKey, (_, cached) => {
                        if (cached) {
                            setEngineStatus("loading", "Loading from cache...");
                            launch(cached);
                        } else {
                            setEngineStatus("loading", "Downloading JS...");
                            xhrText(m.jsUrl,
                                (js) => { if (db) writeCache(db, m.cacheKey, js); launch(js); },
                                (e)  => { state.engineLoadingInProgress = false; setEngineStatus("error", "Download failed: " + e.message); }
                            );
                        }
                    });
                } else {
                    xhrText(m.jsUrl, launch, (e) => { state.engineLoadingInProgress = false; setEngineStatus("error", e.message); });
                }

            } else {
                // ── wasm format: cache BOTH js text and wasm bytes in IndexedDB ──
                // Keys: m.cacheKey + "_js" for the JS text, m.cacheKey + "_wasm" for bytes.
                // SF18.0.5: try @resource first for JS (already bundled), avoids any XHR.

                const jsKey   = m.cacheKey + "_js";
                const wasmKey = m.cacheKey + "_wasm";

                const launch = (jsCode, wasmBytes) => {
                    try {
                        state.localEngine = m.format === "emscripten" ? buildEmscriptenWorker(jsCode, wasmBytes, m.factoryName) : buildWasmPatchedEngine(jsCode, wasmBytes);
                        state.localEngine.onerror = onEngineWorkerError;
                        state.localEngine.onmessage = handleLocalMessage;
                        finalizeEngine(modelId);
                    } catch (e) {
                        state.engineLoadingInProgress = false;
                        setEngineStatus("error", e.message || "Build failed");
                    }
                };

                // Step 1: get JS (from @resource, IndexedDB cache, or XHR)
                const getJs = (cb) => {
                    // SF18.0.5: @resource is bundled — fastest, no network hit
                    const bundled = m.id === "sf18_05" ? GM_getResourceText("stockfish.js") : null;
                    if (bundled) { cb(bundled); return; }

                    // Try IndexedDB cache
                    if (db) {
                        readCache(db, jsKey, (_, cachedJs) => {
                            if (cachedJs) {
                                cb(cachedJs);
                            } else {
                                setEngineStatus("loading", "Downloading JS...");
                                xhrText(m.jsUrl,
                                    (js) => { writeCache(db, jsKey, js); cb(js); },
                                    (e)  => { state.engineLoadingInProgress = false; setEngineStatus("error", "JS download failed: " + e.message); }
                                );
                            }
                        });
                    } else {
                        setEngineStatus("loading", "Downloading JS...");
                        xhrText(m.jsUrl, cb,
                            (e) => { state.engineLoadingInProgress = false; setEngineStatus("error", "JS download failed: " + e.message); }
                        );
                    }
                };

                // Step 2: get WASM (from IndexedDB cache or XHR)
                const getWasm = (jsCode, cb) => {
                    if (db) {
                        readCache(db, wasmKey, (_, cachedWasm) => {
                            if (cachedWasm) {
                                setEngineStatus("loading", "Loading from cache...");
                                cb(jsCode, cachedWasm);
                            } else {
                                setEngineStatus("loading", "Downloading WASM...");
                                xhrBinary(m.wasmUrl,
                                    (bytes) => { writeCache(db, wasmKey, bytes); cb(jsCode, bytes); },
                                    (e)     => { state.engineLoadingInProgress = false; setEngineStatus("error", "WASM download failed: " + e.message); }
                                );
                            }
                        });
                    } else {
                        setEngineStatus("loading", "Downloading WASM...");
                        xhrBinary(m.wasmUrl,
                            (bytes) => cb(jsCode, bytes),
                            (e)     => { state.engineLoadingInProgress = false; setEngineStatus("error", e.message); }
                        );
                    }
                };

                getJs((jsCode) => {
                    if (!jsCode) return;
                    getWasm(jsCode, launch);
                });
            }
        });
    }
    function reinstallEngine() {
        stopCarlsenWorker();
        if (state.localEngine) {
            try { state.localEngine.terminate(); } catch (e) {}
            state.localEngine = null;
        }
        state.engineLoadingInProgress = false;
        const m = getEngineById(settings.localModelId);
        setEngineStatus("loading", "Clearing cache...");
        openCache((dbErr, db) => {
            if (!db) { loadLocalEngine(); return; }
            // Delete both JS and WASM cache entries, then reload
            if (m.carlsenStrategy) {
                deleteCache(db, "carlsen_r4_prior", () =>
                    deleteCache(db, "carlsen_r4_reranker", () =>
                        deleteCache(db, m.cacheKey + "_js", () =>
                            deleteCache(db, m.cacheKey + "_wasm", () => loadLocalEngine())
                        )
                    )
                );
            } else {
                deleteCache(db, m.cacheKey + "_js", () =>
                    deleteCache(db, m.cacheKey + "_wasm", () =>
                        deleteCache(db, m.cacheKey, () => loadLocalEngine())
                    )
                );
            }
        });
    }

    function uninstallEngine() {
        stopCarlsenWorker();
        if (state.localEngine) {
            try { state.localEngine.terminate(); } catch (e) {}
            state.localEngine = null;
        }
        state.engineLoadingInProgress = false;
        const m = getEngineById(settings.localModelId);
        openCache((dbErr, db) => {
            if (!db) { setEngineStatus("not_installed", ""); return; }
            if (m.carlsenStrategy) {
                deleteCache(db, "carlsen_r4_prior", () =>
                    deleteCache(db, "carlsen_r4_reranker", () =>
                        deleteCache(db, m.cacheKey + "_js", () =>
                            deleteCache(db, m.cacheKey + "_wasm", () => setEngineStatus("not_installed", ""))
                        )
                    )
                );
            } else {
                deleteCache(db, m.cacheKey + "_js", () =>
                    deleteCache(db, m.cacheKey + "_wasm", () =>
                        deleteCache(db, m.cacheKey, () => setEngineStatus("not_installed", ""))
                    )
                );
            }
        });
        state.lastMoveResult = "Local engine uninstalled.";
        updateUI();
    }

    function triggerFallback() {
        if (settings.engineMode === 'local') return;
        console.warn(`API Error. Switching to Local SF18 at Depth ${settings.depth}.`);
        settings.engineMode = 'local';
        saveSetting('engineMode', 'local');
        if (state.ui.selMode) state.ui.selMode.value = 'local';
        state.lastMoveResult = `⚠️ API Error. Switched to Local SF18.`;
        loadLocalEngine();
        if (state.lastSanitizedBoardFEN) analyzeLocal(state.lastSanitizedBoardFEN, settings.depth);
        updateUI();
    }
    function analyze(depth = settings.depth, fenOverride = null, isRetry = !1) {
        if (state.isThinking && !fenOverride && !isRetry) return;
        let finalFEN = fenOverride || sanitizeFEN(getRawBoardFEN());
        if (!finalFEN) return;
        state.lastRawFEN = finalFEN;
        state.lastSentFEN = finalFEN;
        if (!fenOverride) state.lastSanitizedBoardFEN = finalFEN;
        state.isThinking = !0;
        state.analysisStartTime = performance.now();
        const minMs = settings.minDelay * 1000, maxMs = settings.maxDelay * 1000;
        const delay = Math.random() * (maxMs - minMs) + minMs;
        state.moveTargetTime = performance.now() + delay;
        state.calculatedDelay = (delay / 1000).toFixed(2);
        updateUI();
        if (settings.engineMode === "cloud") analyzeCloud(finalFEN, depth, isRetry);
        else if (settings.engineMode === "sfonline") analyzeSF16(finalFEN, depth);
        else analyzeLocal(finalFEN, depth);
    }
    function analyzeCloud(finalFEN, depth, isRetry) {
        const actualDepth = Math.min(depth, 18);
        const payload = {
            fen: finalFEN,
            depth: actualDepth,
            maxThinkingTime: Math.min(settings.maxThinkingTime, CONFIG.API.MAX_TIME),
            taskId: Math.random().toString(36).substring(7),
        };
        if (settings.searchMoves.trim()) payload.searchmoves = settings.searchMoves.trim();
        state.lastPayload = `POST https://chess-api.com/v1\n${JSON.stringify(payload, null, 2)}`;
        if (state.ui.liveOutput) state.ui.liveOutput.innerHTML = isRetry ? "♻️ Retrying Safe FEN..." : "☁️ SF18 Cloud Analysis...";
        updateUI();
        state.currentCloudRequest = GM_xmlhttpRequest({
            method: "POST", url: "https://chess-api.com/v1",
            headers: { "Content-Type": "application/json" },
            data: JSON.stringify(payload), timeout: 15000,
            onload: (res) => handleCloudResponse(res, finalFEN, actualDepth, isRetry),
            onerror: (err) => { handleError("Network Error", err); triggerFallback(); },
            ontimeout: () => { handleError("Timeout (15s)"); triggerFallback(); },
        });
    }
    function analyzeSF16(finalFEN, depth) {
        const actualDepth = Math.min(depth, 15);
        const url = `https://stockfish.online/api/s/v2.php?fen=${encodeURIComponent(finalFEN)}&depth=${actualDepth}&mode=bestmove`;
        state.lastPayload = `GET ${url}`;
        if (state.ui.liveOutput) state.ui.liveOutput.innerHTML = "☁️ SF17.1.0 Analysis...";
        updateUI();
        state.currentCloudRequest = GM_xmlhttpRequest({
            method: "GET", url, timeout: 20000,
            onload: (res) => handleSF16Response(res),
            onerror: (err) => { handleError("Network Error (SF16)", err); triggerFallback(); },
            ontimeout: () => { handleError("Timeout (SF16 20s)"); triggerFallback(); },
        });
    }
    function handleSF16Response(response) {
        state.isThinking = !1;
        state.lastResponse = response.responseText;
        try {
            if (response.status !== 200) throw new Error(`HTTP ${response.status}`);
            const data = JSON.parse(response.responseText);
            if (!data.success || !data.bestmove) { triggerFallback(); return; }
            const bestMove = data.bestmove.split(" ")[1] || data.bestmove;
            const duration = ((performance.now() - state.analysisStartTime) / 1000).toFixed(2);
            processBestMove(bestMove, data.evaluation, data.mate, data.continuation ? data.continuation.split(" ") : null, null, duration, true);
        } catch (e) { triggerFallback(); }
        updateUI();
    }
    function handleCloudResponse(response, sentFEN, depth, isRetry) {
        state.isThinking = !1;
        state.lastResponse = response.responseText;
        if (response.responseText.includes("HIGH_USAGE") || response.status === 429) { triggerFallback(); return; }
        try {
            if (response.status !== 200) throw new Error(`HTTP ${response.status}`);
            const rawData = JSON.parse(response.responseText);
            const result = Array.isArray(rawData) ? rawData[0] : rawData;
            if (!result || result.error || result.status === "error") {
                const errText = result?.error || result?.message || "Unknown Error";
                if (errText.includes("HIGH_USAGE")) { triggerFallback(); return; }
                if ((errText.includes("FEN") || errText.includes("VALIDATION")) && !isRetry) {
                    const parts = sentFEN.split(" ");
                    if (parts.length >= 4 && parts[3] !== "-") { parts[3] = "-"; analyze(depth, parts.join(" "), !0); return; }
                }
                triggerFallback(); return;
            }
            if (result.move || result.bestmove) {
                const duration = ((performance.now() - state.analysisStartTime) / 1000).toFixed(2);
                processBestMove(result.move || result.bestmove, result.eval, result.mate, result.continuationArr, result.winChance, duration, true);
            } else { triggerFallback(); }
        } catch (e) { triggerFallback(); }
        updateUI();
    }
    const WITTY_ALIEN_BOOK = new Map([
        ["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -", "e2e4"],
        ["rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -", "d2d4"],
        ["rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq d6", "b1d2"],
        ["rnbqkbnr/pp2pppp/2p5/8/3Pp3/8/PPPN1PPP/R1BQKBNR w KQkq -", "d2e4"],
        ["rnbqkb1r/pp2pppp/2p2n2/8/3PN3/8/PPP2PPP/R1BQKBNR w KQkq -", "e4g5"],
        ["rnbqkb1r/pp2ppp1/2p2n1p/6N1/3P4/8/PPP2PPP/R1BQKBNR w KQkq -", "g5f7"],
    ]);

    function getWittyAlienBookMove(fen) {
        const key = String(fen || "").split(" ").slice(0, 4).join(" ");
        return WITTY_ALIEN_BOOK.get(key) || null;
    }

    function tryWittyAlienBookMove(fen) {
        const move = getWittyAlienBookMove(fen);
        if (!move || !state.board?.game || state.board.game.getTurn() !== state.board.game.getPlayingAs()) return false;
        const legal = state.board.game.getLegalMoves().some(m => m.from === move.slice(0, 2) && m.to === move.slice(2, 4));
        if (!legal) return false;
        state.isThinking = false;
        state.lastPayload = "Witty Alien opening book\n" + move + "\nFallback: Stockfish 18 when the opponent deviates.";
        processBestMove(move, null, null, [move], null, 0, null, true);
        state.lastMoveResult = "👽 Witty Alien book: " + move;
        updateUI();
        return true;
    }

    function handleWittyWorkerMessage(event) {
        const data = event.data || {};
        if (data.type === "ready") {
            state.wittyLoading = false;
            state.wittyReady = true;
            setEngineStatus("ready", "Witty Alien policy loaded.");
            state.lastMoveResult = "Witty Alien trained policy ready.";
            updateUI();
            return;
        }
        if (data.type === "error") {
            state.wittyLoading = false;
            state.wittyReady = false;
            if (state.wittyWorker) {
                try { state.wittyWorker.terminate(); } catch (e) {}
            }
            if (state.wittyWorkerUrl) {
                try { URL.revokeObjectURL(state.wittyWorkerUrl); } catch (e) {}
            }
            state.wittyWorker = null;
            state.wittyWorkerUrl = null;
            setEngineStatus("error", data.message || "Witty Alien policy failed; Stockfish fallback is active.");
            updateUI();
            return;
        }
        if (data.type === "move") {
            if (data.id !== state.wittyRequestId || data.fen !== state.wittyActiveFen) return;
            const game = state.board?.game;
            const legal = game?.getLegalMoves?.() || [];
            const move = String(data.move || "");
            const match = legal.find(m => {
                const promotion = m.promotion ? String(m.promotion).toLowerCase().charAt(0) : "";
                return String(m.from) + String(m.to) + promotion === move;
            });
            if (!match) {
                state.isThinking = false;
                state.wittyReady = false;
                try { state.wittyWorker.terminate(); } catch (e) {}
                if (state.wittyWorkerUrl) {
                    try { URL.revokeObjectURL(state.wittyWorkerUrl); } catch (e) {}
                }
                state.wittyWorker = null;
                state.wittyWorkerUrl = null;
                state.lastMoveResult = "Witty Alien policy move was stale; using Stockfish fallback.";
                updateUI();
                analyzeLocal(data.fen, settings.depth);
                return;
            }
            state.isThinking = false;
            state.lastPayload = "Witty Alien trained policy R1\n" + move + "\nLegal-move mask: applied";
            processBestMove(move, null, null, [move], null, 0, null, true);
            state.lastMoveResult = "👽 Witty Alien R1: " + move;
            updateUI();
        }
    }

    function loadWittyAlienPolicy() {
        if (state.wittyWorker || state.wittyLoading) return;
        state.wittyLoading = true;
        setEngineStatus("loading", "Loading Witty Alien trained policy (first download is about 164 MiB)...");
        const modelUrl = "https://github.com/ArcyV5NeoMaybe/-/releases/download/witty-alien-r1/witty-alien-policy.onnx";
        const workerUrl = "https://raw.githubusercontent.com/ArcyV5NeoMaybe/-/feature/drawfish-patricia-wasm/userscript/engines/witty-alien-worker.js";
        const fail = error => {
            state.wittyLoading = false;
            state.wittyReady = false;
            if (state.wittyWorker) {
                try { state.wittyWorker.terminate(); } catch (e) {}
            }
            if (state.wittyWorkerUrl) {
                try { URL.revokeObjectURL(state.wittyWorkerUrl); } catch (e) {}
            }
            state.wittyWorker = null;
            state.wittyWorkerUrl = null;
            setEngineStatus("error", error.message || "Witty Alien model download failed.");
            state.lastMoveResult = "Witty Alien policy unavailable; Stockfish 18 remains active.";
            updateUI();
        };
        openCache((dbError, db) => {
            const startWorker = bytes => {
                xhrText(workerUrl, workerCode => {
                    try {
                        const blob = new Blob([workerCode], { type: "application/javascript" });
                        state.wittyWorkerUrl = URL.createObjectURL(blob);
                        state.wittyWorker = new Worker(state.wittyWorkerUrl);
                        state.wittyWorker.onmessage = handleWittyWorkerMessage;
                        state.wittyWorker.onerror = () => fail(new Error("Witty Alien inference worker failed."));
                        const buffer = bytes instanceof ArrayBuffer
                            ? bytes.slice(0)
                            : bytes.buffer.slice(bytes.byteOffset || 0, (bytes.byteOffset || 0) + bytes.byteLength);
                        state.wittyWorker.postMessage({ type: "init", model: buffer }, [buffer]);
                    } catch (error) { fail(error); }
                }, fail);
            };
            const cached = dbError || !db ? null : db;
            if (!cached) {
                xhrBinary(modelUrl, bytes => {
                    if (db) writeCache(db, "witty_alien_policy_r1", bytes);
                    startWorker(bytes);
                }, fail, 900000);
                return;
            }
            readCache(db, "witty_alien_policy_r1", (_, bytes) => {
                if (bytes && (bytes.byteLength || bytes.length || 0) > 1024 * 1024) {
                    startWorker(bytes);
                } else {
                    xhrBinary(modelUrl, downloaded => {
                        writeCache(db, "witty_alien_policy_r1", downloaded);
                        startWorker(downloaded);
                    }, fail, 900000);
                }
            });
        });
    }

    function runWittyAlienPolicy(fen) {
        if (!state.wittyWorker || !state.wittyReady) return false;
        const game = state.board?.game;
        if (!game || typeof game.getLegalMoves !== "function") return false;
        const legalMoves = game.getLegalMoves().map(move => {
            const promotion = move.promotion ? String(move.promotion).toLowerCase().charAt(0) : "";
            return String(move.from) + String(move.to) + promotion;
        }).filter(move => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move));
        if (!legalMoves.length) return false;
        state.wittyRequestId += 1;
        state.wittyActiveFen = fen;
        state.isThinking = true;
        state.lastLiveResult = "Witty Alien R1: selecting a move from its trained policy...";
        state.lastPayload = "Witty Alien Policy R1 -> legal-move mask";
        updateUI();
        state.wittyWorker.postMessage({
            type: "predict",
            id: state.wittyRequestId,
            fen,
            legalMoves
        });
        return true;
    }

    function analyzeLocal(fen, depth) {
        const m = getEngineById(settings.localModelId);
        if (m.carlsenStrategy) {
            state.carlsenPendingFen = fen;
            if (!state.localEngine) {
                loadLocalEngine();
                return;
            }
            if (!state.carlsenModelReady || !state.carlsenStockfishReady) {
                if (!state.carlsenWorker && !state.carlsenLoading) loadCarlsenR4Model();
                state.isThinking = false;
                state.lastMoveResult = "Loading Human Magnus R4 models and Stockfish 16...";
                updateUI();
                return;
            }
            runCarlsenR4(fen);
            return;
        }
        if (!state.localEngine) {
            loadLocalEngine();
            return;
        }
        if (m.wittyAlienStrategy && tryWittyAlienBookMove(fen)) return;
        if (m.wittyAlienStrategy) {
            if (runWittyAlienPolicy(fen)) return;
            if (!state.wittyWorker && !state.wittyLoading) loadWittyAlienPolicy();
        }
        state.localEval = null; state.localMate = null; state.localPV = null; state.localDepth = null;
        state.drawFishActive = false;
        state.drawFishCandidates = new Map();
        state.drawFishExpectedLines = 0;
        const actualDepth = Math.min(depth, m.maxDepth);
        if (m.drawFishStrategy && typeof state.board?.game?.getLegalMoves !== "function") {
            state.isThinking = false;
            state.lastMoveResult = "⚠️ DrawFish cannot read the legal moves from this Chess.com board.";
            updateUI();
            return;
        }
        const legalMoves = m.drawFishStrategy ? state.board.game.getLegalMoves() : [];
        if (m.drawFishStrategy && legalMoves.length === 0) {
            state.isThinking = false;
            state.lastMoveResult = "⚠️ DrawFish found no legal moves.";
            updateUI();
            return;
        }
        const useDrawFish = !!(m.drawFishStrategy && legalMoves.length > 1);
        const cmds = [];
        if (useDrawFish) {
            const multiPV = Math.min(250, legalMoves.length);
            state.drawFishActive = true;
            state.drawFishExpectedLines = multiPV;
            cmds.push("setoption name UCI_LimitStrength value false");
            cmds.push("setoption name Skill Level value 20");
            cmds.push("setoption name UCI_ShowWDL value true");
            cmds.push(`setoption name MultiPV value ${multiPV}`);
            cmds.push(`position fen ${fen}`);
            cmds.push(`go movetime ${DRAWFISH_RANK_MOVETIME_MS}`);
            state.lastPayload = `DrawFish: rank ${multiPV} legal moves by draw probability; winning is not the objective\n${cmds.join("\n")}`;
            state.ui.liveOutput.innerHTML = `🤝 DrawFish is comparing ${multiPV} legal moves: maximize draw chance first; do not seek wins.`;
        } else {
            cmds.push("setoption name MultiPV value 1");
            cmds.push(`position fen ${fen}`);
            cmds.push(`go depth ${actualDepth}`);
            state.lastPayload = `Worker CMDs:\n${cmds.join("\n")}`;
            state.ui.liveOutput.innerHTML = m.drawFishStrategy
                ? "🤝 DrawFish: only one legal move remains."
                : "⚡ Local engine analysis...";
        }
        updateUI();
        cmds.forEach((cmd) => state.localEngine.postMessage(cmd));
    }
    function handleLocalMessage(e) {
        const msg = typeof e.data === "string" ? e.data : (e.data?.toString ? e.data.toString() : null);
        if (!msg || typeof msg !== "string") return;
        state.lastResponse = (state.lastResponse.length > 500 ? "..." + state.lastResponse.slice(-500) : state.lastResponse) + "\n" + msg;
        if (state.ui.logRec) state.ui.logRec.innerText = state.lastResponse;

        // Engine signals it's ready — flip status immediately
        if (msg === "uciok" || msg.startsWith("uciok")) {
            const m = getEngineById(settings.localModelId || "sf18_05");
            if (m.carlsenStrategy) {
                setEngineStatus("loading", state.carlsenModelReady ? "Waiting for Stockfish 16..." : "Loading Human Magnus R4 models...");
                updateUI();
            } else if (state.engineStatus !== "ready") {
                setEngineStatus("ready", "");
                state.lastMoveResult = `✅ ${m.label} ready.`;
                updateUI();
            }
            return;
        }
        if (msg === "readyok") {
            const m = getEngineById(settings.localModelId || "sf18_05");
            if (m.carlsenStrategy) {
                state.carlsenStockfishReady = true;
                if (state.carlsenModelReady) setEngineStatus("ready", "");
                else setEngineStatus("loading", "Loading Human Magnus R4 models...");
                updateUI();
                if (state.carlsenModelReady && state.carlsenPendingFen) runCarlsenR4(state.carlsenPendingFen);
            } else if (state.engineStatus !== "ready") {
                setEngineStatus("ready", "");
                state.lastMoveResult = `✅ ${m.label} ready.`;
                updateUI();
            }
            return;
        }
        if (state.carlsenStage === "stockfish" && msg.startsWith("info")) {
            const match = msg.match(/\bdepth (\d+)\b.*?\bmultipv (\d+)\b.*?\bscore (cp|mate) (-?\d+).*?\bpv (\S+)/);
            if (match && Number(match[1]) >= 10) {
                const type = match[3];
                const raw = Number(match[4]);
                const cp = type === "cp" ? raw : (raw > 0 ? 10000 - raw : -10000 - raw);
                const wdlCp = type === "cp" ? raw : (raw > 0 ? 1 : -1) * (21 - Math.min(10, Math.abs(raw))) * 100;
                state.carlsenSfLines.set(match[5], {
                    cp,
                    expectation: carlsenLichessExpectation(wdlCp),
                    rank: Number(match[2]) - 1
                });
            }
            return;
        }
        if (state.drawFishActive && msg.startsWith("info")) {
            const match = msg.match(/\bdepth (\d+)\b.*?\bmultipv (\d+)\b.*?\bscore (cp|mate) (-?\d+).*?\bpv (\S+)/);
            if (match && !/\b(lowerbound|upperbound)\b/.test(msg)) {
                const depth = parseInt(match[1], 10);
                const index = parseInt(match[2], 10);
                const type = match[3];
                const rawScore = parseInt(match[4], 10);
                const score = type === "cp"
                    ? rawScore
                    : rawScore > 0 ? 100000 - rawScore : -100000 + Math.abs(rawScore);
                const wdlMatch = msg.match(/\bwdl (\d+) (\d+) (\d+)/);
                let depthLines = state.drawFishCandidates.get(depth);
                if (!depthLines) {
                    depthLines = new Map();
                    state.drawFishCandidates.set(depth, depthLines);
                }
                depthLines.set(index, {
                    move: match[5],
                    pv: msg.match(/\bpv (.*)/)?.[1] || match[5],
                    score,
                    rawScore,
                    type,
                    winRate: wdlMatch ? Number(wdlMatch[1]) : null,
                    drawRate: wdlMatch ? Number(wdlMatch[2]) : null,
                    lossRate: wdlMatch ? Number(wdlMatch[3]) : null,
                    depth
                });
            }
            const latest = [...state.drawFishCandidates.entries()].sort((a, b) => b[0] - a[0])[0];
            const recorded = latest ? latest[1].size : 0;
            const duration = ((performance.now() - state.analysisStartTime) / 1000).toFixed(2);
            state.lastLiveResult = `🤝 DrawFish: ${recorded}/${state.drawFishExpectedLines} moves ranked at latest depth (${duration}s)`;
            updateUI();
            return;
        }
        if (msg.startsWith("info") && msg.includes("depth") && msg.includes("score")) {
            const depthMatch = msg.match(/depth (\d+)/);
            const scoreMatch = msg.match(/score (cp|mate) (-?\d+)/);
            const pvMatch = msg.match(/ pv (.*)/);
            if (depthMatch && scoreMatch) {
                const depth = depthMatch[1];
                let val = parseInt(scoreMatch[2]);
                const type = scoreMatch[1];
                const fenParts = state.lastSentFEN ? state.lastSentFEN.split(" ") : [];
                const sideToMove = fenParts.length > 1 ? fenParts[1] : "w";
                if (sideToMove === "b") val = -val;
                const pv = pvMatch ? pvMatch[1] : "";
                if (type === "mate") { state.localMate = val; state.localEval = null; }
                else { state.localMate = null; state.localEval = (val / 100).toFixed(2); }
                state.localPV = pv; state.localDepth = depth;
                if (pv) state.currentPV = pv.split(" ");
                EvalBar.update(type === "mate" ? null : parseFloat(state.localEval), type === "mate" ? val : null);
                let scoreTxt;
                if (type === "mate") { scoreTxt = "M" + Math.abs(val); if (val < 0) scoreTxt = "-" + scoreTxt; }
                else { scoreTxt = (val > 0 ? "+" : "") + (val / 100).toFixed(2); }
                const evalVal = type === "mate" ? val : parseFloat(state.localEval);
                const statusData = getEvalStatusData(evalVal, type === "mate");
                const duration = ((performance.now() - state.analysisStartTime) / 1000).toFixed(2);
                if (pv) {
                    const best = pv.split(" ")[0];
                    Visuals.add(best, 'analysis');
                    PV.update(state.currentPV);
                    state.lastMoveResult = `⏳ D${depth}: <span style="font-weight:bold; color:var(--bot-primary);">${best}</span>`;
                }
                state.lastLiveResult = `
                    <div style="display:flex; justify-content:space-between; align-items:center; font-weight:bold;">
                        <div style="display:flex; align-items:center; gap: 8px;">
                            <span style="color:var(--bot-primary); font-size:1.1em;">${scoreTxt}</span>
                            <span style="font-size:0.85em; color:${statusData.color}; font-weight:bold;">${statusData.text}</span>
                        </div>
                        <span style="font-size:0.7em; color:#aaa; font-weight:normal;">(${duration}s)</span>
                    </div>`;
                updateUI();
            }
        }
        if (msg.startsWith("bestmove") && state.carlsenStage === "stockfish") {
            const K = 12;
            const sfE = new Array(K).fill(0);
            const sfCp = new Array(K).fill(0);
            const sfRank = new Array(K).fill(-1);
            const searched = new Array(K).fill(0);
            state.carlsenCandidates.forEach((move, index) => {
                const line = state.carlsenSfLines.get(move);
                if (!line) return;
                sfE[index] = line.expectation;
                sfCp[index] = line.cp;
                sfRank[index] = line.rank;
                searched[index] = 1;
            });
            state.carlsenStage = "rerank";
            state.localEngine.postMessage("setoption name MultiPV value 1");
            state.carlsenWorker.postMessage({
                type: "rerank",
                id: state.carlsenRequestId,
                sfE,
                sfCp,
                sfRank,
                searched
            });
            return;
        }
        if (msg.startsWith("bestmove")) {
            state.isThinking = !1;
            const parts = msg.split(" ");
            const bestMove = parts[1];
            if (state.drawFishActive) {
                state.drawFishActive = false;
                state.localEngine.postMessage("setoption name MultiPV value 1");
                const depthBuckets = [...state.drawFishCandidates.entries()]
                    .map(([depth, candidates]) => ({ depth, candidates: [...candidates.values()] }))
                    .sort((a, b) => b.depth - a.depth);
                const complete = depthBuckets.find(bucket => bucket.candidates.length >= state.drawFishExpectedLines);
                const selectedBucket = complete || depthBuckets.sort((a, b) => b.candidates.length - a.candidates.length || b.depth - a.depth)[0];
                const ranked = selectedBucket ? selectedBucket.candidates : [];
                const hasWdl = candidate => candidate.drawRate !== null;
                const anyWdl = ranked.some(hasWdl);
                ranked.sort((a, b) => {
                    if (anyWdl && hasWdl(a) !== hasWdl(b)) return hasWdl(a) ? -1 : 1;
                    if (hasWdl(a) && hasWdl(b) && a.drawRate !== b.drawRate)
                        return b.drawRate - a.drawRate;
                    return Math.abs(a.score) - Math.abs(b.score);
                });
                const choice = ranked[0] || null;
                if (choice) {
                    const sideToMove = (state.lastSentFEN || "").split(" ")[1] || "w";
                    const sign = sideToMove === "b" ? -1 : 1;
                    const duration = ((performance.now() - state.analysisStartTime) / 1000).toFixed(2);
                    const pv = (choice.pv || choice.move).split(/\s+/);
                    const evalScore = choice.type === "cp" ? sign * choice.rawScore / 100 : null;
                    const mate = choice.type === "mate" ? sign * choice.rawScore : null;
                    state.localEval = evalScore;
                    state.localMate = mate;
                    state.localPV = pv.join(" ");
                    state.localDepth = choice.depth;
                    processBestMove(
                        choice.move,
                        evalScore,
                        mate,
                        pv,
                        null,
                        duration,
                        choice.depth,
                        true
                    );
                    state.lastMoveResult = `🤝 DrawFish: ${choice.move} (nearest eval ${choice.type === "cp" ? (choice.rawScore >= 0 ? "+" : "") + (choice.rawScore / 100).toFixed(2) : "M" + Math.abs(choice.rawScore)})`;
                } else {
                    state.lastMoveResult = "⚠️ DrawFish received no ranked candidates; it will not substitute a winning move.";
                }
                state.drawFishCandidates = new Map();
                updateUI();
                return;
            }
            if (bestMove && bestMove !== "(none)") {
                const duration = ((performance.now() - state.analysisStartTime) / 1000).toFixed(2);
                processBestMove(bestMove, state.localEval, state.localMate, state.localPV ? state.localPV.split(" ") : null, null, duration, state.localDepth, true);
            } else state.lastMoveResult = "⚠️ No move found";
            updateUI();
        }
    }
    function processBestMove(bestMove, evalScore, mate, continuationArr, winChance, duration, depth = null, isFinal = false) {
        state.currentBestMove = bestMove;
        state.currentPV = continuationArr || (bestMove ? [bestMove] : []);
        if (isFinal || !state.isThinking) { Visuals.add(bestMove, 'history'); PV.clear(); }
        else { Visuals.add(bestMove, 'analysis'); PV.update(state.currentPV); }
        const evalNum = (evalScore !== null && evalScore !== undefined) ? parseFloat(evalScore) : null;
        const mateNum = (mate !== null && mate !== undefined && mate !== 0) ? parseInt(mate) : null;
        EvalBar.update(evalNum, mateNum);
        let scoreTxt = "", pvStr = "N/A", numericValForStatus = 0, isMate = false;
        if (evalScore !== undefined || mate !== undefined) {
            if (mate) {
                isMate = true; numericValForStatus = mate;
                scoreTxt = `M${Math.abs(mate)}`; if (mate < 0) scoreTxt = "-" + scoreTxt;
            } else {
                const sc = parseFloat(evalScore); numericValForStatus = sc;
                scoreTxt = (sc > 0 ? "+" : "") + sc;
            }
            if (continuationArr) pvStr = continuationArr.join(" ");
        }
        const statusData = getEvalStatusData(numericValForStatus, isMate);
        const durHtml = duration ? `<span style="font-size:0.7em; color:#aaa; font-weight:normal;">(${duration}s)</span>` : "";
        state.lastMoveResult = `✅ Best: <span style="font-weight:bold; color:var(--bot-primary);">${bestMove}</span>`;
        let wcHtml = "";
        if (winChance) wcHtml = `<span style="color:#aaa; font-size:0.8em;">(${Math.round(winChance)}%)</span>`;
        else if (depth) wcHtml = `<span style="font-size:0.8em; color:#aaa;">(D${depth})</span>`;
        state.lastLiveResult = `
            <div style="display:flex; justify-content:space-between; align-items:center; font-weight:bold;">
                <div style="display:flex; align-items:center; gap: 8px;">
                    <span style="color:var(--bot-primary); font-size:1.1em;">${scoreTxt}</span>
                    <span style="font-size:0.85em; color:${statusData.color}; font-weight:bold;">${statusData.text}</span>
                </div>
                <div>${wcHtml} ${durHtml}</div>
            </div>
            <div style="margin-top:5px; font-size:0.85em; color:#bbb; width:100%; max-width:100%; box-sizing:border-box; word-wrap:break-word; overflow-wrap:anywhere; white-space:normal;">
                <span style="color:#888;">PV:</span> ${pvStr}
            </div>`;
        if (settings.autoMove) triggerAutoMove();
    }
    function triggerAutoMove() {
        if (!state.currentBestMove || !state.board?.game) return;
        const turn = state.board.game.getTurn();
        const playingAs = state.board.game.getPlayingAs();
        if (turn !== playingAs) return;
        const wait = Math.max(0, state.moveTargetTime - performance.now());
        setTimeout(() => playMove(state.currentBestMove), wait);
    }
    function handleError(type, err) {
        state.isThinking = !1;
        console.error(type, err);
        state.lastResponse = `${type}: ${err?.message || err}`;
        state.lastMoveResult = `❌ ${type}`;
        updateUI();
    }
    function playMove(move) {
        if (!state.board?.game) return;
        const from = move.substring(0, 2), to = move.substring(2, 4);
        const currentRaw = getRawBoardFEN();
        if (currentRaw && sanitizeFEN(currentRaw).split(" ")[0] !== state.lastSentFEN.split(" ")[0]) return;
        for (const m of state.board.game.getLegalMoves()) {
            if (m.from === from && m.to === to) {
                const promotion = move.length > 4 ? move.substring(4, 5) : "q";
                state.board.game.move({ ...m, promotion, animate: !0, userGenerated: !0 });
                return;
            }
        }
    }
    function toggleAutoQueue() {
        if (state.newGameObserver) { state.newGameObserver.disconnect(); state.newGameObserver = null; }
        if (state.queueTimeout) { clearTimeout(state.queueTimeout); state.queueTimeout = null; }
        if (settings.autoQueue) {
            state.newGameObserver = new MutationObserver(() => {
                const btns = Array.from(document.querySelectorAll("button"));
                const newGameBtn = btns.find((b) => {
                    const txt = b.innerText.toLowerCase();
                    return txt.includes("new") && !txt.includes("rematch") && b.offsetParent !== null;
                });
                if (newGameBtn && !state.queueTimeout) {
                    state.queueTimeout = setTimeout(() => { newGameBtn.click(); state.queueTimeout = null; }, 100);
                }
            });
            state.newGameObserver.observe(document.body, { childList: !0, subtree: !0 });
        }
    }
    function resetSettings() {
        const currentModel = settings.engineMode;
        Object.assign(settings, DEFAULT_SETTINGS);
        settings.engineMode = currentModel;
        Object.keys(DEFAULT_SETTINGS).forEach((k) => { if (k !== "engineMode") saveSetting(k, DEFAULT_SETTINGS[k]); });
        saveSetting("engineMode", currentModel);
        const hsl = rgbToHsl(...Object.values(hexToRgb(settings.highlightColor)));
        state.h = hsl.h; state.s = hsl.s; state.l = hsl.l;
        toggleAutoQueue();
        createUI();
        applyMenuPosition();
    }
    function syncColor() {
        const rgb = hslToRgb(state.h, state.s, state.l);
        const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
        settings.highlightColor = hex;
        saveSetting("highlightColor", hex);
        if (state.ui.inpR) {
            state.ui.inpR.value = rgb.r; state.ui.inpG.value = rgb.g; state.ui.inpB.value = rgb.b;
            state.ui.inpHex.value = hex;
            state.ui.colorPreview.style.background = hex;
            state.ui.sliderH.value = state.h; state.ui.sliderS.value = state.s; state.ui.sliderL.value = state.l;
            if (state.ui.sliderHNum) state.ui.sliderHNum.value = Math.round(state.h);
            if (state.ui.sliderSNum) state.ui.sliderSNum.value = Math.round(state.s);
            if (state.ui.sliderLNum) state.ui.sliderLNum.value = Math.round(state.l);
        }
        Visuals.removeByType('history');
        if (state.currentBestMove) Visuals.add(state.currentBestMove, 'history');
    }
    function applyTheme() {
        const modals = [state.ui.panel, state.ui.modal, state.ui.histModal, state.ui.localModal];
        modals.forEach(m => {
            if (!m) return;
            m.style.setProperty("--bot-bg", settings.themeBg);
            m.style.setProperty("--bot-t", settings.themeText);
            m.style.setProperty("--bot-b", settings.themeBorder);
            m.style.setProperty("--bot-p", settings.themePrimary);
            m.style.color = settings.themeText;
            if (m === state.ui.panel) {
                m.style.opacity = settings.menuOpacity;
            } else {
                const overlayId = m.id === "modal" ? "modalOv" : m.id === "histModal" ? "histModalOv" : "localModalOv";
                const overlay = document.getElementById(overlayId);
                if (overlay) overlay.style.opacity = "1";
                m.style.opacity = settings.menuOpacity;
            }
        });
    }
    function applyMenuPosition() {
        const p = state.ui.panel;
        if (!p) return;
        const margin = "10px";
        p.style.transform = "none";
        p.style.top = ""; p.style.bottom = ""; p.style.left = ""; p.style.right = "";
        if (settings.menuPosition === "custom") {
            const savedX = GM_getValue("bot_pX", "auto");
            const savedY = GM_getValue("bot_pY", "0");
            if (savedX === "auto") { p.style.right = "0px"; p.style.left = "auto"; }
            else p.style.left = savedX + "px";
            p.style.top = savedY + "px";
            const rect = p.getBoundingClientRect();
            if (rect.left < 0) p.style.left = "0px";
            if (rect.top < 0) p.style.top = "0px";
            if (rect.right > window.innerWidth) p.style.left = (window.innerWidth - rect.width) + "px";
            if (rect.bottom > window.innerHeight) p.style.top = (window.innerHeight - rect.height) + "px";
        } else {
            switch (settings.menuPosition) {
                case "top-left": p.style.top = margin; p.style.left = margin; break;
                case "top-right": p.style.top = margin; p.style.right = margin; break;
                case "bottom-left": p.style.bottom = margin; p.style.left = margin; break;
                case "bottom-right": p.style.bottom = margin; p.style.right = margin; break;
            }
        }
    }

    // Sync all local settings input elements to current settings.localXxx values.
    // Called when the modal opens or when the model changes.
    function syncLocalSettingsInputs() {
        const byId = (id) => document.getElementById(id);
        const set  = (id, val) => { const el = byId(id); if (el) el.value = val; };
        const chk  = (id, val) => { const el = byId(id); if (el) el.checked = val; };
        set("localHashMB",        settings.localHashMB);
        set("localMoveOverhead",  settings.localMoveOverhead);
        set("localSkillLevel",    settings.localSkillLevel);
        set("localSkillLevelRange", settings.localSkillLevel);
        const skillModel = getEngineById(settings.localModelId || "sf18_05");
        const skillMin = skillModel.skillMin ?? 0;
        const skillMax = skillModel.skillMax ?? 20;
        const skillNumInput = byId("localSkillLevel");
        const skillRangeInput = byId("localSkillLevelRange");
        if (skillNumInput) { skillNumInput.min = skillMin; skillNumInput.max = skillMax; }
        if (skillRangeInput) { skillRangeInput.min = skillMin; skillRangeInput.max = skillMax; }
        const skillLabel = document.querySelector("#rowSkillLevel label");
        if (skillLabel) skillLabel.textContent = `Skill Level (${skillMin}–${skillMax})`;
        const skillHint = byId("localSkillHint");
        if (skillHint) skillHint.textContent = m.id === "addicted_caro_kann" ? "Skill 1–9; level 9 has a 2200 Elo target (not a measured rating)." : `${skillMax} = full strength. Lower values intentionally weaken play.`;
        chk("localLimitStrength", settings.localLimitStrength);
        set("localElo",           settings.localElo);
        chk("localShowWDL",       settings.localShowWDL);
        set("localMinThinkingTime", settings.localMinThinkTime);
        set("localSlowMover",     settings.localSlowMover);
        set("localContempt",      settings.localContempt);
        // Show/hide elo row based on limit strength state
        const eloRow = byId("localEloRow");
        if (eloRow) eloRow.style.display = settings.localLimitStrength ? "flex" : "none";
    }

    function updateLocalSettingsUI() {
        const statusEl     = document.getElementById("localEngineStatus");
        const statusMsgEl  = document.getElementById("localEngineStatusMsg");
        const btnInstall   = document.getElementById("btnLocalInstall");
        const btnReinstall = document.getElementById("btnLocalReinstall");
        const btnUninstall = document.getElementById("btnLocalUninstall");
        if (!statusEl) return;

        const m = getEngineById(settings.localModelId || "sf18_05");

        // ── Status badge ──
        const statusMap = {
            not_installed: { text: "❌ Not Installed", color: "#ff5555" },
            loading:       { text: "⏳ Loading...",    color: "#ffaa00" },
            ready:         { text: "✅ Ready",          color: "#81b64c" },
            error:         { text: "⚠️ Error",          color: "#ff7777" },
        };
        const s = statusMap[state.engineStatus] || statusMap.not_installed;
        statusEl.textContent = s.text;
        statusEl.style.color = s.color;
        if (statusMsgEl) statusMsgEl.textContent = state.engineStatusMsg;

        const isLoading = state.engineStatus === "loading";
        const isReady   = state.engineStatus === "ready";
        if (btnInstall)   btnInstall.disabled   = isReady || isLoading;
        if (btnReinstall) btnReinstall.disabled  = isLoading;
        if (btnUninstall) btnUninstall.disabled  = !isReady && !isLoading;

        // ── Model caps → show/hide option rows ──
        const show = (id, visible) => {
            const el = document.getElementById(id);
            if (el) el.style.display = visible ? "" : "none";
        };
        show("rowHash",          !!m.hasHash && !m.carlsenStrategy);
        show("rowMoveOverhead",  m.hasMoveOverhead);
        show("rowSkillLevel",    m.hasSkillLevel && !m.drawFishStrategy);
        show("rowLimitStrength", m.hasNNUE && !m.drawFishStrategy);
        show("rowWDL",           m.hasWDL && !m.drawFishStrategy);
        show("rowSlowMover",     m.hasSlowMover);
        show("rowContempt",      m.hasContempt);

        // ── Model info panel ──
        const infoEl = document.getElementById("localModelInfo");
        if (infoEl) {
            if (m.format === "inline") {
                infoEl.innerHTML = "<b>Engine:</b> Vortex Chess Engine 1.0<br><b>Search:</b> PVS + Quiescence + Transposition Table<br><b>Opening:</b> Alien Gambit exact-position book<br><b>Skill:</b> 0–20 (search depth scaling)";
            } else if (m.carlsenStrategy) {
                infoEl.innerHTML = "<b>Model:</b> Carlsen R4 Prior + Reranker<br><b>Policy:</b> Temperature 115 / Top-P 85<br><b>Search:</b> Stockfish 16, depth 10, top 12, Threads 1, Hash 16 MB<br><b>History:</b> current FEN padded to 8 positions";
            } else {
                const fmtLabel = m.format === "inline" ? "Bundled JavaScript Worker" : m.format === "asmjs" ? "asm.js — single JS file (no WASM)" : m.format === "emscripten" ? "Emscripten WASM + UCI Worker" : "WASM + JS (unpkg)";
                const caps = m.drawFishStrategy
                    ? ["Stockfish 18 NNUE", "Maximize draw WDL", "Avoid win-seeking when draw chances tie", "Avoid losses after draw priority"]
                    : [
                    m.hasNNUE         ? "NNUE" : "HCE (classical eval)",
                    m.hasSkillLevel   ? "Skill Level" : null,
                    m.hasNNUE         ? "Elo Limit" : null,
                    m.hasWDL          ? "WDL" : null,
                    m.hasContempt     ? "Contempt" : null,
                    m.hasSlowMover    ? "Slow Mover" : null,
                    m.hasMoveOverhead ? "Move Overhead" : null,
                ].filter(Boolean);
                infoEl.innerHTML =
                    `<b>Format:</b> ${fmtLabel}<br>` +
                    `<b>Max Depth:</b> ${m.maxDepth}<br>` +
                    `<b>Options:</b> ${caps}<br>` +
                    `<b>JS:</b> ${m.jsUrl || "(bundled @resource)"}<br>` +
                    (m.wasmUrl ? `<b>WASM:</b> ${m.wasmUrl}` : "<b>WASM:</b> N/A");
            }
        }

        // ── Source info box ──
        const srcEl = document.getElementById("localSrcInfo");
        if (srcEl) {
            srcEl.innerHTML = m.format === "inline"
                ? "<b>Source:</b> Vortex 1.0 bundled worker<br><b>Dependency:</b> chess.js bundled"
                : m.carlsenStrategy
                    ? "<b>Prior:</b> r4-prior.onnx<br><b>Reranker:</b> r4-reranker.onnx<br><b>Worker:</b> ONNX Runtime Web"
                    : `<b>JS:</b> ${m.jsUrl || "(bundled @resource)"}<br>` +
                      (m.wasmUrl ? `<b>WASM:</b> ${m.wasmUrl}` : "<b>WASM:</b> N/A — asm.js engine");
        }

        // ── Depth cap ──
        if (state.ui.inpDepth)    state.ui.inpDepth.max = m.maxDepth;
        if (state.ui.lblMaxDepth) state.ui.lblMaxDepth.innerText = m.maxDepth;
    }

    function createUI() {
        if (document.getElementById("enginePanel")) document.getElementById("enginePanel").remove();
        if (document.getElementById("modalOv")) document.getElementById("modalOv").remove();
        if (document.getElementById("histModalOv")) document.getElementById("histModalOv").remove();
        if (document.getElementById("localModalOv")) document.getElementById("localModalOv").remove();
        if (document.getElementById("fenTooltip")) document.getElementById("fenTooltip").remove();
        loadSettings();
        const initHsl = rgbToHsl(...Object.values(hexToRgb(settings.highlightColor)));
        state.h = initHsl.h; state.s = initHsl.s; state.l = initHsl.l;
        const savedW = GM_getValue("bot_panelW", "25vw");
        const savedH = GM_getValue("bot_panelH", "50vh");
        const isMini = GM_getValue("bot_isMini", false);
        const S  = "#enginePanel";
        const SM = "#modal";
        const SH = "#histModal";
        const SL = "#localModal";
        const SO = "#modalOv, #histModalOv, #localModalOv";

        // ─────────────────────────────────────────────────────────────────────
        // IMPROVED CSS — same variables/selectors, cleaner visual system
        // ─────────────────────────────────────────────────────────────────────
        const style = `
            /* ── CSS custom properties ── */
            ${S}  { --bot-bg:${settings.themeBg}; --bot-b:${settings.themeBorder}; --bot-p:${settings.themePrimary}; --bot-t:${settings.themeText}; --bot-primary:${settings.themePrimary}; }
            ${SM} { --bot-bg:${settings.themeBg}; --bot-b:${settings.themeBorder}; --bot-p:${settings.themePrimary}; --bot-t:${settings.themeText}; --bot-primary:${settings.themePrimary}; }
            ${SH} { --bot-bg:${settings.themeBg}; --bot-b:${settings.themeBorder}; --bot-p:${settings.themePrimary}; --bot-t:${settings.themeText}; --bot-primary:${settings.themePrimary}; }
            ${SL} { --bot-bg:${settings.themeBg}; --bot-b:${settings.themeBorder}; --bot-p:${settings.themePrimary}; --bot-t:${settings.themeText}; --bot-primary:${settings.themePrimary}; }
            ${S} *, ${SM} *, ${SH} *, ${SL} * { box-sizing: border-box; }

            /* ── Main panel ── */
            ${S} {
                position: fixed;
                width: ${savedW}; height: ${savedH};
                min-width: 300px; min-height: 300px;
                background: var(--bot-bg);
                border: 1px solid var(--bot-b);
                color: var(--bot-t);
                z-index: 9999;
                font-family: 'Segoe UI', system-ui, sans-serif;
                font-size: 13px;
                line-height: 1.4;
                box-shadow: -2px 0 20px rgba(0,0,0,0.6);
                display: flex;
                flex-direction: column;
                resize: both;
                overflow: hidden;
                opacity: ${settings.menuOpacity};
                border-radius: 6px;
            }

            /* ── Minified state ── */
            ${S}.minified {
                width: 36px !important; height: 36px !important;
                resize: none; min-height: 0 !important; min-width: 0 !important;
                overflow: hidden !important;
                background: var(--bot-p);
                border: 1px solid var(--bot-b);
                padding: 0;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                cursor: pointer;
                left: auto !important; top: 0 !important; right: 0 !important;
                border-radius: 6px;
            }
            ${S}.minified #panelContent,
            ${S}.minified #panelHeader > *:not(#minBtn) { display: none !important; }
            ${S}.minified #minBtn {
                width: 100% !important; height: 100% !important;
                display: flex !important; justify-content: center !important; align-items: center !important;
                padding: 0 !important; margin: 0 !important;
            }
            ${S}.minified #minBtn img { width: 26px !important; height: 26px !important; display: block; }

            /* ── Panel header ── */
            #panelHeader {
                background: var(--bot-p);
                color: #000;
                padding: 0 12px;
                font-weight: 700;
                font-size: 12px;
                letter-spacing: 0.05em;
                text-transform: uppercase;
                display: flex;
                justify-content: space-between;
                align-items: center;
                cursor: move;
                flex: none;
                user-select: none;
                height: 36px;
                flex-shrink: 0;
            }
            #panelHeader .header-left {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            #minBtn {
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                width: 22px;
                height: 22px;
                background: rgba(0,0,0,0.15);
                border-radius: 4px;
                font-size: 11px;
                transition: background 0.15s;
            }
            #minBtn:hover { background: rgba(0,0,0,0.28); }

            /* ── Panel content ── */
            #panelContent {
                padding: 12px;
                display: flex;
                flex-direction: column;
                gap: 10px;
                overflow-y: auto;
                flex: 1;
                min-height: 0;
            }

            /* ── Sections ── */
            ${S} .sect, ${SM} .sect, ${SL} .sect {
                border-top: 1px solid var(--bot-b);
                padding-top: 10px;
                display: flex;
                flex-direction: column;
                gap: 7px;
            }
            ${S} .sect-title, ${SM} .sect-title, ${SL} .sect-title {
                font-size: 0.7em;
                color: #888;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.08em;
                margin-bottom: 2px;
            }

            /* ── Rows ── */
            ${S} .row, ${SM} .row, ${SL} .row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 8px;
                margin-bottom: 2px;
            }
            ${S} .row label, ${SM} .row label, ${SL} .row label {
                font-size: 0.85em;
                color: var(--bot-t);
                opacity: 0.85;
                font-weight: 500;
            }

            /* ── Inputs ── */
            ${S} input, ${S} select,
            ${SM} input, ${SM} select,
            ${SH} input, ${SH} select,
            ${SL} input, ${SL} select {
                background: rgba(255,255,255,0.06);
                color: var(--bot-t);
                border: 1px solid var(--bot-b);
                padding: 4px 7px;
                border-radius: 4px;
                font-size: 12px;
                height: 26px;
                transition: border-color 0.15s;
            }
            ${S} select, ${SM} select, ${SH} select, ${SL} select {
                background-color: #2a2a2a;
            }
            ${S} select option, ${SM} select option, ${SH} select option, ${SL} select option {
                background-color: #2a2a2a;
                color: #eeeeee;
            }
            ${S} input:focus, ${S} select:focus,
            ${SM} input:focus, ${SM} select:focus,
            ${SL} input:focus, ${SL} select:focus {
                outline: none;
                border-color: var(--bot-p);
            }
            ${S} input[type="number"], ${SM} input[type="number"], ${SH} input[type="number"], ${SL} input[type="number"] { width: 60px; text-align: center; }
            ${S} select, ${SM} select, ${SH} select, ${SL} select { width: 120px; }
            ${S} input[type="text"], ${SM} input[type="text"], ${SL} input[type="text"] { flex: 1; }

            /* ── Checkboxes ── */
            ${S} input[type="checkbox"], ${SM} input[type="checkbox"], ${SL} input[type="checkbox"] {
                width: 15px; height: 15px;
                accent-color: var(--bot-p);
                cursor: pointer;
                border: none;
                background: transparent;
            }

            /* ── Range sliders ── */
            ${S} input[type=range], ${SM} input[type=range] {
                -webkit-appearance: none;
                width: 100%;
                background: transparent;
                padding: 0; margin: 0;
                border: none;
                height: 18px;
            }
            ${S} input[type=range]:focus, ${SM} input[type=range]:focus { outline: none; }
            ${S} input[type=range]::-webkit-slider-runnable-track,
            ${SM} input[type=range]::-webkit-slider-runnable-track {
                width: 100%; height: 4px; cursor: pointer;
                background: var(--bot-b); border-radius: 2px;
            }
            ${S} input[type=range]::-webkit-slider-thumb,
            ${SM} input[type=range]::-webkit-slider-thumb {
                height: 14px; width: 14px; border-radius: 50%;
                background: var(--bot-p); cursor: pointer;
                -webkit-appearance: none; margin-top: -5px;
                border: 2px solid rgba(0,0,0,0.2);
                box-shadow: 0 1px 3px rgba(0,0,0,0.4);
                transition: transform 0.1s;
            }
            ${S} input[type=range]::-webkit-slider-thumb:hover,
            ${SM} input[type=range]::-webkit-slider-thumb:hover { transform: scale(1.15); }
            #sliderH { background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00) !important; }
            #sliderH::-webkit-slider-thumb { background: #fff !important; border: 2px solid #000 !important; }

            /* ── Buttons ── */
            ${S} button, ${SM} button, ${SH} button, ${SL} button {
                background: var(--bot-p);
                border: none;
                padding: 0 12px;
                height: 30px;
                color: #000;
                font-weight: 700;
                font-size: 12px;
                cursor: pointer;
                border-radius: 4px;
                transition: filter 0.15s, transform 0.1s;
                letter-spacing: 0.02em;
                white-space: nowrap;
            }
            ${S} button:hover, ${SM} button:hover, ${SH} button:hover, ${SL} button:hover {
                filter: brightness(1.12);
            }
            ${S} button:active, ${SM} button:active { transform: scale(0.97); }
            ${S} button:disabled, ${SM} button:disabled, ${SL} button:disabled {
                opacity: 0.45; cursor: not-allowed; filter: none; transform: none;
            }

            /* ── Specific named buttons ── */
            #btnReset {
                padding: 0 8px;
                height: 24px;
                font-size: 11px;
                background: rgba(0,0,0,0.18) !important;
                color: rgba(0,0,0,0.8) !important;
                border-radius: 3px;
            }
            #custBtn  { background: #4fc3f7 !important; color: #000 !important; }
            #histBtn  { background: #b39ddb !important; color: #000 !important; }
            #localBtn { background: #ffcc80 !important; color: #000 !important; }
            #btnAnalyze {
                width: 100%;
                height: 34px;
                font-size: 13px;
                letter-spacing: 0.04em;
            }
            #custBtn, #histBtn, #localBtn { width: 100%; }

            /* ── Utility button row ── */
            .btn-row {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }

            /* ── Log boxes ── */
            .log-box {
                background: rgba(0,0,0,0.4);
                padding: 7px 9px;
                font-family: 'Cascadia Code', 'Fira Mono', monospace;
                font-size: 0.72em;
                border-radius: 4px;
                overflow-y: auto;
                word-break: break-all;
                white-space: pre-wrap;
                border: 1px solid var(--bot-b);
                height: 90px;
                resize: vertical;
                user-select: text !important;
                -webkit-user-select: text !important;
                cursor: text;
                color: #ccc;
            }

            /* ── Status box ── */
            #statusBox {
                background: rgba(0,0,0,0.18);
                padding: 8px 10px;
                border: 1px solid rgba(0,188,212,0.35);
                border-radius: 5px;
                font-size: 0.88em;
                min-height: 42px;
                width: 100%;
                flex-shrink: 0;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }

            /* ── Move result ── */
            #moveResult {
                background: rgba(0,0,0,0.18);
                padding: 5px 10px;
                border-radius: 4px;
                text-align: center;
                font-size: 0.88em;
                border: 1px solid var(--bot-b);
            }

            /* ── Delay display ── */
            #delayDisplay {
                font-size: 0.7em;
                color: #666;
                text-align: right;
                margin-top: -4px;
            }

            /* ── Overlays ── */
            ${SO} {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.75);
                z-index: 10000;
                display: none;
                justify-content: center;
                align-items: center;
                backdrop-filter: blur(2px);
            }

            /* ── Modals ── */
            ${SM}, ${SH}, ${SL} {
                background: var(--bot-bg);
                padding: 0;
                border-radius: 8px;
                width: 480px;
                border: 1px solid var(--bot-b);
                display: flex;
                flex-direction: column;
                max-height: 90vh;
                opacity: ${settings.menuOpacity};
                box-shadow: 0 8px 32px rgba(0,0,0,0.5);
            }
            ${SH} { width: 600px; height: 600px; }
            ${SM} *, ${SL} * { color: var(--bot-t); }
            ${SM} label, ${SH} label, ${SL} label { opacity: 1 !important; font-weight: 600; font-size: 0.88em; }
            ${SM} input[type="color"], ${SH} input[type="color"] { height: 26px; padding: 0; width: 40px; cursor: pointer; border: none; }
            ${SM} select, ${SH} select, ${SL} select { height: 26px; padding: 0 6px; font-size: 0.88em; }

            /* ── Mode-dependent cloud rows ── */
            ${S} .show-cloud { display: none; }
            ${S} .show-local { display: none; }
            body.mode-cloud ${S} .show-cloud { display: flex; }
            body.mode-local ${S} .show-local { display: flex; }

            /* ── RGB inputs ── */
            ${SM} .rgb-inputs, ${S} .rgb-inputs { display: flex; gap: 5px; flex: 1; justify-content: flex-end; }
            ${SM} .rgb-inputs input, ${S} .rgb-inputs input { width: 46px; text-align: center; }

            /* ── History table ── */
            #histTableContainer { flex: 1; overflow-y: auto; border: 1px solid #444; border-radius: 4px; margin-top: 10px; }
            #histTable { width: 100%; border-collapse: collapse; font-size: 0.83em; }
            #histTable th { background: var(--bot-b); color: var(--bot-p); position: sticky; top: 0; z-index: 1; padding: 8px 6px; font-size: 0.8em; letter-spacing: 0.05em; text-transform: uppercase; }
            #histTable td { border-bottom: 1px solid rgba(255,255,255,0.05); padding: 7px 6px; text-align: left; color: var(--bot-t); }
            #histTable tr:hover td { background: rgba(255,255,255,0.04); }
            .hist-win  { color: #81b64c; font-weight: 700; }
            .hist-loss { color: #ff5555; font-weight: 700; }
            .hist-draw { color: #888; font-weight: 700; }
            .hist-fen  { max-width: 100px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; color: #666; text-decoration: underline dotted; }
            .btn-del   { background: #c0392b !important; color: white !important; padding: 2px 8px; border-radius: 3px; font-size: 0.72em; cursor: pointer; border: none; height: auto; }
            .hist-controls { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
            #histEmpty { padding: 24px; text-align: center; color: #555; font-style: italic; }

            /* ── FEN tooltip ── */
            #fenTooltip {
                position: fixed;
                border: 2px solid #444;
                background: #1a1a1a;
                z-index: 10001;
                display: none;
                pointer-events: none;
                box-shadow: 0 4px 20px rgba(0,0,0,0.6);
                border-radius: 5px;
                overflow: hidden;
            }
            .fen-board { display: grid; grid-template-columns: repeat(8, 1fr); width: 240px; height: 240px; }
            .fen-sq { width: 30px; height: 30px; display: flex; justify-content: center; align-items: center; background-size: 100%; background-repeat: no-repeat; }
            .fen-sq.light { background-color: #eeeed2; }
            .fen-sq.dark  { background-color: #769656; }

            /* ── Modal header ── */
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 14px 16px;
                border-bottom: 1px solid var(--bot-b);
            }
            .modal-header h3 { margin: 0; font-size: 14px; font-weight: 700; letter-spacing: 0.03em; }
            .modal-header button {
                padding: 0 !important;
                width: 26px; height: 26px;
                background: rgba(255,255,255,0.08) !important;
                color: var(--bot-t) !important;
                border-radius: 4px;
                font-size: 16px;
                line-height: 1;
            }
            .modal-header button:hover { background: rgba(255,255,255,0.16) !important; }

            /* ── Modal tabs ── */
            .modal-tabs { display: flex; border-bottom: 1px solid var(--bot-b); }
            ${SM} .tab-btn {
                flex: 1;
                background: transparent !important;
                border: none !important;
                border-bottom: 2px solid transparent !important;
                padding: 10px;
                color: var(--bot-t) !important;
                cursor: pointer;
                opacity: 0.55;
                font-size: 12px;
                font-weight: 600;
                letter-spacing: 0.03em;
                transition: opacity 0.15s;
                height: auto;
            }
            ${SM} .tab-btn:hover { opacity: 0.85; }
            ${SM} .tab-btn.active { opacity: 1; border-bottom: 2px solid var(--bot-p) !important; }

            /* ── Modal content ── */
            .modal-content { padding: 14px 16px; overflow-y: auto; flex: 1; }
            ${SM} .modal-content .row { display: flex; align-items: center; margin-bottom: 11px; }
            ${SM} .modal-content .row label { flex: 0 0 128px; text-align: left; font-weight: 600; }
            ${SM} .modal-content .row > input[type="text"],
            ${SM} .modal-content .row > input[type="color"],
            ${SM} .modal-content .row > select { flex: 1; }

            /* ── Slider groups ── */
            ${S} .slider-group, ${SM} .slider-group {
                display: flex; align-items: center; gap: 7px; flex: 1; justify-content: flex-end;
            }
            ${S} .slider-group input[type=range], ${SM} .slider-group input[type=range] { flex: 1; }
            ${S} .slider-group input[type=number], ${SM} .slider-group input[type=number] { width: 46px; text-align: center; }
            ${S} .slider-group span, ${SM} .slider-group span { font-size: 0.78em; color: #777; min-width: 14px; }

            /* ── Advanced toggles ── */
            .adv-toggle {
                cursor: pointer;
                font-size: 0.78em;
                color: var(--bot-p);
                text-decoration: none;
                margin-top: 4px;
                display: inline-flex;
                align-items: center;
                gap: 4px;
                opacity: 0.85;
                transition: opacity 0.15s;
            }
            .adv-toggle:hover { opacity: 1; }
            .adv-sect {
                margin-top: 8px;
                padding-left: 10px;
                border-left: 2px solid var(--bot-b);
                display: flex;
                flex-direction: column;
                gap: 7px;
            }

            /* ── Theme presets ── */
            .theme-presets { display: flex; gap: 8px; margin-bottom: 12px; }
            ${SM} .theme-btn {
                flex: 1;
                padding: 0 !important;
                height: 30px !important;
                border: 1px solid var(--bot-b) !important;
                background: rgba(255,255,255,0.05) !important;
                color: var(--bot-t) !important;
                font-size: 12px !important;
            }

            /* ── Local modal specifics ── */
            #localEngineStatus { font-weight: 700; font-size: 1em; }
            #localEngineStatusMsg { font-size: 0.78em; color: #888; margin-top: 3px; min-height: 14px; }
            .local-action-btn { padding: 0 14px !important; font-size: 0.83em !important; height: 30px !important; }
            .local-btn-install   { background: #27ae60 !important; color: #fff !important; }
            .local-btn-reinstall { background: #2980b9 !important; color: #fff !important; }
            .local-btn-uninstall { background: #c0392b !important; color: #fff !important; }
            ${SL} .info-box {
                background: rgba(0,0,0,0.25);
                border: 1px solid var(--bot-b);
                border-radius: 4px;
                padding: 7px 10px;
                font-size: 0.78em;
                font-family: 'Cascadia Code', 'Fira Mono', monospace;
                color: #999;
                word-break: break-all;
            }
            ${SL} input[type="text"] { width: 100%; font-size: 0.83em; }
            ${SL} select { width: 100%; }

            /* ── Automation checkboxes layout ── */
            .auto-checks {
                display: flex;
                gap: 14px;
                flex-wrap: wrap;
            }
            .auto-checks label {
                display: flex;
                align-items: center;
                gap: 5px;
                font-size: 0.83em;
                cursor: pointer;
                white-space: nowrap;
            }

            /* ── PV section header ── */
            .pv-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                width: 100%;
            }
        `;

        const fullHTML = `<style>${style}</style>` + `
            <div id="enginePanel" class="${isMini ? "minified" : ""}">
                <div id="panelHeader">
                    <div class="header-left">
                        <span>SF Engine</span>
                        <span id="minBtn">${isMini ? `<img src="${STOCKFISH_ICON}">` : "▼"}</span>
                    </div>
                    <button id="btnReset">Reset Defaults</button>
                </div>
                <div id="panelContent">
                    <div id="statusBox">${state.lastLiveResult}</div>
                    <div id="moveResult">${state.lastMoveResult}</div>

                    <div class="sect">
                        <div class="sect-title">Engine</div>
                        <div class="row">
                            <label>Model</label>
                            <select id="selMode" style="width:200px;">
                                <option value="cloud">SF 18.0.0 — Cloud (fast)</option>
                                <option value="sfonline">SF 17.1.0 — Cloud (variable)</option>
                                <option value="local">SF — Local (offline)</option>
                            </select>
                        </div>
                        <div class="row">
                            <label>Depth <span style="color:#666;">(max <span id="lblMaxDepth">18</span>)</span></label>
                            <input type="number" id="inpDepth" min="1" max="18" value="${settings.depth}">
                        </div>
                        <div class="row show-cloud">
                            <label>Max Time (ms)</label>
                            <input type="number" id="inpTime" value="${settings.maxThinkingTime}">
                        </div>
                        <div class="row show-cloud">
                            <label>Search Moves</label>
                            <input type="text" id="inpSearch" value="${settings.searchMoves}" placeholder="e.g. e2e4 d2d4">
                        </div>
                    </div>

                    <div class="sect">
                        <div class="pv-header">
                            <div class="sect-title" style="margin:0;">PV Arrows</div>
                            <input type="checkbox" id="chkPV" ${settings.showPVArrows ? "checked" : ""}>
                        </div>
                        <div id="pvSettings" style="display:none; display:flex; flex-direction:column; gap:7px;">
                            <div class="row">
                                <label>Depth (1–45)</label>
                                <div class="slider-group">
                                    <input type="range" id="inpPVDepth" min="1" max="45" step="1" value="${settings.pvDepth}">
                                    <input type="number" id="inpPVDepthNum" min="1" max="45" value="${settings.pvDepth}">
                                </div>
                            </div>
                            <div class="row">
                                <label>Show Numbers</label>
                                <input type="checkbox" id="chkPVNums" ${settings.pvShowNumbers ? "checked" : ""}>
                            </div>
                            <div class="row">
                                <label>Custom Gradient</label>
                                <input type="checkbox" id="chkPVGrad" ${settings.pvCustomGradient ? "checked" : ""}>
                            </div>
                            <div id="pvGradSettings" style="display:none; padding-left:10px; border-left:2px solid #333; margin-top:3px; display:flex; flex-direction:column; gap:6px;">
                                <div class="row"><label>Start Color</label><input type="color" id="inpPVStart" value="${settings.pvStartColor}"></div>
                                <div class="row"><label>End Color</label><input type="color" id="inpPVEnd" value="${settings.pvEndColor}"></div>
                            </div>
                        </div>
                    </div>

                    <div class="sect">
                        <div class="sect-title">Automation</div>
                        <div class="auto-checks">
                            <label><input type="checkbox" id="chkRun" ${settings.autoRun ? "checked" : ""}> Auto-Analyze</label>
                            <label><input type="checkbox" id="chkMove" ${settings.autoMove ? "checked" : ""}> Auto-Move</label>
                            <label><input type="checkbox" id="chkQueue" ${settings.autoQueue ? "checked" : ""}> Auto-Queue</label>
                        </div>

                        <div class="row" id="rowMoveKeybind" style="display:${settings.autoMove ? 'none' : 'flex'}; margin-top:4px;">
                            <label>Move Keybind</label>
                            <button id="btnMoveKeybind" style="width:80px; background:rgba(255,255,255,0.1) !important; color:var(--bot-t) !important;">${settings.moveKeybind || "None"}</button>
                        </div>

                        <div class="row" style="margin-top:4px;">
                            <label>Randomized Delay (s)</label>
                            <div style="display:flex; align-items:center; gap:6px;">
                                <input type="number" id="inpMin" style="width:52px;" value="${settings.minDelay}">
                                <span style="color:#555; font-size:0.8em;">to</span>
                                <input type="number" id="inpMax" style="width:52px;" value="${settings.maxDelay}">
                            </div>
                        </div>
                        <div id="delayDisplay">Next: N/A</div>
                    </div>

                    <div class="btn-row">
                        <button id="btnAnalyze">▶ Analyze</button>
                        <button id="custBtn">🎨 Visuals &amp; Theme</button>
                        <button id="histBtn">📋 Game History</button>
                        <button id="localBtn">⚙ Local Engine Settings</button>
                    </div>

                    <div class="sect">
                        <div class="row">
                            <label style="cursor:pointer; display:flex; align-items:center; gap:5px;">
                                <input type="checkbox" id="chkDebug" ${settings.debugLogs ? "checked" : ""}> Debug Logs
                            </label>
                        </div>
                        <div id="debugArea" style="display:${settings.debugLogs ? "flex" : "none"}; flex-direction:column; gap:5px;">
                            <div class="log-box" id="sentCommandOutput"></div>
                            <div class="log-box" id="receivedMessageOutput"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div id="modalOv">
                <div id="modal">
                    <div class="modal-header">
                        <h3 style="color:var(--bot-p);">Visuals &amp; Theme</h3>
                        <button id="modalClose">×</button>
                    </div>
                    <div class="modal-tabs">
                        <button class="tab-btn active" id="tabMove">Move Display</button>
                        <button class="tab-btn" id="tabTheme">Menu Theme</button>
                    </div>
                    <div class="modal-content" id="tabContentMove">
                        <div class="sect" style="border:none; padding:0;">
                            <div class="row">
                                <label>Visual Type</label>
                                <select id="visType" style="width:120px; height:26px;">
                                    <option value="boxes">Boxes</option>
                                    <option value="arrow">Arrow</option>
                                    <option value="outline">Outline</option>
                                    <option value="nativeArrow">Chess.com's Arrow</option>
                                </select>
                            </div>
                            <div class="row" id="rowDuration">
                                <label>Display Duration</label>
                                <div class="slider-group">
                                    <input type="range" id="visDuration" min="0" max="100" step="1" value="100">
                                    <span id="visDurationText" style="width:52px; text-align:right; font-size:0.85em; font-family:monospace;">Forever</span>
                                </div>
                            </div>
                            <div class="row" id="rowFadeOut" style="display:none;">
                                <label>Fade Out</label>
                                <input type="checkbox" id="chkFadeOut">
                            </div>
                            <div class="row">
                                <label>Hide After Move</label>
                                <input type="checkbox" id="chkHideAfterMove" ${settings.hideAfterMove ? "checked" : ""}>
                            </div>
                        </div>

                        <div class="sect" id="sectHighlightColor">
                            <div class="sect-title">Highlight Color</div>
                            <div style="display:flex; flex-direction:column; gap:9px;">
                                <div class="row">
                                    <div id="colorPreview" style="width:32px; height:32px; border-radius:50%; border:2px solid #555; background:${settings.highlightColor}; flex:0 0 32px;"></div>
                                    <div class="rgb-inputs">
                                        <input type="number" id="inpR" min="0" max="255" placeholder="R">
                                        <input type="number" id="inpG" min="0" max="255" placeholder="G">
                                        <input type="number" id="inpB" min="0" max="255" placeholder="B">
                                    </div>
                                </div>
                                <div class="row"><label>Hue</label><div class="slider-group"><input type="range" id="sliderH" min="0" max="360" value="${state.h}"><input type="number" id="sliderHNum" min="0" max="360" value="${Math.round(state.h)}"></div></div>
                                <div class="row"><label>Saturation</label><div class="slider-group"><input type="range" id="sliderS" min="0" max="100" value="${state.s}"><input type="number" id="sliderSNum" min="0" max="100" value="${Math.round(state.s)}"><span>%</span></div></div>
                                <div class="row"><label>Brightness</label><div class="slider-group"><input type="range" id="sliderL" min="0" max="100" value="${state.l}"><input type="number" id="sliderLNum" min="0" max="100" value="${Math.round(state.l)}"><span>%</span></div></div>
                                <div class="row"><label>Hex</label><input type="text" id="inpHex" style="text-transform:uppercase; text-align:center; font-family:monospace;"></div>
                            </div>
                        </div>

                        <div class="sect" id="sectAdvancedVis">
                            <div class="adv-toggle" id="advToggle">▼ Advanced Visual Settings</div>
                            <div class="adv-sect" id="advSect" style="display:none;">
                                <div id="visBoxSettings">
                                    <div class="row"><label>Inner Opacity</label><div class="slider-group"><input type="range" id="visInnerOp" min="0" max="1" step="0.01" value="${settings.innerOpacity}"><input type="number" id="visInnerOpNum" min="0" max="100" value="${Math.round(settings.innerOpacity*100)}"><span>%</span></div></div>
                                    <div class="row"><label>Outer Opacity</label><div class="slider-group"><input type="range" id="visOuterOp" min="0" max="1" step="0.01" value="${settings.outerOpacity}"><input type="number" id="visOuterOpNum" min="0" max="100" value="${Math.round(settings.outerOpacity*100)}"><span>%</span></div></div>
                                    <div class="row"><label>Gradient Bias</label><div class="slider-group"><input type="range" id="visBias" min="0" max="100" step="1" value="${settings.gradientBias}"><input type="number" id="visBiasNum" min="0" max="100" value="${settings.gradientBias}"><span>%</span></div></div>
                                </div>
                                <div id="visArrowSettings" style="display:none;">
                                    <div class="row"><label>Arrow Opacity</label><div class="slider-group"><input type="range" id="visArrowOp" min="0" max="1" step="0.01" value="${settings.arrowOpacity}"><input type="number" id="visArrowOpNum" min="0" max="100" value="${Math.round(settings.arrowOpacity*100)}"><span>%</span></div></div>
                                    <div class="row"><label>Arrow Width</label><div class="slider-group"><input type="range" id="visArrowWidth" min="5" max="50" step="1" value="${settings.arrowWidth}"><input type="number" id="visArrowWidthNum" min="5" max="50" value="${settings.arrowWidth}"><span>px</span></div></div>
                                </div>
                                <div id="visOutlineSettings" style="display:none;">
                                    <div class="row"><label>Line Opacity</label><div class="slider-group"><input type="range" id="visOutOp" min="0" max="1" step="0.01" value="${settings.visualOutlineOpacity}"><input type="number" id="visOutOpNum" min="0" max="100" value="${Math.round(settings.visualOutlineOpacity*100)}"><span>%</span></div></div>
                                    <div class="row"><label>Line Width</label><div class="slider-group"><input type="range" id="visOutWidth" min="1" max="10" step="1" value="${settings.visualOutlineWidth}"><input type="number" id="visOutWidthNum" min="1" max="10" value="${settings.visualOutlineWidth}"><span>px</span></div></div>
                                    <div class="row"><label>Glow Effect</label><input type="checkbox" id="visOutGlow" ${settings.visualOutlineGlow ? "checked" : ""}></div>
                                    <div class="row"><label>Glow Radius</label><div class="slider-group"><input type="range" id="visOutGlowRad" min="1" max="50" step="1" value="${settings.visualOutlineGlowRadius}"><input type="number" id="visOutGlowRadNum" min="1" max="50" value="${settings.visualOutlineGlowRadius}"><span>px</span></div></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="modal-content" id="tabContentTheme" style="display:none;">
                        <div class="theme-presets">
                            <button class="theme-btn" id="btnThemeDark">🌙 Dark</button>
                            <button class="theme-btn" id="btnThemeLight">☀ Light</button>
                        </div>
                        <div class="sect" style="border:none; padding:0; gap:10px;">
                            <div class="sect-title">Menu Position</div>
                            <div class="row">
                                <label>Panel Position</label>
                                <select id="selMenuPos">
                                    <option value="custom">Custom (Drag)</option>
                                    <option value="top-left">Top Left</option>
                                    <option value="top-right">Top Right</option>
                                    <option value="bottom-left">Bottom Left</option>
                                    <option value="bottom-right">Bottom Right</option>
                                </select>
                            </div>
                        </div>
                        <div class="sect">
                            <div class="sect-title">Opacity</div>
                            <div class="row">
                                <label>Menu Opacity</label>
                                <div class="slider-group">
                                    <input type="range" id="inpMenuOp" min="0.1" max="1" step="0.01" value="${settings.menuOpacity}">
                                    <input type="number" id="inpMenuOpNum" min="10" max="100" value="${Math.round(settings.menuOpacity*100)}">
                                    <span>%</span>
                                </div>
                            </div>
                        </div>
                        <div class="sect">
                            <div class="sect-title">Custom Colors</div>
                            <div class="row"><label>Background</label><input type="color" id="colBg" value="${settings.themeBg}"></div>
                            <div class="row"><label>Text</label><input type="color" id="colTxt" value="${settings.themeText}"></div>
                            <div class="row"><label>Border</label><input type="color" id="colBorder" value="${settings.themeBorder}"></div>
                            <div class="row"><label>Accent / Primary</label><input type="color" id="colPrim" value="${settings.themePrimary}"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div id="histModalOv">
                <div id="histModal">
                    <div class="modal-header">
                        <h3 style="color:#9b59b6;">Game History (Broken: Leaving next update. Request removal prevention through feedback page)</h3>
                        <button id="histModalClose">×</button>
                    </div>
                    <div id="histTableContainer" style="padding:0 14px;">
                        <table id="histTable">
                            <thead>
                                <tr><th>Date</th><th>Color</th><th>Result</th><th>Clock</th><th>FEN</th><th></th></tr>
                            </thead>
                            <tbody id="histBody"></tbody>
                        </table>
                    </div>
                    <div class="hist-controls" style="padding:12px 14px;">
                        <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                            <input type="checkbox" id="chkHistory" ${settings.enableHistory ? "checked" : ""}> Recording Enabled
                        </label>
                        <button id="btnClearHist" style="background:#c0392b !important; color:white !important; font-size:0.8em; padding:0 10px; height:26px;">Delete All</button>
                    </div>
                </div>
            </div>

            <div id="localModalOv">
                <div id="localModal">
                    <div class="modal-header">
                        <h3 style="color:#e67e22;">Local Engine Settings</h3>
                        <button id="localModalClose">×</button>
                    </div>
                    <div class="modal-content" style="display:flex; flex-direction:column; gap:0;">

                        <!-- Model selector -->
                        <div class="sect" style="border:none; padding:10px 0 0 0;">
                            <div class="sect-title">Engine Model</div>
                            <select id="localModelSel" style="width:100%; height:28px; font-size:0.88em;">
                                ${LOCAL_ENGINES.map(e => `<option value="${e.id}"${(settings.localModelId||"sf18_05")===e.id?" selected":""}>${e.label}</option>`).join("")}
                            </select>
                            <div id="localModelInfo" style="margin-top:6px; font-size:0.71em; color:#888; font-family:monospace; word-break:break-all; background:rgba(0,0,0,0.18); border:1px solid var(--bot-b); border-radius:4px; padding:5px 8px; line-height:1.6;"></div>
                        </div>

                        <!-- Status + actions -->
                        <div class="sect">
                            <div class="sect-title">Status</div>
                            <div id="localEngineStatus">❌ Not Installed</div>
                            <div id="localEngineStatusMsg"></div>
                            <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
                                <button id="btnLocalInstall"   class="local-action-btn local-btn-install">Install / Load</button>
                                <button id="btnLocalReinstall" class="local-action-btn local-btn-reinstall">Reinstall</button>
                                <button id="btnLocalUninstall" class="local-action-btn local-btn-uninstall">Uninstall</button>
                            </div>
                            <div style="font-size:0.7em; color:#666; margin-top:6px;">Each model is cached separately. Switching models requires Install / Load.</div>
                        </div>

                        <!-- Engine options — rows shown/hidden by model caps -->
                        <div class="sect">
                            <div class="sect-title">Engine Options</div>

                            <div class="row" id="rowHash">
                                <label>Hash Size (MB)</label>
                                <input type="number" id="localHashMB" min="1" max="2048" value="${settings.localHashMB}" style="width:70px;">
                            </div>

                            <div class="row" id="rowMoveOverhead">
                                <label>Move Overhead (ms)</label>
                                <input type="number" id="localMoveOverhead" min="0" max="5000" value="${settings.localMoveOverhead}" style="width:70px;">
                            </div>

                            <div id="rowSkillLevel" style="display:flex; flex-direction:column; gap:5px; margin-bottom:2px;">
                                <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                                    <label>Skill Level (0–20)</label>
                                    <input type="number" id="localSkillLevel" min="0" max="20" value="${settings.localSkillLevel}" style="width:55px;">
                                </div>
                                <input type="range" id="localSkillLevelRange" min="0" max="20" step="1" value="${settings.localSkillLevel}" style="width:100%; margin:0;">
                                <div id="localSkillHint" style="font-size:0.72em; color:#666;">20 = full strength. Lower values intentionally weaken play.</div>
                            </div>

                            <div id="rowLimitStrength">
                                <div class="row" style="margin-top:4px;">
                                    <label>Limit to Elo</label>
                                    <input type="checkbox" id="localLimitStrength" ${settings.localLimitStrength ? "checked" : ""}>
                                </div>
                                <div class="row" id="localEloRow" style="${settings.localLimitStrength ? "" : "display:none;"}">
                                    <label>Target Elo (1320–3190)</label>
                                    <input type="number" id="localElo" min="1320" max="3190" value="${settings.localElo}" style="width:70px;">
                                </div>
                                <div style="font-size:0.72em; color:#666; margin-top:2px;">Elo limit overrides Skill Level when enabled.</div>
                            </div>
                        </div>

                        <div class="sect">
                            <div class="adv-toggle" id="localAdvToggle">▼ Advanced Options</div>
                            <div id="localAdvSect" style="display:none; flex-direction:column; gap:9px;">

                                <div id="rowWDL">
                                    <div class="row" style="margin-top:6px;">
                                        <label>Show WDL in output</label>
                                        <input type="checkbox" id="localShowWDL" ${settings.localShowWDL ? "checked" : ""}>
                                    </div>
                                    <div style="font-size:0.72em; color:#666;">Adds win/draw/loss % to each info line in debug logs.</div>
                                </div>

                                <div class="row">
                                    <label>Min Thinking Time (ms)</label>
                                    <input type="number" id="localMinThinkingTime" min="0" max="5000" value="${settings.localMinThinkTime}" style="width:70px;">
                                </div>
                                <div style="font-size:0.72em; color:#666;">Minimum ms engine spends per move regardless of time control.</div>

                                <div id="rowSlowMover">
                                    <div class="row">
                                        <label>Slow Mover (10–1000)</label>
                                        <input type="number" id="localSlowMover" min="10" max="1000" value="${settings.localSlowMover}" style="width:70px;">
                                    </div>
                                    <div style="font-size:0.72em; color:#666;">Lower = faster moves. Default 100.</div>
                                </div>

                                <div id="rowContempt">
                                    <div class="row">
                                        <label>Contempt (-100–100)</label>
                                        <input type="number" id="localContempt" min="-100" max="100" value="${settings.localContempt}" style="width:70px;">
                                    </div>
                                    <div style="font-size:0.72em; color:#666;">How much the engine avoids draws. 0 = neutral, higher = more aggressive. (SF 9–11 only)</div>
                                </div>
                            </div>
                        </div>

                        <!-- Source info — populated dynamically -->
                        <div class="sect">
                            <div class="sect-title">Source URLs</div>
                            <div class="info-box" id="localSrcInfo" style="font-size:0.71em; line-height:1.7;"></div>
                        </div>

                    </div>
                </div>
            </div>

            <div id="fenTooltip"></div>
        `;
        document.body.insertAdjacentHTML("beforeend", fullHTML);
        const panel = document.getElementById("enginePanel");
        const computed = window.getComputedStyle(panel);
        panel.style.width = computed.width;
        if (!isMini) panel.style.height = computed.height;
        state.ui = {
            panel: panel,
            header: document.getElementById("panelHeader"),
            minBtn: document.getElementById("minBtn"),
            moveResult: document.getElementById("moveResult"),
            liveOutput: document.getElementById("statusBox"),
            logSent: document.getElementById("sentCommandOutput"),
            logRec: document.getElementById("receivedMessageOutput"),
            delayDisplay: document.getElementById("delayDisplay"),
            btnAnalyze: document.getElementById("btnAnalyze"),
            selMode: document.getElementById("selMode"),
            inpDepth: document.getElementById("inpDepth"),
            inpTime: document.getElementById("inpTime"),
            inpSearch: document.getElementById("inpSearch"),
            chkRun: document.getElementById("chkRun"),
            chkMove: document.getElementById("chkMove"),
            chkQueue: document.getElementById("chkQueue"),
            rowMoveKeybind: document.getElementById("rowMoveKeybind"),
            btnMoveKeybind: document.getElementById("btnMoveKeybind"),
            chkHideAfterMove: document.getElementById("chkHideAfterMove"),
            chkPV: document.getElementById("chkPV"),
            inpPVDepth: document.getElementById("inpPVDepth"),
            inpPVDepthNum: document.getElementById("inpPVDepthNum"),
            chkPVNums: document.getElementById("chkPVNums"),
            chkPVGrad: document.getElementById("chkPVGrad"),
            inpPVStart: document.getElementById("inpPVStart"),
            inpPVEnd: document.getElementById("inpPVEnd"),
            pvSettings: document.getElementById("pvSettings"),
            pvGradSettings: document.getElementById("pvGradSettings"),
            inpMin: document.getElementById("inpMin"),
            inpMax: document.getElementById("inpMax"),
            chkDebug: document.getElementById("chkDebug"),
            debugArea: document.getElementById("debugArea"),
            btnReset: document.getElementById("btnReset"),
            lblMaxDepth: document.getElementById("lblMaxDepth"),
            custBtn: document.getElementById("custBtn"),
            histBtn: document.getElementById("histBtn"),
            localBtn: document.getElementById("localBtn"),
            modal: document.getElementById("modalOv"),
            modalClose: document.getElementById("modalClose"),
            histModal: document.getElementById("histModalOv"),
            histModalClose: document.getElementById("histModalClose"),
            histBody: document.getElementById("histBody"),
            btnClearHist: document.getElementById("btnClearHist"),
            chkHistory: document.getElementById("chkHistory"),
            localModal: document.getElementById("localModalOv"),
            localModalClose: document.getElementById("localModalClose"),
            visType: document.getElementById("visType"),
            visBoxSettings: document.getElementById("visBoxSettings"),
            visArrowSettings: document.getElementById("visArrowSettings"),
            visOutlineSettings: document.getElementById("visOutlineSettings"),
            sliderH: document.getElementById("sliderH"),
            sliderHNum: document.getElementById("sliderHNum"),
            sliderS: document.getElementById("sliderS"),
            sliderSNum: document.getElementById("sliderSNum"),
            sliderL: document.getElementById("sliderL"),
            sliderLNum: document.getElementById("sliderLNum"),
            colorPreview: document.getElementById("colorPreview"),
            inpR: document.getElementById("inpR"),
            inpG: document.getElementById("inpG"),
            inpB: document.getElementById("inpB"),
            inpHex: document.getElementById("inpHex"),
            fenTooltip: document.getElementById("fenTooltip"),
            tabMove: document.getElementById("tabMove"),
            tabTheme: document.getElementById("tabTheme"),
            tabContentMove: document.getElementById("tabContentMove"),
            tabContentTheme: document.getElementById("tabContentTheme"),
            advToggle: document.getElementById("advToggle"),
            advSect: document.getElementById("advSect"),
            visInnerOp: document.getElementById("visInnerOp"),
            visInnerOpNum: document.getElementById("visInnerOpNum"),
            visOuterOp: document.getElementById("visOuterOp"),
            visOuterOpNum: document.getElementById("visOuterOpNum"),
            visBias: document.getElementById("visBias"),
            visBiasNum: document.getElementById("visBiasNum"),
            visArrowOp: document.getElementById("visArrowOp"),
            visArrowOpNum: document.getElementById("visArrowOpNum"),
            visArrowWidth: document.getElementById("visArrowWidth"),
            visArrowWidthNum: document.getElementById("visArrowWidthNum"),
            visOutOp: document.getElementById("visOutOp"),
            visOutOpNum: document.getElementById("visOutOpNum"),
            visOutWidth: document.getElementById("visOutWidth"),
            visOutWidthNum: document.getElementById("visOutWidthNum"),
            visOutGlow: document.getElementById("visOutGlow"),
            visOutGlowRad: document.getElementById("visOutGlowRad"),
            visOutGlowRadNum: document.getElementById("visOutGlowRadNum"),
            btnThemeDark: document.getElementById("btnThemeDark"),
            btnThemeLight: document.getElementById("btnThemeLight"),
            inpMenuOp: document.getElementById("inpMenuOp"),
            inpMenuOpNum: document.getElementById("inpMenuOpNum"),
            colBg: document.getElementById("colBg"),
            colTxt: document.getElementById("colTxt"),
            colBorder: document.getElementById("colBorder"),
            colPrim: document.getElementById("colPrim"),
            selMenuPos: document.getElementById("selMenuPos")
        };
        applyMenuPosition();
        // Init engine status — if already loaded keep it, otherwise auto-load if in local mode
        if (state.localEngine) {
            setEngineStatus("ready", "");
        } else {
            updateLocalSettingsUI();
            if (settings.engineMode === "local" && !state.engineLoadingInProgress) {
                loadLocalEngine();
            }
        }
        // Bindings (all identical to original)
        state.ui.selMode.value = settings.engineMode;
        state.ui.selMenuPos.value = settings.menuPosition;
        state.ui.btnAnalyze.onclick = () => analyze();
        state.ui.btnReset.onclick = resetSettings;
        state.ui.custBtn.onclick = () => (state.ui.modal.style.display = "flex");
        state.ui.modalClose.onclick = () => (state.ui.modal.style.display = "none");
        state.ui.histBtn.onclick = () => { renderHistory(); state.ui.histModal.style.display = "flex"; };
        state.ui.histModalClose.onclick = () => (state.ui.histModal.style.display = "none");
        state.ui.btnClearHist.onclick = () => { if (confirm("Delete all history?")) { state.history = []; GM_setValue("bot_history", []); renderHistory(); } };
        state.ui.localBtn.onclick = () => { loadModelSettings(settings.localModelId); syncLocalSettingsInputs(); updateLocalSettingsUI(); state.ui.localModal.style.display = "flex"; };
        state.ui.localModalClose.onclick = () => (state.ui.localModal.style.display = "none");

        document.getElementById("btnLocalInstall").onclick   = () => { loadLocalEngine(); updateLocalSettingsUI(); };
        document.getElementById("btnLocalReinstall").onclick = () => reinstallEngine();
        document.getElementById("btnLocalUninstall").onclick = () => { if (confirm("Uninstall local engine and clear cache?")) uninstallEngine(); };

        // ── Model selector ─────────────────────────────────────────────────
        const localModelSel = document.getElementById("localModelSel");
        localModelSel.onchange = (e) => {
            const newId = e.target.value;
            stopCarlsenWorker();
            // Shut down any currently running engine
            if (state.localEngine) {
                try { state.localEngine.terminate(); } catch(_) {}
                state.localEngine = null;
            }
            state.engineLoadingInProgress = false;
            saveSetting("localModelId", newId);
            // Load this model's saved per-model settings into working state
            loadModelSettings(newId);
            // Clamp depth to new model's cap
            const m = getEngineById(newId);
            if (settings.depth > m.maxDepth) {
                settings.depth = m.maxDepth;
                saveSetting("depth", m.maxDepth);
                if (state.ui.inpDepth) state.ui.inpDepth.value = m.maxDepth;
            }
            // Refresh all input values in the modal to show this model's settings
            syncLocalSettingsInputs();
            setEngineStatus("not_installed", "");
            updateLocalSettingsUI();
            loadLocalEngine();
        };
        // Populate model info immediately on open
        syncLocalSettingsInputs();
        updateLocalSettingsUI();

        // ── Shared helpers ─────────────────────────────────────────────────
        const sendOpt = (name, val) => {
            if (state.localEngine) state.localEngine.postMessage(`setoption name ${name} value ${val}`);
        };
        // Save a setting scoped to the currently selected model
        const ms = (key, val) => saveModelSetting(key, val);

        // ── Hash ───────────────────────────────────────────────────────────
        document.getElementById("localHashMB").oninput = (e) => {
            const v = parseInt(e.target.value) || 64;
            ms("localHashMB", v); sendOpt("Hash", v);
        };

        // ── Move Overhead ──────────────────────────────────────────────────
        document.getElementById("localMoveOverhead").oninput = (e) => {
            const parsed = Number.parseInt(e.target.value, 10);
            const v = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
            ms("localMoveOverhead", v); sendOpt(getEngineById(settings.localModelId).moveOverheadOptionName || "Move Overhead", v);
        };

        // ── Skill Level (range + number synced) ───────────────────────────
        const skillNum   = document.getElementById("localSkillLevel");
        const skillRange = document.getElementById("localSkillLevelRange");
        const applySkill = (rawValue) => {
            const model = getEngineById(settings.localModelId);
            const min = model.skillMin ?? 0;
            const max = model.skillMax ?? 20;
            const parsed = Number.parseInt(rawValue, 10);
            const value = Math.min(max, Math.max(min, Number.isFinite(parsed) ? parsed : min));
            skillNum.value = value;
            skillRange.value = value;
            ms("localSkillLevel", value);
            sendOpt(model.skillOptionName || "Skill Level", value);
        };
        skillNum.oninput = (e) => applySkill(e.target.value);
        skillRange.oninput = (e) => applySkill(e.target.value);

        // ── Elo Limit ──────────────────────────────────────────────────────
        const limitChk = document.getElementById("localLimitStrength");
        const eloRow   = document.getElementById("localEloRow");
        const eloInp   = document.getElementById("localElo");
        limitChk.onchange = (e) => {
            ms("localLimitStrength", e.target.checked);
            eloRow.style.display = e.target.checked ? "flex" : "none";
            sendOpt("UCI_LimitStrength", e.target.checked);
        };
        eloInp.oninput = (e) => {
            const v = Math.min(3190, Math.max(1320, parseInt(e.target.value)||1320));
            ms("localElo", v); sendOpt("UCI_Elo", v);
        };

        // ── Advanced toggle ────────────────────────────────────────────────
        const localAdvToggle = document.getElementById("localAdvToggle");
        const localAdvSect   = document.getElementById("localAdvSect");
        localAdvToggle.onclick = () => {
            const open = localAdvSect.style.display === "none" || localAdvSect.style.display === "";
            localAdvSect.style.display = open ? "flex" : "none";
            localAdvToggle.innerText   = open ? "▲ Advanced Options" : "▼ Advanced Options";
        };

        // ── WDL ────────────────────────────────────────────────────────────
        document.getElementById("localShowWDL").onchange = (e) => {
            ms("localShowWDL", e.target.checked); sendOpt("UCI_ShowWDL", e.target.checked);
        };

        // ── Min Thinking Time ──────────────────────────────────────────────
        document.getElementById("localMinThinkingTime").oninput = (e) => {
            const v = parseInt(e.target.value) || 20;
            ms("localMinThinkTime", v); sendOpt("Minimum Thinking Time", v);
        };

        // ── Slow Mover ─────────────────────────────────────────────────────
        document.getElementById("localSlowMover").oninput = (e) => {
            const v = Math.min(1000, Math.max(10, parseInt(e.target.value)||100));
            ms("localSlowMover", v); sendOpt("Slow Mover", v);
        };

        // ── Contempt ────────────────────────────────────────────────────────
        {
            const contemptInp = document.getElementById("localContempt");
            if (contemptInp) contemptInp.oninput = (e) => {
                const v = Math.min(100, Math.max(-100, parseInt(e.target.value) || 0));
                ms("localContempt", v); sendOpt("Contempt", v);
            };
        }

        const toggleMin = () => {
            const isMini = state.ui.panel.classList.toggle("minified");
            saveSetting("isMini", isMini);
            state.ui.minBtn.innerHTML = isMini ? `<img src="${STOCKFISH_ICON}">` : "▼";
        };
        state.ui.minBtn.onclick = (e) => { e.stopPropagation(); toggleMin(); };
        state.ui.panel.onclick = (e) => { if (state.ui.panel.classList.contains("minified")) toggleMin(); };
        if (isMini) state.ui.minBtn.innerHTML = `<img src="${STOCKFISH_ICON}">`;
        const bind = (el, key, type = "val") => {
            if (!el) return;
            el.addEventListener(type === "chk" ? "change" : "input", (e) => {
                const val = type === "chk" ? e.target.checked : type === "num" ? parseFloat(e.target.value) : e.target.value;
                saveSetting(key, val);
                if (key === "autoMove" && val === !0) triggerAutoMove();
                if (key === "autoQueue") toggleAutoQueue();
                if (key === "hideAfterMove" && val === !0) { Visuals.removeByType('history'); Visuals.removeByType('analysis'); PV.clear(); }
                if (["innerOpacity","outerOpacity","gradientBias","arrowOpacity","arrowWidth","visualOutlineWidth","visualOutlineOpacity","visualOutlineGlow","visualOutlineGlowRadius"].includes(key) && state.currentBestMove) {
                    Visuals.removeByType('history');
                    Visuals.add(state.currentBestMove, 'history');
                }
                if (["themeBg","themeText","themeBorder","themePrimary","menuOpacity"].includes(key)) applyTheme();
                updateUI();
            });
        };
        const bindSlider = (rangeEl, numEl, key, isPct = false) => {
            if (!rangeEl || !numEl) return;
            rangeEl.oninput = () => {
                let val = parseFloat(rangeEl.value);
                saveSetting(key, val);
                numEl.value = isPct ? Math.round(val * 100) : val;
                if (key === "menuOpacity") applyTheme();
                if (state.currentBestMove) { Visuals.removeByType('history'); Visuals.add(state.currentBestMove, 'history'); }
            };
            numEl.oninput = () => {
                let val = parseFloat(numEl.value);
                if (isPct) val /= 100;
                saveSetting(key, val);
                rangeEl.value = val;
                if (key === "menuOpacity") applyTheme();
                if (state.currentBestMove) { Visuals.removeByType('history'); Visuals.add(state.currentBestMove, 'history'); }
            };
        };
        state.ui.selMenuPos.onchange = (e) => { saveSetting("menuPosition", e.target.value); applyMenuPosition(); };
        state.ui.header.onmousedown = (e) => {
            if (e.target.id === "minBtn" || e.target.id === "btnReset") return;
            if (state.ui.panel.classList.contains("minified")) return;
            if (settings.menuPosition !== 'custom') { saveSetting("menuPosition", 'custom'); state.ui.selMenuPos.value = 'custom'; }
            e.preventDefault();
            const startX = e.clientX - state.ui.panel.offsetLeft;
            const startY = e.clientY - state.ui.panel.offsetTop;
            const onMove = (mv) => {
                let x = mv.clientX - startX, y = mv.clientY - startY;
                x = Math.max(0, Math.min(x, window.innerWidth - state.ui.panel.offsetWidth));
                y = Math.max(0, Math.min(y, window.innerHeight - state.ui.panel.offsetHeight));
                state.ui.panel.style.left = x + "px"; state.ui.panel.style.top = y + "px";
                state.ui.panel.style.right = "auto"; state.ui.panel.style.bottom = "auto";
                saveSetting("pX", x); saveSetting("pY", y);
            };
            document.addEventListener("mousemove", onMove);
            document.onmouseup = () => document.removeEventListener("mousemove", onMove);
        };
        new ResizeObserver(() => {
            if (!state.ui.panel.classList.contains("minified")) {
                saveSetting("panelW", state.ui.panel.style.width);
                saveSetting("panelH", state.ui.panel.style.height);
            }
        }).observe(state.ui.panel);
        state.ui.selMode.onchange = (e) => {
            saveSetting("engineMode", e.target.value);
            state.isThinking = false;
            if (settings.engineMode === "local") {
                // Auto-load immediately when switching to local
                if (!state.localEngine && !state.engineLoadingInProgress) {
                    loadLocalEngine();
                }
            } else {
                // Switching away from local — kill thinking but keep engine warm
                if (state.currentCloudRequest) {
                    try { state.currentCloudRequest.abort(); } catch(_) {}
                    state.currentCloudRequest = null;
                }
            }
            updateUI();
        };
        state.ui.chkDebug.onchange = (e) => { saveSetting("debugLogs", e.target.checked); updateUI(); };
        const durSlider = document.getElementById("visDuration");
        const durText = document.getElementById("visDurationText");
        const rowFade = document.getElementById("rowFadeOut");
        const chkFade = document.getElementById("chkFadeOut");
        const sliderToSeconds = (val) => { if (val <= 0) return -1; if (val >= 100) return 0; return Math.round((59.9 * Math.pow((val-1)/98,2)+0.1)*10)/10; };
        const secondsToSlider = (secs) => { if (secs === -1) return 0; if (secs === 0) return 100; return Math.round(Math.sqrt((secs-0.1)/59.9)*98)+1; };
        durSlider.value = secondsToSlider(settings.visualDuration);
        chkFade.checked = settings.visualFadeOut;
        const updateDurUI = () => {
            const val = parseInt(durSlider.value);
            const isNative = settings.visualType === "nativeArrow";
            if (val >= 100) { durText.innerText = "Forever"; if(rowFade) rowFade.style.display = "none"; saveSetting("visualDuration", 0); }
            else if (val <= 0) { durText.innerText = "Disabled"; if(rowFade) rowFade.style.display = "none"; saveSetting("visualDuration", -1); }
            else { const secs = sliderToSeconds(val); durText.innerText = secs.toFixed(1) + "s"; if(rowFade) rowFade.style.display = isNative ? "none" : "flex"; saveSetting("visualDuration", secs); }
        };
        durSlider.oninput = updateDurUI;
        chkFade.onchange = (e) => saveSetting("visualFadeOut", e.target.checked);
        updateDurUI();
        state.ui.visType.onchange = (e) => { saveSetting("visualType", e.target.value); toggleVisualInputs(); Visuals.removeByType('history'); if (state.currentBestMove) Visuals.add(state.currentBestMove, 'history'); };
        function toggleVisualInputs() {
            state.ui.visBoxSettings.style.display = "none";
            state.ui.visArrowSettings.style.display = "none";
            state.ui.visOutlineSettings.style.display = "none";

            const isNative = settings.visualType === "nativeArrow";
            const rowDur = document.getElementById("rowDuration");
            const sectColor = document.getElementById("sectHighlightColor");
            const sectAdv = document.getElementById("sectAdvancedVis");

            if (rowDur) rowDur.style.display = isNative ? "none" : "flex";
            if (sectColor) sectColor.style.display = isNative ? "none" : "flex";
            if (sectAdv) sectAdv.style.display = isNative ? "none" : "block";

            updateDurUI(); // Update fade out visibility based on the new logic

            if (!isNative) {
                if (settings.visualType === "arrow") state.ui.visArrowSettings.style.display = "block";
                else if (settings.visualType === "outline") state.ui.visOutlineSettings.style.display = "block";
                else state.ui.visBoxSettings.style.display = "block";
            }
        }
        state.ui.visType.value = settings.visualType;
        toggleVisualInputs();
        state.ui.tabMove.onclick = () => { state.ui.tabMove.classList.add("active"); state.ui.tabTheme.classList.remove("active"); state.ui.tabContentMove.style.display = "block"; state.ui.tabContentTheme.style.display = "none"; };
        state.ui.tabTheme.onclick = () => { state.ui.tabTheme.classList.add("active"); state.ui.tabMove.classList.remove("active"); state.ui.tabContentTheme.style.display = "block"; state.ui.tabContentMove.style.display = "none"; };
        state.ui.advToggle.onclick = () => { const isH = state.ui.advSect.style.display==="none"; state.ui.advSect.style.display = isH?"block":"none"; state.ui.advToggle.innerText = isH?"▲ Advanced Visual Settings":"▼ Advanced Visual Settings"; };
        state.ui.btnThemeDark.onclick = () => {
            state.ui.colBg.value="#222222"; state.ui.colTxt.value="#eeeeee"; state.ui.colBorder.value="#444444"; state.ui.colPrim.value="#81b64c";
            ["themeBg","themeText","themeBorder","themePrimary"].forEach(k => saveSetting(k, k==="themeBg"?"#222222":k==="themeText"?"#eeeeee":k==="themeBorder"?"#444444":"#81b64c"));
            applyTheme();
        };
        state.ui.btnThemeLight.onclick = () => {
            state.ui.colBg.value="#f0f0f0"; state.ui.colTxt.value="#222222"; state.ui.colBorder.value="#cccccc"; state.ui.colPrim.value="#81b64c";
            ["themeBg","themeText","themeBorder","themePrimary"].forEach(k => saveSetting(k, k==="themeBg"?"#f0f0f0":k==="themeText"?"#222222":k==="themeBorder"?"#cccccc":"#81b64c"));
            applyTheme();
        };
        bind(state.ui.inpDepth, "depth", "num"); bind(state.ui.inpTime, "maxThinkingTime", "num");
        bind(state.ui.inpSearch, "searchMoves"); bind(state.ui.chkRun, "autoRun", "chk");
        bind(state.ui.chkMove, "autoMove", "chk"); bind(state.ui.chkQueue, "autoQueue", "chk");
        // Toggle the visibility of the Keybind row when Auto-Move is checked/unchecked
        state.ui.chkMove.addEventListener("change", (e) => {
            state.ui.rowMoveKeybind.style.display = e.target.checked ? "none" : "flex";
        });

        // Handle recording the user's keystroke
        if (state.ui.btnMoveKeybind) {
            state.ui.btnMoveKeybind.onclick = (e) => {
                e.stopPropagation();
                state.ui.btnMoveKeybind.innerText = "Press key...";

                const keyHandler = (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    document.removeEventListener("keydown", keyHandler, true);

                    let keyName = ev.key;
                    if (keyName === " ") keyName = "Space"; // Format spacebar nicely

                    if (keyName === "Escape") {
                        settings.moveKeybind = "None";
                    } else {
                        settings.moveKeybind = keyName;
                    }

                    saveSetting("moveKeybind", settings.moveKeybind);
                    state.ui.btnMoveKeybind.innerText = settings.moveKeybind;
                };

                // Listen for the very next keydown event
                document.addEventListener("keydown", keyHandler, true);
            };
        }
        bind(state.ui.chkHideAfterMove, "hideAfterMove", "chk"); bind(state.ui.chkPV, "showPVArrows", "chk");
        bindSlider(state.ui.inpPVDepth, state.ui.inpPVDepthNum, "pvDepth", false);
        bind(state.ui.chkPVNums, "pvShowNumbers", "chk"); bind(state.ui.chkPVGrad, "pvCustomGradient", "chk");
        bind(state.ui.inpPVStart, "pvStartColor"); bind(state.ui.inpPVEnd, "pvEndColor");
        bind(state.ui.inpMin, "minDelay", "num"); bind(state.ui.inpMax, "maxDelay", "num");
        bindSlider(state.ui.visInnerOp, state.ui.visInnerOpNum, "innerOpacity", true);
        bindSlider(state.ui.visOuterOp, state.ui.visOuterOpNum, "outerOpacity", true);
        bindSlider(state.ui.visBias, state.ui.visBiasNum, "gradientBias", false);
        bindSlider(state.ui.visArrowOp, state.ui.visArrowOpNum, "arrowOpacity", true);
        bindSlider(state.ui.visArrowWidth, state.ui.visArrowWidthNum, "arrowWidth", false);
        bindSlider(state.ui.visOutOp, state.ui.visOutOpNum, "visualOutlineOpacity", true);
        bindSlider(state.ui.visOutWidth, state.ui.visOutWidthNum, "visualOutlineWidth", false);
        bind(state.ui.visOutGlow, "visualOutlineGlow", "chk");
        bindSlider(state.ui.visOutGlowRad, state.ui.visOutGlowRadNum, "visualOutlineGlowRadius", false);
        bindSlider(state.ui.inpMenuOp, state.ui.inpMenuOpNum, "menuOpacity", true);
        bind(state.ui.colBg, "themeBg"); bind(state.ui.colTxt, "themeText");
        bind(state.ui.colBorder, "themeBorder"); bind(state.ui.colPrim, "themePrimary");
        [state.ui.sliderH, state.ui.sliderS, state.ui.sliderL].forEach(el => {
            el.oninput = () => {
                state.h = parseFloat(state.ui.sliderH.value);
                state.s = parseFloat(state.ui.sliderS.value);
                state.l = parseFloat(state.ui.sliderL.value);
                syncColor();
            };
        });
        if (state.ui.sliderHNum) state.ui.sliderHNum.oninput = (e) => {
            state.h = Math.min(360, Math.max(0, parseFloat(e.target.value) || 0));
            state.ui.sliderH.value = state.h;
            syncColor();
        };
        if (state.ui.sliderSNum) state.ui.sliderSNum.oninput = (e) => {
            state.s = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
            state.ui.sliderS.value = state.s;
            syncColor();
        };
        if (state.ui.sliderLNum) state.ui.sliderLNum.oninput = (e) => {
            state.l = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
            state.ui.sliderL.value = state.l;
            syncColor();
        };
        const applyRgb = () => {
            const r = Math.min(255, Math.max(0, parseInt(state.ui.inpR.value) || 0));
            const g = Math.min(255, Math.max(0, parseInt(state.ui.inpG.value) || 0));
            const b = Math.min(255, Math.max(0, parseInt(state.ui.inpB.value) || 0));
            const hsl = rgbToHsl(r, g, b);
            state.h = hsl.h; state.s = hsl.s; state.l = hsl.l;
            syncColor();
        };
        if (state.ui.inpR) state.ui.inpR.oninput = applyRgb;
        if (state.ui.inpG) state.ui.inpG.oninput = applyRgb;
        if (state.ui.inpB) state.ui.inpB.oninput = applyRgb;
        state.ui.inpHex.oninput = (e) => {
            if (/^#?[0-9A-F]{6}$/i.test(e.target.value)) {
                const hex = e.target.value.startsWith("#") ? e.target.value : "#" + e.target.value;
                const rgb = hexToRgb(hex);
                const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
                state.h = hsl.h; state.s = hsl.s; state.l = hsl.l;
                syncColor();
            }
        };
    }
    function drawFenBoard(fen) {
        let rows = fen.split(" ")[0].split("/"), board = [];
        for (let r of rows) {
            let rowArr = [];
            for (let char of r) {
                if (!isNaN(char)) { for (let k = 0; k < parseInt(char); k++) rowArr.push(""); }
                else rowArr.push(char);
            }
            board.push(rowArr);
        }
        let html = '<div class="fen-board">';
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
            const piece = board[r][c], isDark = (r+c)%2===1;
            const bg = piece ? `style="background-image: url('${PIECE_IMGS[piece]}');"` : "";
            html += `<div class="fen-sq ${isDark ? "dark" : "light"}" ${bg}></div>`;
        }
        return html + "</div>";
    }
    function renderHistory() {
        if (!state.ui.histBody) return;
        state.ui.histBody.innerHTML = "";
        if (state.history.length === 0) { state.ui.histBody.innerHTML = '<tr><td colspan="5" id="histEmpty">No history yet.</td></tr>'; return; }
        [...state.history].reverse().forEach((item, index) => {
            const tr = document.createElement("tr");
            let resClass = item.result === "Win" ? "hist-win" : item.result === "Loss" ? "hist-loss" : "hist-draw";
            tr.innerHTML = `
                <td>${item.date}</td>
                <td style="font-weight:bold; color:${item.color === "White" ? "#ffffff" : "#888888"};">${item.color || "N/A"}</td>
                <td class="${resClass}">${item.result}</td>
                <td>${item.myTime} / ${item.oppTime}</td>
                <td class="hist-fen" data-fen="${item.fen}">${item.fen}</td>
                <td><button class="btn-del" data-idx="${state.history.length - 1 - index}">✕</button></td>`;
            state.ui.histBody.appendChild(tr);
        });
        document.querySelectorAll(".btn-del").forEach((btn) => {
            btn.onclick = (e) => { const idx = parseInt(e.target.dataset.idx); state.history.splice(idx, 1); GM_setValue("bot_history", state.history); renderHistory(); };
        });
        document.querySelectorAll(".hist-fen").forEach((el) => {
            el.onmouseenter = (e) => {
                const fen = e.target.getAttribute("data-fen");
                if (fen && state.ui.fenTooltip) {
                    state.ui.fenTooltip.innerHTML = drawFenBoard(fen);
                    state.ui.fenTooltip.style.display = "block";
                    const rect = e.target.getBoundingClientRect();
                    let left = rect.left + 20, top = rect.bottom + 5;
                    if (left + 250 > window.innerWidth) left = window.innerWidth - 260;
                    if (top + 250 > window.innerHeight) top = rect.top - 260;
                    state.ui.fenTooltip.style.left = left + "px"; state.ui.fenTooltip.style.top = top + "px";
                }
            };
            el.onmouseleave = () => { if (state.ui.fenTooltip) state.ui.fenTooltip.style.display = "none"; };
        });
    }
    function checkForGameOver() {
        if (!settings.enableHistory) return;
        const resultEl = document.querySelector(".game-result-component, .game-over-modal-content, .daily-game-footer-game-over");
        if (resultEl) {
            if (state.hasSavedCurrentGameResult) return;
            let fen = sanitizeFEN(getRawBoardFEN());
            let playingAsCode = state.playingAs;
            if (!playingAsCode && state.board?.game?.getPlayingAs) { try { playingAsCode = state.board.game.getPlayingAs(); } catch (e) {} }
            if (playingAsCode !== 1 && playingAsCode !== 2) playingAsCode = 0;
            const playerColor = playingAsCode === 2 ? "Black" : "White";
            if (playingAsCode === 2) {
                let parts = fen.split(" ");
                if (parts.length > 0) { parts[0] = parts[0].split("/").reverse().map((row) => row.split("").reverse().join("")).join("/"); fen = parts.join(" "); }
            }
            const clockBot = document.querySelector(".clock-bottom .clock-time-monospace, .clock-bottom");
            const clockTop = document.querySelector(".clock-top .clock-time-monospace, .clock-top");
            let myTime = clockBot ? clockBot.innerText : "N/A";
            let oppTime = clockTop ? clockTop.innerText : "N/A";
            let simpleRes = "Draw";
            const mainMsg = resultEl.querySelector(".game-result-main-message, .game-over-header-title");
            const subMsgEl = resultEl.querySelector(".game-result-sub-message, .game-over-header-subtitle");
            const fullText = ((mainMsg ? mainMsg.innerText : resultEl.innerText.split("\n")[0]) + " " + (subMsgEl ? subMsgEl.innerText : "")).toLowerCase();
            if (resultEl.classList.contains("game-result-win")) simpleRes = "Win";
            else if (resultEl.classList.contains("game-result-loss")) simpleRes = "Loss";
            else if (resultEl.classList.contains("game-result-draw")) simpleRes = "Draw";
            else if (fullText.includes("you won")) simpleRes = "Win";
            else if (fullText.includes("you lost")) simpleRes = "Loss";
            else if (playingAsCode === 1 && fullText.includes("white won")) simpleRes = "Win";
            else if (playingAsCode === 1 && fullText.includes("black won")) simpleRes = "Loss";
            else if (playingAsCode === 2 && fullText.includes("black won")) simpleRes = "Win";
            else if (playingAsCode === 2 && fullText.includes("white won")) simpleRes = "Loss";
            state.history.push({ date: new Date().toLocaleString(), color: playerColor, result: simpleRes, fen, myTime, oppTime, id: Date.now() });
            if (state.history.length > 200) state.history.shift();
            GM_setValue("bot_history", state.history);
            state.hasSavedCurrentGameResult = !0;
            if (state.ui.histModal && state.ui.histModal.style.display !== "none") renderHistory();
        } else {
            state.hasSavedCurrentGameResult = !1;
        }
    }
    function enforceBounds() {
        if (state.ui.panel) {
            const rect = state.ui.panel.getBoundingClientRect();
            if (rect.right > window.innerWidth) state.ui.panel.style.width = window.innerWidth - rect.left + "px";
            if (rect.bottom > window.innerHeight) state.ui.panel.style.height = window.innerHeight - rect.top + "px";
            if (rect.left < 0) state.ui.panel.style.left = "0px";
            if (rect.top < 0) state.ui.panel.style.top = "0px";
        }
        requestAnimationFrame(enforceBounds);
    }
    requestAnimationFrame(enforceBounds);
    function updateUI() {
        if (!state.ui.panel) return;
        document.body.classList.remove("mode-cloud", "mode-local", "mode-sfonline");
        document.body.classList.add(`mode-${settings.engineMode}`);
        if (state.ui.debugArea) state.ui.debugArea.style.display = settings.debugLogs ? "flex" : "none";
        let maxD = 18;
        if (settings.engineMode === "local") maxD = getEngineById(settings.localModelId || "sf18_05").maxDepth;
        else if (settings.engineMode === "sfonline") maxD = 15;
        if (state.ui.lblMaxDepth) state.ui.lblMaxDepth.innerText = maxD;
        if (state.ui.inpDepth) state.ui.inpDepth.max = maxD;
        if (state.ui.inpPVDepth) state.ui.inpPVDepth.max = 45;
        if (state.ui.pvSettings) state.ui.pvSettings.style.display = settings.showPVArrows ? "flex" : "none";
        if (state.ui.pvGradSettings) state.ui.pvGradSettings.style.display = settings.pvCustomGradient ? "flex" : "none";
        if (state.ui.btnAnalyze) state.ui.btnAnalyze.disabled = state.isThinking;
        if (state.ui.moveResult) state.ui.moveResult.innerHTML = state.lastMoveResult;
        if (state.ui.liveOutput) state.ui.liveOutput.innerHTML = state.lastLiveResult;
        if (state.ui.delayDisplay) state.ui.delayDisplay.innerText = `Delay: ${state.calculatedDelay}s`;
        if (state.ui.logSent) state.ui.logSent.innerText = state.lastPayload;
        if (state.ui.logRec) state.ui.logRec.innerText = state.lastResponse;
        if (document.activeElement !== state.ui.inpDepth) state.ui.inpDepth.value = settings.depth;
    }
    function mainLoop() {
        state.board = document.querySelector(CONFIG.BOARD_SEL);
        EvalBar.create();
        EvalBar.updatePosition();
        if (state.board?.game) {
            const observedFen = getRawBoardFEN();
            if (observedFen) recordCarlsenPosition(observedFen);
        }
        if (state.board?.game && settings.autoRun) {
            const raw = getRawBoardFEN();
            if (raw) {
                const clean = sanitizeFEN(raw);
                if (settings.hideAfterMove && state.lastSeenFEN && clean !== state.lastSeenFEN) {
                    Visuals.removeByType('history'); Visuals.removeByType('analysis'); PV.clear();
                }
                state.lastSeenFEN = clean;
                const isTurn = state.board.game.getTurn() === state.board.game.getPlayingAs();
                if (isTurn && clean !== state.lastSanitizedBoardFEN) analyze(settings.depth);
            }
        }
        if (!state.ui.panel) createUI();
        if (state.board?.game?.getPlayingAs) {
            try { const pa = state.board.game.getPlayingAs(); if (pa === 1 || pa === 2) state.playingAs = pa; } catch (e) {}
        }
        if (state.board?.game && settings.autoRun) {
            const raw = getRawBoardFEN();
            if (raw) {
                const clean = sanitizeFEN(raw);
                const isTurn = state.board.game.getTurn() === state.board.game.getPlayingAs();
                if (isTurn && clean !== state.lastSanitizedBoardFEN) analyze(settings.depth);
            }
        }
        checkForGameOver();
        updateUI();
    }
    // --- GLOBAL KEYBIND LISTENER ---
    document.addEventListener("keydown", (e) => {
        // Stop if Auto-Move is ON, or if no keybind is set
        if (settings.autoMove || !settings.moveKeybind || settings.moveKeybind === "None") return;

        // Prevent triggering if the user is typing in chat or a text box
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

        let keyName = e.key === " " ? "Space" : e.key;

        // If the pressed key matches the saved keybind
        if (keyName.toLowerCase() === settings.moveKeybind.toLowerCase()) {
            if (!state.board?.game || !state.currentBestMove) return;

            // Validate that it's actually our turn to avoid breaking the client
            const turn = state.board.game.getTurn();
            const playingAs = state.board.game.getPlayingAs();

            if (turn === playingAs) {
                e.preventDefault(); // Stop page scrolling if using Space/Arrows
                playMove(state.currentBestMove);
            }
        }
    });
    // --- END GLOBAL KEYBIND LISTENER ---

    setInterval(mainLoop, CONFIG.LOOP_MS);
})();
