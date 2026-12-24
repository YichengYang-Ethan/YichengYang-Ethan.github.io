/* Tooltips, the Wang-transform slider and the game chart. No dependencies. */
(function () {
  'use strict';

  /* ── Tooltip ── */
  var tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  document.body.appendChild(tip);

  function fill(spec) {
    tip.textContent = '';
    spec.split('|').forEach(function (part, i) {
      var row = document.createElement('div');
      if (i === 0) {
        row.className = 'tip-h';
        row.textContent = part;
      } else {
        var cut = part.indexOf('~');
        var b = document.createElement('strong');
        b.textContent = part.slice(0, cut);
        row.appendChild(b);
        row.appendChild(document.createTextNode(' ' + part.slice(cut + 1)));
      }
      tip.appendChild(row);
    });
  }

  function place(x, y) {
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(Math.max(8, x + 14), document.documentElement.clientWidth - w - 8);
    if (x + 14 + w > document.documentElement.clientWidth - 8) left = Math.max(8, x - w - 14);
    var top = y - h - 12 < 8 ? y + 16 : y - h - 12;
    tip.style.left = left + window.scrollX + 'px';
    tip.style.top = top + window.scrollY + 'px';
  }

  function hide() { tip.hidden = true; }

  document.querySelectorAll('[data-tip]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) { fill(el.dataset.tip); place(e.clientX, e.clientY); });
    el.addEventListener('pointerleave', hide);
    el.addEventListener('focus', function () {
      var r = el.getBoundingClientRect();
      fill(el.dataset.tip);
      place(r.left + r.width / 2, r.top + r.height / 3);
    });
    el.addEventListener('blur', hide);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

  /* ── Normal distribution ── */
  function cdf(x) {
    var s = x < 0 ? -1 : 1, z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z);
    var y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
    return 0.5 * (1 + s * y);
  }
  function inv(p) {
    var lo = -6, hi = 6;
    for (var i = 0; i < 50; i++) { var m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  /* ── Slider: how the wedge moves a price ── */
  var slider = document.getElementById('lambda');
  if (slider) {
    var grid = [];
    for (var i = 1; i < 100; i++) grid.push([i / 100, inv(i / 100)]);
    var draw = function () {
      var lam = parseFloat(slider.value);
      document.getElementById('lambda-value').textContent = (lam < 0 ? '\u2212' : '') + Math.abs(lam).toFixed(2);
      document.querySelectorAll('svg[data-wang]').forEach(function (s) {
        var g = s.dataset.wang.split(',').map(Number); /* x0, y0, width, height */
        var d = 'M' + g[0] + ' ' + (g[1] + g[3]);
        grid.forEach(function (q) {
          d += ' L' + (g[0] + q[0] * g[2]).toFixed(1) + ' ' + (g[1] + (1 - cdf(q[1] + lam)) * g[3]).toFixed(1);
        });
        d += ' L' + (g[0] + g[2]) + ' ' + g[1];
        s.querySelector('.wang-curve').setAttribute('d', d);
        s.querySelectorAll('[data-p]').forEach(function (c) {
          var p = parseFloat(c.dataset.p);
          c.setAttribute('cy', (g[1] + (1 - cdf(inv(p) + lam)) * g[3]).toFixed(1));
        });
      });
      [0.1, 0.5, 0.9].forEach(function (p) {
        document.getElementById('price-' + Math.round(p * 100)).textContent = (100 * cdf(inv(p) + lam)).toFixed(1);
      });
    };
    slider.addEventListener('input', draw);
    draw();
  }

  /* ── Game chart: crosshair over three lines ── */
  var src = document.getElementById('game-data');
  if (src) {
    var data = JSON.parse(src.textContent);
    document.querySelectorAll('svg[data-game]').forEach(function (s) {
      var g = s.dataset.game.split(',').map(Number); /* x0, y0, width, height */
      var xh = s.querySelector('.xh'), hit = s.querySelector('.hit'), at = 0;
      function show(i, cx, cy) {
        at = Math.max(0, Math.min(data.length - 1, i));
        var r = data[at], x = g[0] + at / (data.length - 1) * g[2];
        xh.setAttribute('x1', x); xh.setAttribute('x2', x); xh.style.opacity = 1;
        fill(r[0] + ', Illinois ' + r[1] + '\u2013' + r[2] + ' UConn|' + r[3] + '~Kalshi|' + r[4] + '~Polymarket|' + r[5] + '~score model');
        if (cx === undefined) {
          var b = s.getBoundingClientRect(), k = b.width / s.viewBox.baseVal.width;
          cx = b.left + x * k; cy = b.top + b.height / 3;
        }
        place(cx, cy);
      }
      hit.addEventListener('pointermove', function (e) {
        var b = s.getBoundingClientRect(), k = b.width / s.viewBox.baseVal.width;
        show(Math.round(((e.clientX - b.left) / k - g[0]) / g[2] * (data.length - 1)), e.clientX, e.clientY);
      });
      function out() { xh.style.opacity = 0; hide(); }
      hit.addEventListener('pointerleave', out);
      hit.addEventListener('focus', function () { show(at); });
      hit.addEventListener('blur', out);
      hit.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 10 : 2;
        if (e.key === 'ArrowRight') { show(at + step); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { show(at - step); e.preventDefault(); }
      });
    });
  }
})();
