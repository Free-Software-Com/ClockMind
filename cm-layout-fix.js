/* ============================================================================
 * ClockMind Auto-Layout, Anti-Collision & Inference Routing Engine
 * - Resolves sibling/subtree overlaps caused by custom ey/el edge drags,
 *   multi-line wrapped labels, importance badges, and left/right expansions.
 * - Keeps left/right sides of "both" layout independent so adding a branch on
 *   one side never shifts or tangles the opposite side.
 * - Prevents "⇒ Suy ra" (f.inf) braces and text labels from overlapping any
 *   node box (e.g. parent boxes like Lưỡng Hà), choosing a clear outward side.
 * - Aligns orthogonal ("Gấp khúc" / elbow) connector stems cleanly per parent
 *   and clamps turns strictly between parent and child boxes.
 * ============================================================================ */
(function () {
  if (window.__cmLayoutFixLoaded) return;
  window.__cmLayoutFixLoaded = true;

  const MIN_CROSS_GAP = 16;   // Minimum breathing room between sibling subtrees
  const MIN_MAIN_GAP = 24;    // Minimum gap between parent outer edge & child inner edge
  const BADGE_TOP_PAD = 24;   // Space reserved above nodes that have an importance mark
  const INF_PAD = 10;         // Extra clearance around nodes when placing ⇒ Suy ra labels
  const ELBOW_EDGE_PAD = 12;  // Keep elbow vertical/horizontal bends clear of node boxes
  const ELBOW_MAX_TRUNK = 30; // Ideal shared trunk offset for uncustomized siblings

  function hasImpBadge(n) {
    return Boolean(n && n.imp);
  }

  function nodeBox(n) {
    const padTop = hasImpBadge(n) ? BADGE_TOP_PAD : 0;
    const padAll = hasImpBadge(n) ? 4 : 0;
    return {
      x1: n.px - padAll,
      y1: n.py - padTop,
      x2: n.px + n.w + padAll,
      y2: n.py + n.h + padAll,
    };
  }

  function shiftSubtree(n, dx, dy) {
    if (!n || (dx === 0 && dy === 0)) return;
    n.px += dx;
    n.py += dy;
    n.cx = n.px + n.w / 2;
    n.cy = n.py + n.h / 2;
    if (typeof V === 'function') {
      n.mp = V() ? n.py : n.px;
    } else {
      n.mp = n.px;
    }
    if (!n.x && Array.isArray(n.c)) {
      for (const c of n.c) shiftSubtree(c, dx, dy);
    }
  }

  function subtreeBounds(n) {
    const b = nodeBox(n);
    let x1 = b.x1, y1 = b.y1, x2 = b.x2, y2 = b.y2;
    if (!n.x && Array.isArray(n.c)) {
      for (const c of n.c) {
        const cb = subtreeBounds(c);
        if (cb.x1 < x1) x1 = cb.x1;
        if (cb.y1 < y1) y1 = cb.y1;
        if (cb.x2 > x2) x2 = cb.x2;
        if (cb.y2 > y2) y2 = cb.y2;
      }
    }
    return { x1, y1, x2, y2 };
  }

  function rangesOverlap(a1, a2, b1, b2, pad) {
    return (a1 - pad) < b2 && (a2 + pad) > b1;
  }

  function rectsOverlap(a, b, pad) {
    const p = pad || 0;
    return (a.x1 - p) < b.x2 && (a.x2 + p) > b.x1 && (a.y1 - p) < b.y2 && (a.y2 + p) > b.y1;
  }

  function overlapArea(a, b, pad) {
    const p = pad || 0;
    const ox = Math.min(a.x2 + p, b.x2) - Math.max(a.x1 - p, b.x1);
    const oy = Math.min(a.y2 + p, b.y2) - Math.max(a.y1 - p, b.y1);
    return (ox > 0 && oy > 0) ? ox * oy : 0;
  }

  // Ensure every child subtree sits strictly outside its parent along the main axis
  function enforceParentClearance(p, isVert) {
    if (!p || p.x || !Array.isArray(p.c) || !p.c.length) return;
    for (const c of p.c) {
      const dir = c.dir || 1;
      if (isVert) {
        if (dir > 0) {
          const minY = p.py + p.h + MIN_MAIN_GAP;
          if (c.py < minY) shiftSubtree(c, 0, minY - c.py);
        } else {
          const maxY = p.py - MIN_MAIN_GAP;
          if (c.py + c.h > maxY) shiftSubtree(c, 0, maxY - (c.py + c.h));
        }
      } else {
        if (dir > 0) {
          const minX = p.px + p.w + MIN_MAIN_GAP;
          if (c.px < minX) shiftSubtree(c, minX - c.px, 0);
        } else {
          const maxX = p.px - MIN_MAIN_GAP;
          if (c.px + c.w > maxX) shiftSubtree(c, maxX - (c.px + c.w), 0);
        }
      }
    }
  }

  // Resolve vertical (for horizontal trees) or horizontal (for vertical trees) overlap
  // among a group of siblings that live on the same side of their parent.
  function separateSiblingGroup(kids, isVert) {
    if (!kids || kids.length < 2) return;
    const items = kids.map((c, idx) => ({
      node: c,
      idx,
      b: subtreeBounds(c),
    }));

    // Order siblings by their current cross-axis center so user drags keep natural order
    // while preventing inversions/pileups when ey is large.
    const crossCenter = (b) => isVert ? (b.x1 + b.x2) / 2 : (b.y1 + b.y2) / 2;
    const origMin = isVert ? Math.min(...items.map((it) => it.b.x1)) : Math.min(...items.map((it) => it.b.y1));
    const origMax = isVert ? Math.max(...items.map((it) => it.b.x2)) : Math.max(...items.map((it) => it.b.y2));
    const origMid = (origMin + origMax) / 2;

    // Sort by original tree order unless user dragged a sibling clearly past another
    items.sort((a, b) => {
      const ca = crossCenter(a.b), cb = crossCenter(b.b);
      if (Math.abs(ca - cb) > 6) return ca - cb;
      return a.idx - b.idx;
    });

    // Greedy multi-pass push checking against ALL earlier siblings whose main-axis spans intersect
    let totalShift = 0;
    for (let i = 1; i < items.length; i++) {
      const cur = items[i];
      let needed = 0;
      for (let j = 0; j < i; j++) {
        const prev = items[j];
        const mainIntersect = isVert
          ? rangesOverlap(prev.b.y1, prev.b.y2, cur.b.y1, cur.b.y2, 4)
          : rangesOverlap(prev.b.x1, prev.b.x2, cur.b.x1, cur.b.x2, 4);
        if (!mainIntersect) continue;
        if (isVert) {
          const gap = cur.b.x1 - prev.b.x2;
          if (gap < MIN_CROSS_GAP) needed = Math.max(needed, MIN_CROSS_GAP - gap);
        } else {
          const gap = cur.b.y1 - prev.b.y2;
          if (gap < MIN_CROSS_GAP) needed = Math.max(needed, MIN_CROSS_GAP - gap);
        }
      }
      if (needed > 0) {
        if (isVert) {
          shiftSubtree(cur.node, needed, 0);
          cur.b.x1 += needed;
          cur.b.x2 += needed;
        } else {
          shiftSubtree(cur.node, 0, needed);
          cur.b.y1 += needed;
          cur.b.y2 += needed;
        }
        totalShift += needed;
      }
    }

    // Re-center the expanded sibling group around its original midpoint so adding/expanding
    // siblings stays balanced relative to the parent (and opposite side stays untouched).
    if (totalShift > 0) {
      const newMin = isVert ? Math.min(...items.map((it) => it.b.x1)) : Math.min(...items.map((it) => it.b.y1));
      const newMax = isVert ? Math.max(...items.map((it) => it.b.x2)) : Math.max(...items.map((it) => it.b.y2));
      const reCenter = Math.round(origMid - (newMin + newMax) / 2);
      if (Math.abs(reCenter) > 0.5) {
        for (const it of items) {
          if (isVert) shiftSubtree(it.node, reCenter, 0);
          else shiftSubtree(it.node, 0, reCenter);
        }
      }
    }
  }

  // Bottom-up pass over the tree
  function resolveNodeRecursive(n, isVert, isRoot) {
    if (!n || n.x || !Array.isArray(n.c) || !n.c.length) return;
    for (const c of n.c) resolveNodeRecursive(c, isVert, false);

    enforceParentClearance(n, isVert);

    if (isRoot && S.layout === 'both') {
      const rightKids = n.c.filter((c) => (c.dir || 1) > 0);
      const leftKids = n.c.filter((c) => (c.dir || 1) < 0);
      separateSiblingGroup(rightKids, false);
      separateSiblingGroup(leftKids, false);
    } else {
      separateSiblingGroup(n.c, isVert);
    }
  }

  // Re-check top-level parent-child cross-axis overlap where a child's huge ey pushed
  // its subtree right into a sibling's children or onto the root itself.
  function keepSidesClearOfRoot(root, isVert) {
    if (!root || root.x || !Array.isArray(root.c) || !root.c.length) return;
    const rb = nodeBox(root);
    for (const c of root.c) {
      const dir = c.dir || 1;
      const sb = subtreeBounds(c);
      if (isVert) {
        if (dir > 0 && sb.y1 < rb.y2 + MIN_MAIN_GAP) shiftSubtree(c, 0, (rb.y2 + MIN_MAIN_GAP) - sb.y1);
        else if (dir < 0 && sb.y2 > rb.y1 - MIN_MAIN_GAP) shiftSubtree(c, 0, (rb.y1 - MIN_MAIN_GAP) - sb.y2);
      } else {
        if (dir > 0 && sb.x1 < rb.x2 + MIN_MAIN_GAP) shiftSubtree(c, (rb.x2 + MIN_MAIN_GAP) - sb.x1, 0);
        else if (dir < 0 && sb.x2 > rb.x1 - MIN_MAIN_GAP) shiftSubtree(c, (rb.x1 - MIN_MAIN_GAP) - sb.x2, 0);
      }
    }
  }

  // Build list of all visible node boxes for ⇒ Suy ra collision avoidance
  function collectNodeBoxes(map) {
    const out = [];
    for (const id of Object.keys(map)) {
      const n = map[id];
      if (!n || n.px == null || n.w == null) continue;
      out.push({ id, ...nodeBox(n) });
    }
    return out;
  }

  function infTextRect(f) {
    const q = ftBox(f);
    return { x1: q.x, y1: q.y, x2: q.x + q.w, y2: q.y + q.h, w: q.w, h: q.h, rawFs: q.rawFs };
  }

  function preferredOrients(b) {
    // Always prefer outward side away from parent so brace never points back into parent box
    if (b.avgDir > 0.1) return ['R', 'D', 'U', 'L'];
    if (b.avgDir < -0.1) return ['L', 'D', 'U', 'R'];
    return ['D', 'U', 'R', 'L'];
  }

  function infBraceRect(b, o) {
    const g = (typeof CM_INF !== 'undefined' ? CM_INF.G : 10);
    const d = (typeof CM_INF !== 'undefined' ? CM_INF.D : 12);
    const sh = (typeof CM_INF !== 'undefined' ? CM_INF.SHAFT : 20);
    const span = g + 2 * d + sh;
    if (o === 'R') return { x1: b.r + 2, y1: b.tp, x2: b.r + span, y2: b.bt };
    if (o === 'L') return { x1: b.l - span, y1: b.tp, x2: b.l - 2, y2: b.bt };
    if (o === 'D') return { x1: b.l, y1: b.bt + 2, x2: b.r, y2: b.bt + span };
    return { x1: b.l, y1: b.tp - span, x2: b.r, y2: b.tp - 2 };
  }

  function totalOverlap(rect, obstacles, skipIds, pad) {
    let area = 0;
    for (const ob of obstacles) {
      if (skipIds && skipIds.has(ob.id)) continue;
      area += overlapArea(rect, ob, pad);
    }
    return area;
  }

  function pickClearInfPlacement(f, b, nodeBoxes, placedInfBoxes) {
    const prefs = preferredOrients(b);
    const srcSet = new Set(f.inf || []);
    const allObs = nodeBoxes.concat(placedInfBoxes);

    let best = null;
    for (let pi = 0; pi < prefs.length; pi++) {
      const o = prefs[pi];
      const id = infIdealPos(f, b, o);
      const tRect = { x1: id.bx, y1: id.by, x2: id.bx + id.w, y2: id.by + id.h };
      const bRect = infBraceRect(b, o);
      const tArea = totalOverlap(tRect, allObs, null, INF_PAD);
      const bArea = totalOverlap(bRect, nodeBoxes, srcSet, 2);
      const score = tArea * 4 + bArea + pi * 2;
      if (!best || score < best.score) {
        best = { o, id, score, tArea, bArea };
      }
      if (tArea === 0 && bArea === 0) break;
    }

    // If every ideal position still touches a neighbor box, nudge the text gently outward
    // along the best orientation until clear (keeping the orange arrow compact).
    if (best && (best.tArea > 0 || best.bArea > 0)) {
      const ux = best.o === 'R' ? 1 : best.o === 'L' ? -1 : 0;
      const uy = best.o === 'D' ? 1 : best.o === 'U' ? -1 : 0;
      const cur = best.id;
      for (let step = 1; step <= 6; step++) {
        const shift = step * 22;
        const tRect = {
          x1: cur.bx + ux * shift,
          y1: cur.by + uy * shift,
          x2: cur.bx + cur.w + ux * shift,
          y2: cur.by + cur.h + uy * shift,
        };
        const tArea = totalOverlap(tRect, allObs, null, INF_PAD);
        if (tArea === 0) {
          best.id = {
            ...cur,
            x: Math.round(cur.x + ux * shift),
            y: Math.round(cur.y + uy * shift),
            bx: tRect.x1,
            by: tRect.y1,
            cx: (tRect.x1 + tRect.x2) / 2,
            cy: (tRect.y1 + tRect.y2) / 2,
          };
          break;
        }
      }
    }

    return best;
  }

  function installPatches() {
    if (
      typeof layout !== 'function' ||
      typeof edge !== 'function' ||
      typeof infFollow !== 'function' ||
      typeof infDefaultOrient !== 'function' ||
      typeof infVisMap !== 'function' ||
      typeof infSrcBox !== 'function' ||
      typeof infAnchor !== 'function' ||
      typeof infIdealPos !== 'function' ||
      typeof ftBox !== 'function'
    ) {
      return false;
    }

    const origLayout = layout;
    const origEdge = edge;
    const origInfFollow = infFollow;
    let inLayoutPass = false;

    // 1. Always default new ⇒ Suy ra inferences outward (away from parent!)
    infDefaultOrient = function patchedInfDefaultOrient(b) {
      if (!b) return 'D';
      if (b.avgDir > 0.1) return 'R';
      if (b.avgDir < -0.1) return 'L';
      return 'D';
    };
    window.infDefaultOrient = infDefaultOrient;

    // 2. Smart collision-aware infFollow() so ⇒ Suy ra NEVER sits on top of Lưỡng Hà
    //    or any other node box after edits, drags, or adding branches on the other side.
    infFollow = function patchedInfFollow(M) {
      if (inLayoutPass) return;
      if (!S || !S.texts || !S.texts.length) return;
      origInfFollow(M);

      const map = M || infVisMap();
      const dragId = window.__cmInfDragId || '';
      const nodeBoxes = collectNodeBoxes(map);
      const placedInfBoxes = [];

      for (const f of S.texts) {
        if (!f || !f.inf || !f.inf.length || f.id === dragId) continue;
        const b = infSrcBox(f.inf, map);
        if (!b) continue;

        const curRect = infTextRect(f);
        const hitsNode = totalOverlap(curRect, nodeBoxes, null, 6) > 0;
        const hitsInf = totalOverlap(curRect, placedInfBoxes, null, 6) > 0;

        // Also catch inverted orientation pointing directly toward the parent side (e.g. 'L' on right subtree)
        const wrongSide = (b.avgDir > 0.1 && f.infO === 'L') || (b.avgDir < -0.1 && f.infO === 'R');
        const needsFix = f.infAuto || hitsNode || hitsInf || (wrongSide && hitsNode);

        if (needsFix) {
          const picked = pickClearInfPlacement(f, b, nodeBoxes, placedInfBoxes);
          if (picked) {
            f.infO = picked.o;
            f.x = picked.id.x;
            f.y = picked.id.y;
            const anc = infAnchor(b, picked.o);
            f.infDx = Math.round((picked.id.cx - anc.x) * 10) / 10;
            f.infDy = Math.round((picked.id.cy - anc.y) * 10) / 10;
            if (hitsNode || hitsInf) f.infAuto = true;
          }
        } else if (wrongSide) {
          // Even without direct text overlap, check if brace crosses the parent box
          const bRect = infBraceRect(b, f.infO);
          const srcSet = new Set(f.inf || []);
          if (totalOverlap(bRect, nodeBoxes, srcSet, 2) > 0) {
            const picked = pickClearInfPlacement(f, b, nodeBoxes, placedInfBoxes);
            if (picked) {
              f.infO = picked.o;
              f.x = picked.id.x;
              f.y = picked.id.y;
              const anc = infAnchor(b, picked.o);
              f.infDx = Math.round((picked.id.cx - anc.x) * 10) / 10;
              f.infDy = Math.round((picked.id.cy - anc.y) * 10) / 10;
              f.infAuto = true;
            }
          }
        }

        placedInfBoxes.push({ id: f.id, ...infTextRect(f) });
      }
    };
    window.infFollow = infFollow;

    // 3. Anti-collision layout wrapper
    layout = function patchedLayout() {
      inLayoutPass = true;
      try {
        origLayout();
        if (!S || !S.root) return;
        const l = S.layout;
        if (l !== 'time' && l !== 'fish' && l !== 'matrix') {
          const isVert = typeof V === 'function' ? V() : false;
          resolveNodeRecursive(S.root, isVert, true);
          keepSidesClearOfRoot(S.root, isVert);
        }
      } finally {
        inLayoutPass = false;
      }
      // Run infFollow once after all node positions have settled
      infFollow();
    };
    window.layout = layout;

    // 4. Clean orthogonal ("Gấp khúc" / elbow) trunk alignment & clamping
    edge = function patchedEdge(p, n, d, ex) {
      const l = S && S.layout;
      const E = S && S.edge;
      if (E !== 'elbow' || !p || !n || l === 'time' || l === 'fish' || l === 'matrix') {
        return origEdge(p, n, d, ex);
      }

      const isVert = typeof V === 'function' ? V() : false;
      const c = col(n);
      const sw = d === 1 ? S.T.lw : Math.max(1.2, S.T.lw - 1);
      const dir = n.dir || 1;
      let sx, sy, ex2, ey, m, mx, my, dd;

      // Collect siblings on same side to align trunk when not manually dragged horizontally
      const sibs = (!p.x && Array.isArray(p.c))
        ? p.c.filter((k) => (k.dir || 1) === dir)
        : [n];

      if (isVert) {
        sx = p.cx;
        ex2 = n.cx;
        sy = dir > 0 ? p.py + p.h : p.py;
        ey = dir > 0 ? n.py : n.py + n.h;
        const rawDist = Math.abs(ey - sy);
        if (!n.el && sibs.length > 1) {
          let minGap = rawDist;
          for (const s of sibs) {
            const sey = dir > 0 ? s.py : s.py + s.h;
            minGap = Math.min(minGap, Math.abs(sey - sy));
          }
          const trunkOff = Math.max(ELBOW_EDGE_PAD, Math.min(ELBOW_MAX_TRUNK, minGap * 0.5));
          m = sy + dir * trunkOff;
        } else {
          m = (sy + ey) / 2;
        }
        // Clamp strictly between parent outer edge & child inner edge
        if (dir > 0) m = Math.max(sy + Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), Math.min(ey - Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), m));
        else m = Math.min(sy - Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), Math.max(ey + Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), m));
        mx = (sx + ex2) / 2;
        my = m;
        dd = `M${sx} ${sy}V${m}H${ex2}V${ey}`;
      } else {
        sy = p.cy;
        ey = n.cy;
        sx = dir > 0 ? p.px + p.w : p.px;
        ex2 = dir > 0 ? n.px : n.px + n.w;
        const rawDist = Math.abs(ex2 - sx);
        if (!n.el && sibs.length > 1) {
          let minGap = rawDist;
          for (const s of sibs) {
            const sex = dir > 0 ? s.px : s.px + s.w;
            minGap = Math.min(minGap, Math.abs(sex - sx));
          }
          const trunkOff = Math.max(ELBOW_EDGE_PAD, Math.min(ELBOW_MAX_TRUNK, minGap * 0.5));
          m = sx + dir * trunkOff;
        } else {
          m = (sx + ex2) / 2;
        }
        if (dir > 0) m = Math.max(sx + Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), Math.min(ex2 - Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), m));
        else m = Math.min(sx - Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), Math.max(ex2 + Math.min(ELBOW_EDGE_PAD, rawDist * 0.45), m));
        mx = m;
        my = (sy + ey) / 2;
        dd = `M${sx} ${sy}H${m}V${ey}H${ex2}`;
      }

      const vis = `<path d="${dd}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (ex) return vis;
      const hasCust = (typeof n.el === 'number' && n.el !== 0) || (typeof n.ey === 'number' && n.ey !== 0);
      const isSel = n.id === sel;
      const ico = '<path d="M0 -4.3V4.3M-4.3 0H4.3M-1.6 -2.9L0 -4.5L1.6 -2.9M-1.6 2.9L0 4.5L1.6 2.9M-2.9 -1.6L-4.5 0L-2.9 1.6M2.9 -1.6L4.5 0L2.9 1.6" fill="none" stroke="#fff" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>';
      return `<g class="egG${isSel ? ' on' : ''}${hasCust ? ' cust' : ''}" data-eid="${n.id}">${vis}<path class="egHit" data-eid="${n.id}" d="${dd}" fill="none" stroke="transparent" stroke-width="16" stroke-linecap="round" style="cursor:move;pointer-events:stroke"/><g class="egKnob" data-eid="${n.id}" transform="translate(${mx.toFixed(1)} ${my.toFixed(1)})" style="cursor:move"><circle r="7.5" fill="${c}" stroke="#fff" stroke-width="1.8"/>${ico}</g></g>`;
    };
    window.edge = edge;

    // Re-render current map once so already-saved overlaps & misplaced inferences snap cleanly
    setTimeout(() => {
      try {
        if (typeof render === 'function' && typeof S !== 'undefined' && S && S.root) {
          render();
        }
      } catch (_e) {}
    }, 0);

    return true;
  }

  if (!installPatches()) {
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (installPatches() || tries > 30) clearInterval(timer);
    }, 100);
  }
})();
