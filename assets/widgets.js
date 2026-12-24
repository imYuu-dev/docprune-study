/* DocPrune 论文精读站 · 教学交互实验室（C307 热身、BTP、QTP、CTP） */
(function () {
  'use strict';

  /* =========================================================================
   * 0. 首页 C307 寻路热身：先思考，再分步看线索与答案
   * ========================================================================= */
  function initWarmupC307() {
    const root = document.getElementById('warmup-c307');
    if (!root) return;

    const rows = Array.from(root.querySelectorAll('tbody tr'));
    const status = root.querySelector('[data-warmup-status]');
    const stepBtns = Array.from(root.querySelectorAll('[data-warmup-mode]'));
    const roomBtns = Array.from(root.querySelectorAll('[data-pick-room]'));

    function clearHighlights() {
      rows.forEach(tr => {
        tr.classList.remove('hl-clue');
        tr.querySelectorAll('td').forEach(td => td.classList.remove('cell-clue', 'cell-answer'));
      });
      stepBtns.forEach(b => b.setAttribute('aria-pressed', 'false'));
    }

    function applyMode(mode) {
      clearHighlights();
      const activeBtn = root.querySelector('[data-warmup-mode="' + mode + '"]');
      if (activeBtn && mode !== 'reset') activeBtn.setAttribute('aria-pressed', 'true');

      if (mode === 'friday') {
        [1, 2].forEach(i => {
          rows[i].classList.add('hl-clue');
          rows[i].children[0].classList.add('cell-clue');
        });
        status.className = 'lab-status';
        status.innerHTML = '<strong>只按 Friday 筛选：</strong>剩下第 2 行和第 3 行，对应两间不同教室（A204 和 C307），还无法确定答案。';
      } else if (mode === 'robotics') {
        [0, 2].forEach(i => {
          rows[i].classList.add('hl-clue');
          rows[i].children[1].classList.add('cell-clue');
        });
        status.className = 'lab-status';
        status.innerHTML = '<strong>只按 Robotics lab 筛选：</strong>剩下第 1 行和第 3 行，同样有两个候选（B112 和 C307），单靠课程名也不够。';
      } else if (mode === 'reveal') {
        rows[2].classList.add('hl-clue');
        rows[2].children[0].classList.add('cell-clue');
        rows[2].children[1].classList.add('cell-clue');
        rows[2].children[2].classList.add('cell-answer');
        status.className = 'lab-status is-keep';
        status.innerHTML = '<strong>答案是 C307（第 3 行最右列）。</strong>关键提醒：把英文问题从头读到尾，里面<strong>根本没有出现 C307</strong>。模型不能只留和问题长得像的词，还必须保住线索到答案格之间的联系。';
      } else {
        status.className = 'lab-status';
        status.textContent = '先别急着看答案：直接点击表中你认为正确的教室编号，或用上方按钮分步拆解你的视线路径。';
      }
    }

    stepBtns.forEach(btn => {
      btn.addEventListener('click', () => applyMode(btn.getAttribute('data-warmup-mode')));
    });

    roomBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const room = btn.getAttribute('data-pick-room');
        clearHighlights();
        if (room === 'C307') {
          applyMode('reveal');
        } else if (room === 'A204') {
          rows[1].classList.add('hl-clue');
          rows[1].children[0].classList.add('cell-clue');
          status.className = 'lab-status is-warn';
          status.innerHTML = '<strong>A204 满足 Friday，但课程是 Computer vision。</strong>如果模型只盯着星期五而忽略了实验课名称，就会停在这一行。';
        } else {
          rows[0].classList.add('hl-clue');
          rows[0].children[1].classList.add('cell-clue');
          status.className = 'lab-status is-warn';
          status.innerHTML = '<strong>B112 满足 Robotics lab，但日期是 Monday。</strong>如果模型只匹配课程名而不核对星期，就会误选这间教室。';
        }
      });
    });
  }

  /* =========================================================================
   * 1. 第 3 章交互实验室 1：文档分块与 BTP（真实逐像素重算 R_i）
   * ========================================================================= */
  function initBtpLab() {
    const root = document.getElementById('lab-btp');
    if (!root) return;

    const MODE_GRAY = 248;
    /* Helper to create deterministic 10x10 (100-pixel) grayscale patch arrays */
    function makePatchPixels(bgCount, darkVals, faintVals) {
      const arr = [];
      for (let i = 0; i < bgCount; i++) {
        /* All within |g - 248| <= 2, strictly < 5 at default tau_e = 5 */
        arr.push(248 + ((i % 3) - 1));
      }
      faintVals.forEach(v => arr.push(v));
      darkVals.forEach(v => arr.push(v));
      while (arr.length < 100) arr.push(248);
      /* Deterministic visual arrangement: place stroke pixels near center */
      const grid = new Array(100).fill(248);
      const nonBg = faintVals.concat(darkVals);
      const bg = arr.slice(0, 100 - nonBg.length);
      const strokeSlots = [
        44, 45, 54, 55, 64, 34, 35, 65, 24, 25, 74, 75,
        43, 53, 63, 46, 56, 66, 33, 36, 23, 26, 73, 76,
        42, 52, 62, 47, 57, 67, 32, 37, 22, 27, 72, 77
      ];
      let bi = 0;
      for (let i = 0; i < 100; i++) grid[i] = bg[bi++ % bg.length];
      nonBg.forEach((val, idx) => {
        const pos = strokeSlots[idx % strokeSlots.length];
        grid[pos] = val;
      });
      return grid;
    }

    /* 12 clickable patches representing a 6x2 crop of timetable (margin + Friday row + C307) */
    const PATCHES = [
      { id: 0, label: '左页边 1', role: '空白页边', pixels: makePatchPixels(100, [], []) },
      { id: 1, label: '表头 Day', role: '清晰深字', pixels: makePatchPixels(76, Array(20).fill(38), [235, 236, 238, 239]) },
      { id: 2, label: '表头空隙', role: '空白间距', pixels: makePatchPixels(99, [232], []) },
      { id: 3, label: 'Session', role: '清晰深字', pixels: makePatchPixels(72, Array(24).fill(34), [234, 236, 238, 240]) },
      { id: 4, label: '表格灰线', role: '浅灰细线', pixels: makePatchPixels(88, [], Array(12).fill(230)) },
      { id: 5, label: '右页边 1', role: '空白页边', pixels: makePatchPixels(100, [], []) },
      { id: 6, label: '左页边 2', role: '空白页边', pixels: makePatchPixels(100, [], []) },
      { id: 7, label: 'Friday', role: '深色线索', pixels: makePatchPixels(70, Array(26).fill(32), [234, 236, 237, 239]) },
      { id: 8, label: 'Robotics', role: '深色线索', pixels: makePatchPixels(66, Array(30).fill(30), [233, 235, 237, 239]) },
      { id: 9, label: '浅印备注', role: '浅墨字符', pixels: makePatchPixels(84, [], Array(16).fill(232)) },
      {
        id: 10,
        label: 'C307 算例',
        role: '100 像素标准算例（含 5 笔画）',
        /* EXACT 95 background pixels at tau_e=5 (|g-248|<5), 3 dark strokes (42,46,50), 2 anti-aliased edge pixels (236,238) */
        pixels: makePatchPixels(95, [42, 46, 50], [236, 238])
      },
      { id: 11, label: '右页边 2', role: '空白页边', pixels: makePatchPixels(100, [], []) }
    ];

    let selectedId = 10;
    let tauE = 5;
    let tauBgPct = 90; /* stored as integer 70..100 for exact 0.90 / 0.95 / 0.98 comparison */

    const patchGrid = root.querySelector('[data-btp-patches]');
    const pixelGrid = root.querySelector('[data-btp-pixels]');
    const tauESlider = root.querySelector('#btp-tau-e');
    const tauBgSlider = root.querySelector('#btp-tau-bg');
    const tauEVal = root.querySelector('[data-btp-tau-e-val]');
    const tauBgVal = root.querySelector('[data-btp-tau-bg-val]');
    const readout = root.querySelector('[data-btp-readout]');
    const summaryBar = root.querySelector('[data-btp-summary]');

    function calcPatch(patch) {
      let bgMatch = 0;
      const flags = patch.pixels.map(g => {
        const isBg = Math.abs(g - MODE_GRAY) < tauE;
        if (isBg) bgMatch++;
        return isBg;
      });
      const keep = bgMatch <= tauBgPct; /* Exact Eq. 4: R_i <= tau_bg */
      return { bgMatch, ratio: bgMatch / 100, keep, flags };
    }

    function render() {
      tauEVal.textContent = String(tauE);
      tauBgVal.textContent = (tauBgPct / 100).toFixed(2);

      let keptPatches = 0;
      patchGrid.innerHTML = '';
      PATCHES.forEach(p => {
        const res = calcPatch(p);
        if (res.keep) keptPatches++;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btp-patch-btn ' + (res.keep ? 'is-kept' : 'is-pruned') + (p.id === selectedId ? ' is-selected' : '');
        btn.setAttribute('aria-pressed', String(p.id === selectedId));
        btn.innerHTML = '<span>' + p.label + '</span><span class="patch-r">R=' + res.ratio.toFixed(2) + '</span>';
        btn.addEventListener('click', () => {
          selectedId = p.id;
          render();
        });
        patchGrid.appendChild(btn);
      });

      const cur = PATCHES[selectedId];
      const curRes = calcPatch(cur);
      pixelGrid.innerHTML = '';
      cur.pixels.forEach((g, idx) => {
        const cell = document.createElement('div');
        cell.className = 'px-cell ' + (curRes.flags[idx] ? 'px-bg' : 'px-fg');
        cell.style.backgroundColor = 'rgb(' + g + ',' + g + ',' + g + ')';
        cell.title = '像素 #' + (idx + 1) + '：灰度 ' + g + '，与众数差 ' + Math.abs(g - MODE_GRAY) + (curRes.flags[idx] ? '（判为背景）' : '（判为前景）');
        pixelGrid.appendChild(cell);
      });

      const tauBgStr = (tauBgPct / 100).toFixed(2);
      const eqBoundary = curRes.bgMatch === tauBgPct;
      readout.className = 'lab-status ' + (curRes.keep ? 'is-keep' : 'is-drop');
      readout.innerHTML =
        '<strong>当前选中：' + cur.label + '（' + cur.role + '）</strong><br>' +
        '整页灰度众数 <code>m = 248</code>，当前容差 <code>τ_e = ' + tauE + '</code>：100 个像素中有 <strong>' + curRes.bgMatch + '</strong> 个满足 <code>|灰度 − 248| &lt; ' + tauE + '</code>，所以背景比例 <strong>R = ' + curRes.ratio.toFixed(2) + '</strong>。<br>' +
        '按论文式 (4) 判据 <code>R ≤ τ_bg</code>（当前上限 <code>' + tauBgStr + '</code>）：' +
        '<strong>' + curRes.ratio.toFixed(2) + (curRes.keep ? ' ≤ ' : ' > ') + tauBgStr + ' → ' +
        (curRes.keep ? (eqBoundary ? '保留（恰好等于阈值，按式 4 保留）' : '保留（判定为前景内容）') : '删除（判定为背景块）') + '</strong>。';

      summaryBar.textContent = '当前 12 个示意图像块中：保留 ' + keptPatches + ' 块，删除 ' + (PATCHES.length - keptPatches) + ' 块。';
    }

    tauESlider.addEventListener('input', () => {
      tauE = Number(tauESlider.value);
      render();
    });
    tauBgSlider.addEventListener('input', () => {
      tauBgPct = Math.round(Number(tauBgSlider.value) * 100);
      render();
    });

    root.querySelectorAll('[data-btp-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.getAttribute('data-btp-preset');
        selectedId = 10;
        tauE = 5;
        tauESlider.value = '5';
        if (preset === '0.90') tauBgPct = 90;
        else if (preset === '0.95') tauBgPct = 95;
        else if (preset === '0.98') tauBgPct = 98;
        else if (preset === 'faint') {
          selectedId = 9;
          tauE = 20;
          tauESlider.value = '20';
          tauBgPct = 90;
        } else {
          tauBgPct = 90;
        }
        tauBgSlider.value = (tauBgPct / 100).toFixed(2);
        render();
      });
    });

    render();
  }

  /* =========================================================================
   * 2. 第 3 章交互实验室 2：QTP 相关性地图（换题、真实向量手算、插值平滑与远列风险）
   * ========================================================================= */
  function initQtpLab() {
    const root = document.getElementById('lab-qtp');
    if (!root) return;

    /* 4D unit vectors: [Monday线索, Friday线索, Robotics线索, 通用/非问题词] */
    const VEC = {
      Monday: [0.96, 0.00, 0.00, 0.28],
      Friday: [0.00, 0.96, 0.00, 0.28],
      Robotics: [0.00, 0.00, 0.96, 0.28],
      Vision: [0.00, 0.00, 0.28, 0.96],
      Neutral: [0.00, 0.00, 0.00, 1.00]
    };

    const QUESTIONS = {
      friday: {
        text: 'Which room is the robotics lab in on Friday?',
        zh: '周五的机器人实验课在哪间教室？',
        answerText: 'C307',
        answerRow: 2,
        tokens: [
          { word: 'Friday', vec: [0, 1, 0, 0] },
          { word: 'robotics lab', vec: [0, 0, 1, 0] }
        ]
      },
      monday: {
        text: 'Which room is the robotics lab in on Monday?',
        zh: '周一的机器人实验课在哪间教室？',
        answerText: 'B112',
        answerRow: 0,
        tokens: [
          { word: 'Monday', vec: [1, 0, 0, 0] },
          { word: 'robotics lab', vec: [0, 0, 1, 0] }
        ]
      }
    };

    const LAYOUTS = {
      narrow: {
        ansCol: 2,
        cols: ['Day', 'Session', 'Room', 'Bldg', 'Instr.', 'Cap.'],
        rows: [
          [
            { text: 'Monday', key: 'Monday' },
            { text: 'Robotics lab', key: 'Robotics' },
            { text: 'B112', key: 'Neutral', isRoom: true },
            { text: 'East', key: 'Neutral' },
            { text: 'Kim', key: 'Neutral' },
            { text: '40', key: 'Neutral' }
          ],
          [
            { text: 'Friday', key: 'Friday' },
            { text: 'Computer vision', key: 'Vision' },
            { text: 'A204', key: 'Neutral', isRoom: true },
            { text: 'North', key: 'Neutral' },
            { text: 'Lee', key: 'Neutral' },
            { text: '50', key: 'Neutral' }
          ],
          [
            { text: 'Friday', key: 'Friday' },
            { text: 'Robotics lab', key: 'Robotics' },
            { text: 'C307', key: 'Neutral', isRoom: true },
            { text: 'West', key: 'Neutral' },
            { text: 'Park', key: 'Neutral' },
            { text: '30', key: 'Neutral' }
          ]
        ]
      },
      wide: {
        ansCol: 5,
        cols: ['Day', 'Session', 'Cap.', 'Bldg', 'Instr.', 'Room'],
        rows: [
          [
            { text: 'Monday', key: 'Monday' },
            { text: 'Robotics lab', key: 'Robotics' },
            { text: '40', key: 'Neutral' },
            { text: 'East', key: 'Neutral' },
            { text: 'Kim', key: 'Neutral' },
            { text: 'B112', key: 'Neutral', isRoom: true }
          ],
          [
            { text: 'Friday', key: 'Friday' },
            { text: 'Computer vision', key: 'Vision' },
            { text: '50', key: 'Neutral' },
            { text: 'North', key: 'Neutral' },
            { text: 'Lee', key: 'Neutral' },
            { text: 'A204', key: 'Neutral', isRoom: true }
          ],
          [
            { text: 'Friday', key: 'Friday' },
            { text: 'Robotics lab', key: 'Robotics' },
            { text: '30', key: 'Neutral' },
            { text: 'West', key: 'Neutral' },
            { text: 'Park', key: 'Neutral' },
            { text: 'C307', key: 'Neutral', isRoom: true }
          ]
        ]
      }
    };

    let qKey = 'friday';
    let layoutKey = 'narrow';
    let stage = 'final'; /* btp | raw | smooth | final */
    let sigma = 1.60;
    let tauQst = 0.25;
    let selR = 2;
    let selC = 2;

    const tableSlot = root.querySelector('[data-qtp-grid]');
    const qPromptEl = root.querySelector('[data-qtp-question]');
    const btpBadgeEl = root.querySelector('[data-qtp-btp-note]');
    const statusEl = root.querySelector('[data-qtp-status]');
    const traceEl = root.querySelector('[data-qtp-trace]');
    const sigmaSlider = root.querySelector('#qtp-sigma');
    const tauSlider = root.querySelector('#qtp-tau');
    const sigmaValEl = root.querySelector('[data-qtp-sigma-val]');
    const tauValEl = root.querySelector('[data-qtp-tau-val]');

    function dot(a, b) {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += a[i] * b[i];
      return s;
    }
    function norm(a) { return Math.sqrt(dot(a, a)); }
    function cosSim(a, b) {
      const denom = norm(a) * norm(b);
      return denom > 0 ? dot(a, b) / denom : 0;
    }

    /* Bilinear upsampling: 3 x C coarse retrieval grid -> 6 x 2C finer QA grid */
    function bilinearUpsample(coarse, outH, outW) {
      const inH = coarse.length;
      const inW = coarse[0].length;
      const out = Array.from({ length: outH }, () => new Array(outW).fill(0));
      for (let y = 0; y < outH; y++) {
        const gy = ((y + 0.5) * inH) / outH - 0.5;
        const y0 = Math.max(0, Math.min(inH - 1, Math.floor(gy)));
        const y1 = Math.max(0, Math.min(inH - 1, y0 + 1));
        const wy = Math.max(0, Math.min(1, gy - y0));
        for (let x = 0; x < outW; x++) {
          const gx = ((x + 0.5) * inW) / outW - 0.5;
          const x0 = Math.max(0, Math.min(inW - 1, Math.floor(gx)));
          const x1 = Math.max(0, Math.min(inW - 1, x0 + 1));
          const wx = Math.max(0, Math.min(1, gx - x0));
          const v00 = coarse[y0][x0];
          const v01 = coarse[y0][x1];
          const v10 = coarse[y1][x0];
          const v11 = coarse[y1][x1];
          out[y][x] = (1 - wy) * ((1 - wx) * v00 + wx * v01) + wy * ((1 - wx) * v10 + wx * v11);
        }
      }
      return out;
    }

    /* 2D Gaussian convolution with reflect boundary (matches official compression.py) */
    function gaussianSmooth(grid, sig) {
      const H = grid.length;
      const W = grid[0].length;
      if (sig < 0.05) return grid.map(r => r.slice());
      const radius = Math.max(1, Math.ceil(sig * 2.5));
      const kernel = [];
      let ksum = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const row = [];
        for (let dx = -radius; dx <= radius; dx++) {
          /* Anisotropic note: keep isotropic 2D Gaussian as in Eq. 6 */
          const v = Math.exp(-0.5 * ((dx * dx + dy * dy) / (sig * sig)));
          row.push(v);
          ksum += v;
        }
        kernel.push(row);
      }
      function reflect(idx, lim) {
        let i = idx;
        while (i < 0 || i >= lim) {
          if (i < 0) i = -i;
          if (i >= lim) i = 2 * lim - 2 - i;
        }
        return i;
      }
      const out = Array.from({ length: H }, () => new Array(W).fill(0));
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          let acc = 0;
          for (let dy = -radius; dy <= radius; dy++) {
            const ry = reflect(y + dy, H);
            for (let dx = -radius; dx <= radius; dx++) {
              const rx = reflect(x + dx, W);
              acc += grid[ry][rx] * kernel[dy + radius][dx + radius];
            }
          }
          out[y][x] = acc / ksum;
        }
      }
      return out;
    }

    function heatColor(val) {
      /* Light-to-medium warm terracotta tint so dark ink #1A1714 keeps > 7:1 contrast */
      const t = Math.max(0, Math.min(1, val));
      const r = Math.round(252 - t * 12);
      const g = Math.round(248 - t * 56);
      const b = Math.round(242 - t * 72);
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    function render() {
      const q = QUESTIONS[qKey];
      const lay = LAYOUTS[layoutKey];
      const nRows = lay.rows.length;
      const nCols = lay.cols.length;
      if (selC >= nCols) selC = nCols - 1;

      sigmaValEl.textContent = sigma.toFixed(2);
      tauValEl.textContent = tauQst.toFixed(2);
      qPromptEl.innerHTML = '<strong>当前问题：</strong>' + q.text + '（' + q.zh + '）';
      btpBadgeEl.textContent = 'BTP 输出（与问题无关）：全部 ' + (nRows * nCols) + ' 个有字单元格保留，页边空白已移除。切换周一/周五时此步输出完全不变。';

      /* 1. Compute raw Eq. 5 cosine sums on coarse 3 x nCols grid */
      const rawGrid = lay.rows.map(row =>
        row.map(cell => {
          const ev = VEC[cell.key];
          return q.tokens.reduce((sum, qt) => sum + cosSim(ev, qt.vec), 0);
        })
      );

      /* 2. Bilinear interpolate 3 x nCols -> 6 x (2*nCols) finer QA grid */
      const alignedGrid = bilinearUpsample(rawGrid, nRows * 2, nCols * 2);

      /* 3. Gaussian smooth on aligned grid + min-max normalization to [0, 1] (matches official compression.py) */
      const smoothedFine = gaussianSmooth(alignedGrid, sigma);
      let minV = Infinity;
      let maxV = -Infinity;
      smoothedFine.forEach(r => r.forEach(v => {
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }));
      const span = maxV - minV > 1e-6 ? maxV - minV : 1;
      const normFine = smoothedFine.map(r => r.map(v => Math.max(0, (v - minV) / span)));

      /* Aggregate 2x2 QA fine cells back per table cell for clean interactive readout */
      const cellAligned = [];
      const cellSmoothed = [];
      for (let r = 0; r < nRows; r++) {
        cellAligned[r] = [];
        cellSmoothed[r] = [];
        for (let c = 0; c < nCols; c++) {
          const aVals = [
            alignedGrid[r * 2][c * 2], alignedGrid[r * 2][c * 2 + 1],
            alignedGrid[r * 2 + 1][c * 2], alignedGrid[r * 2 + 1][c * 2 + 1]
          ];
          const sVals = [
            normFine[r * 2][c * 2], normFine[r * 2][c * 2 + 1],
            normFine[r * 2 + 1][c * 2], normFine[r * 2 + 1][c * 2 + 1]
          ];
          cellAligned[r][c] = aVals.reduce((a, b) => a + b, 0) / 4;
          cellSmoothed[r][c] = sVals.reduce((a, b) => a + b, 0) / 4;
        }
      }

      /* Render interactive table */
      let html = '<table class="qtp-table"><thead><tr>';
      lay.cols.forEach(col => { html += '<th scope="col">' + col + '</th>'; });
      html += '</tr></thead><tbody>';

      let keptCount = 0;
      const ansRow = q.answerRow;
      const ansCol = lay.ansCol;
      const ansScore = cellSmoothed[ansRow][ansCol];
      const ansKept = ansScore >= tauQst;

      for (let r = 0; r < nRows; r++) {
        html += '<tr>';
        for (let c = 0; c < nCols; c++) {
          const cell = lay.rows[r][c];
          const rawS = rawGrid[r][c];
          const smS = cellSmoothed[r][c];
          const keep = smS >= tauQst;
          if (keep) keptCount++;
          const isTargetAns = r === ansRow && c === ansCol;
          const isSel = r === selR && c === selC;

          let bg = '#FAF7F1';
          let subText = '';
          let extraCls = '';
          if (stage === 'btp') {
            bg = '#F1F7F4';
            subText = 'BTP 保留（前景）';
          } else if (stage === 'raw') {
            bg = heatColor(rawS / 1.0);
            subText = '原始 s = ' + rawS.toFixed(2);
          } else if (stage === 'smooth') {
            bg = heatColor(smS);
            subText = "平滑 S' = " + smS.toFixed(2);
          } else {
            bg = keep ? heatColor(smS) : '#EAE3D7';
            subText = "S'=" + smS.toFixed(2) + (keep ? ' · 保留' : ' · 删除');
            if (!keep) extraCls += ' is-pruned';
            if (isTargetAns) extraCls += keep ? ' is-answer-kept' : ' is-answer-lost';
          }
          if (isSel) extraCls += ' is-selected';
          const tag = isTargetAns ? ' [答案]' : '';
          html += '<td><button type="button" class="qtp-cell-btn' + extraCls + '" data-qtp-cell="' + r + ',' + c + '" style="background:' + bg + '">';
          html += '<span class="qtp-cell-top"><span>' + cell.text + tag + '</span></span>';
          html += '<span class="qtp-cell-sub">' + subText + '</span>';
          html += '</button></td>';
        }
        html += '</tr>';
      }
      html += '</tbody></table>';
      tableSlot.innerHTML = html;

      tableSlot.querySelectorAll('[data-qtp-cell]').forEach(btn => {
        btn.addEventListener('click', () => {
          const parts = btn.getAttribute('data-qtp-cell').split(',');
          selR = Number(parts[0]);
          selC = Number(parts[1]);
          render();
        });
      });

      /* Update status summary */
      if (stage === 'btp') {
        statusEl.className = 'lab-status';
        statusEl.innerHTML = '<strong>当前视图：BTP 输出（尚未引入问题）。</strong>无论你选择周一还是周五的问题，像素底色都没变，所以 BTP 留下的全部表格单元格完全相同。';
      } else if (stage === 'raw') {
        statusEl.className = 'lab-status is-warn';
        statusEl.innerHTML = '<strong>当前视图：原始余弦求和分数 S（式 5）。</strong>只有与问题词直接呼应的单元格得分高（0.96）；正确答案 <strong>' + q.answerText + '</strong> 从未出现在问题里，原始分数只有 <strong>0.00</strong>，若此时直接裁剪必然丢答案。';
      } else if (stage === 'smooth') {
        statusEl.className = 'lab-status';
        const neighborTxt = lay.rows[ansRow][2].text;
        statusEl.innerHTML = '<strong>当前视图：双线性插值对齐 + 高斯平滑 S\'（式 6，σ=' + sigma.toFixed(2) + '）。</strong>正确答案 <strong>' + q.answerText + '</strong> 的平滑后得分变为 <strong>' + ansScore.toFixed(2) + '</strong>。' +
          (layoutKey === 'wide'
            ? '互换 Room 与 Cap. 后，局部高斯核扩散出的邻域落在了紧邻线索的 <strong>' + neighborTxt + '</strong>（Cap. 列）上，到最右列 Room 时权重已衰减殆尽。'
            : '因为 Room 紧邻 Robotics lab，平滑把邻近线索的高分扩散到了答案格上，而右侧远端无关列（Bldg / Instr. / Cap.）自然落到低分。');
      } else {
        statusEl.className = 'lab-status ' + (ansKept ? 'is-keep' : 'is-drop');
        const neighborTxt = lay.rows[ansRow][2].text;
        statusEl.innerHTML = '<strong>阈值筛选结果（式 7，τ_qst=' + tauQst.toFixed(2) + '）：</strong>共保留 <strong>' + keptCount + ' / ' + (nRows * nCols) + '</strong> 个内容格（删去 ' + (nRows * nCols - keptCount) + ' 格）。正确答案 <strong>' + q.answerText + '</strong> 得分 <strong>' + ansScore.toFixed(2) + '</strong>：' +
          (ansKept
            ? '<strong>✓ 成功保留</strong>（邻域平滑让紧邻线索的答案格跨过了阈值，同时删去了右侧多列无关内容）。'
            : '<strong>✕ 证据丢失（已被删掉）</strong>！原因：' + (sigma < 0.05 ? '关闭了高斯平滑（σ=0），未出现在问题中的答案格得分为 0。' : (layoutKey === 'wide' ? '仅把 Room 与 Cap. 互换后，高斯平滑光晕落到了旁边的 ' + neighborTxt + ' 上，最右列答案超出了局部半径。' : '当前平滑半径偏小或阈值 τ_qst 设得过高，邻域扩散分数未能跨过门槛。')));
      }

      /* Expandable step-by-step hand calculation for selected cell */
      const sc = lay.rows[selR][selC];
      const ev = VEC[sc.key];
      const terms = q.tokens.map(qt => {
        const cVal = cosSim(ev, qt.vec);
        return 'cos(<code>[' + ev.join(', ') + ']</code>, <code>[' + qt.vec.join(', ') + ']</code>) = <strong>' + cVal.toFixed(2) + '</strong>（对词元 "' + qt.word + '"）';
      });
      const rVal = rawGrid[selR][selC];
      const aVal = cellAligned[selR][selC];
      const sVal = cellSmoothed[selR][selC];
      traceEl.innerHTML =
        '<strong>已选中位置：第 ' + (selR + 1) + ' 行 · ' + lay.cols[selC] + ' 列（内容：' + sc.text + '）</strong><br>' +
        '① 文档位置向量（4 维单位教学向量）：<code>e<sup>doc</sup> = [' + ev.join(', ') + ']</code>（长度 = 1.00）。<br>' +
        '② 逐一与问题词元求余弦相似度并相加（式 5）：<br>&nbsp;&nbsp;&nbsp;&nbsp;' + terms.join('<br>&nbsp;&nbsp;&nbsp;&nbsp;') + '<br>&nbsp;&nbsp;&nbsp;&nbsp;求和得检索粗网格分数 <code>s<sub>i</sub> = ' + rVal.toFixed(2) + '</code>。<br>' +
        '③ 双线性插值对齐到细网格（3×' + nCols + ' → 6×' + (nCols * 2) + '）：该格 2×2 细网格平均得分为 <code>' + aVal.toFixed(2) + '</code>。<br>' +
        '④ 二维高斯平滑（σ=' + sigma.toFixed(2) + '）并按最小-最大归一化到 [0, 1]（最小 ' + minV.toFixed(2) + '、最大 ' + maxV.toFixed(2) + '）：得 <code>S\'<sub>i</sub> = ' + sVal.toFixed(2) + '</code>。<br>' +
        '⑤ 阈值判据（式 7，τ<sub>qst</sub>=' + tauQst.toFixed(2) + '）：<code>' + sVal.toFixed(2) + (sVal >= tauQst ? ' ≥ ' : ' < ') + tauQst.toFixed(2) + '</code> → <strong>' + (sVal >= tauQst ? '保留' : '删除') + '</strong>。';

      /* Update button aria-pressed states */
      root.querySelectorAll('[data-qtp-q]').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-qtp-q') === qKey)));
      root.querySelectorAll('[data-qtp-layout]').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-qtp-layout') === layoutKey)));
      root.querySelectorAll('[data-qtp-stage]').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-qtp-stage') === stage)));
    }

    root.querySelectorAll('[data-qtp-q]').forEach(b => b.addEventListener('click', () => {
      qKey = b.getAttribute('data-qtp-q');
      selR = QUESTIONS[qKey].answerRow;
      selC = LAYOUTS[layoutKey].ansCol;
      render();
    }));
    root.querySelectorAll('[data-qtp-layout]').forEach(b => b.addEventListener('click', () => {
      layoutKey = b.getAttribute('data-qtp-layout');
      selR = QUESTIONS[qKey].answerRow;
      selC = LAYOUTS[layoutKey].ansCol;
      render();
    }));
    root.querySelectorAll('[data-qtp-stage]').forEach(b => b.addEventListener('click', () => {
      stage = b.getAttribute('data-qtp-stage');
      render();
    }));
    sigmaSlider.addEventListener('input', () => { sigma = Number(sigmaSlider.value); render(); });
    tauSlider.addEventListener('input', () => { tauQst = Number(tauSlider.value); render(); });
    const resetBtn = root.querySelector('[data-qtp-reset]');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        qKey = 'friday'; layoutKey = 'narrow'; stage = 'final';
        sigma = 1.60; tauQst = 0.25; selR = 2; selC = LAYOUTS.narrow.ansCol;
        sigmaSlider.value = '1.60'; tauSlider.value = '0.25';
        render();
      });
    }
    render();
  }

  /* =========================================================================
   * 3. 第 4 章交互实验室 3：CTP 逐层演示（29 / 38 / 52，对齐四页阈值 45）
   * ========================================================================= */
  function initCtpLab() {
    const root = document.getElementById('lab-ctp');
    if (!root) return;

    const LAYERS = [
      {
        idx: 0,
        name: '第一个示意位置（层 ℓ−1）',
        norm: 29,
        note: '刚聚合出部分关键词线索，尚未连到最右侧教室号。',
        att: [
          { name: 'Friday（线索）', score: 0.23, isAns: false },
          { name: 'Robotics lab（线索）', score: 0.19, isAns: false },
          { name: 'C307（正确答案）', score: 0.09, isAns: true },
          { name: 'A204（干扰教室）', score: 0.16, isAns: false },
          { name: 'Computer vision', score: 0.15, isAns: false },
          { name: 'Room 表头与线框', score: 0.10, isAns: false }
        ]
      },
      {
        idx: 1,
        name: '第二个示意位置（层 ℓ）',
        norm: 38,
        note: '开始把 Friday 和 Robotics lab 绑定到同一行，答案注意力上升中。',
        att: [
          { name: 'Friday（线索）', score: 0.25, isAns: false },
          { name: 'Robotics lab（线索）', score: 0.24, isAns: false },
          { name: 'C307（正确答案）', score: 0.17, isAns: true },
          { name: 'A204（干扰教室）', score: 0.12, isAns: false },
          { name: 'Computer vision', score: 0.09, isAns: false },
          { name: 'Room 表头与线框', score: 0.06, isAns: false }
        ]
      },
      {
        idx: 2,
        name: '第三个示意位置（层 ℓ+1）',
        norm: 52,
        note: '行内交叉定位已较充分，末位 Token 清晰聚焦到 C307 与核心线索。',
        att: [
          { name: 'Friday（线索）', score: 0.24, isAns: false },
          { name: 'Robotics lab（线索）', score: 0.26, isAns: false },
          { name: 'C307（正确答案）', score: 0.30, isAns: true },
          { name: 'A204（干扰教室）', score: 0.07, isAns: false },
          { name: 'Computer vision', score: 0.05, isAns: false },
          { name: 'Room 表头与线框', score: 0.04, isAns: false }
        ]
      }
    ];

    let tauComp = 45;
    let tauAtt = 0.14;

    const compSlider = root.querySelector('#ctp-tau-comp');
    const attSlider = root.querySelector('#ctp-tau-att');
    const compValEl = root.querySelector('[data-ctp-comp-val]');
    const attValEl = root.querySelector('[data-ctp-att-val]');
    const layersSlot = root.querySelector('[data-ctp-layers]');
    const step1Status = root.querySelector('[data-ctp-step1]');
    const tokensSlot = root.querySelector('[data-ctp-tokens]');
    const step2Status = root.querySelector('[data-ctp-step2]');

    function render() {
      compValEl.textContent = String(tauComp);
      attValEl.textContent = tauAtt.toFixed(2);

      /* Step 1 (Eq. 8): l* = min{ l : c^l >= tau_comp } — strictly independent of tau_att */
      let triggeredIdx = -1;
      for (let i = 0; i < LAYERS.length; i++) {
        if (LAYERS[i].norm >= tauComp) {
          triggeredIdx = i;
          break;
        }
      }

      layersSlot.innerHTML = LAYERS.map((L, i) => {
        const isTrig = i === triggeredIdx;
        const isAfter = triggeredIdx !== -1 && i > triggeredIdx;
        let badge = '未达阈值（继续读）';
        if (isTrig) badge = '首次 ≥ ' + tauComp + ' → 在此层触发剪枝';
        else if (isAfter) badge = '已用剪枝后的精简序列继续前传';
        return (
          '<div class="ctp-layer-card' + (isTrig ? ' is-triggered' : '') + (isAfter ? ' is-after' : '') + '">' +
            '<div style="font-size:12.5px;color:var(--ink-muted)">' + L.name + '</div>' +
            '<div class="ctp-norm-big">c = ' + L.norm + '</div>' +
            '<div style="font-size:12.5px;font-weight:600;margin-top:4px;color:' + (isTrig ? 'var(--accent-ink)' : 'var(--ink-muted)') + '">' + badge + '</div>' +
          '</div>'
        );
      }).join('');

      if (triggeredIdx === -1) {
        step1Status.className = 'lab-status is-warn';
        step1Status.innerHTML = '<strong>第一步结果：在所示层中尚未触发。</strong>三个示意位置的向量长度（29、38、52）均小于当前理解阈值 <code>τ<sub>comp</sub> = ' + tauComp + '</code>。公式 (8) 只定义了首次达阈值的层；已核验官方代码 <code>compression.py</code>，当整条前向中无层达到阈值时会直接返回 <code>None</code>，跳过解码器剪枝并保留全部视觉 Token 走完剩余层。';
        tokensSlot.innerHTML = '<div style="padding:12px;background:var(--bg);border:1px dashed var(--line-strong);border-radius:6px;font-family:var(--font-ui);font-size:13.5px;color:var(--ink-muted)">因第一步在所示层中尚未触发，第二步注意力裁剪暂不执行；当前进入该段的 6 个示意视觉 Token 全部保持原样。</div>';
        step2Status.className = 'lab-status';
        step2Status.textContent = '提示：拖动 τ_att 不会改变第一步的触发判断；先把 τ_comp 调回 52 以下（如四页主实验的 45 或 38），即可观察第二步如何筛 Token。';
        return;
      }

      const layer = LAYERS[triggeredIdx];
      step1Status.className = 'lab-status is-keep';
      step1Status.innerHTML = '<strong>第一步结果：在' + layer.name + '触发（c = ' + layer.norm + ' ≥ ' + tauComp + '）。</strong>' + layer.note + ' <em>提示：调整下面的注意力阈值 τ<sub>att</sub> 只会改变留下的 Token，不会改变这里已选定的触发层。</em>';

      let kept = 0;
      let ansKept = false;
      tokensSlot.innerHTML = layer.att.map(t => {
        const keep = t.score >= tauAtt;
        if (keep) kept++;
        if (t.isAns && keep) ansKept = true;
        const pct = Math.min(100, Math.round((t.score / 0.35) * 100));
        return (
          '<div class="ctp-token-row' + (keep ? '' : ' is-pruned') + (t.isAns ? ' is-answer' : '') + '">' +
            '<strong>' + t.name + '</strong>' +
            '<div class="ctp-bar-track" aria-hidden="true"><div class="ctp-bar-fill" style="width:' + pct + '%"></div></div>' +
            '<span class="num">a = ' + t.score.toFixed(2) + '</span>' +
            '<span style="font-weight:600;color:' + (keep ? 'var(--keep)' : 'var(--ink-muted)') + '">' + (keep ? '✓ 保留' : '✕ 剪除') + '</span>' +
          '</div>'
        );
      }).join('');

      step2Status.className = 'lab-status ' + (ansKept ? 'is-keep' : 'is-drop');
      step2Status.innerHTML = '<strong>第二步结果（已选层：' + layer.name + '，τ<sub>att</sub> = ' + tauAtt.toFixed(2) + '）：</strong>保留 <strong>' + kept + ' / ' + layer.att.length + '</strong> 个视觉 Token（文本问题 Token 始终保留）。答案 C307 当前' +
        (ansKept ? '<strong>已被保留</strong>。' : '<strong>被剪除</strong>——说明触发过早或注意力门槛过高会误伤关键证据。');
    }

    compSlider.addEventListener('input', () => { tauComp = Number(compSlider.value); render(); });
    attSlider.addEventListener('input', () => { tauAtt = Number(attSlider.value); render(); });

    root.querySelectorAll('[data-ctp-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.getAttribute('data-ctp-preset');
        if (p === '45') { tauComp = 45; }
        else if (p === '38') { tauComp = 38; }
        else if (p === '65') { tauComp = 65; }
        else { tauComp = 45; tauAtt = 0.14; attSlider.value = '0.14'; }
        compSlider.value = String(tauComp);
        render();
      });
    });

    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initWarmupC307();
    initBtpLab();
    initQtpLab();
    initCtpLab();
  });
})();
