var clickerCostCache = [new ExpantaNum(10), new ExpantaNum(16)];
function clickerFibPair(n) {
  if (n === 0) return [new ExpantaNum(0), new ExpantaNum(1)];
  var h = Math.floor(n / 2);
  var p = clickerFibPair(h);
  var a = p[0], b = p[1];
  var c = a.mul(b.mul(2).sub(a));
  var d = a.mul(a).add(b.mul(b));
  if (n % 2 === 0) return [c, d];
  return [d, c.add(d)];
}
var clickerCostFastK = -1;
var clickerCostFastV = null;
function clickerUpgCostFast(k) {
  if (k === clickerCostFastK) return clickerCostFastV;
  var f = clickerFibPair(k);
  var fk = f[0], fk1 = f[1], fkm1 = fk1.sub(fk);
  var v = new ExpantaNum(13).mul(fkm1).add(new ExpantaNum(19).mul(fk)).sub(3);
  clickerCostFastK = k;
  clickerCostFastV = v;
  return v;
}
function clickerUpgCost(k) {
  if (k < 2) return clickerCostCache[k];
  if (k < clickerCostCache.length) return clickerCostCache[k];
  if (k - clickerCostCache.length <= 64) {
    for (var cup = clickerCostCache.length; cup <= k; cup++) {
      clickerCostCache.push(clickerCostCache[cup - 1].add(clickerCostCache[cup - 2]).add(3));
    }
    return clickerCostCache[k];
  }
  return clickerUpgCostFast(k);
}
var CLICKER_LOG_PHI = Math.log((1 + Math.sqrt(5)) / 2) / Math.LN10;
var CLICKER_COST_LOG_OFF = 1.0825;
var CLICKER_MAX_COST_LOG = CLICKER_MAX_LEVEL * CLICKER_LOG_PHI + CLICKER_COST_LOG_OFF + 0.05;
function clickerMaxLevel(c) {
  if (clickerLvl >= CLICKER_MAX_LEVEL) return clickerLvl;
  if (c.lt(clickerUpgCost(clickerLvl))) return clickerLvl;
  var lg = c.log10();
  var m;
  if (!lg.isFinite() || lg.gte(CLICKER_MAX_COST_LOG)) m = CLICKER_MAX_LEVEL - 1;
  else {
    var lgn = lg.toNumber();
    if (!isFinite(lgn)) m = CLICKER_MAX_LEVEL - 1;
    else m = Math.floor((lgn - CLICKER_COST_LOG_OFF) / CLICKER_LOG_PHI);
  }
  if (m > CLICKER_MAX_LEVEL - 1) m = CLICKER_MAX_LEVEL - 1;
  if (m < clickerLvl) m = clickerLvl;
  var costM = clickerUpgCostFast(m);
  var guard = 0;
  while (m > clickerLvl && costM.gt(c) && guard++ < 16) {
    m--;
    costM = clickerUpgCostFast(m);
  }
  guard = 0;
  while (m < CLICKER_MAX_LEVEL - 1 && guard++ < 16) {
    var cnext = clickerUpgCostFast(m + 1);
    if (cnext.gt(c)) break;
    m++;
    costM = cnext;
  }
  var k = m + 1;
  if (k > CLICKER_MAX_LEVEL) k = CLICKER_MAX_LEVEL;
  return k;
}
function levelUpClicker() {
  if (clickerLvl >= CLICKER_MAX_LEVEL) return;
  var c = clickerUpgCost(clickerLvl);
  if (clicks.lt(c)) return;
  clicks = clicks.sub(c);
  clickerLvl++;
  perks++;
  save();
}
function buyPerk(i) {
  if (perks <= 0) return;
  if (perkLvl[i - 1] >= PERK_MAX[i - 1]) return;
  perks--;
  perkLvl[i - 1]++;
  save();
}
var clickUpgCostCache = [null, null, null, null];
var clickUpgCostLvl = [-1, -1, -1, -1];
function clickUpgMult(i) {
  if (i === 3) return 10;
  if (i === 4) return 2;
  return 5;
}
function clickUpgBase(i) {
  return i === 1 ? 10 : 100;
}
function clickUpgCost(i) {
  var idx = i - 1;
  if (!clickUpgCostCache[idx] || clickUpgCostLvl[idx] !== clickUpgLvl[idx]) {
    clickUpgCostCache[idx] = new ExpantaNum(clickUpgBase(i)).mul(new ExpantaNum(clickUpgMult(i)).pow(clickUpgLvl[idx]));
    clickUpgCostLvl[idx] = clickUpgLvl[idx];
  }
  return clickUpgCostCache[idx];
}
function buyClickerUpg(i, noSave) {
  if (clickUpgLvl[i - 1] >= CLICKER_UPG_MAX_LEVEL) return;
  if (i === 3 && !snUpg[6]) return;
  if (i === 4 && !legacyUpgs[7]) return;
  var c = clickUpgCost(i);
  if (clicks.lt(c)) return;
  clicks = clicks.sub(c);
  clickUpgLvl[i - 1]++;
  if (clickUpgCostCache[i - 1] && clickUpgCostLvl[i - 1] === clickUpgLvl[i - 1] - 1) {
    clickUpgCostCache[i - 1] = clickUpgCostCache[i - 1].mul(clickUpgMult(i));
    clickUpgCostLvl[i - 1] = clickUpgLvl[i - 1];
  }
  if (!noSave) save();
}
function buyClickerUpgBulk(i) {
  if (clickUpgLvl[i - 1] >= CLICKER_UPG_MAX_LEVEL) return false;
  if (i === 3 && !snUpg[6]) return false;
  if (i === 4 && !legacyUpgs[7]) return false;
  var mult = clickUpgMult(i);
  var first = clickUpgCost(i);
  if (clicks.lt(first)) return false;
  var rem = CLICKER_UPG_MAX_LEVEL - clickUpgLvl[i - 1];
  var n = rem;
  var est = clicks.mul(mult - 1).div(first).add(1).log10().div(Math.log10(mult));
  if (est.isFinite()) {
    var nv = Math.floor(est.toNumber());
    if (isFinite(nv)) n = Math.min(rem, Math.max(1, nv));
  }
  function bulkTotal(k) {
    return first.mul(new ExpantaNum(mult).pow(k).sub(1)).div(mult - 1);
  }
  var total = bulkTotal(n);
  var guard = 0;
  while (n > 1 && total.gt(clicks) && guard++ < 100) {
    n--;
    total = bulkTotal(n);
  }
  guard = 0;
  while (n < rem && guard++ < 100) {
    var nextTotal = total.add(first.mul(new ExpantaNum(mult).pow(n)));
    if (nextTotal.gt(clicks)) break;
    n++;
    total = nextTotal;
  }
  clicks = clicks.sub(total);
  clickUpgLvl[i - 1] += n;
  clickUpgCostCache[i - 1] = first.mul(new ExpantaNum(mult).pow(n));
  clickUpgCostLvl[i - 1] = clickUpgLvl[i - 1];
  return true;
}
function buyTycoonUpg(i) {
  if (tyUpgs[i - 1]) return;
  if (i === 2 && !tyUpgs[0]) return;
  if (i === 3 && !tyUpgs[1]) return;
  if (i === 4 && !legacyUpgs[7]) return;
  var tc = i === 3 ? new ExpantaNum(500) : (i === 4 ? new ExpantaNum("1e30000") : new ExpantaNum(10));
  if (money.lt(tc)) return;
  money = money.sub(tc);
  tyUpgs[i - 1] = true;
  save();
}
function antiDimCost(i) {
  return new ExpantaNum(ANTI_DIM_COSTS[i - 1]).mul(new ExpantaNum(10).pow(antimatterDims[i - 1]));
}
function matDimCost(i) {
  if (i === 9) return new ExpantaNum("1e200").mul(new ExpantaNum(1.05).pow(dim9count));
  return new ExpantaNum(MAT_DIM_COSTS[i - 1]).mul(new ExpantaNum(10).pow(matterDims[i - 1]));
}
function buyAntimatterDim(i) {
  var c = antiDimCost(i);
  if (antimatter.lt(c)) return;
  antimatter = antimatter.sub(c);
  antimatterDims[i - 1] = antimatterDims[i - 1].add(1);
  save();
}
function buyMatterDim(i) {
  if (i === 9) {
    if (dim9count >= 4000) return;
    var c9 = matDimCost(9);
    if (matter.lt(c9)) return;
    matter = matter.sub(c9);
    dim9count++;
    save();
    return;
  }
  var c = matDimCost(i);
  if (matter.lt(c)) return;
  matter = matter.sub(c);
  matterDims[i - 1] = matterDims[i - 1].add(1);
  save();
}
function switchMatSide() {
  matSide = matSide === "matter" ? "antimatter" : "matter";
}
function matUpgCost(i) {
  if (i === 1) return new ExpantaNum("1e33");
  if (i === 2) return new ExpantaNum("1e46");
  if (i === 3) return new ExpantaNum("1e5093");
  return new ExpantaNum("1e99").mul(new ExpantaNum(10).pow(new ExpantaNum(33).mul(i - 3)));
}
function softcapGain(g, cap) {
  if (g.lte(cap)) return g;
  return cap.mul(g.div(cap).pow(0.5));
}
function buyMatUpg(i) {
  if (matUpgs[i - 1]) return;
  var uc = matUpgCost(i);
  var cur = i === 2 ? matter : antimatter;
  if (cur.lt(uc)) return;
  if (i === 2) matter = matter.sub(uc);
  else antimatter = antimatter.sub(uc);
  matUpgs[i - 1] = true;
  save();
}

function buyElement(i) {
  if (elemBought[i - 1]) return;
  if (i === 58 && (!elemBought[54] || !elemBought[55] || !elemBought[56])) return;
  if (i !== 1 && i !== 2 && i !== 3 && i !== 4 && i !== 5 && i !== 6 && i !== 7 && i !== 8 && i !== 9 && i !== 10 && i !== 11 && i !== 12 && i !== 13 && i !== 14 && i !== 15 && i !== 16 && i !== 17 && i !== 18 && i !== 19 && i !== 20 && i !== 21 && i !== 22 && i !== 23 && i !== 24 && i !== 25 && i !== 26 && i !== 27 && i !== 28 && i !== 29 && i !== 30 && i !== 31 && i !== 32 && i !== 33 && i !== 34 && i !== 35 && i !== 36 && i !== 37 && i !== 38 && i !== 39 && i !== 40 && i !== 41 && i !== 42 && i !== 43 && i !== 44 && i !== 45 && i !== 46 && i !== 47 && i !== 48 && i !== 49 && i !== 50 && i !== 51 && i !== 52 && i !== 53 && i !== 54 && i !== 55 && i !== 56 && i !== 57 && i !== 58 && i !== 59 && i !== 60 && i !== 61 && i !== 62 && i !== 63 && i !== 64 && i !== 65 && i !== 66) return;
  if (i === 66) {
    if (fruitSeeds.lt(new ExpantaNum("1e100"))) return;
    fruitSeeds = fruitSeeds.sub(new ExpantaNum("1e100"));
  } else if (i === 65) {
    if (fruitSeeds.lt(new ExpantaNum("2.5e56"))) return;
    fruitSeeds = fruitSeeds.sub(new ExpantaNum("2.5e56"));
  } else if (i === 64) {
    if (fruitSeeds.lt(new ExpantaNum("5e35"))) return;
    fruitSeeds = fruitSeeds.sub(new ExpantaNum("5e35"));
  } else if (i === 63) {
    if (megaLegacyEnergy.lt(new ExpantaNum("1e3890"))) return;
    megaLegacyEnergy = megaLegacyEnergy.sub(new ExpantaNum("1e3890"));
  } else if (i === 62) {
    if (megaLegacyEnergy.lt(new ExpantaNum("2e913"))) return;
    megaLegacyEnergy = megaLegacyEnergy.sub(new ExpantaNum("2e913"));
  } else if (i === 61) {
    if (legacyEnergy.lt(new ExpantaNum("1e100000"))) return;
    legacyEnergy = legacyEnergy.sub(new ExpantaNum("1e100000"));
  } else if (i === 60) {
    if (legacyEnergy.lt(new ExpantaNum("1e1022"))) return;
    legacyEnergy = legacyEnergy.sub(new ExpantaNum("1e1022"));
  } else if (i === 59) {
    if (legacyEnergy.lt(new ExpantaNum("1e603"))) return;
    legacyEnergy = legacyEnergy.sub(new ExpantaNum("1e603"));
  } else if (i === 57) {
    var e57c = new ExpantaNum("1e72");
    if (antimatter.lt(e57c)) return;
    antimatter = antimatter.sub(e57c);
  } else if (i === 55 || i === 56) {
    var ecx = i === 55 ? new ExpantaNum("1e16") : new ExpantaNum("1e20");
    if (antimatter.lt(ecx) || matter.lt(ecx)) return;
    antimatter = antimatter.sub(ecx);
    matter = matter.sub(ecx);
  } else {
    if (atoms.lt(elemCostNum(i))) return;
    atoms = atoms.sub(elemCostNum(i));
  }
  elemBought[i - 1] = true;
  if (i === 1 && !hBonus) { for (var vi = 0; vi < lv.length; vi++) lv[vi] += 20; hBonus = true; }
  if (i === 48) money = money.add(10);
  if (i === 54) {
    matter = new ExpantaNum(0);
    antimatter = new ExpantaNum(10);
    for (var md = 0; md < matterDims.length; md++) matterDims[md] = new ExpantaNum(0);
    for (var ad = 0; ad < antimatterDims.length; ad++) antimatterDims[ad] = new ExpantaNum(0);
    dim9count = 0;
  }
  if (i === 58) legacyUpgs[2] = true;
}
