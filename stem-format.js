/* BMSOM World: tidy question text in every Samplex and USMLE bank.
   Source PDFs wrap lines mid-sentence and keep lab panels as loose lines.
   This only changes how a question looks: text, keys, IDs and progress stay.
   - joins lines that were wrapped mid-sentence (and words split by a line-end hyphen)
   - turns runs of lab values into a table: test, result, normal range
   - writes units with superscripts (μm³, /mm³, kg/m²)
   - stops the browser from splitting words with hyphens */
(function () {
  'use strict';
  if (window.__bmsomStemFormat) return; window.__bmsomStemFormat = true;

  var STEM = '.usQ,.sxQ';
  var TEXT = '.usOpts,.usWhy,.usXp,.usRat,.sxOpts,.sxWhy,.sxXp,.sxRat';
  var css = [
    '.usQ,.usWhy,.usXp,.usRat,.sxQ,.sxWhy,.sxXp,.sxRat,.sxGItem{-webkit-hyphens:manual!important;hyphens:manual!important}',
    '.bmLabWrap{overflow-x:auto;margin:8px 0 10px;text-align:left}',
    '.bmLab{border-collapse:collapse;font-size:.94em;line-height:1.4;text-align:left;min-width:60%}',
    '.bmLab th,.bmLab td{padding:4px 16px 4px 0;border-bottom:1px solid rgba(127,127,127,.28);vertical-align:top;text-align:left}',
    '.bmLab th{font-size:.82em;font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.75}',
    '.bmLab td.bmLabV{font-weight:700;white-space:nowrap}',
    '.bmLab td.bmLabN{opacity:.8;white-space:nowrap}',
    '.bmLab tr.bmLabG td{font-weight:700;padding-top:9px;border-bottom:0;opacity:.9}',
    '.bmLab td.bmLabT{padding-left:0}',
    '.bmLab tr.bmLabG+tr td.bmLabT,.bmLab tr.bmLabIn td.bmLabT{padding-left:14px}'
  ].join('');
  var st = document.createElement('style'); st.id = 'bmStemFormatCss'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var box = document.createElement('div');
  function textOf(html) { box.innerHTML = html; return (box.textContent || '').replace(/\u00a0/g, ' '); }

  /* Units: superscripts only where they are plainly exponents. */
  function supText(s) {
    return s
      .replace(/([A-Za-z]{2,})- (?!(?:and|or|to|through|vs)\b)([a-z]{2,})/g, '$1-$2')
      .replace(/(^|[\s\/(\d])(μm|µm|mm|cm|dm|km|nm)([23])(?![0-9A-Za-z])/g, '$1$2\u2063$3')
      .replace(/(kg\/m|g\/m|mL\/m|L\/min\/m|\/m)2(?![0-9A-Za-z])/g, '$1\u20632');
  }
  function supHtml(s) { return s.replace(/\u2063([23])/g, '<sup>$1</sup>'); }
  function units(s) { return supHtml(esc(supText(s))); }

  var STOP = /\b(is|are|was|were|be|been|of|to|at|and|or|with|by|than|for|from|in|on|the|a|an|shows?|showed|reveals?|revealed|has|had|have|her|his|their|about|approximately|nearly|over|under|after|before|during|every|each|per|weighs|measures|measured)$/i;
  var WORDVAL = /^(markedly|mildly|slightly|moderately|severely)?\s*(increased|decreased|elevated|normal|positive|negative|none|absent|present|low|high|undetectable|detectable|within normal limits|trace|\d\+|[1-4]\+)\b/i;
  function row(t) {
    t = t.trim();
    if (!t || t.length > 100 || /\|/.test(t)) return null;
    var c = /^([A-Za-zα-ωΑ-Ωµμ][^:\n]{1,52}):\s+(\S[^:]*)$/.exec(t);
    if (c && !/^[<>≤≥~]?\s*[-+−]?\d/.test(c[2]) && !WORDVAL.test(c[2])) {
      var cl = c[1].trim();
      if (c[2].length <= 25 && c[2].split(/\s+/).length <= 3 && !/[.;!?]\s/.test(cl) && !STOP.test(cl) && cl.split(/\s+/).length <= 6) return { label: cl, val: c[2].trim().replace(/[.;,]$/, ''), range: '' };
      return null;
    }
    var m = /^([A-Za-zα-ωΑ-Ωµμ][^\n]{0,52}?)(?::\s*|\s+)([<>≤≥~]?\s*[-+−]?\d[\s\S]*|(?:markedly|mildly|slightly|moderately|severely|increased|decreased|elevated|normal|positive|negative|none|absent|present|low|high|undetectable|trace|within)\b[\s\S]*)$/i.exec(t);
    if (!m) return null;
    var label = m[1].trim().replace(/[:\s]+$/, ''), val = m[2].trim();
    if (!label || /[.;!?]\s/.test(label) || /[.;!?]$/.test(label) || STOP.test(label)) return null;
    if (label.split(/\s+/).length > 7) return null;
    if (/\b(is|are|was|were|has|had|have|shows?|showed|of the|because|after|since|who|which)\b/i.test(val)) return null;
    if (val.length > 60) return null;
    if (!/^[<>≤≥~]?\s*[-+−]?\d/.test(val) && !WORDVAL.test(val)) return null;
    /* a sentence that happens to start with a word and a number */
    if (/^(A|An|The|She|He|They|His|Her|This|These|It|In|On|At|After|During|Over|For|One|Two|Three)$/i.test(label)) return null;
    var range = '', r = /\(\s*(?:N|normal|NR|ref(?:erence)?(?:\s*range)?)\s*[=:]?\s*([^)]*)\)\s*$/i.exec(val);
    if (r) { range = r[1].trim(); val = val.slice(0, r.index).trim(); }
    return { label: label, val: val.replace(/[.;,]$/, ''), range: range };
  }
  function head(t) {
    t = t.trim();
    if (!t || t.length > 42 || /\d/.test(t) || /[.?!]$/.test(t)) return false;
    if (!/^[A-Z][A-Za-z ,()\/'’-]*:?$/.test(t)) return false;
    if (t.split(/\s+/).length > 5) return false;
    if (/\b(show|shows|showed|include|includes|are|is|were|was|reveal|reveals|revealed|following)\s*:?$/i.test(t)) return false;
    return true;
  }
  function pipeCells(t) {
    if ((t.match(/\|/g) || []).length < 1) return null;
    var c = t.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (s) { return s.trim(); });
    return c.length >= 2 ? c : null;
  }

  function commaRow(t) {
    var m = /^([^:|]{1,40}):\s*(.+)$/.exec(t.trim());
    if (!m || /[.;!?]\s/.test(m[1])) return null;
    var c = m[2].split(/\s*,\s*/);
    if (c.length < 2 || c.some(function (x) { return !x || x.length > 40; })) return null;
    return [m[1].trim()].concat(c);
  }
  function labTable(rows) {
    var hasRange = rows.some(function (r) { return r.range; });
    var h = '<div class="bmLabWrap"><table class="bmLab"><thead><tr><th>Test</th><th>Result</th>' + (hasRange ? '<th>Normal</th>' : '') + '</tr></thead><tbody>';
    var inGroup = false;
    rows.forEach(function (r) {
      if (r.group) { inGroup = true; h += '<tr class="bmLabG"><td colspan="' + (hasRange ? 3 : 2) + '">' + units(r.group.replace(/:$/, '')) + '</td></tr>'; return; }
      h += '<tr' + (inGroup ? ' class="bmLabIn"' : '') + '><td class="bmLabT">' + units(r.label) + '</td><td class="bmLabV">' + units(r.val) + '</td>' + (hasRange ? '<td class="bmLabN">' + units(r.range) + '</td>' : '') + '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function pipeTable(lines) {
    var h = '<div class="bmLabWrap"><table class="bmLab">';
    lines.forEach(function (c, i) {
      var tag = i === 0 ? 'th' : 'td';
      h += (i === 0 ? '<thead>' : i === 1 ? '<tbody>' : '') + '<tr>' + c.map(function (x) { return '<' + tag + '>' + units(x) + '</' + tag + '>'; }).join('') + '</tr>' + (i === 0 ? '</thead>' : '');
    });
    return h + '</tbody></table></div>';
  }

  /* Does line a continue onto line b? */
  function joins(a, b) {
    var ta = a.trim(), tb = b.trim();
    if (!ta || !tb) return false;
    if (/:$/.test(ta)) return false;
    if (/^(\(?[ivxIVX]{1,4}[.)]\s|\(?[A-Ka-k][.)]\s|\(?\d{1,2}[.)]\s|[-•*▪◦‣]\s|(True|False|Statement|Column)\b)/.test(tb)) return false;
    if (/^[a-zμµ(]/.test(tb)) return !/[.?!]$/.test(ta) || /\b(e\.g|i\.e|vs|approx|Dr|Mr|Mrs|Ms|St)\.$/.test(ta);
    if (/[.?!]["”')]?$/.test(ta)) return ta.length >= 70 && !/\?$/.test(ta) && !/^(Which|What|How|Where|When|Why|The most|Each|Select|Choose)\b/.test(tb) && tb.length >= 3;
    return ta.length >= 45 || /[,;–—-]$/.test(ta) || /\b(a|an|the|of|to|and|or|is|are|was|were|with|by|for|in|on|at|from|her|his|their|this|that|than|as|be|has|had|have|per)$/i.test(ta);
  }

  function formatStem(html) {
    var segs = html.split(/<br\s*\/?>/i);
    if (segs.length < 2 && !/\|/.test(html)) return null;
    var items = segs.map(function (h) { var t = textOf(h); return { h: h, t: t, row: row(t), head: head(t), pipe: pipeCells(t) }; });
    var out = [], i = 0, changed = false;
    while (i < items.length) {
      var it = items[i];
      /* pipe tables: two or more lines with the same cell count */
      if (it.pipe) {
        var j = i, list = [];
        while (j < items.length && items[j].pipe && items[j].pipe.length === it.pipe.length) { list.push(items[j].pipe); j++; }
        if (list.length >= 2) { out.push({ table: pipeTable(list) }); i = j; changed = true; continue; }
      }
      /* "Label: a, b, c" rows that share one column count */
      var cg = commaRow(it.t);
      if (cg) {
        var g = i, grid = [];
        while (g < items.length) { var cr = commaRow(items[g].t); if (!cr || cr.length !== cg.length) break; grid.push(cr); g++; }
        if (grid.length >= 3) { out.push({ table: pipeTable(grid) }); i = g; changed = true; continue; }
      }
      /* lab runs: rows, with short section titles between them */
      if (it.row || it.head) {
        var k = i, rows = [], n = 0;
        while (k < items.length) {
          var x = items[k];
          if (x.row) { rows.push(x.row); n++; k++; continue; }
          if (x.head && k + 1 < items.length && (items[k + 1].row || (items[k + 1].head && k + 2 < items.length && items[k + 2].row))) { rows.push({ group: x.t.trim() }); k++; continue; }
          if (!x.t.trim() && k + 1 < items.length && items[k + 1].row && n) { k++; continue; }
          break;
        }
        while (rows.length && rows[rows.length - 1].group) { rows.pop(); k--; }
        if (n >= 2) { out.push({ table: labTable(rows) }); i = k; changed = true; continue; }
      }
      out.push({ h: it.h, t: it.t });
      i++;
    }
    /* join wrapped prose lines */
    var merged = [];
    out.forEach(function (o) {
      var p = merged[merged.length - 1];
      if (p && !p.table && !o.table && joins(p.t, o.t)) {
        var ht = p.h.replace(/\s+$/, ''), tt = p.t.replace(/\s+$/, '');
        if (/[A-Za-z]-$/.test(tt) && /^[a-z]/.test(o.t.trim()) && !/\b(non|anti|self|well|post|pre|co|re|semi|multi|inter|intra|sub|over|under|high|low|long|short|first|second|third|two|three|four|five|six|ten|half|ill)-$/i.test(tt)) {
          p.h = ht.replace(/-$/, '') + o.h.replace(/^\s+/, ''); p.t = tt.replace(/-$/, '') + o.t.replace(/^\s+/, '');
        } else { p.h = ht + ' ' + o.h.replace(/^\s+/, ''); p.t = tt + ' ' + o.t.replace(/^\s+/, ''); }
        changed = true; return;
      }
      merged.push({ h: o.h, t: o.t, table: o.table });
    });
    if (!changed) return null;
    var res = '', prevTable = false;
    merged.forEach(function (m, idx) {
      if (m.table) { res += m.table; prevTable = true; return; }
      if (!m.t.trim() && (prevTable || idx === merged.length - 1)) return;
      res += (idx && !prevTable ? '<br>' : '') + m.h; prevTable = false;
    });
    return res;
  }

  function supNodes(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) {
      if (n.parentNode && /^(SUP|SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(n.parentNode.nodeName)) continue;
      if (/(μm|µm|mm|cm|dm|km|nm)[23](?![0-9A-Za-z])|\/m2(?![0-9A-Za-z])/.test(n.nodeValue)) list.push(n);
    }
    list.forEach(function (node) {
      var s = supText(node.nodeValue);
      if (s === node.nodeValue) return;
      var frag = document.createDocumentFragment();
      s.split(/\u2063([23])/).forEach(function (part, i) {
        if (i % 2) { var sp = document.createElement('sup'); sp.textContent = part; frag.appendChild(sp); }
        else if (part) frag.appendChild(document.createTextNode(part));
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  function doStem(el) {
    if (el.__bmfDone === el.innerHTML) return;
    var num = el.firstElementChild && /(^|\s)(usN|sxN)(\s|$)/.test(el.firstElementChild.className) ? el.firstElementChild : null;
    var numHtml = num ? num.outerHTML : '';
    var rest = num ? el.innerHTML.slice(el.innerHTML.indexOf(numHtml) + numHtml.length) : el.innerHTML;
    try {
      var f = formatStem(rest);
      if (f !== null) el.innerHTML = numHtml + f;
    } catch (e) { /* leave the question as it was */ }
    supNodes(el);
    el.__bmfDone = el.innerHTML;
  }
  function doText(el) {
    if (el.__bmfDone === el.innerHTML) return;
    supNodes(el);
    el.__bmfDone = el.innerHTML;
  }
  var queued = false;
  function run() {
    queued = false;
    document.querySelectorAll(STEM).forEach(doStem);
    document.querySelectorAll(TEXT).forEach(doText);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(run); } }
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true });
  queue();
  window.__bmsomFormatStem = formatStem;
})();
