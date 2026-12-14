// Lightweight SVG charts — no external chart library (zero extra dependency).
// Exposes window.Charts with radar() and bars(), each returning an SVG string.
(function () {
  'use strict';

  // th: optional { utamaThreshold, madyaThreshold } from the settings (defaults 80 / 60)
  function scoreColor(v, th) {
    if (v >= (th ? th.utamaThreshold : 80)) return '#2e7d32';
    if (v >= (th ? th.madyaThreshold : 60)) return '#e0a800';
    return '#c0392b';
  }
  // Domains with no scored KPI have score null: drawn as 0 and labelled "-".
  function val(d) { return typeof d.score === 'number' ? Math.max(0, Math.min(100, d.score)) : 0; }

  // Radar chart for the 6 domains (values 0..100).
  function radar(domains, size) {
    size = size || 300;
    var cx = size / 2, cy = size / 2, R = size / 2 - 46;
    var n = domains.length;
    var rings = [25, 50, 75, 100];
    var parts = [];

    // grid rings
    rings.forEach(function (r) {
      var pts = [];
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        pts.push((cx + R * r / 100 * Math.cos(a)).toFixed(1) + ',' + (cy + R * r / 100 * Math.sin(a)).toFixed(1));
      }
      parts.push('<polygon points="' + pts.join(' ') + '" fill="none" stroke="#e2e8f0" />');
    });

    // axes + labels
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      var ex = cx + R * Math.cos(a), ey = cy + R * Math.sin(a);
      parts.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '" stroke="#e2e8f0" />');
      var lx = cx + (R + 20) * Math.cos(a), ly = cy + (R + 20) * Math.sin(a);
      var anchor = Math.abs(Math.cos(a)) < 0.3 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end');
      parts.push('<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor +
        '" dominant-baseline="middle" font-size="11" fill="#6a7684">' + esc(domains[i].name) + '</text>');
    }

    // data polygon
    var dpts = [];
    for (var j = 0; j < n; j++) {
      var ang = -Math.PI / 2 + j * 2 * Math.PI / n;
      var rr = R * val(domains[j]) / 100;
      dpts.push((cx + rr * Math.cos(ang)).toFixed(1) + ',' + (cy + rr * Math.sin(ang)).toFixed(1));
    }
    parts.push('<polygon points="' + dpts.join(' ') + '" fill="rgba(46,94,140,0.25)" stroke="#2e5e8c" stroke-width="2" />');
    dpts.forEach(function (p) {
      var xy = p.split(',');
      parts.push('<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3" fill="#2e5e8c" />');
    });

    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="100%" height="100%">' + parts.join('') + '</svg>';
  }

  // Horizontal bar chart for domain scores.
  function bars(domains, th) {
    var w = 320, rowH = 30, pad = 90, top = 6;
    var h = domains.length * rowH + top + 18;
    var parts = [];
    // gridlines at 0/50/100
    [0, 50, 100].forEach(function (g) {
      var x = pad + (w - pad - 10) * g / 100;
      parts.push('<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + (h - 14) + '" stroke="#eef2f6" />');
      parts.push('<text x="' + x + '" y="' + (h - 3) + '" text-anchor="middle" font-size="10" fill="#9aa5b1">' + g + '</text>');
    });
    domains.forEach(function (d, i) {
      var y = top + i * rowH + 5;
      var bw = (w - pad - 10) * val(d) / 100;
      parts.push('<text x="' + (pad - 6) + '" y="' + (y + 12) + '" text-anchor="end" font-size="11" fill="#23303e">' + esc(d.name) + '</text>');
      parts.push('<rect x="' + pad + '" y="' + y + '" width="' + Math.max(0, bw).toFixed(1) + '" height="18" rx="3" fill="' + scoreColor(val(d), th) + '" />');
      parts.push('<text x="' + (pad + bw + 5) + '" y="' + (y + 13) + '" font-size="11" fill="#23303e">' + (typeof d.score === 'number' ? d.score.toFixed(1) : '-') + '</text>');
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="100%">' + parts.join('') + '</svg>';
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  window.Charts = { radar: radar, bars: bars, scoreColor: scoreColor };
}());
