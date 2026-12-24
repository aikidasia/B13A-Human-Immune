(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-EDzSAz/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-EDzSAz/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/data/chemistry.ts
  var TASTES = [
    { key: "sweet", label: "Sweet", color: "#FF6B9D", hex: 16739229, chemHint: "Sugars" },
    { key: "salty", label: "Salty", color: "#38BDF8", hex: 3718648, chemHint: "Sodium" },
    { key: "sour", label: "Sour", color: "#A3E635", hex: 10741301, chemHint: "Acids" },
    { key: "bitter", label: "Bitter", color: "#A855F7", hex: 11032055, chemHint: "Alkaloids" },
    { key: "umami", label: "Umami", color: "#F59E0B", hex: 16096779, chemHint: "Glutamate" }
  ];
  var AROMAS = [
    {
      id: "ester_berry",
      name: "Ester-Berry",
      shortName: "Berry",
      color: "#FF4D6D",
      hex: 16731501,
      shape: "pentagon",
      note: "Juicy strawberry & red fruit"
    },
    {
      id: "cinnamaldehyde",
      name: "Cinnamaldehyde",
      shortName: "Cinnamon",
      color: "#EA580C",
      hex: 15357964,
      shape: "hexagon",
      note: "Warm spice & cinnamon bark"
    },
    {
      id: "vanillin",
      name: "Vanillin",
      shortName: "Vanilla",
      color: "#FACC15",
      hex: 16436245,
      shape: "diamond",
      note: "Creamy vanilla bean"
    },
    {
      id: "pyrazine",
      name: "Pyrazine",
      shortName: "Roast",
      color: "#8B5CF6",
      hex: 9133302,
      shape: "octagon",
      note: "Roasted cocoa & espresso"
    },
    {
      id: "citral",
      name: "Citral",
      shortName: "Citrus",
      color: "#84CC16",
      hex: 8702998,
      shape: "triangle",
      note: "Zesty lemon & orchard peel"
    },
    {
      id: "menthol",
      name: "Menthol",
      shortName: "Mint",
      color: "#2DD4BF",
      hex: 3003583,
      shape: "star",
      note: "Cool peppermint breeze"
    },
    {
      id: "truffle",
      name: "Sulfur-Truffle",
      shortName: "Truffle",
      color: "#D97706",
      hex: 14251782,
      shape: "shield",
      note: "Earthy truffle & garlic"
    },
    {
      id: "lactone",
      name: "Lactone-Peach",
      shortName: "Peach",
      color: "#FB7185",
      hex: 16478597,
      shape: "ring",
      note: "Velvety peach & cream"
    }
  ];
  var AROMA_BY_ID = Object.fromEntries(
    AROMAS.map((a) => [a.id, a])
  );
  var FLASKS = [
    {
      id: "beaker",
      name: "Classic Beaker",
      frameIndex: 0,
      cost: 0,
      perk: "Reliable starter glass vessel.",
      rpBonus: 1,
      toleranceBonus: 0
    },
    {
      id: "erlenmeyer",
      name: "Erlenmeyer Flask",
      frameIndex: 1,
      cost: 120,
      perk: "Conical neck concentrates aroma: +15% Research Points.",
      rpBonus: 1.15,
      toleranceBonus: 2
    },
    {
      id: "condenser",
      name: "Spiral Condenser",
      frameIndex: 2,
      cost: 240,
      perk: "Coiled vapor path: +8% Taste Match grace & +20% RP.",
      rpBonus: 1.2,
      toleranceBonus: 8
    },
    {
      id: "decanter",
      name: "Crystal Decanter",
      frameIndex: 3,
      cost: 380,
      perk: "Master alchemy vessel: +30% RP & Prismatic sparkles!",
      rpBonus: 1.3,
      toleranceBonus: 10
    }
  ];
  var GEAR_ITEMS = [
    {
      id: "pipette",
      name: "Golden Pipette",
      frameIndex: 0,
      cost: 100,
      perk: "Precision drops: +6% flavor match bonus & golden sparks."
    },
    {
      id: "stirrer",
      name: "Plasma Stirrer",
      frameIndex: 1,
      cost: 170,
      perk: "Adds a glowing cyan vortex & +15% RP per order."
    },
    {
      id: "cryo",
      name: "Cryo Infuser",
      frameIndex: 2,
      cost: 250,
      perk: "Instant cool-mint airway clearing & +10% aroma potency."
    },
    {
      id: "prism",
      name: "Aroma Prism",
      frameIndex: 3,
      cost: 340,
      perk: "Reveals exact slider target ticks & +20% RP!"
    }
  ];
  var FLAVOR_ORDERS = [
    {
      id: "phantom_strawberry",
      name: "Phantom Strawberry",
      clue: "High sweetness + gentle tang + juicy berry ester. Zero real fruit needed!",
      targetTastes: { sweet: 75, salty: 5, sour: 35, bitter: 5, umami: 5 },
      targetAromas: ["ester_berry"],
      stuffyChallenge: false,
      rewardRp: 120,
      scienceFact: "Without berry esters drifting up your retronasal airway, a strawberry tastes mostly like plain sweet-and-sour water!"
    },
    {
      id: "spiced_cider",
      name: "Spiced Orchard Cider",
      clue: "Warm sweet-tart apple balance lifted by cinnamon bark and bright citrus peel.",
      targetTastes: { sweet: 65, salty: 5, sour: 45, bitter: 10, umami: 5 },
      targetAromas: ["cinnamaldehyde", "citral"],
      stuffyChallenge: false,
      rewardRp: 140,
      scienceFact: "Cinnamaldehyde triggers both olfactory receptors and mild trigeminal warmth\u2014making spiced cider feel cozy even at room temperature."
    },
    {
      id: "midnight_chocolate",
      name: "Midnight Dark Chocolate",
      clue: "Stuffy Nose Alert! Rich bitter-sweet base + roasted pyrazine & vanilla. Clear the airway to taste the magic!",
      targetTastes: { sweet: 45, salty: 10, sour: 5, bitter: 70, umami: 10 },
      targetAromas: ["pyrazine", "vanillin"],
      stuffyChallenge: true,
      rewardRp: 170,
      scienceFact: "Pinch your nose while chewing dark chocolate and it tastes flat and bitter\u2014release your nose and roasted cocoa floods in instantly!"
    },
    {
      id: "umami_truffle",
      name: "Umami Truffle Broth",
      clue: "Deep savory umami + sea saltiness elevated by earthy forest truffle volatiles.",
      targetTastes: { sweet: 5, salty: 55, sour: 5, bitter: 10, umami: 85 },
      targetAromas: ["truffle"],
      stuffyChallenge: false,
      rewardRp: 160,
      scienceFact: "Umami receptors detect glutamate on your tongue, while volatile sulfur compounds supply the unmistakable aroma of black truffles."
    },
    {
      id: "peppermint_frost",
      name: "Peppermint Cream Pop",
      clue: "Sweet creamy base with cooling menthol and silky vanilla bean aroma.",
      targetTastes: { sweet: 75, salty: 5, sour: 10, bitter: 5, umami: 5 },
      targetAromas: ["menthol", "vanillin"],
      stuffyChallenge: false,
      rewardRp: 175,
      scienceFact: "Menthol tricks cold-sensing TRPM8 receptors in your mouth and nose into firing\u2014creating a frosty illusion with zero ice!"
    },
    {
      id: "garlic_pretzel",
      name: "Roasted Garlic Pretzel",
      clue: "Stuffy Nose Alert! Salty-savory crust with toasty pyrazine & garlicky truffle notes.",
      targetTastes: { sweet: 10, salty: 75, sour: 5, bitter: 15, umami: 60 },
      targetAromas: ["pyrazine", "truffle"],
      stuffyChallenge: true,
      rewardRp: 195,
      scienceFact: "The Maillard browning reaction creates hundreds of pyrazine aroma molecules that give toasted bread and pretzels their irresistible smell."
    },
    {
      id: "peach_cream_soda",
      name: "Velvet Peach Berry Fizz",
      clue: "Bright sweet-tangy soda layered with velvety peach lactone, berry ester, and vanilla.",
      targetTastes: { sweet: 80, salty: 5, sour: 30, bitter: 5, umami: 5 },
      targetAromas: ["lactone", "ester_berry", "vanillin"],
      stuffyChallenge: false,
      rewardRp: 220,
      scienceFact: "Lactones give peaches and coconut their creamy mouthfeel illusion\u2014even in clear sparkling water!"
    },
    {
      id: "espresso_tart",
      name: "Grand Espresso Citrus Tart",
      clue: "Stuffy Nose Finale! Bold bitter-sweet espresso balance with roast, cinnamon, and lemon zest.",
      targetTastes: { sweet: 55, salty: 15, sour: 25, bitter: 65, umami: 10 },
      targetAromas: ["pyrazine", "cinnamaldehyde", "citral"],
      stuffyChallenge: true,
      rewardRp: 260,
      scienceFact: "Your brain fuses 5 tongue tastes with ~400 types of olfactory receptors to construct thousands of vivid flavor illusions!"
    }
  ];
  function emptyTastes() {
    return { sweet: 0, salty: 0, sour: 0, bitter: 0, umami: 0 };
  }
  function blendLiquidColor(tastes, aromas) {
    let r = 215;
    let g = 240;
    let b = 236;
    let totalWeight = 22;
    for (const t of TASTES) {
      const w = tastes[t.key];
      if (w > 0) {
        const tr = t.hex >> 16 & 255;
        const tg = t.hex >> 8 & 255;
        const tb = t.hex & 255;
        r += tr * w * 0.9;
        g += tg * w * 0.9;
        b += tb * w * 0.9;
        totalWeight += w * 0.9;
      }
    }
    for (const id of aromas) {
      const meta = AROMA_BY_ID[id];
      const w = 68;
      const ar = meta.hex >> 16 & 255;
      const ag = meta.hex >> 8 & 255;
      const ab = meta.hex & 255;
      r += ar * w;
      g += ag * w;
      b += ab * w;
      totalWeight += w;
    }
    const fr = Math.min(255, Math.round(r / totalWeight));
    const fg = Math.min(255, Math.round(g / totalWeight));
    const fb = Math.min(255, Math.round(b / totalWeight));
    return fr << 16 | fg << 8 | fb;
  }
  function describeTongue(tastes) {
    const active = TASTES.map((t) => ({ label: t.label, val: tastes[t.key] })).filter((x) => x.val >= 15).sort((a, b) => b.val - a.val);
    if (active.length === 0) return "Plain Neutral Water";
    if (active.length === 1) {
      const intensity = active[0].val >= 65 ? "Strong " : active[0].val >= 35 ? "" : "Mild ";
      return `${intensity}${active[0].label} Solution`;
    }
    const topTwo = active.slice(0, 2).map((x) => x.label);
    if (active.length >= 3 && active[2].val >= 30) {
      return `${topTwo[0]}, ${topTwo[1]} & ${active[2].label}`;
    }
    return `${topTwo[0]} & ${topTwo[1]} Mix`;
  }
  function synthesizeSandboxFlavor(tastes, aromas) {
    if (aromas.length === 0) return describeTongue(tastes);
    const has = (id) => aromas.includes(id);
    const sweet = tastes.sweet >= 40;
    const sour = tastes.sour >= 25;
    const bitter = tastes.bitter >= 40;
    const salty = tastes.salty >= 35;
    const umami = tastes.umami >= 40;
    if (has("ester_berry") && sweet && sour && aromas.length === 1) return "Phantom Strawberry!";
    if (has("cinnamaldehyde") && has("citral") && sweet && sour) return "Spiced Orchard Cider!";
    if (has("pyrazine") && has("vanillin") && bitter) return "Midnight Dark Chocolate!";
    if (has("truffle") && umami && salty && aromas.length === 1) return "Umami Truffle Broth!";
    if (has("menthol") && has("vanillin") && sweet) return "Peppermint Cream Pop!";
    if (has("pyrazine") && has("truffle") && salty) return "Roasted Garlic Pretzel!";
    if (has("lactone") && has("ester_berry") && has("vanillin") && sweet)
      return "Velvet Peach Berry Fizz!";
    if (has("pyrazine") && has("cinnamaldehyde") && has("citral") && bitter)
      return "Espresso Citrus Tart!";
    const aromaWords = aromas.map((id) => AROMA_BY_ID[id].shortName).join("-");
    if (sweet && sour) return `Tangy ${aromaWords} Candy`;
    if (sweet && bitter) return `Velvet ${aromaWords} Mocha`;
    if (sweet) return `Sweet ${aromaWords} Nectar`;
    if (salty && umami) return `Savory ${aromaWords} Broth`;
    if (sour) return `Zesty ${aromaWords} Tonic`;
    if (bitter) return `Bold ${aromaWords} Elixir`;
    if (salty) return `Salted ${aromaWords} Brine`;
    if (umami) return `Rich ${aromaWords} Essence`;
    return `Pure ${aromaWords} Mist`;
  }
  function evaluateMix(tastes, aromas, order, stuffyNose, equippedFlask, equippedGear) {
    const tongueText = describeTongue(tastes);
    const liquidColorHex = blendLiquidColor(tastes, aromas);
    const isCollapsed = stuffyNose && aromas.length > 0;
    const flaskMeta = FLASKS.find((f) => f.id === equippedFlask) ?? FLASKS[0];
    const hasPipette = equippedGear.includes("pipette");
    const hasCryo = equippedGear.includes("cryo");
    let tasteAccuracy = 0;
    let aromaAccuracy = 0;
    let matchPercent = 0;
    if (order) {
      let weightedError = 0;
      let totalWeight = 0;
      for (const t of TASTES) {
        const target = order.targetTastes[t.key];
        const current = tastes[t.key];
        const w = target >= 25 ? 2 : 0.85;
        const diff = Math.abs(current - target);
        const grace = 6 + flaskMeta.toleranceBonus * 0.5 + (hasPipette ? 3 : 0);
        const effectiveDiff = Math.max(0, diff - grace);
        weightedError += effectiveDiff / 75 * w;
        totalWeight += w;
      }
      tasteAccuracy = Math.max(0, Math.min(100, Math.round((1 - weightedError / totalWeight) * 100)));
      const targetSet = new Set(order.targetAromas);
      let hits = 0;
      let extras = 0;
      for (const a of aromas) {
        if (targetSet.has(a)) hits++;
        else extras++;
      }
      const baseAroma = hits / Math.max(1, order.targetAromas.length) * 100 - extras * 26;
      aromaAccuracy = Math.max(0, Math.min(100, Math.round(baseAroma)));
      if (stuffyNose) {
        matchPercent = Math.round(tasteAccuracy * 0.28);
      } else {
        const rawMatch = tasteAccuracy * 0.38 + aromaAccuracy * 0.62;
        const gearBonus = (hasPipette ? 4 : 0) + (hasCryo && aromas.length > 0 ? 3 : 0);
        matchPercent = Math.max(0, Math.min(100, Math.round(rawMatch + gearBonus)));
      }
    }
    let brainText;
    if (stuffyNose) {
      brainText = aromas.length > 0 ? `${tongueText} (Aromas Blocked!)` : `${tongueText} (Nose Blocked)`;
    } else if (order && matchPercent >= 88) {
      brainText = `${order.name}! \u2728`;
    } else {
      brainText = synthesizeSandboxFlavor(tastes, aromas);
    }
    const starsEarned = matchPercent >= 94 ? 3 : matchPercent >= 85 ? 2 : matchPercent >= 75 ? 1 : 0;
    return {
      tongueText,
      brainText,
      matchPercent,
      tasteAccuracy,
      aromaAccuracy,
      isCollapsed,
      liquidColorHex,
      starsEarned
    };
  }

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    bgImage;
    airwayGfx;
    liquidGfx;
    cloudsGfx;
    fxGfx;
    flaskSprite;
    gearSprites = /* @__PURE__ */ new Map();
    centerX = 640;
    flaskY = 430;
    flaskScale = 0.52;
    airwayTopY = 130;
    airwayBlockY = 235;
    simTime = 0;
    bubbleSpawnAccum = 0;
    cloudSpawnAccum = 0;
    blockAnim = 0;
    // 0 = open, 1 = blocked
    flaskWobble = 0;
    receptorPulse = 0;
    bubbles = [];
    clouds = [];
    sparks = [];
    visualState = {
      tastes: { sweet: 0, salty: 0, sour: 0, bitter: 0, umami: 0 },
      aromas: [],
      liquidColorHex: 13628910,
      stuffyNose: false,
      equippedFlask: "beaker",
      equippedGear: [],
      matchPercent: 0
    };
    onReadyCallback;
    onFlaskDropCallback;
    constructor() {
      super({ key: "LabScene" });
    }
    setCallbacks(onReady, onFlaskDrop) {
      this.onReadyCallback = onReady;
      this.onFlaskDropCallback = onFlaskDrop;
    }
    preload() {
      this.load.image("lab_bench", "assets/backgrounds/lab_bench.png");
      this.load.spritesheet("flasks_sheet", "assets/sprites/flasks_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("gear_sheet", "assets/sprites/gear_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.bubbles = [];
      this.clouds = [];
      this.sparks = [];
      this.simTime = 0;
      this.gearSprites.clear();
      this.bgImage = this.add.image(0, 0, "lab_bench").setOrigin(0.5, 0.5).setDepth(0);
      this.airwayGfx = this.add.graphics().setDepth(2);
      const startFrame = FLASKS.find((f) => f.id === this.visualState.equippedFlask)?.frameIndex ?? 0;
      this.flaskSprite = this.add.sprite(this.centerX, this.flaskY, "flasks_sheet", startFrame).setOrigin(0.5, 0.5).setDepth(4);
      this.liquidGfx = this.add.graphics().setDepth(5);
      for (const gear of GEAR_ITEMS) {
        const sp = this.add.sprite(this.centerX, this.flaskY, "gear_sheet", gear.frameIndex).setOrigin(0.5, 0.5).setDepth(6).setVisible(this.visualState.equippedGear.includes(gear.id));
        this.gearSprites.set(gear.id, sp);
      }
      this.cloudsGfx = this.add.graphics().setDepth(7);
      this.fxGfx = this.add.graphics().setDepth(8);
      for (let i = 0; i < 10; i++) {
        this.bubbles.push({
          x: (Math.random() - 0.5) * 90,
          y: Math.random() * 80,
          r: 3 + Math.random() * 5,
          vy: 22 + Math.random() * 24,
          alpha: 0.4 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2
        });
      }
      const handleResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.layoutScene(this.scale.width, this.scale.height);
      this.scale.on("resize", handleResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", handleResize);
      });
      this.onReadyCallback?.();
    }
    layoutScene(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(240, height);
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setScale(bgScale);
      this.centerX = w * 0.5;
      const isShort = h < 460;
      this.flaskScale = import_phaser.default.Math.Clamp(h / 720 * (isShort ? 0.5 : 0.48), 0.24, 0.58);
      this.flaskY = h * (isShort ? 0.62 : 0.6);
      this.airwayTopY = h * (isShort ? 0.27 : 0.21);
      this.airwayBlockY = import_phaser.default.Math.Linear(this.airwayTopY + 34, this.flaskY - 125 * this.flaskScale, 0.48);
      this.flaskSprite.setPosition(this.centerX, this.flaskY);
      this.flaskSprite.setScale(this.flaskScale);
      const gearScale = this.flaskScale * 0.54;
      const offsetX = Math.min(w * 0.145, 168 * (this.flaskScale / 0.48));
      const offsetY = 58 * (this.flaskScale / 0.48);
      const placements = {
        pipette: { x: this.centerX - offsetX, y: this.flaskY - offsetY * 0.45, rot: -0.22 },
        stirrer: { x: this.centerX + offsetX, y: this.flaskY - offsetY * 0.45, rot: 0.24 },
        cryo: { x: this.centerX - offsetX * 0.96, y: this.flaskY + offsetY * 0.85, rot: -0.1 },
        prism: { x: this.centerX + offsetX * 0.96, y: this.flaskY + offsetY * 0.85, rot: 0.08 }
      };
      for (const [id, sp] of this.gearSprites.entries()) {
        const p = placements[id];
        sp.setPosition(p.x, p.y);
        sp.setScale(gearScale);
        sp.setRotation(p.rot);
      }
    }
    getFlaskBounds() {
      return {
        x: this.centerX,
        y: this.flaskY,
        radius: 145 * this.flaskScale
      };
    }
    handleExternalDrop(clientX, clientY, aromaId) {
      const canvas = this.game.canvas;
      if (!canvas) return false;
      const rect = canvas.getBoundingClientRect();
      const px = (clientX - rect.left) / Math.max(1, rect.width) * this.scale.width;
      const py = (clientY - rect.top) / Math.max(1, rect.height) * this.scale.height;
      const b = this.getFlaskBounds();
      const dist = Math.hypot(px - b.x, py - b.y);
      if (dist <= b.radius * 1.45) {
        this.onFlaskDropCallback?.(aromaId);
        return true;
      }
      return false;
    }
    applyState(next) {
      const prevFlask = this.visualState.equippedFlask;
      this.visualState = {
        ...next,
        tastes: { ...next.tastes },
        aromas: [...next.aromas],
        equippedGear: [...next.equippedGear]
      };
      if (this.flaskSprite && prevFlask !== next.equippedFlask) {
        const meta = FLASKS.find((f) => f.id === next.equippedFlask) ?? FLASKS[0];
        this.flaskSprite.setFrame(meta.frameIndex);
        this.triggerSplash(6220500, 18);
      }
      for (const [id, sp] of this.gearSprites.entries()) {
        sp.setVisible(next.equippedGear.includes(id));
      }
    }
    triggerSplash(colorHex, count = 14) {
      this.flaskWobble = 1;
      const mouthY = this.flaskY - 68 * this.flaskScale;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const spd = 70 + Math.random() * 130;
        this.sparks.push({
          x: this.centerX + (Math.random() - 0.5) * 44 * this.flaskScale,
          y: mouthY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: colorHex,
          size: 4 + Math.random() * 5,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35
        });
      }
    }
    triggerCelebration() {
      const palette = [16739229, 3003583, 16436245, 11032055, 8702998];
      for (let i = 0; i < 42; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 230;
        this.sparks.push({
          x: this.centerX,
          y: this.flaskY - 25 * this.flaskScale,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          color: palette[i % palette.length],
          size: 5 + Math.random() * 6,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.55
        });
      }
      this.flaskWobble = 1.3;
      this.receptorPulse = 1.4;
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.flaskWobble = Math.max(0, this.flaskWobble - dt * 2.8);
      this.receptorPulse = Math.max(0, this.receptorPulse - dt * 1.6);
      const targetBlock = this.visualState.stuffyNose ? 1 : 0;
      this.blockAnim += (targetBlock - this.blockAnim) * Math.min(1, dt * 10);
      if (this.flaskSprite) {
        const wobbleAngle = Math.sin(this.simTime * 20) * 0.06 * this.flaskWobble;
        const squash = 1 + Math.sin(this.simTime * 18) * 0.05 * this.flaskWobble;
        this.flaskSprite.setRotation(wobbleAngle);
        this.flaskSprite.setScale(this.flaskScale * squash, this.flaskScale / squash);
      }
      let gearIdx = 0;
      for (const sp of this.gearSprites.values()) {
        if (sp.visible) {
          sp.y += Math.sin(this.simTime * 2.4 + gearIdx * 1.4) * dt * 6;
        }
        gearIdx++;
      }
      this.bubbleSpawnAccum += dt;
      const totalTaste = this.visualState.tastes.sweet + this.visualState.tastes.salty + this.visualState.tastes.sour + this.visualState.tastes.bitter + this.visualState.tastes.umami;
      const bubbleRate = 0.22 - Math.min(0.14, totalTaste / 500 * 0.14);
      if (this.bubbleSpawnAccum >= bubbleRate && this.bubbles.length < 28) {
        this.bubbleSpawnAccum = 0;
        this.bubbles.push({
          x: (Math.random() - 0.5) * 110 * this.flaskScale,
          y: 85 * this.flaskScale,
          r: (3 + Math.random() * 5.5) * (this.flaskScale / 0.48),
          vy: (26 + Math.random() * 34) * (this.flaskScale / 0.48),
          alpha: 0.45 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2
        });
      }
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.y -= b.vy * dt;
        b.x += Math.sin(this.simTime * 4 + b.phase) * 10 * dt;
        if (b.y < -20 * this.flaskScale) {
          this.bubbles.splice(i, 1);
        }
      }
      const activeAromas = this.visualState.aromas;
      if (activeAromas.length > 0) {
        this.cloudSpawnAccum += dt;
        const spawnEvery = Math.max(0.18, 0.42 - activeAromas.length * 0.08);
        if (this.cloudSpawnAccum >= spawnEvery && this.clouds.length < 26) {
          this.cloudSpawnAccum = 0;
          const aromaId = activeAromas[Math.floor(Math.random() * activeAromas.length)];
          const meta = AROMA_BY_ID[aromaId];
          this.clouds.push({
            aromaId,
            shape: meta.shape,
            color: meta.hex,
            x: this.centerX + (Math.random() - 0.5) * 46 * this.flaskScale,
            y: this.flaskY - 95 * this.flaskScale,
            vx: (Math.random() - 0.5) * 24,
            vy: -(68 + Math.random() * 32) * (this.flaskScale / 0.48),
            size: (11 + Math.random() * 6) * (this.flaskScale / 0.48),
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 2.2,
            alpha: 0.92,
            bounced: false,
            life: 0
          });
        }
      }
      for (let i = this.clouds.length - 1; i >= 0; i--) {
        const c = this.clouds[i];
        c.life += dt;
        c.x += c.vx * dt + Math.sin(this.simTime * 3 + c.life * 4) * 14 * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        if (!c.bounced) {
          c.x += (this.centerX - c.x) * dt * 1.4;
        }
        if (this.blockAnim > 0.45 && !c.bounced && c.y <= this.airwayBlockY + 14) {
          c.bounced = true;
          c.vy = 55 + Math.random() * 45;
          c.vx = (Math.random() < 0.5 ? -1 : 1) * (65 + Math.random() * 75);
          c.vrot *= 2.5;
        }
        if (c.bounced) {
          c.alpha -= dt * 1.45;
        } else if (c.y <= this.airwayTopY + 14) {
          this.receptorPulse = Math.min(1.2, this.receptorPulse + 0.25);
          this.sparks.push({
            x: c.x,
            y: this.airwayTopY + 6,
            vx: (Math.random() - 0.5) * 60,
            vy: -20 - Math.random() * 45,
            color: c.color,
            size: 4,
            life: 0,
            maxLife: 0.4
          });
          this.clouds.splice(i, 1);
          continue;
        }
        if (c.alpha <= 0.02 || c.life > 5.5) {
          this.clouds.splice(i, 1);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 180 * dt;
        if (sp.life >= sp.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
      this.drawAirwayAndReceptors();
      this.drawLiquid();
      this.drawAromaCloudsAndBlockade();
      this.drawSparks();
    }
    drawAirwayAndReceptors() {
      const g = this.airwayGfx;
      g.clear();
      const s = this.flaskScale / 0.48;
      const channelW = 34 * s;
      const bottomY = this.flaskY - 95 * this.flaskScale;
      const topY = this.airwayTopY + 12 * s;
      const height = Math.max(30, bottomY - topY);
      const tubeColor = this.visualState.stuffyNose ? 16698835 : 13761253;
      g.fillStyle(tubeColor, 0.58);
      g.fillRoundedRect(this.centerX - channelW, topY, channelW * 2, height, 18 * s);
      g.lineStyle(3 * Math.max(0.7, s), 1712954, 0.55);
      g.strokeRoundedRect(this.centerX - channelW, topY, channelW * 2, height, 18 * s);
      if (this.blockAnim < 0.7) {
        const flowAlpha = (1 - this.blockAnim) * 0.45;
        g.lineStyle(3 * Math.max(0.7, s), 1013358, flowAlpha);
        for (let i = 0; i < 3; i++) {
          const frac = (this.simTime * 0.65 + i / 3) % 1;
          const cy = bottomY - frac * (height - 16 * s);
          const cw = 13 * s;
          g.beginPath();
          g.moveTo(this.centerX - cw, cy + 7 * s);
          g.lineTo(this.centerX, cy - 5 * s);
          g.lineTo(this.centerX + cw, cy + 7 * s);
          g.strokePath();
        }
      }
      const domeW = 128 * s;
      const domeH = 44 * s;
      const activeAromas = this.visualState.aromas;
      const isReceiving = !this.visualState.stuffyNose && activeAromas.length > 0;
      g.fillStyle(isReceiving ? 16710083 : 14870768, 0.94);
      g.fillRoundedRect(
        this.centerX - domeW * 0.5,
        this.airwayTopY - domeH * 0.55,
        domeW,
        domeH,
        20 * s
      );
      g.lineStyle(3 * Math.max(0.7, s), 1712954, 0.9);
      g.strokeRoundedRect(
        this.centerX - domeW * 0.5,
        this.airwayTopY - domeH * 0.55,
        domeW,
        domeH,
        20 * s
      );
      const nodeCount = 5;
      for (let i = 0; i < nodeCount; i++) {
        const t = i / (nodeCount - 1) - 0.5;
        const nx = this.centerX + t * domeW * 0.72;
        const ny = this.airwayTopY - 2 * s + Math.abs(t) * 8 * s;
        let nodeColor = 9741240;
        if (isReceiving) {
          const aroma = AROMA_BY_ID[activeAromas[i % activeAromas.length]];
          nodeColor = aroma.hex;
        }
        const pulse = isReceiving ? 1 + Math.sin(this.simTime * 6 + i) * 0.14 + this.receptorPulse * 0.15 : 1;
        g.fillStyle(nodeColor, 1);
        g.fillCircle(nx, ny, 8.5 * s * pulse);
        g.lineStyle(2.2 * Math.max(0.7, s), 1712954, 1);
        g.strokeCircle(nx, ny, 8.5 * s * pulse);
      }
    }
    drawLiquid() {
      const g = this.liquidGfx;
      g.clear();
      const s = this.flaskScale;
      const totalTaste = this.visualState.tastes.sweet + this.visualState.tastes.salty + this.visualState.tastes.sour + this.visualState.tastes.bitter + this.visualState.tastes.umami;
      const fillRatio = import_phaser.default.Math.Clamp(
        0.24 + totalTaste / 280 * 0.48 + this.visualState.aromas.length * 0.06,
        0.22,
        0.74
      );
      const baseHalfW = this.visualState.equippedFlask === "erlenmeyer" ? 118 * s : this.visualState.equippedFlask === "decanter" ? 106 * s : this.visualState.equippedFlask === "condenser" ? 68 * s : 102 * s;
      const topHalfW = this.visualState.equippedFlask === "erlenmeyer" ? baseHalfW * (1 - fillRatio * 0.58) : this.visualState.equippedFlask === "decanter" ? baseHalfW * (1 - fillRatio * 0.28) : baseHalfW * 0.98;
      const bottomY = this.flaskY + 218 * s;
      const liquidH = 225 * s * fillRatio;
      const topY = bottomY - liquidH;
      g.fillStyle(this.visualState.liquidColorHex, 0.56);
      g.beginPath();
      g.moveTo(this.centerX - baseHalfW, bottomY - 12 * s);
      g.lineTo(this.centerX - topHalfW, topY);
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const x = import_phaser.default.Math.Linear(this.centerX - topHalfW, this.centerX + topHalfW, frac);
        const wave = Math.sin(this.simTime * 4.5 + frac * Math.PI * 3) * (5 * s);
        g.lineTo(x, topY + wave);
      }
      g.lineTo(this.centerX + baseHalfW, bottomY - 12 * s);
      g.closePath();
      g.fillPath();
      g.fillStyle(this.visualState.liquidColorHex, 0.34);
      g.fillEllipse(this.centerX, bottomY - 12 * s, baseHalfW * 2, 26 * s);
      g.fillStyle(16777215, 0.32);
      g.fillEllipse(this.centerX, topY, topHalfW * 2, 16 * s);
      g.lineStyle(3 * Math.max(0.7, s / 0.48), 16777215, 0.78);
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const x = import_phaser.default.Math.Linear(this.centerX - topHalfW, this.centerX + topHalfW, frac);
        const wave = Math.sin(this.simTime * 4.5 + frac * Math.PI * 3) * (5 * s);
        if (i === 0) g.moveTo(x, topY + wave);
        else g.lineTo(x, topY + wave);
      }
      g.strokePath();
      if (this.visualState.equippedGear.includes("stirrer")) {
        g.lineStyle(3 * Math.max(0.7, s / 0.48), 2282478, 0.85);
        for (let ring = 0; ring < 3; ring++) {
          const ry = bottomY - (32 + ring * 44) * s;
          if (ry > topY + 12 * s) {
            const rx = (28 + ring * 18) * s;
            const phase = this.simTime * 5 + ring * 1.4;
            g.strokeEllipse(this.centerX + Math.sin(phase) * 6 * s, ry, rx * 2, 12 * s);
          }
        }
      }
      for (const b of this.bubbles) {
        const bx = this.centerX + b.x * 0.85;
        const by = bottomY - 18 * s - (b.y + 40 * s) % Math.max(24, liquidH);
        if (by > topY + 8 * s && by < bottomY - 14 * s) {
          g.fillStyle(16777215, Math.min(0.85, b.alpha + 0.2));
          g.fillCircle(bx, by, b.r);
        }
      }
    }
    drawAromaCloudsAndBlockade() {
      const g = this.cloudsGfx;
      g.clear();
      for (const c of this.clouds) {
        g.fillStyle(c.color, c.alpha * 0.88);
        g.lineStyle(2.4, 1712954, c.alpha);
        this.drawGeometricShape(g, c.shape, c.x, c.y, c.size, c.rot);
      }
      if (this.blockAnim > 0.03) {
        const s = this.flaskScale / 0.48;
        const spread = (1 - this.blockAnim) * 52 * s;
        const y = this.airwayBlockY;
        g.fillStyle(16735603, 0.92 * this.blockAnim);
        g.lineStyle(3 * Math.max(0.7, s), 1712954, this.blockAnim);
        const leftX = this.centerX - 18 * s - spread;
        const rightX = this.centerX + 18 * s + spread;
        g.fillCircle(leftX, y, 18 * s);
        g.strokeCircle(leftX, y, 18 * s);
        g.fillCircle(rightX, y, 18 * s);
        g.strokeCircle(rightX, y, 18 * s);
        if (this.blockAnim > 0.5) {
          g.fillCircle(this.centerX, y - 4 * s, 21 * s * this.blockAnim);
          g.strokeCircle(this.centerX, y - 4 * s, 21 * s * this.blockAnim);
          g.lineStyle(4 * Math.max(0.7, s), 16777215, this.blockAnim);
          const xs = 9 * s;
          g.beginPath();
          g.moveTo(this.centerX - xs, y - 4 * s - xs);
          g.lineTo(this.centerX + xs, y - 4 * s + xs);
          g.moveTo(this.centerX + xs, y - 4 * s - xs);
          g.lineTo(this.centerX - xs, y - 4 * s + xs);
          g.strokePath();
        }
      }
    }
    drawGeometricShape(g, shape, x, y, r, rot) {
      const drawPoly = (sides) => {
        g.beginPath();
        for (let i = 0; i < sides; i++) {
          const ang = rot + i / sides * Math.PI * 2;
          const px = x + Math.cos(ang) * r;
          const py = y + Math.sin(ang) * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fillPath();
        g.strokePath();
      };
      switch (shape) {
        case "triangle":
          drawPoly(3);
          break;
        case "diamond":
          drawPoly(4);
          break;
        case "pentagon":
          drawPoly(5);
          break;
        case "hexagon":
          drawPoly(6);
          break;
        case "octagon":
          drawPoly(8);
          break;
        case "star": {
          g.beginPath();
          const pts = 8;
          for (let i = 0; i < pts; i++) {
            const rad = i % 2 === 0 ? r * 1.15 : r * 0.5;
            const ang = rot + i / pts * Math.PI * 2;
            const px = x + Math.cos(ang) * rad;
            const py = y + Math.sin(ang) * rad;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.closePath();
          g.fillPath();
          g.strokePath();
          break;
        }
        case "shield": {
          g.beginPath();
          g.moveTo(x - r * 0.8, y - r * 0.7);
          g.lineTo(x + r * 0.8, y - r * 0.7);
          g.lineTo(x + r * 0.9, y + r * 0.2);
          g.lineTo(x, y + r);
          g.lineTo(x - r * 0.9, y + r * 0.2);
          g.closePath();
          g.fillPath();
          g.strokePath();
          break;
        }
        case "ring": {
          g.fillCircle(x, y, r);
          g.strokeCircle(x, y, r);
          g.fillStyle(16777215, 0.75);
          g.fillCircle(x, y, r * 0.42);
          break;
        }
      }
    }
    drawSparks() {
      const g = this.fxGfx;
      g.clear();
      for (const sp of this.sparks) {
        const a = 1 - sp.life / sp.maxLife;
        g.fillStyle(sp.color, a);
        g.fillCircle(sp.x, sp.y, sp.size * (0.4 + a * 0.6));
      }
    }
  };

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/systems/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_lab.mp3",
    tick: "assets/audio/sfx_tick.wav",
    plop: "assets/audio/sfx_plop.wav",
    bubble: "assets/audio/sfx_bubble.wav",
    airway_open: "assets/audio/sfx_airway_open.wav",
    airway_block: "assets/audio/sfx_airway_block.wav",
    complete: "assets/audio/sfx_complete.wav",
    unlock: "assets/audio/sfx_unlock.wav",
    click: "assets/audio/sfx_click.wav",
    remove: "assets/audio/sfx_remove.wav"
  };
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "tbi_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async unlockAndStart() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playTick(value01) {
      const rate = 0.8 + value01 * 0.55;
      this.manager.playSfx("tick", { volume: 0.32, rate, minGapMs: 55 });
    }
    playPlop() {
      this.manager.playSfx("plop", { volume: 0.72, jitter: 0.08, minGapMs: 40 });
      setTimeout(() => {
        this.manager.playSfx("bubble", { volume: 0.45, jitter: 0.12, minGapMs: 60 });
      }, 90);
    }
    playRemove() {
      this.manager.playSfx("remove", { volume: 0.55, jitter: 0.08 });
    }
    playAirway(blocked) {
      this.manager.playSfx(blocked ? "airway_block" : "airway_open", { volume: 0.7 });
    }
    playComplete() {
      this.manager.playSfx("complete", { volume: 0.8 });
    }
    playUnlock() {
      this.manager.playSfx("unlock", { volume: 0.75 });
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.45, jitter: 0.05 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/systems/storage.ts
  var SAVE_KEY = "tbi_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    orderIndex: 0,
    completedOrders: [],
    researchPoints: 0,
    totalStars: 0,
    unlockedFlasks: ["beaker"],
    equippedFlask: "beaker",
    unlockedGear: [],
    equippedGear: []
  };
  var VALID_FLASKS = new Set(FLASKS.map((f) => f.id));
  var VALID_GEAR = new Set(GEAR_ITEMS.map((g) => g.id));
  async function loadLabSave() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const unlockedFlasks = Array.isArray(raw.unlockedFlasks) ? raw.unlockedFlasks.filter((id) => VALID_FLASKS.has(id)) : ["beaker"];
    if (!unlockedFlasks.includes("beaker")) unlockedFlasks.unshift("beaker");
    const equippedFlask = raw.equippedFlask && unlockedFlasks.includes(raw.equippedFlask) ? raw.equippedFlask : "beaker";
    const unlockedGear = Array.isArray(raw.unlockedGear) ? raw.unlockedGear.filter((id) => VALID_GEAR.has(id)) : [];
    const equippedGear = Array.isArray(raw.equippedGear) ? raw.equippedGear.filter(
      (id) => VALID_GEAR.has(id) && unlockedGear.includes(id)
    ) : [];
    const orderIndex = typeof raw.orderIndex === "number" && Number.isFinite(raw.orderIndex) ? Math.max(0, Math.min(FLAVOR_ORDERS.length - 1, Math.floor(raw.orderIndex))) : 0;
    return {
      schemaVersion: 1,
      orderIndex,
      completedOrders: Array.isArray(raw.completedOrders) ? raw.completedOrders.filter((x) => typeof x === "string") : [],
      researchPoints: typeof raw.researchPoints === "number" && Number.isFinite(raw.researchPoints) ? Math.max(0, Math.floor(raw.researchPoints)) : 0,
      totalStars: typeof raw.totalStars === "number" && Number.isFinite(raw.totalStars) ? Math.max(0, Math.floor(raw.totalStars)) : 0,
      unlockedFlasks,
      equippedFlask,
      unlockedGear,
      equippedGear
    };
  }
  async function persistLabSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function attachAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12e3 });
  }

  // src/ui/HudController.ts
  var HudController = class {
    actions;
    sliderInputs = /* @__PURE__ */ new Map();
    sliderValueEls = /* @__PURE__ */ new Map();
    targetTickEls = /* @__PURE__ */ new Map();
    aromaButtons = /* @__PURE__ */ new Map();
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    hudRoot = document.getElementById("hud-root");
    hudOrderProgress = document.getElementById("hud-order-progress");
    hudStars = document.getElementById("hud-stars");
    hudRp = document.getElementById("hud-rp");
    btnModeToggle = document.getElementById("btn-mode-toggle");
    btnShop = document.getElementById("btn-shop");
    shopNotifyDot = document.getElementById("shop-notify-dot");
    btnMute = document.getElementById("btn-mute");
    airwayBanner = document.getElementById("airway-banner");
    airwayIcon = document.getElementById("airway-icon");
    airwayText = document.getElementById("airway-text");
    btnStuffy = document.getElementById("btn-stuffy");
    btnClearFlask = document.getElementById("btn-clear-flask");
    orderPanelHeading = document.getElementById("order-panel-heading");
    orderTag = document.getElementById("order-tag");
    orderCardBox = document.getElementById("order-card-box");
    orderName = document.getElementById("order-name");
    orderClue = document.getElementById("order-clue");
    orderHints = document.getElementById("order-hints");
    readoutTongue = document.getElementById("readout-tongue");
    readoutBrain = document.getElementById("readout-brain");
    matchWrap = document.getElementById("match-wrap");
    matchPct = document.getElementById("match-pct");
    matchBarFill = document.getElementById("match-bar-fill");
    btnClearAirway = document.getElementById("btn-clear-airway");
    btnServe = document.getElementById("btn-serve");
    aromaCountLabel = document.getElementById("aroma-count-label");
    completeModal = document.getElementById("complete-modal");
    completeTitle = document.getElementById("complete-title");
    completeStars = document.getElementById("complete-stars");
    completeRewards = document.getElementById("complete-rewards");
    completeFact = document.getElementById("complete-fact");
    btnNextOrder = document.getElementById("btn-next-order");
    btnOpenShopFromComplete = document.getElementById("btn-open-shop-from-complete");
    shopModal = document.getElementById("shop-modal");
    shopRpBadge = document.getElementById("shop-rp-badge");
    btnCloseShop = document.getElementById("btn-close-shop");
    shopFlasksGrid = document.getElementById("shop-flasks-grid");
    shopGearGrid = document.getElementById("shop-gear-grid");
    dragGhost = document.getElementById("drag-ghost");
    lastState = null;
    constructor(actions) {
      this.actions = actions;
      this.buildSliders();
      this.buildAromaChips();
      this.bindEvents();
    }
    markReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "START MIXING";
    }
    buildSliders() {
      const container = document.getElementById("sliders-container");
      container.innerHTML = "";
      for (const taste of TASTES) {
        const row = document.createElement("div");
        row.className = "taste-row";
        const head = document.createElement("div");
        head.className = "taste-row-head";
        head.innerHTML = `<span><span class="taste-dot" style="background:${taste.color}"></span>${taste.label}</span>`;
        const valEl = document.createElement("span");
        valEl.textContent = "0%";
        head.appendChild(valEl);
        const wrap = document.createElement("div");
        wrap.className = "slider-wrap";
        const tick = document.createElement("div");
        tick.className = "target-tick hud-hidden";
        wrap.appendChild(tick);
        const input = document.createElement("input");
        input.type = "range";
        input.min = "0";
        input.max = "100";
        input.step = "1";
        input.value = "0";
        input.className = "taste-slider";
        input.style.setProperty("--thumb-color", taste.color);
        input.setAttribute("aria-label", `${taste.label} taste level`);
        input.addEventListener("input", () => {
          this.actions.onTasteChange(taste.key, Number(input.value));
        });
        wrap.appendChild(input);
        row.appendChild(head);
        row.appendChild(wrap);
        container.appendChild(row);
        this.sliderInputs.set(taste.key, input);
        this.sliderValueEls.set(taste.key, valEl);
        this.targetTickEls.set(taste.key, tick);
      }
    }
    buildAromaChips() {
      const list = document.getElementById("aroma-list");
      list.innerHTML = "";
      for (const aroma of AROMAS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "aroma-chip";
        btn.title = `${aroma.name}: ${aroma.note}`;
        const swatch = document.createElement("span");
        swatch.className = "aroma-swatch";
        swatch.style.background = aroma.color;
        swatch.style.borderRadius = aroma.shape === "ring" ? "50%" : aroma.shape === "diamond" ? "2px" : "4px";
        if (aroma.shape === "diamond") swatch.style.transform = "rotate(45deg)";
        const label = document.createElement("span");
        label.textContent = aroma.shortName;
        btn.appendChild(swatch);
        btn.appendChild(label);
        let startX = 0;
        let startY = 0;
        let dragging = false;
        btn.addEventListener("pointerdown", (ev) => {
          startX = ev.clientX;
          startY = ev.clientY;
          dragging = false;
          btn.setPointerCapture(ev.pointerId);
        });
        btn.addEventListener("pointermove", (ev) => {
          if (!btn.hasPointerCapture(ev.pointerId)) return;
          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (!dragging && dist > 12) {
            dragging = true;
            this.dragGhost.textContent = `\u{1F9EA} ${aroma.name}`;
            this.dragGhost.style.background = aroma.color;
            this.dragGhost.style.color = "#1a233a";
            this.dragGhost.style.display = "block";
          }
          if (dragging) {
            this.dragGhost.style.left = `${ev.clientX}px`;
            this.dragGhost.style.top = `${ev.clientY}px`;
          }
        });
        const finishPointer = (ev) => {
          if (btn.hasPointerCapture(ev.pointerId)) {
            btn.releasePointerCapture(ev.pointerId);
          }
          if (dragging) {
            this.dragGhost.style.display = "none";
            dragging = false;
            this.actions.onDropAromaOnCanvas(ev.clientX, ev.clientY, aroma.id);
          } else {
            this.actions.onToggleAroma(aroma.id);
          }
        };
        btn.addEventListener("pointerup", finishPointer);
        btn.addEventListener("pointercancel", () => {
          this.dragGhost.style.display = "none";
          dragging = false;
        });
        list.appendChild(btn);
        this.aromaButtons.set(aroma.id, btn);
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.actions.onStart());
      this.btnStuffy.addEventListener("click", () => this.actions.onToggleStuffy());
      this.btnClearAirway.addEventListener("click", () => this.actions.onClearAirway());
      this.btnClearFlask.addEventListener("click", () => this.actions.onResetMix());
      this.btnServe.addEventListener("click", () => this.actions.onServe());
      this.btnNextOrder.addEventListener("click", () => {
        this.hideCompleteModal();
        this.actions.onNextOrder();
      });
      this.btnModeToggle.addEventListener("click", () => this.actions.onToggleSandbox());
      this.btnMute.addEventListener("click", () => this.actions.onToggleMute());
      this.btnShop.addEventListener("click", () => this.openShop());
      this.btnOpenShopFromComplete.addEventListener("click", () => {
        this.hideCompleteModal();
        this.openShop();
      });
      this.btnCloseShop.addEventListener("click", () => this.closeShop());
    }
    render(state) {
      this.lastState = state;
      const isTitle = state.screen === "title";
      this.titleOverlay.classList.toggle("hud-hidden", !isTitle);
      this.hudRoot.classList.toggle("hud-hidden", isTitle);
      this.hudOrderProgress.textContent = state.mode === "sandbox" ? "Sandbox Lab" : `Order ${state.orderIndex + 1} / ${FLAVOR_ORDERS.length}`;
      this.hudStars.textContent = String(state.save.totalStars);
      this.hudRp.textContent = `${state.save.researchPoints} RP`;
      this.btnModeToggle.textContent = state.mode === "sandbox" ? "Orders" : "Sandbox";
      this.btnMute.textContent = state.muted ? "\u{1F507}" : "\u{1F50A}";
      const canBuyAny = FLASKS.some(
        (f) => !state.save.unlockedFlasks.includes(f.id) && state.save.researchPoints >= f.cost
      ) || GEAR_ITEMS.some(
        (g) => !state.save.unlockedGear.includes(g.id) && state.save.researchPoints >= g.cost
      );
      this.shopNotifyDot.classList.toggle("hud-hidden", !canBuyAny);
      const showTargetTicks = state.mode === "orders" && state.order !== null && state.save.equippedGear.includes("prism");
      for (const taste of TASTES) {
        const val = state.tastes[taste.key];
        const input = this.sliderInputs.get(taste.key);
        const valEl = this.sliderValueEls.get(taste.key);
        const tickEl = this.targetTickEls.get(taste.key);
        if (input && Number(input.value) !== val) input.value = String(val);
        if (valEl) valEl.textContent = `${val}%`;
        if (tickEl) {
          if (showTargetTicks && state.order) {
            tickEl.classList.remove("hud-hidden");
            tickEl.style.left = `${state.order.targetTastes[taste.key]}%`;
          } else {
            tickEl.classList.add("hud-hidden");
          }
        }
      }
      this.airwayBanner.classList.toggle("blocked", state.stuffyNose);
      this.airwayIcon.textContent = state.stuffyNose ? "\u{1F6AB}" : "\u{1F32C}\uFE0F";
      this.airwayText.textContent = state.stuffyNose ? "Retronasal Airway: BLOCKED!" : "Retronasal Airway: OPEN";
      this.btnStuffy.classList.toggle("stuffy-active", state.stuffyNose);
      this.btnStuffy.textContent = state.stuffyNose ? "\u{1F927} Stuffy Nose: ON" : "\u{1F927} Stuffy Nose: OFF";
      if (state.mode === "sandbox" || !state.order) {
        this.orderPanelHeading.textContent = "\u{1F52C} Freeplay Lab";
        this.orderTag.textContent = "Experiment";
        this.orderName.textContent = "Flavor Sandbox";
        this.orderClue.textContent = "Mix any 5 tastes & up to 3 aroma molecules, then toggle Stuffy Nose to watch flavor vanish!";
        this.orderHints.innerHTML = "";
        this.matchWrap.classList.add("hud-hidden");
        this.btnServe.classList.add("hud-hidden");
        this.btnClearAirway.classList.add("hud-hidden");
      } else {
        this.orderPanelHeading.textContent = "\u{1F4CB} Flavor Order";
        this.orderTag.textContent = state.order.stuffyChallenge ? "Stuffy Event" : "Illusion";
        this.orderCardBox.style.background = state.order.stuffyChallenge ? "#ffe4e6" : "#fef3c7";
        this.orderName.textContent = state.order.name;
        this.orderClue.textContent = state.order.clue;
        const chips = [];
        chips.push(`Aromas: ${state.order.targetAromas.length}`);
        const dominant = TASTES.filter((t) => state.order.targetTastes[t.key] >= 35).map(
          (t) => t.label
        );
        if (dominant.length > 0) chips.push(`Key: ${dominant.join(" + ")}`);
        if (state.save.equippedGear.includes("prism")) {
          chips.push(
            `Prism: ${state.order.targetAromas.map((a) => AROMA_BY_ID[a].shortName).join(", ")}`
          );
        }
        this.orderHints.innerHTML = chips.map((c) => `<span class="hint-chip">${c}</span>`).join("");
        this.matchWrap.classList.remove("hud-hidden");
        this.matchPct.textContent = `${state.perception.matchPercent}%`;
        this.matchBarFill.style.width = `${state.perception.matchPercent}%`;
        this.btnClearAirway.classList.toggle("hud-hidden", !state.stuffyNose);
        this.btnServe.classList.remove("hud-hidden");
        const ready = state.perception.matchPercent >= 75 && !state.stuffyNose;
        this.btnServe.disabled = !ready;
        this.btnServe.classList.toggle("serve-ready", ready);
        this.btnServe.textContent = state.stuffyNose ? "Clear Nose to Serve!" : ready ? "Serve Illusion! \u2728" : "Serve Illusion (75%+)";
      }
      this.readoutTongue.textContent = state.perception.tongueText;
      this.readoutBrain.textContent = state.perception.brainText;
      this.readoutBrain.classList.toggle("collapsed", state.perception.isCollapsed);
      this.aromaCountLabel.textContent = `${state.aromas.length} / 3 in flask`;
      for (const aroma of AROMAS) {
        const btn = this.aromaButtons.get(aroma.id);
        if (btn) {
          btn.classList.toggle("active", state.aromas.includes(aroma.id));
        }
      }
      if (!this.shopModal.classList.contains("hud-hidden")) {
        this.renderShopContents(state.save);
      }
    }
    showCompleteModal(order, stars, rpAwarded, isFinalOrder) {
      this.completeTitle.textContent = `${order.name} Perfected!`;
      this.completeStars.textContent = "\u2B50".repeat(stars) + "\u2606".repeat(3 - stars);
      this.completeRewards.textContent = `+${rpAwarded} Research Points  \u2022  ${stars} Star${stars > 1 ? "s" : ""}`;
      this.completeFact.innerHTML = `<strong>Sensory Science:</strong> ${order.scienceFact}`;
      this.btnNextOrder.textContent = isFinalOrder ? "Replay Orders \u2192" : "Next Order \u2192";
      this.completeModal.classList.remove("hud-hidden");
    }
    hideCompleteModal() {
      this.completeModal.classList.add("hud-hidden");
    }
    openShop() {
      if (this.lastState) {
        this.renderShopContents(this.lastState.save);
      }
      this.shopModal.classList.remove("hud-hidden");
    }
    closeShop() {
      this.shopModal.classList.add("hud-hidden");
    }
    renderShopContents(save) {
      this.shopRpBadge.textContent = `${save.researchPoints} RP`;
      this.shopFlasksGrid.innerHTML = "";
      for (const flask of FLASKS) {
        const owned = save.unlockedFlasks.includes(flask.id);
        const equipped = save.equippedFlask === flask.id;
        const canAfford = save.researchPoints >= flask.cost;
        const card = document.createElement("div");
        card.className = `shop-item ${equipped ? "equipped" : ""}`;
        card.innerHTML = `
        <div>
          <div class="shop-item-name">${flask.name}</div>
          <div class="shop-item-desc">${flask.perk}</div>
        </div>
      `;
        const btn = document.createElement("button");
        btn.className = `btn-lab ${equipped ? "" : owned ? "primary" : "amber"}`;
        btn.textContent = equipped ? "Equipped \u2713" : owned ? "Equip" : `Unlock (${flask.cost} RP)`;
        btn.disabled = equipped || !owned && !canAfford;
        btn.addEventListener("click", () => this.actions.onBuyOrEquipFlask(flask.id));
        card.appendChild(btn);
        this.shopFlasksGrid.appendChild(card);
      }
      this.shopGearGrid.innerHTML = "";
      for (const gear of GEAR_ITEMS) {
        const owned = save.unlockedGear.includes(gear.id);
        const equipped = save.equippedGear.includes(gear.id);
        const canAfford = save.researchPoints >= gear.cost;
        const card = document.createElement("div");
        card.className = `shop-item ${equipped ? "equipped" : ""}`;
        card.innerHTML = `
        <div>
          <div class="shop-item-name">${gear.name}</div>
          <div class="shop-item-desc">${gear.perk}</div>
        </div>
      `;
        const btn = document.createElement("button");
        btn.className = `btn-lab ${equipped ? "" : owned ? "primary" : "amber"}`;
        btn.textContent = equipped ? "Active \u2713" : owned ? "Equip" : `Unlock (${gear.cost} RP)`;
        btn.disabled = !owned && !canAfford;
        btn.addEventListener("click", () => this.actions.onBuyOrEquipGear(gear.id));
        card.appendChild(btn);
        this.shopGearGrid.appendChild(card);
      }
    }
  };

  // src/main.ts
  var TasteBudIllusionistApp = class {
    phaserGame;
    labScene = new LabScene();
    audio = new LabAudio();
    hud;
    screen = "title";
    mode = "orders";
    tastes = emptyTastes();
    aromas = [];
    stuffyNose = false;
    save = structuredClone(DEFAULT_SAVE);
    sceneReady = false;
    async boot() {
      this.save = await loadLabSave();
      this.hud = new HudController({
        onStart: () => this.startGame(),
        onTasteChange: (key, val) => this.setTaste(key, val),
        onToggleAroma: (id) => this.toggleAroma(id),
        onDropAromaOnCanvas: (x, y, id) => this.labScene.handleExternalDrop(x, y, id),
        onToggleStuffy: () => this.setStuffyNose(!this.stuffyNose),
        onClearAirway: () => this.setStuffyNose(false),
        onResetMix: () => this.resetMix(),
        onServe: () => this.serveOrder(),
        onNextOrder: () => this.nextOrder(),
        onToggleSandbox: () => this.toggleMode(),
        onToggleMute: () => {
          this.audio.toggleMute();
          this.syncAll();
        },
        onBuyOrEquipFlask: (id) => this.buyOrEquipFlask(id),
        onBuyOrEquipGear: (id) => this.buyOrEquipGear(id)
      });
      this.labScene.setCallbacks(
        () => {
          this.sceneReady = true;
          this.hud.markReady();
          this.tastes = { sweet: 70, salty: 5, sour: 35, bitter: 5, umami: 5 };
          this.aromas = ["ester_berry"];
          this.syncAll();
        },
        (aromaId) => {
          if (!this.aromas.includes(aromaId)) {
            this.toggleAroma(aromaId);
          } else {
            this.audio.playPlop();
            this.labScene.triggerSplash(AROMA_BY_ID[aromaId].hex, 12);
          }
        }
      );
      const config = {
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#87b5a8",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.labScene]
      };
      this.phaserGame = new import_phaser2.default.Game(config);
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      attachAutoSave(() => this.save);
      this.registerWindowHandle();
    }
    getCurrentOrder() {
      if (this.mode === "sandbox") return null;
      return FLAVOR_ORDERS[this.save.orderIndex % FLAVOR_ORDERS.length];
    }
    startGame() {
      if (!this.sceneReady) return;
      void this.audio.unlockAndStart();
      this.audio.playClick();
      this.screen = "playing";
      this.loadOrderState(this.save.orderIndex);
    }
    loadOrderState(index) {
      this.save.orderIndex = (index % FLAVOR_ORDERS.length + FLAVOR_ORDERS.length) % FLAVOR_ORDERS.length;
      const order = this.getCurrentOrder();
      this.tastes = emptyTastes();
      this.aromas = [];
      this.stuffyNose = Boolean(order?.stuffyChallenge);
      this.syncAll();
    }
    setTaste(key, value) {
      const clamped = Math.max(0, Math.min(100, Math.round(value)));
      if (this.tastes[key] === clamped) return;
      this.tastes[key] = clamped;
      this.audio.playTick(clamped / 100);
      this.syncAll();
    }
    toggleAroma(id) {
      const idx = this.aromas.indexOf(id);
      if (idx >= 0) {
        this.aromas.splice(idx, 1);
        this.audio.playRemove();
      } else {
        if (this.aromas.length >= 3) {
          this.aromas.shift();
        }
        this.aromas.push(id);
        this.audio.playPlop();
        this.labScene.triggerSplash(AROMA_BY_ID[id].hex, 14);
      }
      this.syncAll();
    }
    setStuffyNose(blocked) {
      if (this.stuffyNose === blocked) return;
      this.stuffyNose = blocked;
      this.audio.playAirway(blocked);
      this.syncAll();
    }
    resetMix() {
      this.tastes = emptyTastes();
      this.aromas = [];
      this.audio.playRemove();
      this.syncAll();
    }
    toggleMode() {
      this.audio.playClick();
      this.mode = this.mode === "orders" ? "sandbox" : "orders";
      if (this.mode === "orders") {
        const order = this.getCurrentOrder();
        this.stuffyNose = Boolean(order?.stuffyChallenge);
      }
      this.syncAll();
    }
    serveOrder() {
      const order = this.getCurrentOrder();
      if (!order || this.stuffyNose) return false;
      const perception = evaluateMix(
        this.tastes,
        this.aromas,
        order,
        this.stuffyNose,
        this.save.equippedFlask,
        this.save.equippedGear
      );
      if (perception.matchPercent < 75) return false;
      const flaskMeta = FLASKS.find((f) => f.id === this.save.equippedFlask) ?? FLASKS[0];
      let rpMult = flaskMeta.rpBonus;
      if (this.save.equippedGear.includes("stirrer")) rpMult += 0.15;
      if (this.save.equippedGear.includes("prism")) rpMult += 0.2;
      const stars = Math.max(1, perception.starsEarned);
      const rpAwarded = Math.round(order.rewardRp * rpMult * (0.85 + stars * 0.15));
      this.save.researchPoints += rpAwarded;
      this.save.totalStars += stars;
      if (!this.save.completedOrders.includes(order.id)) {
        this.save.completedOrders.push(order.id);
      }
      this.audio.playComplete();
      this.labScene.triggerCelebration();
      void persistLabSave(this.save);
      this.syncAll();
      const isFinal = this.save.orderIndex >= FLAVOR_ORDERS.length - 1;
      this.hud.showCompleteModal(order, stars, rpAwarded, isFinal);
      return true;
    }
    nextOrder() {
      this.audio.playClick();
      this.loadOrderState(this.save.orderIndex + 1);
      void persistLabSave(this.save);
    }
    buyOrEquipFlask(id) {
      const meta = FLASKS.find((f) => f.id === id);
      if (!meta) return false;
      if (!this.save.unlockedFlasks.includes(id)) {
        if (this.save.researchPoints < meta.cost) return false;
        this.save.researchPoints -= meta.cost;
        this.save.unlockedFlasks.push(id);
        this.audio.playUnlock();
      } else {
        this.audio.playClick();
      }
      this.save.equippedFlask = id;
      void persistLabSave(this.save);
      this.syncAll();
      return true;
    }
    buyOrEquipGear(id) {
      const meta = GEAR_ITEMS.find((g) => g.id === id);
      if (!meta) return false;
      if (!this.save.unlockedGear.includes(id)) {
        if (this.save.researchPoints < meta.cost) return false;
        this.save.researchPoints -= meta.cost;
        this.save.unlockedGear.push(id);
        this.save.equippedGear.push(id);
        this.audio.playUnlock();
      } else {
        const eqIdx = this.save.equippedGear.indexOf(id);
        if (eqIdx >= 0) this.save.equippedGear.splice(eqIdx, 1);
        else this.save.equippedGear.push(id);
        this.audio.playClick();
      }
      void persistLabSave(this.save);
      this.syncAll();
      return true;
    }
    syncAll() {
      const order = this.getCurrentOrder();
      const perception = evaluateMix(
        this.tastes,
        this.aromas,
        order,
        this.stuffyNose,
        this.save.equippedFlask,
        this.save.equippedGear
      );
      if (this.sceneReady) {
        this.labScene.applyState({
          tastes: this.tastes,
          aromas: this.aromas,
          liquidColorHex: perception.liquidColorHex,
          stuffyNose: this.stuffyNose,
          equippedFlask: this.save.equippedFlask,
          equippedGear: this.save.equippedGear,
          matchPercent: perception.matchPercent
        });
      }
      this.hud.render({
        screen: this.screen,
        mode: this.mode,
        order,
        orderIndex: this.save.orderIndex,
        tastes: this.tastes,
        aromas: this.aromas,
        stuffyNose: this.stuffyNose,
        perception,
        save: this.save,
        muted: this.audio.isMuted()
      });
    }
    getSnapshot() {
      const order = this.getCurrentOrder();
      const perception = evaluateMix(
        this.tastes,
        this.aromas,
        order,
        this.stuffyNose,
        this.save.equippedFlask,
        this.save.equippedGear
      );
      const bounds = this.sceneReady ? this.labScene.getFlaskBounds() : { x: 640, y: 360 };
      return {
        screen: this.screen,
        mode: this.mode,
        score: this.save.researchPoints,
        lives: 3,
        orderIndex: this.save.orderIndex,
        orderName: order ? order.name : "Sandbox",
        researchPoints: this.save.researchPoints,
        totalStars: this.save.totalStars,
        stuffyNose: this.stuffyNose,
        tastes: { ...this.tastes },
        aromas: [...this.aromas],
        matchPercent: perception.matchPercent,
        equippedFlask: this.save.equippedFlask,
        equippedGear: [...this.save.equippedGear],
        player: { x: Math.round(bounds.x), y: Math.round(bounds.y) }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            if (self.sceneReady) self.labScene.stepSimulation(dt);
          }
        },
        pause() {
          self.phaserGame.scene.pause("LabScene");
        },
        resume() {
          self.phaserGame.scene.resume("LabScene");
        },
        startGame: () => self.startGame(),
        setTaste: (k, v) => self.setTaste(k, v),
        toggleAroma: (id) => self.toggleAroma(id),
        setStuffyNose: (b) => self.setStuffyNose(b),
        serveOrder: () => self.serveOrder(),
        nextOrder: () => self.nextOrder(),
        buyOrEquipFlask: (id) => self.buyOrEquipFlask(id),
        buyOrEquipGear: (id) => self.buyOrEquipGear(id)
      };
      window.game = handle;
    }
  };
  async function main() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const app = new TasteBudIllusionistApp();
    await app.boot();
  }
  void main();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUVEelNBei9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9kYXRhL2NoZW1pc3RyeS50cyIsICIuLi9zcmMvc2NlbmVzL0xhYlNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIEFST01BX0JZX0lELFxuICBGTEFTS1MsXG4gIEZMQVZPUl9PUkRFUlMsXG4gIEdFQVJfSVRFTVMsXG4gIGVtcHR5VGFzdGVzLFxuICBldmFsdWF0ZU1peCxcbn0gZnJvbSAnLi9kYXRhL2NoZW1pc3RyeSc7XG5pbXBvcnQgeyBMYWJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xhYlNjZW5lJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9zeXN0ZW1zL2F1ZGlvJztcbmltcG9ydCB7IERFRkFVTFRfU0FWRSwgYXR0YWNoQXV0b1NhdmUsIGxvYWRMYWJTYXZlLCBwZXJzaXN0TGFiU2F2ZSB9IGZyb20gJy4vc3lzdGVtcy9zdG9yYWdlJztcbmltcG9ydCB7XG4gIEFyb21hSWQsXG4gIEZsYXNrSWQsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBHZWFySWQsXG4gIFNhdmVEYXRhLFxuICBUYXN0ZUtleSxcbiAgVGFzdGVQcm9maWxlLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuXG5jbGFzcyBUYXN0ZUJ1ZElsbHVzaW9uaXN0QXBwIHtcbiAgcHJpdmF0ZSBwaGFzZXJHYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgbGFiU2NlbmUgPSBuZXcgTGFiU2NlbmUoKTtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICBwcml2YXRlIGh1ZCE6IEh1ZENvbnRyb2xsZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiAnb3JkZXJzJyB8ICdzYW5kYm94JyA9ICdvcmRlcnMnO1xuICBwcml2YXRlIHRhc3RlczogVGFzdGVQcm9maWxlID0gZW1wdHlUYXN0ZXMoKTtcbiAgcHJpdmF0ZSBhcm9tYXM6IEFyb21hSWRbXSA9IFtdO1xuICBwcml2YXRlIHN0dWZmeU5vc2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHNjZW5lUmVhZHkgPSBmYWxzZTtcblxuICBhc3luYyBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuc2F2ZSA9IGF3YWl0IGxvYWRMYWJTYXZlKCk7XG5cbiAgICB0aGlzLmh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblRhc3RlQ2hhbmdlOiAoa2V5LCB2YWwpID0+IHRoaXMuc2V0VGFzdGUoa2V5LCB2YWwpLFxuICAgICAgb25Ub2dnbGVBcm9tYTogKGlkKSA9PiB0aGlzLnRvZ2dsZUFyb21hKGlkKSxcbiAgICAgIG9uRHJvcEFyb21hT25DYW52YXM6ICh4LCB5LCBpZCkgPT4gdGhpcy5sYWJTY2VuZS5oYW5kbGVFeHRlcm5hbERyb3AoeCwgeSwgaWQpLFxuICAgICAgb25Ub2dnbGVTdHVmZnk6ICgpID0+IHRoaXMuc2V0U3R1ZmZ5Tm9zZSghdGhpcy5zdHVmZnlOb3NlKSxcbiAgICAgIG9uQ2xlYXJBaXJ3YXk6ICgpID0+IHRoaXMuc2V0U3R1ZmZ5Tm9zZShmYWxzZSksXG4gICAgICBvblJlc2V0TWl4OiAoKSA9PiB0aGlzLnJlc2V0TWl4KCksXG4gICAgICBvblNlcnZlOiAoKSA9PiB0aGlzLnNlcnZlT3JkZXIoKSxcbiAgICAgIG9uTmV4dE9yZGVyOiAoKSA9PiB0aGlzLm5leHRPcmRlcigpLFxuICAgICAgb25Ub2dnbGVTYW5kYm94OiAoKSA9PiB0aGlzLnRvZ2dsZU1vZGUoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB9LFxuICAgICAgb25CdXlPckVxdWlwRmxhc2s6IChpZCkgPT4gdGhpcy5idXlPckVxdWlwRmxhc2soaWQpLFxuICAgICAgb25CdXlPckVxdWlwR2VhcjogKGlkKSA9PiB0aGlzLmJ1eU9yRXF1aXBHZWFyKGlkKSxcbiAgICB9KTtcblxuICAgIHRoaXMubGFiU2NlbmUuc2V0Q2FsbGJhY2tzKFxuICAgICAgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lUmVhZHkgPSB0cnVlO1xuICAgICAgICB0aGlzLmh1ZC5tYXJrUmVhZHkoKTtcbiAgICAgICAgLy8gUHJlLXNlZWQgdGl0bGUgc2NyZWVuIHdpdGggYSBsaXZlbHkgc3RyYXdiZXJyeSBkZW1vIHN3aXJsIVxuICAgICAgICB0aGlzLnRhc3RlcyA9IHsgc3dlZXQ6IDcwLCBzYWx0eTogNSwgc291cjogMzUsIGJpdHRlcjogNSwgdW1hbWk6IDUgfTtcbiAgICAgICAgdGhpcy5hcm9tYXMgPSBbJ2VzdGVyX2JlcnJ5J107XG4gICAgICAgIHRoaXMuc3luY0FsbCgpO1xuICAgICAgfSxcbiAgICAgIChhcm9tYUlkKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5hcm9tYXMuaW5jbHVkZXMoYXJvbWFJZCkpIHtcbiAgICAgICAgICB0aGlzLnRvZ2dsZUFyb21hKGFyb21hSWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVBsb3AoKTtcbiAgICAgICAgICB0aGlzLmxhYlNjZW5lLnRyaWdnZXJTcGxhc2goQVJPTUFfQllfSURbYXJvbWFJZF0uaGV4LCAxMik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICApO1xuXG4gICAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyM4N2I1YTgnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLmxhYlNjZW5lXSxcbiAgICB9O1xuXG4gICAgdGhpcy5waGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgICB0aGlzLnBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcblxuICAgIGF0dGFjaEF1dG9TYXZlKCgpID0+IHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50T3JkZXIoKSB7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3NhbmRib3gnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gRkxBVk9SX09SREVSU1t0aGlzLnNhdmUub3JkZXJJbmRleCAlIEZMQVZPUl9PUkRFUlMubGVuZ3RoXTtcbiAgfVxuXG4gIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmVSZWFkeSkgcmV0dXJuO1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkT3JkZXJTdGF0ZSh0aGlzLnNhdmUub3JkZXJJbmRleCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRPcmRlclN0YXRlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNhdmUub3JkZXJJbmRleCA9ICgoaW5kZXggJSBGTEFWT1JfT1JERVJTLmxlbmd0aCkgKyBGTEFWT1JfT1JERVJTLmxlbmd0aCkgJSBGTEFWT1JfT1JERVJTLmxlbmd0aDtcbiAgICBjb25zdCBvcmRlciA9IHRoaXMuZ2V0Q3VycmVudE9yZGVyKCk7XG4gICAgdGhpcy50YXN0ZXMgPSBlbXB0eVRhc3RlcygpO1xuICAgIHRoaXMuYXJvbWFzID0gW107XG4gICAgdGhpcy5zdHVmZnlOb3NlID0gQm9vbGVhbihvcmRlcj8uc3R1ZmZ5Q2hhbGxlbmdlKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHNldFRhc3RlKGtleTogVGFzdGVLZXksIHZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHZhbHVlKSkpO1xuICAgIGlmICh0aGlzLnRhc3Rlc1trZXldID09PSBjbGFtcGVkKSByZXR1cm47XG4gICAgdGhpcy50YXN0ZXNba2V5XSA9IGNsYW1wZWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5VGljayhjbGFtcGVkIC8gMTAwKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHRvZ2dsZUFyb21hKGlkOiBBcm9tYUlkKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5hcm9tYXMuaW5kZXhPZihpZCk7XG4gICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICB0aGlzLmFyb21hcy5zcGxpY2UoaWR4LCAxKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVJlbW92ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBpZiAodGhpcy5hcm9tYXMubGVuZ3RoID49IDMpIHtcbiAgICAgICAgdGhpcy5hcm9tYXMuc2hpZnQoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuYXJvbWFzLnB1c2goaWQpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGxvcCgpO1xuICAgICAgdGhpcy5sYWJTY2VuZS50cmlnZ2VyU3BsYXNoKEFST01BX0JZX0lEW2lkXS5oZXgsIDE0KTtcbiAgICB9XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBzZXRTdHVmZnlOb3NlKGJsb2NrZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdHVmZnlOb3NlID09PSBibG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5zdHVmZnlOb3NlID0gYmxvY2tlZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlBaXJ3YXkoYmxvY2tlZCk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICByZXNldE1peCgpOiB2b2lkIHtcbiAgICB0aGlzLnRhc3RlcyA9IGVtcHR5VGFzdGVzKCk7XG4gICAgdGhpcy5hcm9tYXMgPSBbXTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlSZW1vdmUoKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHRvZ2dsZU1vZGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLm1vZGUgPSB0aGlzLm1vZGUgPT09ICdvcmRlcnMnID8gJ3NhbmRib3gnIDogJ29yZGVycyc7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ29yZGVycycpIHtcbiAgICAgIGNvbnN0IG9yZGVyID0gdGhpcy5nZXRDdXJyZW50T3JkZXIoKTtcbiAgICAgIHRoaXMuc3R1ZmZ5Tm9zZSA9IEJvb2xlYW4ob3JkZXI/LnN0dWZmeUNoYWxsZW5nZSk7XG4gICAgfVxuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgc2VydmVPcmRlcigpOiBib29sZWFuIHtcbiAgICBjb25zdCBvcmRlciA9IHRoaXMuZ2V0Q3VycmVudE9yZGVyKCk7XG4gICAgaWYgKCFvcmRlciB8fCB0aGlzLnN0dWZmeU5vc2UpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBwZXJjZXB0aW9uID0gZXZhbHVhdGVNaXgoXG4gICAgICB0aGlzLnRhc3RlcyxcbiAgICAgIHRoaXMuYXJvbWFzLFxuICAgICAgb3JkZXIsXG4gICAgICB0aGlzLnN0dWZmeU5vc2UsXG4gICAgICB0aGlzLnNhdmUuZXF1aXBwZWRGbGFzayxcbiAgICAgIHRoaXMuc2F2ZS5lcXVpcHBlZEdlYXJcbiAgICApO1xuICAgIGlmIChwZXJjZXB0aW9uLm1hdGNoUGVyY2VudCA8IDc1KSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBmbGFza01ldGEgPSBGTEFTS1MuZmluZCgoZikgPT4gZi5pZCA9PT0gdGhpcy5zYXZlLmVxdWlwcGVkRmxhc2spID8/IEZMQVNLU1swXTtcbiAgICBsZXQgcnBNdWx0ID0gZmxhc2tNZXRhLnJwQm9udXM7XG4gICAgaWYgKHRoaXMuc2F2ZS5lcXVpcHBlZEdlYXIuaW5jbHVkZXMoJ3N0aXJyZXInKSkgcnBNdWx0ICs9IDAuMTU7XG4gICAgaWYgKHRoaXMuc2F2ZS5lcXVpcHBlZEdlYXIuaW5jbHVkZXMoJ3ByaXNtJykpIHJwTXVsdCArPSAwLjI7XG5cbiAgICBjb25zdCBzdGFycyA9IE1hdGgubWF4KDEsIHBlcmNlcHRpb24uc3RhcnNFYXJuZWQpO1xuICAgIGNvbnN0IHJwQXdhcmRlZCA9IE1hdGgucm91bmQob3JkZXIucmV3YXJkUnAgKiBycE11bHQgKiAoMC44NSArIHN0YXJzICogMC4xNSkpO1xuXG4gICAgdGhpcy5zYXZlLnJlc2VhcmNoUG9pbnRzICs9IHJwQXdhcmRlZDtcbiAgICB0aGlzLnNhdmUudG90YWxTdGFycyArPSBzdGFycztcbiAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRPcmRlcnMuaW5jbHVkZXMob3JkZXIuaWQpKSB7XG4gICAgICB0aGlzLnNhdmUuY29tcGxldGVkT3JkZXJzLnB1c2gob3JkZXIuaWQpO1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8ucGxheUNvbXBsZXRlKCk7XG4gICAgdGhpcy5sYWJTY2VuZS50cmlnZ2VyQ2VsZWJyYXRpb24oKTtcbiAgICB2b2lkIHBlcnNpc3RMYWJTYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG5cbiAgICBjb25zdCBpc0ZpbmFsID0gdGhpcy5zYXZlLm9yZGVySW5kZXggPj0gRkxBVk9SX09SREVSUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuaHVkLnNob3dDb21wbGV0ZU1vZGFsKG9yZGVyLCBzdGFycywgcnBBd2FyZGVkLCBpc0ZpbmFsKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIG5leHRPcmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMubG9hZE9yZGVyU3RhdGUodGhpcy5zYXZlLm9yZGVySW5kZXggKyAxKTtcbiAgICB2b2lkIHBlcnNpc3RMYWJTYXZlKHRoaXMuc2F2ZSk7XG4gIH1cblxuICBidXlPckVxdWlwRmxhc2soaWQ6IEZsYXNrSWQpOiBib29sZWFuIHtcbiAgICBjb25zdCBtZXRhID0gRkxBU0tTLmZpbmQoKGYpID0+IGYuaWQgPT09IGlkKTtcbiAgICBpZiAoIW1ldGEpIHJldHVybiBmYWxzZTtcbiAgICBpZiAoIXRoaXMuc2F2ZS51bmxvY2tlZEZsYXNrcy5pbmNsdWRlcyhpZCkpIHtcbiAgICAgIGlmICh0aGlzLnNhdmUucmVzZWFyY2hQb2ludHMgPCBtZXRhLmNvc3QpIHJldHVybiBmYWxzZTtcbiAgICAgIHRoaXMuc2F2ZS5yZXNlYXJjaFBvaW50cyAtPSBtZXRhLmNvc3Q7XG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRGbGFza3MucHVzaChpZCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVbmxvY2soKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB9XG4gICAgdGhpcy5zYXZlLmVxdWlwcGVkRmxhc2sgPSBpZDtcbiAgICB2b2lkIHBlcnNpc3RMYWJTYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBidXlPckVxdWlwR2VhcihpZDogR2VhcklkKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbWV0YSA9IEdFQVJfSVRFTVMuZmluZCgoZykgPT4gZy5pZCA9PT0gaWQpO1xuICAgIGlmICghbWV0YSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICghdGhpcy5zYXZlLnVubG9ja2VkR2Vhci5pbmNsdWRlcyhpZCkpIHtcbiAgICAgIGlmICh0aGlzLnNhdmUucmVzZWFyY2hQb2ludHMgPCBtZXRhLmNvc3QpIHJldHVybiBmYWxzZTtcbiAgICAgIHRoaXMuc2F2ZS5yZXNlYXJjaFBvaW50cyAtPSBtZXRhLmNvc3Q7XG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRHZWFyLnB1c2goaWQpO1xuICAgICAgdGhpcy5zYXZlLmVxdWlwcGVkR2Vhci5wdXNoKGlkKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVubG9jaygpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBlcUlkeCA9IHRoaXMuc2F2ZS5lcXVpcHBlZEdlYXIuaW5kZXhPZihpZCk7XG4gICAgICBpZiAoZXFJZHggPj0gMCkgdGhpcy5zYXZlLmVxdWlwcGVkR2Vhci5zcGxpY2UoZXFJZHgsIDEpO1xuICAgICAgZWxzZSB0aGlzLnNhdmUuZXF1aXBwZWRHZWFyLnB1c2goaWQpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB9XG4gICAgdm9pZCBwZXJzaXN0TGFiU2F2ZSh0aGlzLnNhdmUpO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQWxsKCk6IHZvaWQge1xuICAgIGNvbnN0IG9yZGVyID0gdGhpcy5nZXRDdXJyZW50T3JkZXIoKTtcbiAgICBjb25zdCBwZXJjZXB0aW9uID0gZXZhbHVhdGVNaXgoXG4gICAgICB0aGlzLnRhc3RlcyxcbiAgICAgIHRoaXMuYXJvbWFzLFxuICAgICAgb3JkZXIsXG4gICAgICB0aGlzLnN0dWZmeU5vc2UsXG4gICAgICB0aGlzLnNhdmUuZXF1aXBwZWRGbGFzayxcbiAgICAgIHRoaXMuc2F2ZS5lcXVpcHBlZEdlYXJcbiAgICApO1xuXG4gICAgaWYgKHRoaXMuc2NlbmVSZWFkeSkge1xuICAgICAgdGhpcy5sYWJTY2VuZS5hcHBseVN0YXRlKHtcbiAgICAgICAgdGFzdGVzOiB0aGlzLnRhc3RlcyxcbiAgICAgICAgYXJvbWFzOiB0aGlzLmFyb21hcyxcbiAgICAgICAgbGlxdWlkQ29sb3JIZXg6IHBlcmNlcHRpb24ubGlxdWlkQ29sb3JIZXgsXG4gICAgICAgIHN0dWZmeU5vc2U6IHRoaXMuc3R1ZmZ5Tm9zZSxcbiAgICAgICAgZXF1aXBwZWRGbGFzazogdGhpcy5zYXZlLmVxdWlwcGVkRmxhc2ssXG4gICAgICAgIGVxdWlwcGVkR2VhcjogdGhpcy5zYXZlLmVxdWlwcGVkR2VhcixcbiAgICAgICAgbWF0Y2hQZXJjZW50OiBwZXJjZXB0aW9uLm1hdGNoUGVyY2VudCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuaHVkLnJlbmRlcih7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgb3JkZXIsXG4gICAgICBvcmRlckluZGV4OiB0aGlzLnNhdmUub3JkZXJJbmRleCxcbiAgICAgIHRhc3RlczogdGhpcy50YXN0ZXMsXG4gICAgICBhcm9tYXM6IHRoaXMuYXJvbWFzLFxuICAgICAgc3R1ZmZ5Tm9zZTogdGhpcy5zdHVmZnlOb3NlLFxuICAgICAgcGVyY2VwdGlvbixcbiAgICAgIHNhdmU6IHRoaXMuc2F2ZSxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IG9yZGVyID0gdGhpcy5nZXRDdXJyZW50T3JkZXIoKTtcbiAgICBjb25zdCBwZXJjZXB0aW9uID0gZXZhbHVhdGVNaXgoXG4gICAgICB0aGlzLnRhc3RlcyxcbiAgICAgIHRoaXMuYXJvbWFzLFxuICAgICAgb3JkZXIsXG4gICAgICB0aGlzLnN0dWZmeU5vc2UsXG4gICAgICB0aGlzLnNhdmUuZXF1aXBwZWRGbGFzayxcbiAgICAgIHRoaXMuc2F2ZS5lcXVpcHBlZEdlYXJcbiAgICApO1xuICAgIGNvbnN0IGJvdW5kcyA9IHRoaXMuc2NlbmVSZWFkeSA/IHRoaXMubGFiU2NlbmUuZ2V0Rmxhc2tCb3VuZHMoKSA6IHsgeDogNjQwLCB5OiAzNjAgfTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNhdmUucmVzZWFyY2hQb2ludHMsXG4gICAgICBsaXZlczogMyxcbiAgICAgIG9yZGVySW5kZXg6IHRoaXMuc2F2ZS5vcmRlckluZGV4LFxuICAgICAgb3JkZXJOYW1lOiBvcmRlciA/IG9yZGVyLm5hbWUgOiAnU2FuZGJveCcsXG4gICAgICByZXNlYXJjaFBvaW50czogdGhpcy5zYXZlLnJlc2VhcmNoUG9pbnRzLFxuICAgICAgdG90YWxTdGFyczogdGhpcy5zYXZlLnRvdGFsU3RhcnMsXG4gICAgICBzdHVmZnlOb3NlOiB0aGlzLnN0dWZmeU5vc2UsXG4gICAgICB0YXN0ZXM6IHsgLi4udGhpcy50YXN0ZXMgfSxcbiAgICAgIGFyb21hczogWy4uLnRoaXMuYXJvbWFzXSxcbiAgICAgIG1hdGNoUGVyY2VudDogcGVyY2VwdGlvbi5tYXRjaFBlcmNlbnQsXG4gICAgICBlcXVpcHBlZEZsYXNrOiB0aGlzLnNhdmUuZXF1aXBwZWRGbGFzayxcbiAgICAgIGVxdWlwcGVkR2VhcjogWy4uLnRoaXMuc2F2ZS5lcXVpcHBlZEdlYXJdLFxuICAgICAgcGxheWVyOiB7IHg6IE1hdGgucm91bmQoYm91bmRzLngpLCB5OiBNYXRoLnJvdW5kKGJvdW5kcy55KSB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGlmIChzZWxmLnNjZW5lUmVhZHkpIHNlbGYubGFiU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGhhc2VyR2FtZS5zY2VuZS5wYXVzZSgnTGFiU2NlbmUnKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGhhc2VyR2FtZS5zY2VuZS5yZXN1bWUoJ0xhYlNjZW5lJyk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lOiAoKSA9PiBzZWxmLnN0YXJ0R2FtZSgpLFxuICAgICAgc2V0VGFzdGU6IChrLCB2KSA9PiBzZWxmLnNldFRhc3RlKGssIHYpLFxuICAgICAgdG9nZ2xlQXJvbWE6IChpZCkgPT4gc2VsZi50b2dnbGVBcm9tYShpZCksXG4gICAgICBzZXRTdHVmZnlOb3NlOiAoYikgPT4gc2VsZi5zZXRTdHVmZnlOb3NlKGIpLFxuICAgICAgc2VydmVPcmRlcjogKCkgPT4gc2VsZi5zZXJ2ZU9yZGVyKCksXG4gICAgICBuZXh0T3JkZXI6ICgpID0+IHNlbGYubmV4dE9yZGVyKCksXG4gICAgICBidXlPckVxdWlwRmxhc2s6IChpZCkgPT4gc2VsZi5idXlPckVxdWlwRmxhc2soaWQpLFxuICAgICAgYnV5T3JFcXVpcEdlYXI6IChpZCkgPT4gc2VsZi5idXlPckVxdWlwR2VhcihpZCksXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBtYWluKCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBDb250aW51ZSBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgfVxuICBjb25zdCBhcHAgPSBuZXcgVGFzdGVCdWRJbGx1c2lvbmlzdEFwcCgpO1xuICBhd2FpdCBhcHAuYm9vdCgpO1xufVxuXG52b2lkIG1haW4oKTtcbiIsICJpbXBvcnQge1xuICBBcm9tYUlkLFxuICBBcm9tYU1ldGEsXG4gIEZsYXNrSWQsXG4gIEZsYXNrTWV0YSxcbiAgRmxhdm9yT3JkZXIsXG4gIEdlYXJJZCxcbiAgR2Vhck1ldGEsXG4gIFBlcmNlcHRpb25SZXN1bHQsXG4gIFRhc3RlS2V5LFxuICBUYXN0ZU1ldGEsXG4gIFRhc3RlUHJvZmlsZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVEFTVEVTOiBUYXN0ZU1ldGFbXSA9IFtcbiAgeyBrZXk6ICdzd2VldCcsIGxhYmVsOiAnU3dlZXQnLCBjb2xvcjogJyNGRjZCOUQnLCBoZXg6IDB4ZmY2YjlkLCBjaGVtSGludDogJ1N1Z2FycycgfSxcbiAgeyBrZXk6ICdzYWx0eScsIGxhYmVsOiAnU2FsdHknLCBjb2xvcjogJyMzOEJERjgnLCBoZXg6IDB4MzhiZGY4LCBjaGVtSGludDogJ1NvZGl1bScgfSxcbiAgeyBrZXk6ICdzb3VyJywgbGFiZWw6ICdTb3VyJywgY29sb3I6ICcjQTNFNjM1JywgaGV4OiAweGEzZTYzNSwgY2hlbUhpbnQ6ICdBY2lkcycgfSxcbiAgeyBrZXk6ICdiaXR0ZXInLCBsYWJlbDogJ0JpdHRlcicsIGNvbG9yOiAnI0E4NTVGNycsIGhleDogMHhhODU1ZjcsIGNoZW1IaW50OiAnQWxrYWxvaWRzJyB9LFxuICB7IGtleTogJ3VtYW1pJywgbGFiZWw6ICdVbWFtaScsIGNvbG9yOiAnI0Y1OUUwQicsIGhleDogMHhmNTllMGIsIGNoZW1IaW50OiAnR2x1dGFtYXRlJyB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEFST01BUzogQXJvbWFNZXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ2VzdGVyX2JlcnJ5JyxcbiAgICBuYW1lOiAnRXN0ZXItQmVycnknLFxuICAgIHNob3J0TmFtZTogJ0JlcnJ5JyxcbiAgICBjb2xvcjogJyNGRjRENkQnLFxuICAgIGhleDogMHhmZjRkNmQsXG4gICAgc2hhcGU6ICdwZW50YWdvbicsXG4gICAgbm90ZTogJ0p1aWN5IHN0cmF3YmVycnkgJiByZWQgZnJ1aXQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjaW5uYW1hbGRlaHlkZScsXG4gICAgbmFtZTogJ0Npbm5hbWFsZGVoeWRlJyxcbiAgICBzaG9ydE5hbWU6ICdDaW5uYW1vbicsXG4gICAgY29sb3I6ICcjRUE1ODBDJyxcbiAgICBoZXg6IDB4ZWE1ODBjLFxuICAgIHNoYXBlOiAnaGV4YWdvbicsXG4gICAgbm90ZTogJ1dhcm0gc3BpY2UgJiBjaW5uYW1vbiBiYXJrJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndmFuaWxsaW4nLFxuICAgIG5hbWU6ICdWYW5pbGxpbicsXG4gICAgc2hvcnROYW1lOiAnVmFuaWxsYScsXG4gICAgY29sb3I6ICcjRkFDQzE1JyxcbiAgICBoZXg6IDB4ZmFjYzE1LFxuICAgIHNoYXBlOiAnZGlhbW9uZCcsXG4gICAgbm90ZTogJ0NyZWFteSB2YW5pbGxhIGJlYW4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdweXJhemluZScsXG4gICAgbmFtZTogJ1B5cmF6aW5lJyxcbiAgICBzaG9ydE5hbWU6ICdSb2FzdCcsXG4gICAgY29sb3I6ICcjOEI1Q0Y2JyxcbiAgICBoZXg6IDB4OGI1Y2Y2LFxuICAgIHNoYXBlOiAnb2N0YWdvbicsXG4gICAgbm90ZTogJ1JvYXN0ZWQgY29jb2EgJiBlc3ByZXNzbycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NpdHJhbCcsXG4gICAgbmFtZTogJ0NpdHJhbCcsXG4gICAgc2hvcnROYW1lOiAnQ2l0cnVzJyxcbiAgICBjb2xvcjogJyM4NENDMTYnLFxuICAgIGhleDogMHg4NGNjMTYsXG4gICAgc2hhcGU6ICd0cmlhbmdsZScsXG4gICAgbm90ZTogJ1plc3R5IGxlbW9uICYgb3JjaGFyZCBwZWVsJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWVudGhvbCcsXG4gICAgbmFtZTogJ01lbnRob2wnLFxuICAgIHNob3J0TmFtZTogJ01pbnQnLFxuICAgIGNvbG9yOiAnIzJERDRCRicsXG4gICAgaGV4OiAweDJkZDRiZixcbiAgICBzaGFwZTogJ3N0YXInLFxuICAgIG5vdGU6ICdDb29sIHBlcHBlcm1pbnQgYnJlZXplJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHJ1ZmZsZScsXG4gICAgbmFtZTogJ1N1bGZ1ci1UcnVmZmxlJyxcbiAgICBzaG9ydE5hbWU6ICdUcnVmZmxlJyxcbiAgICBjb2xvcjogJyNEOTc3MDYnLFxuICAgIGhleDogMHhkOTc3MDYsXG4gICAgc2hhcGU6ICdzaGllbGQnLFxuICAgIG5vdGU6ICdFYXJ0aHkgdHJ1ZmZsZSAmIGdhcmxpYycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xhY3RvbmUnLFxuICAgIG5hbWU6ICdMYWN0b25lLVBlYWNoJyxcbiAgICBzaG9ydE5hbWU6ICdQZWFjaCcsXG4gICAgY29sb3I6ICcjRkI3MTg1JyxcbiAgICBoZXg6IDB4ZmI3MTg1LFxuICAgIHNoYXBlOiAncmluZycsXG4gICAgbm90ZTogJ1ZlbHZldHkgcGVhY2ggJiBjcmVhbScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQVJPTUFfQllfSUQ6IFJlY29yZDxBcm9tYUlkLCBBcm9tYU1ldGE+ID0gT2JqZWN0LmZyb21FbnRyaWVzKFxuICBBUk9NQVMubWFwKChhKSA9PiBbYS5pZCwgYV0pXG4pIGFzIFJlY29yZDxBcm9tYUlkLCBBcm9tYU1ldGE+O1xuXG5leHBvcnQgY29uc3QgRkxBU0tTOiBGbGFza01ldGFbXSA9IFtcbiAge1xuICAgIGlkOiAnYmVha2VyJyxcbiAgICBuYW1lOiAnQ2xhc3NpYyBCZWFrZXInLFxuICAgIGZyYW1lSW5kZXg6IDAsXG4gICAgY29zdDogMCxcbiAgICBwZXJrOiAnUmVsaWFibGUgc3RhcnRlciBnbGFzcyB2ZXNzZWwuJyxcbiAgICBycEJvbnVzOiAxLjAsXG4gICAgdG9sZXJhbmNlQm9udXM6IDAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VybGVubWV5ZXInLFxuICAgIG5hbWU6ICdFcmxlbm1leWVyIEZsYXNrJyxcbiAgICBmcmFtZUluZGV4OiAxLFxuICAgIGNvc3Q6IDEyMCxcbiAgICBwZXJrOiAnQ29uaWNhbCBuZWNrIGNvbmNlbnRyYXRlcyBhcm9tYTogKzE1JSBSZXNlYXJjaCBQb2ludHMuJyxcbiAgICBycEJvbnVzOiAxLjE1LFxuICAgIHRvbGVyYW5jZUJvbnVzOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25kZW5zZXInLFxuICAgIG5hbWU6ICdTcGlyYWwgQ29uZGVuc2VyJyxcbiAgICBmcmFtZUluZGV4OiAyLFxuICAgIGNvc3Q6IDI0MCxcbiAgICBwZXJrOiAnQ29pbGVkIHZhcG9yIHBhdGg6ICs4JSBUYXN0ZSBNYXRjaCBncmFjZSAmICsyMCUgUlAuJyxcbiAgICBycEJvbnVzOiAxLjIsXG4gICAgdG9sZXJhbmNlQm9udXM6IDgsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlY2FudGVyJyxcbiAgICBuYW1lOiAnQ3J5c3RhbCBEZWNhbnRlcicsXG4gICAgZnJhbWVJbmRleDogMyxcbiAgICBjb3N0OiAzODAsXG4gICAgcGVyazogJ01hc3RlciBhbGNoZW15IHZlc3NlbDogKzMwJSBSUCAmIFByaXNtYXRpYyBzcGFya2xlcyEnLFxuICAgIHJwQm9udXM6IDEuMyxcbiAgICB0b2xlcmFuY2VCb251czogMTAsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0VBUl9JVEVNUzogR2Vhck1ldGFbXSA9IFtcbiAge1xuICAgIGlkOiAncGlwZXR0ZScsXG4gICAgbmFtZTogJ0dvbGRlbiBQaXBldHRlJyxcbiAgICBmcmFtZUluZGV4OiAwLFxuICAgIGNvc3Q6IDEwMCxcbiAgICBwZXJrOiAnUHJlY2lzaW9uIGRyb3BzOiArNiUgZmxhdm9yIG1hdGNoIGJvbnVzICYgZ29sZGVuIHNwYXJrcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGlycmVyJyxcbiAgICBuYW1lOiAnUGxhc21hIFN0aXJyZXInLFxuICAgIGZyYW1lSW5kZXg6IDEsXG4gICAgY29zdDogMTcwLFxuICAgIHBlcms6ICdBZGRzIGEgZ2xvd2luZyBjeWFuIHZvcnRleCAmICsxNSUgUlAgcGVyIG9yZGVyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NyeW8nLFxuICAgIG5hbWU6ICdDcnlvIEluZnVzZXInLFxuICAgIGZyYW1lSW5kZXg6IDIsXG4gICAgY29zdDogMjUwLFxuICAgIHBlcms6ICdJbnN0YW50IGNvb2wtbWludCBhaXJ3YXkgY2xlYXJpbmcgJiArMTAlIGFyb21hIHBvdGVuY3kuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJpc20nLFxuICAgIG5hbWU6ICdBcm9tYSBQcmlzbScsXG4gICAgZnJhbWVJbmRleDogMyxcbiAgICBjb3N0OiAzNDAsXG4gICAgcGVyazogJ1JldmVhbHMgZXhhY3Qgc2xpZGVyIHRhcmdldCB0aWNrcyAmICsyMCUgUlAhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBGTEFWT1JfT1JERVJTOiBGbGF2b3JPcmRlcltdID0gW1xuICB7XG4gICAgaWQ6ICdwaGFudG9tX3N0cmF3YmVycnknLFxuICAgIG5hbWU6ICdQaGFudG9tIFN0cmF3YmVycnknLFxuICAgIGNsdWU6ICdIaWdoIHN3ZWV0bmVzcyArIGdlbnRsZSB0YW5nICsganVpY3kgYmVycnkgZXN0ZXIuIFplcm8gcmVhbCBmcnVpdCBuZWVkZWQhJyxcbiAgICB0YXJnZXRUYXN0ZXM6IHsgc3dlZXQ6IDc1LCBzYWx0eTogNSwgc291cjogMzUsIGJpdHRlcjogNSwgdW1hbWk6IDUgfSxcbiAgICB0YXJnZXRBcm9tYXM6IFsnZXN0ZXJfYmVycnknXSxcbiAgICBzdHVmZnlDaGFsbGVuZ2U6IGZhbHNlLFxuICAgIHJld2FyZFJwOiAxMjAsXG4gICAgc2NpZW5jZUZhY3Q6XG4gICAgICAnV2l0aG91dCBiZXJyeSBlc3RlcnMgZHJpZnRpbmcgdXAgeW91ciByZXRyb25hc2FsIGFpcndheSwgYSBzdHJhd2JlcnJ5IHRhc3RlcyBtb3N0bHkgbGlrZSBwbGFpbiBzd2VldC1hbmQtc291ciB3YXRlciEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGljZWRfY2lkZXInLFxuICAgIG5hbWU6ICdTcGljZWQgT3JjaGFyZCBDaWRlcicsXG4gICAgY2x1ZTogJ1dhcm0gc3dlZXQtdGFydCBhcHBsZSBiYWxhbmNlIGxpZnRlZCBieSBjaW5uYW1vbiBiYXJrIGFuZCBicmlnaHQgY2l0cnVzIHBlZWwuJyxcbiAgICB0YXJnZXRUYXN0ZXM6IHsgc3dlZXQ6IDY1LCBzYWx0eTogNSwgc291cjogNDUsIGJpdHRlcjogMTAsIHVtYW1pOiA1IH0sXG4gICAgdGFyZ2V0QXJvbWFzOiBbJ2Npbm5hbWFsZGVoeWRlJywgJ2NpdHJhbCddLFxuICAgIHN0dWZmeUNoYWxsZW5nZTogZmFsc2UsXG4gICAgcmV3YXJkUnA6IDE0MCxcbiAgICBzY2llbmNlRmFjdDpcbiAgICAgICdDaW5uYW1hbGRlaHlkZSB0cmlnZ2VycyBib3RoIG9sZmFjdG9yeSByZWNlcHRvcnMgYW5kIG1pbGQgdHJpZ2VtaW5hbCB3YXJtdGhcdTIwMTRtYWtpbmcgc3BpY2VkIGNpZGVyIGZlZWwgY296eSBldmVuIGF0IHJvb20gdGVtcGVyYXR1cmUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlkbmlnaHRfY2hvY29sYXRlJyxcbiAgICBuYW1lOiAnTWlkbmlnaHQgRGFyayBDaG9jb2xhdGUnLFxuICAgIGNsdWU6ICdTdHVmZnkgTm9zZSBBbGVydCEgUmljaCBiaXR0ZXItc3dlZXQgYmFzZSArIHJvYXN0ZWQgcHlyYXppbmUgJiB2YW5pbGxhLiBDbGVhciB0aGUgYWlyd2F5IHRvIHRhc3RlIHRoZSBtYWdpYyEnLFxuICAgIHRhcmdldFRhc3RlczogeyBzd2VldDogNDUsIHNhbHR5OiAxMCwgc291cjogNSwgYml0dGVyOiA3MCwgdW1hbWk6IDEwIH0sXG4gICAgdGFyZ2V0QXJvbWFzOiBbJ3B5cmF6aW5lJywgJ3ZhbmlsbGluJ10sXG4gICAgc3R1ZmZ5Q2hhbGxlbmdlOiB0cnVlLFxuICAgIHJld2FyZFJwOiAxNzAsXG4gICAgc2NpZW5jZUZhY3Q6XG4gICAgICAnUGluY2ggeW91ciBub3NlIHdoaWxlIGNoZXdpbmcgZGFyayBjaG9jb2xhdGUgYW5kIGl0IHRhc3RlcyBmbGF0IGFuZCBiaXR0ZXJcdTIwMTRyZWxlYXNlIHlvdXIgbm9zZSBhbmQgcm9hc3RlZCBjb2NvYSBmbG9vZHMgaW4gaW5zdGFudGx5IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3VtYW1pX3RydWZmbGUnLFxuICAgIG5hbWU6ICdVbWFtaSBUcnVmZmxlIEJyb3RoJyxcbiAgICBjbHVlOiAnRGVlcCBzYXZvcnkgdW1hbWkgKyBzZWEgc2FsdGluZXNzIGVsZXZhdGVkIGJ5IGVhcnRoeSBmb3Jlc3QgdHJ1ZmZsZSB2b2xhdGlsZXMuJyxcbiAgICB0YXJnZXRUYXN0ZXM6IHsgc3dlZXQ6IDUsIHNhbHR5OiA1NSwgc291cjogNSwgYml0dGVyOiAxMCwgdW1hbWk6IDg1IH0sXG4gICAgdGFyZ2V0QXJvbWFzOiBbJ3RydWZmbGUnXSxcbiAgICBzdHVmZnlDaGFsbGVuZ2U6IGZhbHNlLFxuICAgIHJld2FyZFJwOiAxNjAsXG4gICAgc2NpZW5jZUZhY3Q6XG4gICAgICAnVW1hbWkgcmVjZXB0b3JzIGRldGVjdCBnbHV0YW1hdGUgb24geW91ciB0b25ndWUsIHdoaWxlIHZvbGF0aWxlIHN1bGZ1ciBjb21wb3VuZHMgc3VwcGx5IHRoZSB1bm1pc3Rha2FibGUgYXJvbWEgb2YgYmxhY2sgdHJ1ZmZsZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGVwcGVybWludF9mcm9zdCcsXG4gICAgbmFtZTogJ1BlcHBlcm1pbnQgQ3JlYW0gUG9wJyxcbiAgICBjbHVlOiAnU3dlZXQgY3JlYW15IGJhc2Ugd2l0aCBjb29saW5nIG1lbnRob2wgYW5kIHNpbGt5IHZhbmlsbGEgYmVhbiBhcm9tYS4nLFxuICAgIHRhcmdldFRhc3RlczogeyBzd2VldDogNzUsIHNhbHR5OiA1LCBzb3VyOiAxMCwgYml0dGVyOiA1LCB1bWFtaTogNSB9LFxuICAgIHRhcmdldEFyb21hczogWydtZW50aG9sJywgJ3ZhbmlsbGluJ10sXG4gICAgc3R1ZmZ5Q2hhbGxlbmdlOiBmYWxzZSxcbiAgICByZXdhcmRScDogMTc1LFxuICAgIHNjaWVuY2VGYWN0OlxuICAgICAgJ01lbnRob2wgdHJpY2tzIGNvbGQtc2Vuc2luZyBUUlBNOCByZWNlcHRvcnMgaW4geW91ciBtb3V0aCBhbmQgbm9zZSBpbnRvIGZpcmluZ1x1MjAxNGNyZWF0aW5nIGEgZnJvc3R5IGlsbHVzaW9uIHdpdGggemVybyBpY2UhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ2FybGljX3ByZXR6ZWwnLFxuICAgIG5hbWU6ICdSb2FzdGVkIEdhcmxpYyBQcmV0emVsJyxcbiAgICBjbHVlOiAnU3R1ZmZ5IE5vc2UgQWxlcnQhIFNhbHR5LXNhdm9yeSBjcnVzdCB3aXRoIHRvYXN0eSBweXJhemluZSAmIGdhcmxpY2t5IHRydWZmbGUgbm90ZXMuJyxcbiAgICB0YXJnZXRUYXN0ZXM6IHsgc3dlZXQ6IDEwLCBzYWx0eTogNzUsIHNvdXI6IDUsIGJpdHRlcjogMTUsIHVtYW1pOiA2MCB9LFxuICAgIHRhcmdldEFyb21hczogWydweXJhemluZScsICd0cnVmZmxlJ10sXG4gICAgc3R1ZmZ5Q2hhbGxlbmdlOiB0cnVlLFxuICAgIHJld2FyZFJwOiAxOTUsXG4gICAgc2NpZW5jZUZhY3Q6XG4gICAgICAnVGhlIE1haWxsYXJkIGJyb3duaW5nIHJlYWN0aW9uIGNyZWF0ZXMgaHVuZHJlZHMgb2YgcHlyYXppbmUgYXJvbWEgbW9sZWN1bGVzIHRoYXQgZ2l2ZSB0b2FzdGVkIGJyZWFkIGFuZCBwcmV0emVscyB0aGVpciBpcnJlc2lzdGlibGUgc21lbGwuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGVhY2hfY3JlYW1fc29kYScsXG4gICAgbmFtZTogJ1ZlbHZldCBQZWFjaCBCZXJyeSBGaXp6JyxcbiAgICBjbHVlOiAnQnJpZ2h0IHN3ZWV0LXRhbmd5IHNvZGEgbGF5ZXJlZCB3aXRoIHZlbHZldHkgcGVhY2ggbGFjdG9uZSwgYmVycnkgZXN0ZXIsIGFuZCB2YW5pbGxhLicsXG4gICAgdGFyZ2V0VGFzdGVzOiB7IHN3ZWV0OiA4MCwgc2FsdHk6IDUsIHNvdXI6IDMwLCBiaXR0ZXI6IDUsIHVtYW1pOiA1IH0sXG4gICAgdGFyZ2V0QXJvbWFzOiBbJ2xhY3RvbmUnLCAnZXN0ZXJfYmVycnknLCAndmFuaWxsaW4nXSxcbiAgICBzdHVmZnlDaGFsbGVuZ2U6IGZhbHNlLFxuICAgIHJld2FyZFJwOiAyMjAsXG4gICAgc2NpZW5jZUZhY3Q6XG4gICAgICAnTGFjdG9uZXMgZ2l2ZSBwZWFjaGVzIGFuZCBjb2NvbnV0IHRoZWlyIGNyZWFteSBtb3V0aGZlZWwgaWxsdXNpb25cdTIwMTRldmVuIGluIGNsZWFyIHNwYXJrbGluZyB3YXRlciEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlc3ByZXNzb190YXJ0JyxcbiAgICBuYW1lOiAnR3JhbmQgRXNwcmVzc28gQ2l0cnVzIFRhcnQnLFxuICAgIGNsdWU6ICdTdHVmZnkgTm9zZSBGaW5hbGUhIEJvbGQgYml0dGVyLXN3ZWV0IGVzcHJlc3NvIGJhbGFuY2Ugd2l0aCByb2FzdCwgY2lubmFtb24sIGFuZCBsZW1vbiB6ZXN0LicsXG4gICAgdGFyZ2V0VGFzdGVzOiB7IHN3ZWV0OiA1NSwgc2FsdHk6IDE1LCBzb3VyOiAyNSwgYml0dGVyOiA2NSwgdW1hbWk6IDEwIH0sXG4gICAgdGFyZ2V0QXJvbWFzOiBbJ3B5cmF6aW5lJywgJ2Npbm5hbWFsZGVoeWRlJywgJ2NpdHJhbCddLFxuICAgIHN0dWZmeUNoYWxsZW5nZTogdHJ1ZSxcbiAgICByZXdhcmRScDogMjYwLFxuICAgIHNjaWVuY2VGYWN0OlxuICAgICAgJ1lvdXIgYnJhaW4gZnVzZXMgNSB0b25ndWUgdGFzdGVzIHdpdGggfjQwMCB0eXBlcyBvZiBvbGZhY3RvcnkgcmVjZXB0b3JzIHRvIGNvbnN0cnVjdCB0aG91c2FuZHMgb2Ygdml2aWQgZmxhdm9yIGlsbHVzaW9ucyEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGVtcHR5VGFzdGVzKCk6IFRhc3RlUHJvZmlsZSB7XG4gIHJldHVybiB7IHN3ZWV0OiAwLCBzYWx0eTogMCwgc291cjogMCwgYml0dGVyOiAwLCB1bWFtaTogMCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYmxlbmRMaXF1aWRDb2xvcih0YXN0ZXM6IFRhc3RlUHJvZmlsZSwgYXJvbWFzOiBBcm9tYUlkW10pOiBudW1iZXIge1xuICBsZXQgciA9IDIxNTtcbiAgbGV0IGcgPSAyNDA7XG4gIGxldCBiID0gMjM2O1xuICBsZXQgdG90YWxXZWlnaHQgPSAyMjtcblxuICBmb3IgKGNvbnN0IHQgb2YgVEFTVEVTKSB7XG4gICAgY29uc3QgdyA9IHRhc3Rlc1t0LmtleV07XG4gICAgaWYgKHcgPiAwKSB7XG4gICAgICBjb25zdCB0ciA9ICh0LmhleCA+PiAxNikgJiAweGZmO1xuICAgICAgY29uc3QgdGcgPSAodC5oZXggPj4gOCkgJiAweGZmO1xuICAgICAgY29uc3QgdGIgPSB0LmhleCAmIDB4ZmY7XG4gICAgICByICs9IHRyICogdyAqIDAuOTtcbiAgICAgIGcgKz0gdGcgKiB3ICogMC45O1xuICAgICAgYiArPSB0YiAqIHcgKiAwLjk7XG4gICAgICB0b3RhbFdlaWdodCArPSB3ICogMC45O1xuICAgIH1cbiAgfVxuXG4gIGZvciAoY29uc3QgaWQgb2YgYXJvbWFzKSB7XG4gICAgY29uc3QgbWV0YSA9IEFST01BX0JZX0lEW2lkXTtcbiAgICBjb25zdCB3ID0gNjg7XG4gICAgY29uc3QgYXIgPSAobWV0YS5oZXggPj4gMTYpICYgMHhmZjtcbiAgICBjb25zdCBhZyA9IChtZXRhLmhleCA+PiA4KSAmIDB4ZmY7XG4gICAgY29uc3QgYWIgPSBtZXRhLmhleCAmIDB4ZmY7XG4gICAgciArPSBhciAqIHc7XG4gICAgZyArPSBhZyAqIHc7XG4gICAgYiArPSBhYiAqIHc7XG4gICAgdG90YWxXZWlnaHQgKz0gdztcbiAgfVxuXG4gIGNvbnN0IGZyID0gTWF0aC5taW4oMjU1LCBNYXRoLnJvdW5kKHIgLyB0b3RhbFdlaWdodCkpO1xuICBjb25zdCBmZyA9IE1hdGgubWluKDI1NSwgTWF0aC5yb3VuZChnIC8gdG90YWxXZWlnaHQpKTtcbiAgY29uc3QgZmIgPSBNYXRoLm1pbigyNTUsIE1hdGgucm91bmQoYiAvIHRvdGFsV2VpZ2h0KSk7XG4gIHJldHVybiAoZnIgPDwgMTYpIHwgKGZnIDw8IDgpIHwgZmI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkZXNjcmliZVRvbmd1ZSh0YXN0ZXM6IFRhc3RlUHJvZmlsZSk6IHN0cmluZyB7XG4gIGNvbnN0IGFjdGl2ZSA9IFRBU1RFUy5tYXAoKHQpID0+ICh7IGxhYmVsOiB0LmxhYmVsLCB2YWw6IHRhc3Rlc1t0LmtleV0gfSkpXG4gICAgLmZpbHRlcigoeCkgPT4geC52YWwgPj0gMTUpXG4gICAgLnNvcnQoKGEsIGIpID0+IGIudmFsIC0gYS52YWwpO1xuXG4gIGlmIChhY3RpdmUubGVuZ3RoID09PSAwKSByZXR1cm4gJ1BsYWluIE5ldXRyYWwgV2F0ZXInO1xuICBpZiAoYWN0aXZlLmxlbmd0aCA9PT0gMSkge1xuICAgIGNvbnN0IGludGVuc2l0eSA9IGFjdGl2ZVswXS52YWwgPj0gNjUgPyAnU3Ryb25nICcgOiBhY3RpdmVbMF0udmFsID49IDM1ID8gJycgOiAnTWlsZCAnO1xuICAgIHJldHVybiBgJHtpbnRlbnNpdHl9JHthY3RpdmVbMF0ubGFiZWx9IFNvbHV0aW9uYDtcbiAgfVxuICBjb25zdCB0b3BUd28gPSBhY3RpdmUuc2xpY2UoMCwgMikubWFwKCh4KSA9PiB4LmxhYmVsKTtcbiAgaWYgKGFjdGl2ZS5sZW5ndGggPj0gMyAmJiBhY3RpdmVbMl0udmFsID49IDMwKSB7XG4gICAgcmV0dXJuIGAke3RvcFR3b1swXX0sICR7dG9wVHdvWzFdfSAmICR7YWN0aXZlWzJdLmxhYmVsfWA7XG4gIH1cbiAgcmV0dXJuIGAke3RvcFR3b1swXX0gJiAke3RvcFR3b1sxXX0gTWl4YDtcbn1cblxuZnVuY3Rpb24gc3ludGhlc2l6ZVNhbmRib3hGbGF2b3IodGFzdGVzOiBUYXN0ZVByb2ZpbGUsIGFyb21hczogQXJvbWFJZFtdKTogc3RyaW5nIHtcbiAgaWYgKGFyb21hcy5sZW5ndGggPT09IDApIHJldHVybiBkZXNjcmliZVRvbmd1ZSh0YXN0ZXMpO1xuXG4gIGNvbnN0IGhhcyA9IChpZDogQXJvbWFJZCkgPT4gYXJvbWFzLmluY2x1ZGVzKGlkKTtcbiAgY29uc3Qgc3dlZXQgPSB0YXN0ZXMuc3dlZXQgPj0gNDA7XG4gIGNvbnN0IHNvdXIgPSB0YXN0ZXMuc291ciA+PSAyNTtcbiAgY29uc3QgYml0dGVyID0gdGFzdGVzLmJpdHRlciA+PSA0MDtcbiAgY29uc3Qgc2FsdHkgPSB0YXN0ZXMuc2FsdHkgPj0gMzU7XG4gIGNvbnN0IHVtYW1pID0gdGFzdGVzLnVtYW1pID49IDQwO1xuXG4gIGlmIChoYXMoJ2VzdGVyX2JlcnJ5JykgJiYgc3dlZXQgJiYgc291ciAmJiBhcm9tYXMubGVuZ3RoID09PSAxKSByZXR1cm4gJ1BoYW50b20gU3RyYXdiZXJyeSEnO1xuICBpZiAoaGFzKCdjaW5uYW1hbGRlaHlkZScpICYmIGhhcygnY2l0cmFsJykgJiYgc3dlZXQgJiYgc291cikgcmV0dXJuICdTcGljZWQgT3JjaGFyZCBDaWRlciEnO1xuICBpZiAoaGFzKCdweXJhemluZScpICYmIGhhcygndmFuaWxsaW4nKSAmJiBiaXR0ZXIpIHJldHVybiAnTWlkbmlnaHQgRGFyayBDaG9jb2xhdGUhJztcbiAgaWYgKGhhcygndHJ1ZmZsZScpICYmIHVtYW1pICYmIHNhbHR5ICYmIGFyb21hcy5sZW5ndGggPT09IDEpIHJldHVybiAnVW1hbWkgVHJ1ZmZsZSBCcm90aCEnO1xuICBpZiAoaGFzKCdtZW50aG9sJykgJiYgaGFzKCd2YW5pbGxpbicpICYmIHN3ZWV0KSByZXR1cm4gJ1BlcHBlcm1pbnQgQ3JlYW0gUG9wISc7XG4gIGlmIChoYXMoJ3B5cmF6aW5lJykgJiYgaGFzKCd0cnVmZmxlJykgJiYgc2FsdHkpIHJldHVybiAnUm9hc3RlZCBHYXJsaWMgUHJldHplbCEnO1xuICBpZiAoaGFzKCdsYWN0b25lJykgJiYgaGFzKCdlc3Rlcl9iZXJyeScpICYmIGhhcygndmFuaWxsaW4nKSAmJiBzd2VldClcbiAgICByZXR1cm4gJ1ZlbHZldCBQZWFjaCBCZXJyeSBGaXp6ISc7XG4gIGlmIChoYXMoJ3B5cmF6aW5lJykgJiYgaGFzKCdjaW5uYW1hbGRlaHlkZScpICYmIGhhcygnY2l0cmFsJykgJiYgYml0dGVyKVxuICAgIHJldHVybiAnRXNwcmVzc28gQ2l0cnVzIFRhcnQhJztcblxuICAvLyBEeW5hbWljIHBsYXlmdWwgY29tYm8gbmFtZXMgZm9yIGFueSBleHBlcmltZW50YWwgYmxlbmQhXG4gIGNvbnN0IGFyb21hV29yZHMgPSBhcm9tYXMubWFwKChpZCkgPT4gQVJPTUFfQllfSURbaWRdLnNob3J0TmFtZSkuam9pbignLScpO1xuICBpZiAoc3dlZXQgJiYgc291cikgcmV0dXJuIGBUYW5neSAke2Fyb21hV29yZHN9IENhbmR5YDtcbiAgaWYgKHN3ZWV0ICYmIGJpdHRlcikgcmV0dXJuIGBWZWx2ZXQgJHthcm9tYVdvcmRzfSBNb2NoYWA7XG4gIGlmIChzd2VldCkgcmV0dXJuIGBTd2VldCAke2Fyb21hV29yZHN9IE5lY3RhcmA7XG4gIGlmIChzYWx0eSAmJiB1bWFtaSkgcmV0dXJuIGBTYXZvcnkgJHthcm9tYVdvcmRzfSBCcm90aGA7XG4gIGlmIChzb3VyKSByZXR1cm4gYFplc3R5ICR7YXJvbWFXb3Jkc30gVG9uaWNgO1xuICBpZiAoYml0dGVyKSByZXR1cm4gYEJvbGQgJHthcm9tYVdvcmRzfSBFbGl4aXJgO1xuICBpZiAoc2FsdHkpIHJldHVybiBgU2FsdGVkICR7YXJvbWFXb3Jkc30gQnJpbmVgO1xuICBpZiAodW1hbWkpIHJldHVybiBgUmljaCAke2Fyb21hV29yZHN9IEVzc2VuY2VgO1xuICByZXR1cm4gYFB1cmUgJHthcm9tYVdvcmRzfSBNaXN0YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlTWl4KFxuICB0YXN0ZXM6IFRhc3RlUHJvZmlsZSxcbiAgYXJvbWFzOiBBcm9tYUlkW10sXG4gIG9yZGVyOiBGbGF2b3JPcmRlciB8IG51bGwsXG4gIHN0dWZmeU5vc2U6IGJvb2xlYW4sXG4gIGVxdWlwcGVkRmxhc2s6IEZsYXNrSWQsXG4gIGVxdWlwcGVkR2VhcjogR2VhcklkW11cbik6IFBlcmNlcHRpb25SZXN1bHQge1xuICBjb25zdCB0b25ndWVUZXh0ID0gZGVzY3JpYmVUb25ndWUodGFzdGVzKTtcbiAgY29uc3QgbGlxdWlkQ29sb3JIZXggPSBibGVuZExpcXVpZENvbG9yKHRhc3RlcywgYXJvbWFzKTtcbiAgY29uc3QgaXNDb2xsYXBzZWQgPSBzdHVmZnlOb3NlICYmIGFyb21hcy5sZW5ndGggPiAwO1xuXG4gIGNvbnN0IGZsYXNrTWV0YSA9IEZMQVNLUy5maW5kKChmKSA9PiBmLmlkID09PSBlcXVpcHBlZEZsYXNrKSA/PyBGTEFTS1NbMF07XG4gIGNvbnN0IGhhc1BpcGV0dGUgPSBlcXVpcHBlZEdlYXIuaW5jbHVkZXMoJ3BpcGV0dGUnKTtcbiAgY29uc3QgaGFzQ3J5byA9IGVxdWlwcGVkR2Vhci5pbmNsdWRlcygnY3J5bycpO1xuXG4gIGxldCB0YXN0ZUFjY3VyYWN5ID0gMDtcbiAgbGV0IGFyb21hQWNjdXJhY3kgPSAwO1xuICBsZXQgbWF0Y2hQZXJjZW50ID0gMDtcblxuICBpZiAob3JkZXIpIHtcbiAgICAvLyBUYXN0ZSBhY2N1cmFjeSBhY3Jvc3MgYWxsIDUgc2xpZGVycyAod2VpZ2h0ZWQgc28gcHJpbWFyeSB0YXJnZXQgdGFzdGVzIG1hdHRlciBtb3N0KVxuICAgIGxldCB3ZWlnaHRlZEVycm9yID0gMDtcbiAgICBsZXQgdG90YWxXZWlnaHQgPSAwO1xuICAgIGZvciAoY29uc3QgdCBvZiBUQVNURVMpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IG9yZGVyLnRhcmdldFRhc3Rlc1t0LmtleV07XG4gICAgICBjb25zdCBjdXJyZW50ID0gdGFzdGVzW3Qua2V5XTtcbiAgICAgIGNvbnN0IHcgPSB0YXJnZXQgPj0gMjUgPyAyLjAgOiAwLjg1O1xuICAgICAgY29uc3QgZGlmZiA9IE1hdGguYWJzKGN1cnJlbnQgLSB0YXJnZXQpO1xuICAgICAgY29uc3QgZ3JhY2UgPSA2ICsgZmxhc2tNZXRhLnRvbGVyYW5jZUJvbnVzICogMC41ICsgKGhhc1BpcGV0dGUgPyAzIDogMCk7XG4gICAgICBjb25zdCBlZmZlY3RpdmVEaWZmID0gTWF0aC5tYXgoMCwgZGlmZiAtIGdyYWNlKTtcbiAgICAgIHdlaWdodGVkRXJyb3IgKz0gKGVmZmVjdGl2ZURpZmYgLyA3NSkgKiB3O1xuICAgICAgdG90YWxXZWlnaHQgKz0gdztcbiAgICB9XG4gICAgdGFzdGVBY2N1cmFjeSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoMSAtIHdlaWdodGVkRXJyb3IgLyB0b3RhbFdlaWdodCkgKiAxMDApKSk7XG5cbiAgICAvLyBBcm9tYSBhY2N1cmFjeSAoZXhhY3QgbWF0Y2hlcyBtaW51cyBleHRyYSB3cm9uZyBtb2xlY3VsZXMpXG4gICAgY29uc3QgdGFyZ2V0U2V0ID0gbmV3IFNldChvcmRlci50YXJnZXRBcm9tYXMpO1xuICAgIGxldCBoaXRzID0gMDtcbiAgICBsZXQgZXh0cmFzID0gMDtcbiAgICBmb3IgKGNvbnN0IGEgb2YgYXJvbWFzKSB7XG4gICAgICBpZiAodGFyZ2V0U2V0LmhhcyhhKSkgaGl0cysrO1xuICAgICAgZWxzZSBleHRyYXMrKztcbiAgICB9XG4gICAgY29uc3QgYmFzZUFyb21hID0gKGhpdHMgLyBNYXRoLm1heCgxLCBvcmRlci50YXJnZXRBcm9tYXMubGVuZ3RoKSkgKiAxMDAgLSBleHRyYXMgKiAyNjtcbiAgICBhcm9tYUFjY3VyYWN5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKGJhc2VBcm9tYSkpKTtcblxuICAgIGlmIChzdHVmZnlOb3NlKSB7XG4gICAgICAvLyBSZXRyb25hc2FsIHNtZWxsIGJsb2NrZWQhIFBlcmNlcHRpb24gY29sbGFwc2VzIHRvIG9ubHkgfjI1JSBvZiBmdWxsIGZsYXZvciFcbiAgICAgIG1hdGNoUGVyY2VudCA9IE1hdGgucm91bmQodGFzdGVBY2N1cmFjeSAqIDAuMjgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByYXdNYXRjaCA9IHRhc3RlQWNjdXJhY3kgKiAwLjM4ICsgYXJvbWFBY2N1cmFjeSAqIDAuNjI7XG4gICAgICBjb25zdCBnZWFyQm9udXMgPSAoaGFzUGlwZXR0ZSA/IDQgOiAwKSArIChoYXNDcnlvICYmIGFyb21hcy5sZW5ndGggPiAwID8gMyA6IDApO1xuICAgICAgbWF0Y2hQZXJjZW50ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBNYXRoLnJvdW5kKHJhd01hdGNoICsgZ2VhckJvbnVzKSkpO1xuICAgIH1cbiAgfVxuXG4gIGxldCBicmFpblRleHQ6IHN0cmluZztcbiAgaWYgKHN0dWZmeU5vc2UpIHtcbiAgICBicmFpblRleHQgPVxuICAgICAgYXJvbWFzLmxlbmd0aCA+IDBcbiAgICAgICAgPyBgJHt0b25ndWVUZXh0fSAoQXJvbWFzIEJsb2NrZWQhKWBcbiAgICAgICAgOiBgJHt0b25ndWVUZXh0fSAoTm9zZSBCbG9ja2VkKWA7XG4gIH0gZWxzZSBpZiAob3JkZXIgJiYgbWF0Y2hQZXJjZW50ID49IDg4KSB7XG4gICAgYnJhaW5UZXh0ID0gYCR7b3JkZXIubmFtZX0hIFx1MjcyOGA7XG4gIH0gZWxzZSB7XG4gICAgYnJhaW5UZXh0ID0gc3ludGhlc2l6ZVNhbmRib3hGbGF2b3IodGFzdGVzLCBhcm9tYXMpO1xuICB9XG5cbiAgY29uc3Qgc3RhcnNFYXJuZWQgPSBtYXRjaFBlcmNlbnQgPj0gOTQgPyAzIDogbWF0Y2hQZXJjZW50ID49IDg1ID8gMiA6IG1hdGNoUGVyY2VudCA+PSA3NSA/IDEgOiAwO1xuXG4gIHJldHVybiB7XG4gICAgdG9uZ3VlVGV4dCxcbiAgICBicmFpblRleHQsXG4gICAgbWF0Y2hQZXJjZW50LFxuICAgIHRhc3RlQWNjdXJhY3ksXG4gICAgYXJvbWFBY2N1cmFjeSxcbiAgICBpc0NvbGxhcHNlZCxcbiAgICBsaXF1aWRDb2xvckhleCxcbiAgICBzdGFyc0Vhcm5lZCxcbiAgfTtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBUk9NQV9CWV9JRCwgRkxBU0tTLCBHRUFSX0lURU1TIH0gZnJvbSAnLi4vZGF0YS9jaGVtaXN0cnknO1xuaW1wb3J0IHsgQXJvbWFJZCwgQXJvbWFTaGFwZSwgRmxhc2tJZCwgR2VhcklkLCBUYXN0ZVByb2ZpbGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBCdWJibGVQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBcm9tYUNsb3VkIHtcbiAgYXJvbWFJZDogQXJvbWFJZDtcbiAgc2hhcGU6IEFyb21hU2hhcGU7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIHJvdDogbnVtYmVyO1xuICB2cm90OiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGJvdW5jZWQ6IGJvb2xlYW47XG4gIGxpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBMYWJWaXN1YWxTdGF0ZSB7XG4gIHRhc3RlczogVGFzdGVQcm9maWxlO1xuICBhcm9tYXM6IEFyb21hSWRbXTtcbiAgbGlxdWlkQ29sb3JIZXg6IG51bWJlcjtcbiAgc3R1ZmZ5Tm9zZTogYm9vbGVhbjtcbiAgZXF1aXBwZWRGbGFzazogRmxhc2tJZDtcbiAgZXF1aXBwZWRHZWFyOiBHZWFySWRbXTtcbiAgbWF0Y2hQZXJjZW50OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBhaXJ3YXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGlxdWlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNsb3Vkc0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbGFza1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIHByaXZhdGUgZ2VhclNwcml0ZXMgPSBuZXcgTWFwPEdlYXJJZCwgUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZT4oKTtcblxuICBwcml2YXRlIGNlbnRlclggPSA2NDA7XG4gIHByaXZhdGUgZmxhc2tZID0gNDMwO1xuICBwcml2YXRlIGZsYXNrU2NhbGUgPSAwLjUyO1xuICBwcml2YXRlIGFpcndheVRvcFkgPSAxMzA7XG4gIHByaXZhdGUgYWlyd2F5QmxvY2tZID0gMjM1O1xuXG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgYnViYmxlU3Bhd25BY2N1bSA9IDA7XG4gIHByaXZhdGUgY2xvdWRTcGF3bkFjY3VtID0gMDtcbiAgcHJpdmF0ZSBibG9ja0FuaW0gPSAwOyAvLyAwID0gb3BlbiwgMSA9IGJsb2NrZWRcbiAgcHJpdmF0ZSBmbGFza1dvYmJsZSA9IDA7XG4gIHByaXZhdGUgcmVjZXB0b3JQdWxzZSA9IDA7XG5cbiAgcHJpdmF0ZSBidWJibGVzOiBCdWJibGVQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgY2xvdWRzOiBBcm9tYUNsb3VkW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrUGFydGljbGVbXSA9IFtdO1xuXG4gIHByaXZhdGUgdmlzdWFsU3RhdGU6IExhYlZpc3VhbFN0YXRlID0ge1xuICAgIHRhc3RlczogeyBzd2VldDogMCwgc2FsdHk6IDAsIHNvdXI6IDAsIGJpdHRlcjogMCwgdW1hbWk6IDAgfSxcbiAgICBhcm9tYXM6IFtdLFxuICAgIGxpcXVpZENvbG9ySGV4OiAweGNmZjVlZSxcbiAgICBzdHVmZnlOb3NlOiBmYWxzZSxcbiAgICBlcXVpcHBlZEZsYXNrOiAnYmVha2VyJyxcbiAgICBlcXVpcHBlZEdlYXI6IFtdLFxuICAgIG1hdGNoUGVyY2VudDogMCxcbiAgfTtcblxuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25GbGFza0Ryb3BDYWxsYmFjaz86IChhcm9tYUlkOiBBcm9tYUlkKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnTGFiU2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0Q2FsbGJhY2tzKG9uUmVhZHk6ICgpID0+IHZvaWQsIG9uRmxhc2tEcm9wOiAoaWQ6IEFyb21hSWQpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9uUmVhZHk7XG4gICAgdGhpcy5vbkZsYXNrRHJvcENhbGxiYWNrID0gb25GbGFza0Ryb3A7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2JlbmNoJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfYmVuY2gucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdmbGFza3Nfc2hlZXQnLCAnYXNzZXRzL3Nwcml0ZXMvZmxhc2tzX3NoZWV0XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnZ2Vhcl9zaGVldCcsICdhc3NldHMvc3ByaXRlcy9nZWFyX3NoZWV0XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYnViYmxlcyA9IFtdO1xuICAgIHRoaXMuY2xvdWRzID0gW107XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuICAgIHRoaXMuZ2VhclNwcml0ZXMuY2xlYXIoKTtcblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfYmVuY2gnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gUmV0cm9uYXNhbCBhaXJ3YXkgJiBvbGZhY3RvcnkgcmVjZXB0b3JzIChiZWhpbmQvYWJvdmUgZmxhc2spXG4gICAgdGhpcy5haXJ3YXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgLy8gR2xhc3MgRmxhc2sgU3ByaXRlXG4gICAgY29uc3Qgc3RhcnRGcmFtZSA9IEZMQVNLUy5maW5kKChmKSA9PiBmLmlkID09PSB0aGlzLnZpc3VhbFN0YXRlLmVxdWlwcGVkRmxhc2spPy5mcmFtZUluZGV4ID8/IDA7XG4gICAgdGhpcy5mbGFza1Nwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuc3ByaXRlKHRoaXMuY2VudGVyWCwgdGhpcy5mbGFza1ksICdmbGFza3Nfc2hlZXQnLCBzdGFydEZyYW1lKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg0KTtcblxuICAgIC8vIFRyYW5zbHVjZW50IGJ1YmJsaW5nIGxpcXVpZCBkcmF3biBvdmVyIGdsYXNzIGludGVyaW9yIHNvIHRpY2tzICYgY29pbHMgc2hvdyB0aHJvdWdoIGNsZWFubHlcbiAgICB0aGlzLmxpcXVpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyBFcXVpcHBlZCBMYWIgR2VhciBTcHJpdGVzIGFycmFuZ2VkIGFyb3VuZCB0aGUgZmxhc2tcbiAgICBmb3IgKGNvbnN0IGdlYXIgb2YgR0VBUl9JVEVNUykge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZFxuICAgICAgICAuc3ByaXRlKHRoaXMuY2VudGVyWCwgdGhpcy5mbGFza1ksICdnZWFyX3NoZWV0JywgZ2Vhci5mcmFtZUluZGV4KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoNilcbiAgICAgICAgLnNldFZpc2libGUodGhpcy52aXN1YWxTdGF0ZS5lcXVpcHBlZEdlYXIuaW5jbHVkZXMoZ2Vhci5pZCkpO1xuICAgICAgdGhpcy5nZWFyU3ByaXRlcy5zZXQoZ2Vhci5pZCwgc3ApO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIGdlb21ldHJpYyBhcm9tYSBjbG91ZHMgJiBhaXJ3YXkgYmxvY2thZGUgb3ZlcmxheVxuICAgIHRoaXMuY2xvdWRzR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcblxuICAgIC8vIFNwYXJrbGVzICYgYnVyc3QgY2VsZWJyYXRpb25zXG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyBTZWVkIGluaXRpYWwgZ2VudGxlIGJ1YmJsZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEwOyBpKyspIHtcbiAgICAgIHRoaXMuYnViYmxlcy5wdXNoKHtcbiAgICAgICAgeDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOTAsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiA4MCxcbiAgICAgICAgcjogMyArIE1hdGgucmFuZG9tKCkgKiA1LFxuICAgICAgICB2eTogMjIgKyBNYXRoLnJhbmRvbSgpICogMjQsXG4gICAgICAgIGFscGhhOiAwLjQgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3QgaGFuZGxlUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBoYW5kbGVSZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIGhhbmRsZVJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjaz8uKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIHNlYW1sZXNzbHlcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gQ2VudGVyIGNvbHVtbiBzaXRzIGNsZWFubHkgYmV0d2VlbiBsZWZ0IHRhc3RlIHBhbmVsICYgcmlnaHQgb3JkZXIgcGFuZWxcbiAgICB0aGlzLmNlbnRlclggPSB3ICogMC41O1xuICAgIGNvbnN0IGlzU2hvcnQgPSBoIDwgNDYwO1xuICAgIHRoaXMuZmxhc2tTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKChoIC8gNzIwKSAqIChpc1Nob3J0ID8gMC41MCA6IDAuNDgpLCAwLjI0LCAwLjU4KTtcbiAgICB0aGlzLmZsYXNrWSA9IGggKiAoaXNTaG9ydCA/IDAuNjIgOiAwLjYpO1xuICAgIHRoaXMuYWlyd2F5VG9wWSA9IGggKiAoaXNTaG9ydCA/IDAuMjcgOiAwLjIxKTtcbiAgICB0aGlzLmFpcndheUJsb2NrWSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmFpcndheVRvcFkgKyAzNCwgdGhpcy5mbGFza1kgLSAxMjUgKiB0aGlzLmZsYXNrU2NhbGUsIDAuNDgpO1xuXG4gICAgdGhpcy5mbGFza1Nwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmNlbnRlclgsIHRoaXMuZmxhc2tZKTtcbiAgICB0aGlzLmZsYXNrU3ByaXRlLnNldFNjYWxlKHRoaXMuZmxhc2tTY2FsZSk7XG5cbiAgICAvLyBQb3NpdGlvbiBzbmF6enkgbGFiIGdlYXIgbmVhdGx5IGZsYW5raW5nIHRoZSBmbGFza1xuICAgIGNvbnN0IGdlYXJTY2FsZSA9IHRoaXMuZmxhc2tTY2FsZSAqIDAuNTQ7XG4gICAgY29uc3Qgb2Zmc2V0WCA9IE1hdGgubWluKHcgKiAwLjE0NSwgMTY4ICogKHRoaXMuZmxhc2tTY2FsZSAvIDAuNDgpKTtcbiAgICBjb25zdCBvZmZzZXRZID0gNTggKiAodGhpcy5mbGFza1NjYWxlIC8gMC40OCk7XG4gICAgY29uc3QgcGxhY2VtZW50czogUmVjb3JkPEdlYXJJZCwgeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgcm90OiBudW1iZXIgfT4gPSB7XG4gICAgICBwaXBldHRlOiB7IHg6IHRoaXMuY2VudGVyWCAtIG9mZnNldFgsIHk6IHRoaXMuZmxhc2tZIC0gb2Zmc2V0WSAqIDAuNDUsIHJvdDogLTAuMjIgfSxcbiAgICAgIHN0aXJyZXI6IHsgeDogdGhpcy5jZW50ZXJYICsgb2Zmc2V0WCwgeTogdGhpcy5mbGFza1kgLSBvZmZzZXRZICogMC40NSwgcm90OiAwLjI0IH0sXG4gICAgICBjcnlvOiB7IHg6IHRoaXMuY2VudGVyWCAtIG9mZnNldFggKiAwLjk2LCB5OiB0aGlzLmZsYXNrWSArIG9mZnNldFkgKiAwLjg1LCByb3Q6IC0wLjEgfSxcbiAgICAgIHByaXNtOiB7IHg6IHRoaXMuY2VudGVyWCArIG9mZnNldFggKiAwLjk2LCB5OiB0aGlzLmZsYXNrWSArIG9mZnNldFkgKiAwLjg1LCByb3Q6IDAuMDggfSxcbiAgICB9O1xuXG4gICAgZm9yIChjb25zdCBbaWQsIHNwXSBvZiB0aGlzLmdlYXJTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgcCA9IHBsYWNlbWVudHNbaWRdO1xuICAgICAgc3Auc2V0UG9zaXRpb24ocC54LCBwLnkpO1xuICAgICAgc3Auc2V0U2NhbGUoZ2VhclNjYWxlKTtcbiAgICAgIHNwLnNldFJvdGF0aW9uKHAucm90KTtcbiAgICB9XG4gIH1cblxuICBnZXRGbGFza0JvdW5kcygpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyByYWRpdXM6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5jZW50ZXJYLFxuICAgICAgeTogdGhpcy5mbGFza1ksXG4gICAgICByYWRpdXM6IDE0NSAqIHRoaXMuZmxhc2tTY2FsZSxcbiAgICB9O1xuICB9XG5cbiAgaGFuZGxlRXh0ZXJuYWxEcm9wKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyLCBhcm9tYUlkOiBBcm9tYUlkKTogYm9vbGVhbiB7XG4gICAgY29uc3QgY2FudmFzID0gdGhpcy5nYW1lLmNhbnZhcztcbiAgICBpZiAoIWNhbnZhcykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHJlY3QgPSBjYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgcHggPSAoKGNsaWVudFggLSByZWN0LmxlZnQpIC8gTWF0aC5tYXgoMSwgcmVjdC53aWR0aCkpICogdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBweSA9ICgoY2xpZW50WSAtIHJlY3QudG9wKSAvIE1hdGgubWF4KDEsIHJlY3QuaGVpZ2h0KSkgKiB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBiID0gdGhpcy5nZXRGbGFza0JvdW5kcygpO1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHB4IC0gYi54LCBweSAtIGIueSk7XG4gICAgaWYgKGRpc3QgPD0gYi5yYWRpdXMgKiAxLjQ1KSB7XG4gICAgICB0aGlzLm9uRmxhc2tEcm9wQ2FsbGJhY2s/Lihhcm9tYUlkKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBhcHBseVN0YXRlKG5leHQ6IExhYlZpc3VhbFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgcHJldkZsYXNrID0gdGhpcy52aXN1YWxTdGF0ZS5lcXVpcHBlZEZsYXNrO1xuICAgIHRoaXMudmlzdWFsU3RhdGUgPSB7XG4gICAgICAuLi5uZXh0LFxuICAgICAgdGFzdGVzOiB7IC4uLm5leHQudGFzdGVzIH0sXG4gICAgICBhcm9tYXM6IFsuLi5uZXh0LmFyb21hc10sXG4gICAgICBlcXVpcHBlZEdlYXI6IFsuLi5uZXh0LmVxdWlwcGVkR2Vhcl0sXG4gICAgfTtcblxuICAgIGlmICh0aGlzLmZsYXNrU3ByaXRlICYmIHByZXZGbGFzayAhPT0gbmV4dC5lcXVpcHBlZEZsYXNrKSB7XG4gICAgICBjb25zdCBtZXRhID0gRkxBU0tTLmZpbmQoKGYpID0+IGYuaWQgPT09IG5leHQuZXF1aXBwZWRGbGFzaykgPz8gRkxBU0tTWzBdO1xuICAgICAgdGhpcy5mbGFza1Nwcml0ZS5zZXRGcmFtZShtZXRhLmZyYW1lSW5kZXgpO1xuICAgICAgdGhpcy50cmlnZ2VyU3BsYXNoKDB4NWVlYWQ0LCAxOCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBbaWQsIHNwXSBvZiB0aGlzLmdlYXJTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgc3Auc2V0VmlzaWJsZShuZXh0LmVxdWlwcGVkR2Vhci5pbmNsdWRlcyhpZCkpO1xuICAgIH1cbiAgfVxuXG4gIHRyaWdnZXJTcGxhc2goY29sb3JIZXg6IG51bWJlciwgY291bnQgPSAxNCk6IHZvaWQge1xuICAgIHRoaXMuZmxhc2tXb2JibGUgPSAxLjA7XG4gICAgY29uc3QgbW91dGhZID0gdGhpcy5mbGFza1kgLSA2OCAqIHRoaXMuZmxhc2tTY2FsZTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IC1NYXRoLlBJICogMC4xNSAtIE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMC43O1xuICAgICAgY29uc3Qgc3BkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTMwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHg6IHRoaXMuY2VudGVyWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQ0ICogdGhpcy5mbGFza1NjYWxlLFxuICAgICAgICB5OiBtb3V0aFksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgY29sb3I6IGNvbG9ySGV4LFxuICAgICAgICBzaXplOiA0ICsgTWF0aC5yYW5kb20oKSAqIDUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRyaWdnZXJDZWxlYnJhdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBwYWxldHRlID0gWzB4ZmY2YjlkLCAweDJkZDRiZiwgMHhmYWNjMTUsIDB4YTg1NWY3LCAweDg0Y2MxNl07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA5MCArIE1hdGgucmFuZG9tKCkgKiAyMzA7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5jZW50ZXJYLFxuICAgICAgICB5OiB0aGlzLmZsYXNrWSAtIDI1ICogdGhpcy5mbGFza1NjYWxlLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQgLSA5MCxcbiAgICAgICAgY29sb3I6IHBhbGV0dGVbaSAlIHBhbGV0dGUubGVuZ3RoXSxcbiAgICAgICAgc2l6ZTogNSArIE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5mbGFza1dvYmJsZSA9IDEuMztcbiAgICB0aGlzLnJlY2VwdG9yUHVsc2UgPSAxLjQ7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG4gICAgdGhpcy5mbGFza1dvYmJsZSA9IE1hdGgubWF4KDAsIHRoaXMuZmxhc2tXb2JibGUgLSBkdCAqIDIuOCk7XG4gICAgdGhpcy5yZWNlcHRvclB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5yZWNlcHRvclB1bHNlIC0gZHQgKiAxLjYpO1xuXG4gICAgY29uc3QgdGFyZ2V0QmxvY2sgPSB0aGlzLnZpc3VhbFN0YXRlLnN0dWZmeU5vc2UgPyAxIDogMDtcbiAgICB0aGlzLmJsb2NrQW5pbSArPSAodGFyZ2V0QmxvY2sgLSB0aGlzLmJsb2NrQW5pbSkgKiBNYXRoLm1pbigxLCBkdCAqIDEwKTtcblxuICAgIC8vIEdlbnRsZSB3b2JibGUgb24gZmxhc2sgc3ByaXRlXG4gICAgaWYgKHRoaXMuZmxhc2tTcHJpdGUpIHtcbiAgICAgIGNvbnN0IHdvYmJsZUFuZ2xlID0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMjApICogMC4wNiAqIHRoaXMuZmxhc2tXb2JibGU7XG4gICAgICBjb25zdCBzcXVhc2ggPSAxICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMTgpICogMC4wNSAqIHRoaXMuZmxhc2tXb2JibGU7XG4gICAgICB0aGlzLmZsYXNrU3ByaXRlLnNldFJvdGF0aW9uKHdvYmJsZUFuZ2xlKTtcbiAgICAgIHRoaXMuZmxhc2tTcHJpdGUuc2V0U2NhbGUodGhpcy5mbGFza1NjYWxlICogc3F1YXNoLCB0aGlzLmZsYXNrU2NhbGUgLyBzcXVhc2gpO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSBib2JiaW5nIG9uIGVxdWlwcGVkIGxhYiBnZWFyXG4gICAgbGV0IGdlYXJJZHggPSAwO1xuICAgIGZvciAoY29uc3Qgc3Agb2YgdGhpcy5nZWFyU3ByaXRlcy52YWx1ZXMoKSkge1xuICAgICAgaWYgKHNwLnZpc2libGUpIHtcbiAgICAgICAgc3AueSArPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjQgKyBnZWFySWR4ICogMS40KSAqIGR0ICogNjtcbiAgICAgIH1cbiAgICAgIGdlYXJJZHgrKztcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYnViYmxlcyBpbnNpZGUgbGlxdWlkXG4gICAgdGhpcy5idWJibGVTcGF3bkFjY3VtICs9IGR0O1xuICAgIGNvbnN0IHRvdGFsVGFzdGUgPVxuICAgICAgdGhpcy52aXN1YWxTdGF0ZS50YXN0ZXMuc3dlZXQgK1xuICAgICAgdGhpcy52aXN1YWxTdGF0ZS50YXN0ZXMuc2FsdHkgK1xuICAgICAgdGhpcy52aXN1YWxTdGF0ZS50YXN0ZXMuc291ciArXG4gICAgICB0aGlzLnZpc3VhbFN0YXRlLnRhc3Rlcy5iaXR0ZXIgK1xuICAgICAgdGhpcy52aXN1YWxTdGF0ZS50YXN0ZXMudW1hbWk7XG4gICAgY29uc3QgYnViYmxlUmF0ZSA9IDAuMjIgLSBNYXRoLm1pbigwLjE0LCAodG90YWxUYXN0ZSAvIDUwMCkgKiAwLjE0KTtcbiAgICBpZiAodGhpcy5idWJibGVTcGF3bkFjY3VtID49IGJ1YmJsZVJhdGUgJiYgdGhpcy5idWJibGVzLmxlbmd0aCA8IDI4KSB7XG4gICAgICB0aGlzLmJ1YmJsZVNwYXduQWNjdW0gPSAwO1xuICAgICAgdGhpcy5idWJibGVzLnB1c2goe1xuICAgICAgICB4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMTAgKiB0aGlzLmZsYXNrU2NhbGUsXG4gICAgICAgIHk6IDg1ICogdGhpcy5mbGFza1NjYWxlLFxuICAgICAgICByOiAoMyArIE1hdGgucmFuZG9tKCkgKiA1LjUpICogKHRoaXMuZmxhc2tTY2FsZSAvIDAuNDgpLFxuICAgICAgICB2eTogKDI2ICsgTWF0aC5yYW5kb20oKSAqIDM0KSAqICh0aGlzLmZsYXNrU2NhbGUgLyAwLjQ4KSxcbiAgICAgICAgYWxwaGE6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYnViYmxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYnViYmxlc1tpXTtcbiAgICAgIGIueSAtPSBiLnZ5ICogZHQ7XG4gICAgICBiLnggKz0gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNCArIGIucGhhc2UpICogMTAgKiBkdDtcbiAgICAgIGlmIChiLnkgPCAtMjAgKiB0aGlzLmZsYXNrU2NhbGUpIHtcbiAgICAgICAgdGhpcy5idWJibGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGF3biBnZW9tZXRyaWMgYXJvbWEgY2xvdWRzIHJpc2luZyB1cCB0aGUgcmV0cm9uYXNhbCBhaXJ3YXlcbiAgICBjb25zdCBhY3RpdmVBcm9tYXMgPSB0aGlzLnZpc3VhbFN0YXRlLmFyb21hcztcbiAgICBpZiAoYWN0aXZlQXJvbWFzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuY2xvdWRTcGF3bkFjY3VtICs9IGR0O1xuICAgICAgY29uc3Qgc3Bhd25FdmVyeSA9IE1hdGgubWF4KDAuMTgsIDAuNDIgLSBhY3RpdmVBcm9tYXMubGVuZ3RoICogMC4wOCk7XG4gICAgICBpZiAodGhpcy5jbG91ZFNwYXduQWNjdW0gPj0gc3Bhd25FdmVyeSAmJiB0aGlzLmNsb3Vkcy5sZW5ndGggPCAyNikge1xuICAgICAgICB0aGlzLmNsb3VkU3Bhd25BY2N1bSA9IDA7XG4gICAgICAgIGNvbnN0IGFyb21hSWQgPSBhY3RpdmVBcm9tYXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogYWN0aXZlQXJvbWFzLmxlbmd0aCldO1xuICAgICAgICBjb25zdCBtZXRhID0gQVJPTUFfQllfSURbYXJvbWFJZF07XG4gICAgICAgIHRoaXMuY2xvdWRzLnB1c2goe1xuICAgICAgICAgIGFyb21hSWQsXG4gICAgICAgICAgc2hhcGU6IG1ldGEuc2hhcGUsXG4gICAgICAgICAgY29sb3I6IG1ldGEuaGV4LFxuICAgICAgICAgIHg6IHRoaXMuY2VudGVyWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQ2ICogdGhpcy5mbGFza1NjYWxlLFxuICAgICAgICAgIHk6IHRoaXMuZmxhc2tZIC0gOTUgKiB0aGlzLmZsYXNrU2NhbGUsXG4gICAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI0LFxuICAgICAgICAgIHZ5OiAtKDY4ICsgTWF0aC5yYW5kb20oKSAqIDMyKSAqICh0aGlzLmZsYXNrU2NhbGUgLyAwLjQ4KSxcbiAgICAgICAgICBzaXplOiAoMTEgKyBNYXRoLnJhbmRvbSgpICogNikgKiAodGhpcy5mbGFza1NjYWxlIC8gMC40OCksXG4gICAgICAgICAgcm90OiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMi4yLFxuICAgICAgICAgIGFscGhhOiAwLjkyLFxuICAgICAgICAgIGJvdW5jZWQ6IGZhbHNlLFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBnZW9tZXRyaWMgYXJvbWEgY2xvdWRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2xvdWRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jbG91ZHNbaV07XG4gICAgICBjLmxpZmUgKz0gZHQ7XG4gICAgICBjLnggKz0gYy52eCAqIGR0ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMyArIGMubGlmZSAqIDQpICogMTQgKiBkdDtcbiAgICAgIGMueSArPSBjLnZ5ICogZHQ7XG4gICAgICBjLnJvdCArPSBjLnZyb3QgKiBkdDtcblxuICAgICAgLy8gR2VudGx5IHB1bGwgdG93YXJkIGNlbnRlciBhaXJ3YXkgY2hhbm5lbFxuICAgICAgaWYgKCFjLmJvdW5jZWQpIHtcbiAgICAgICAgYy54ICs9ICh0aGlzLmNlbnRlclggLSBjLngpICogZHQgKiAxLjQ7XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIFN0dWZmeSBOb3NlIEJsb2NrYWRlIGNvbGxpc2lvbiFcbiAgICAgIGlmICh0aGlzLmJsb2NrQW5pbSA+IDAuNDUgJiYgIWMuYm91bmNlZCAmJiBjLnkgPD0gdGhpcy5haXJ3YXlCbG9ja1kgKyAxNCkge1xuICAgICAgICBjLmJvdW5jZWQgPSB0cnVlO1xuICAgICAgICBjLnZ5ID0gNTUgKyBNYXRoLnJhbmRvbSgpICogNDU7XG4gICAgICAgIGMudnggPSAoTWF0aC5yYW5kb20oKSA8IDAuNSA/IC0xIDogMSkgKiAoNjUgKyBNYXRoLnJhbmRvbSgpICogNzUpO1xuICAgICAgICBjLnZyb3QgKj0gMi41O1xuICAgICAgfVxuXG4gICAgICBpZiAoYy5ib3VuY2VkKSB7XG4gICAgICAgIGMuYWxwaGEgLT0gZHQgKiAxLjQ1O1xuICAgICAgfSBlbHNlIGlmIChjLnkgPD0gdGhpcy5haXJ3YXlUb3BZICsgMTQpIHtcbiAgICAgICAgLy8gUmVhY2hlZCBvbGZhY3RvcnkgcmVjZXB0b3JzIVxuICAgICAgICB0aGlzLnJlY2VwdG9yUHVsc2UgPSBNYXRoLm1pbigxLjIsIHRoaXMucmVjZXB0b3JQdWxzZSArIDAuMjUpO1xuICAgICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgICB4OiBjLngsXG4gICAgICAgICAgeTogdGhpcy5haXJ3YXlUb3BZICsgNixcbiAgICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjAsXG4gICAgICAgICAgdnk6IC0yMCAtIE1hdGgucmFuZG9tKCkgKiA0NSxcbiAgICAgICAgICBjb2xvcjogYy5jb2xvcixcbiAgICAgICAgICBzaXplOiA0LFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC40LFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5jbG91ZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKGMuYWxwaGEgPD0gMC4wMiB8fCBjLmxpZmUgPiA1LjUpIHtcbiAgICAgICAgdGhpcy5jbG91ZHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBjZWxlYnJhdGlvbi9uZXVyYWwgc3BhcmtzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzcCA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgc3AubGlmZSArPSBkdDtcbiAgICAgIHNwLnggKz0gc3AudnggKiBkdDtcbiAgICAgIHNwLnkgKz0gc3AudnkgKiBkdDtcbiAgICAgIHNwLnZ5ICs9IDE4MCAqIGR0O1xuICAgICAgaWYgKHNwLmxpZmUgPj0gc3AubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3QWlyd2F5QW5kUmVjZXB0b3JzKCk7XG4gICAgdGhpcy5kcmF3TGlxdWlkKCk7XG4gICAgdGhpcy5kcmF3QXJvbWFDbG91ZHNBbmRCbG9ja2FkZSgpO1xuICAgIHRoaXMuZHJhd1NwYXJrcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QWlyd2F5QW5kUmVjZXB0b3JzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmFpcndheUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBzID0gdGhpcy5mbGFza1NjYWxlIC8gMC40ODtcbiAgICBjb25zdCBjaGFubmVsVyA9IDM0ICogcztcbiAgICBjb25zdCBib3R0b21ZID0gdGhpcy5mbGFza1kgLSA5NSAqIHRoaXMuZmxhc2tTY2FsZTtcbiAgICBjb25zdCB0b3BZID0gdGhpcy5haXJ3YXlUb3BZICsgMTIgKiBzO1xuICAgIGNvbnN0IGhlaWdodCA9IE1hdGgubWF4KDMwLCBib3R0b21ZIC0gdG9wWSk7XG5cbiAgICAvLyBSZXRyb25hc2FsIGFpcndheSB0dWJlIGJhY2tkcm9wXG4gICAgY29uc3QgdHViZUNvbG9yID0gdGhpcy52aXN1YWxTdGF0ZS5zdHVmZnlOb3NlID8gMHhmZWNkZDMgOiAweGQxZmFlNTtcbiAgICBnLmZpbGxTdHlsZSh0dWJlQ29sb3IsIDAuNTgpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMuY2VudGVyWCAtIGNoYW5uZWxXLCB0b3BZLCBjaGFubmVsVyAqIDIsIGhlaWdodCwgMTggKiBzKTtcbiAgICBnLmxpbmVTdHlsZSgzICogTWF0aC5tYXgoMC43LCBzKSwgMHgxYTIzM2EsIDAuNTUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodGhpcy5jZW50ZXJYIC0gY2hhbm5lbFcsIHRvcFksIGNoYW5uZWxXICogMiwgaGVpZ2h0LCAxOCAqIHMpO1xuXG4gICAgLy8gU3VidGxlIHVwd2FyZCBhaXJmbG93IGNoZXZyb25zIHdoZW4gYWlyd2F5IGlzIG9wZW5cbiAgICBpZiAodGhpcy5ibG9ja0FuaW0gPCAwLjcpIHtcbiAgICAgIGNvbnN0IGZsb3dBbHBoYSA9ICgxIC0gdGhpcy5ibG9ja0FuaW0pICogMC40NTtcbiAgICAgIGcubGluZVN0eWxlKDMgKiBNYXRoLm1heCgwLjcsIHMpLCAweDBmNzY2ZSwgZmxvd0FscGhhKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGZyYWMgPSAoKHRoaXMuc2ltVGltZSAqIDAuNjUgKyBpIC8gMykgJSAxKTtcbiAgICAgICAgY29uc3QgY3kgPSBib3R0b21ZIC0gZnJhYyAqIChoZWlnaHQgLSAxNiAqIHMpO1xuICAgICAgICBjb25zdCBjdyA9IDEzICogcztcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8odGhpcy5jZW50ZXJYIC0gY3csIGN5ICsgNyAqIHMpO1xuICAgICAgICBnLmxpbmVUbyh0aGlzLmNlbnRlclgsIGN5IC0gNSAqIHMpO1xuICAgICAgICBnLmxpbmVUbyh0aGlzLmNlbnRlclggKyBjdywgY3kgKyA3ICogcyk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE9sZmFjdG9yeSBSZWNlcHRvciBEb21lIGF0IHRvcCBvZiBhaXJ3YXlcbiAgICBjb25zdCBkb21lVyA9IDEyOCAqIHM7XG4gICAgY29uc3QgZG9tZUggPSA0NCAqIHM7XG4gICAgY29uc3QgYWN0aXZlQXJvbWFzID0gdGhpcy52aXN1YWxTdGF0ZS5hcm9tYXM7XG4gICAgY29uc3QgaXNSZWNlaXZpbmcgPSAhdGhpcy52aXN1YWxTdGF0ZS5zdHVmZnlOb3NlICYmIGFjdGl2ZUFyb21hcy5sZW5ndGggPiAwO1xuXG4gICAgZy5maWxsU3R5bGUoaXNSZWNlaXZpbmcgPyAweGZlZjljMyA6IDB4ZTJlOGYwLCAwLjk0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChcbiAgICAgIHRoaXMuY2VudGVyWCAtIGRvbWVXICogMC41LFxuICAgICAgdGhpcy5haXJ3YXlUb3BZIC0gZG9tZUggKiAwLjU1LFxuICAgICAgZG9tZVcsXG4gICAgICBkb21lSCxcbiAgICAgIDIwICogc1xuICAgICk7XG4gICAgZy5saW5lU3R5bGUoMyAqIE1hdGgubWF4KDAuNywgcyksIDB4MWEyMzNhLCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICB0aGlzLmNlbnRlclggLSBkb21lVyAqIDAuNSxcbiAgICAgIHRoaXMuYWlyd2F5VG9wWSAtIGRvbWVIICogMC41NSxcbiAgICAgIGRvbWVXLFxuICAgICAgZG9tZUgsXG4gICAgICAyMCAqIHNcbiAgICApO1xuXG4gICAgLy8gNSBPbGZhY3RvcnkgUmVjZXB0b3IgQnVsYiBOb2RlcyBpbnNpZGUgdGhlIGRvbWVcbiAgICBjb25zdCBub2RlQ291bnQgPSA1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbm9kZUNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSAoaSAvIChub2RlQ291bnQgLSAxKSkgLSAwLjU7XG4gICAgICBjb25zdCBueCA9IHRoaXMuY2VudGVyWCArIHQgKiBkb21lVyAqIDAuNzI7XG4gICAgICBjb25zdCBueSA9IHRoaXMuYWlyd2F5VG9wWSAtIDIgKiBzICsgTWF0aC5hYnModCkgKiA4ICogcztcbiAgICAgIGxldCBub2RlQ29sb3IgPSAweDk0YTNiODtcbiAgICAgIGlmIChpc1JlY2VpdmluZykge1xuICAgICAgICBjb25zdCBhcm9tYSA9IEFST01BX0JZX0lEW2FjdGl2ZUFyb21hc1tpICUgYWN0aXZlQXJvbWFzLmxlbmd0aF1dO1xuICAgICAgICBub2RlQ29sb3IgPSBhcm9tYS5oZXg7XG4gICAgICB9XG4gICAgICBjb25zdCBwdWxzZSA9IGlzUmVjZWl2aW5nXG4gICAgICAgID8gMSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDYgKyBpKSAqIDAuMTQgKyB0aGlzLnJlY2VwdG9yUHVsc2UgKiAwLjE1XG4gICAgICAgIDogMTtcbiAgICAgIGcuZmlsbFN0eWxlKG5vZGVDb2xvciwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUobngsIG55LCA4LjUgKiBzICogcHVsc2UpO1xuICAgICAgZy5saW5lU3R5bGUoMi4yICogTWF0aC5tYXgoMC43LCBzKSwgMHgxYTIzM2EsIDEpO1xuICAgICAgZy5zdHJva2VDaXJjbGUobngsIG55LCA4LjUgKiBzICogcHVsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xpcXVpZCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5saXF1aWRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcyA9IHRoaXMuZmxhc2tTY2FsZTtcbiAgICBjb25zdCB0b3RhbFRhc3RlID1cbiAgICAgIHRoaXMudmlzdWFsU3RhdGUudGFzdGVzLnN3ZWV0ICtcbiAgICAgIHRoaXMudmlzdWFsU3RhdGUudGFzdGVzLnNhbHR5ICtcbiAgICAgIHRoaXMudmlzdWFsU3RhdGUudGFzdGVzLnNvdXIgK1xuICAgICAgdGhpcy52aXN1YWxTdGF0ZS50YXN0ZXMuYml0dGVyICtcbiAgICAgIHRoaXMudmlzdWFsU3RhdGUudGFzdGVzLnVtYW1pO1xuICAgIGNvbnN0IGZpbGxSYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgMC4yNCArICh0b3RhbFRhc3RlIC8gMjgwKSAqIDAuNDggKyB0aGlzLnZpc3VhbFN0YXRlLmFyb21hcy5sZW5ndGggKiAwLjA2LFxuICAgICAgMC4yMixcbiAgICAgIDAuNzRcbiAgICApO1xuXG4gICAgY29uc3QgYmFzZUhhbGZXID1cbiAgICAgIHRoaXMudmlzdWFsU3RhdGUuZXF1aXBwZWRGbGFzayA9PT0gJ2VybGVubWV5ZXInXG4gICAgICAgID8gMTE4ICogc1xuICAgICAgICA6IHRoaXMudmlzdWFsU3RhdGUuZXF1aXBwZWRGbGFzayA9PT0gJ2RlY2FudGVyJ1xuICAgICAgICAgID8gMTA2ICogc1xuICAgICAgICAgIDogdGhpcy52aXN1YWxTdGF0ZS5lcXVpcHBlZEZsYXNrID09PSAnY29uZGVuc2VyJ1xuICAgICAgICAgICAgPyA2OCAqIHNcbiAgICAgICAgICAgIDogMTAyICogcztcbiAgICBjb25zdCB0b3BIYWxmVyA9XG4gICAgICB0aGlzLnZpc3VhbFN0YXRlLmVxdWlwcGVkRmxhc2sgPT09ICdlcmxlbm1leWVyJ1xuICAgICAgICA/IGJhc2VIYWxmVyAqICgxIC0gZmlsbFJhdGlvICogMC41OClcbiAgICAgICAgOiB0aGlzLnZpc3VhbFN0YXRlLmVxdWlwcGVkRmxhc2sgPT09ICdkZWNhbnRlcidcbiAgICAgICAgICA/IGJhc2VIYWxmVyAqICgxIC0gZmlsbFJhdGlvICogMC4yOClcbiAgICAgICAgICA6IGJhc2VIYWxmVyAqIDAuOTg7XG5cbiAgICBjb25zdCBib3R0b21ZID0gdGhpcy5mbGFza1kgKyAyMTggKiBzO1xuICAgIGNvbnN0IGxpcXVpZEggPSAyMjUgKiBzICogZmlsbFJhdGlvO1xuICAgIGNvbnN0IHRvcFkgPSBib3R0b21ZIC0gbGlxdWlkSDtcblxuICAgIC8vIERyYXcgdmlicmFudCB0cmFuc2x1Y2VudCBsaXF1aWQgYm9keSBzbyBnbGFzcyB0aWNrcy9jb2lscyByZW1haW4gcmVhZGFibGVcbiAgICBnLmZpbGxTdHlsZSh0aGlzLnZpc3VhbFN0YXRlLmxpcXVpZENvbG9ySGV4LCAwLjU2KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHRoaXMuY2VudGVyWCAtIGJhc2VIYWxmVywgYm90dG9tWSAtIDEyICogcyk7XG4gICAgZy5saW5lVG8odGhpcy5jZW50ZXJYIC0gdG9wSGFsZlcsIHRvcFkpO1xuXG4gICAgY29uc3Qgc3RlcHMgPSAxMjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBmcmFjID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmNlbnRlclggLSB0b3BIYWxmVywgdGhpcy5jZW50ZXJYICsgdG9wSGFsZlcsIGZyYWMpO1xuICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQuNSArIGZyYWMgKiBNYXRoLlBJICogMykgKiAoNSAqIHMpO1xuICAgICAgZy5saW5lVG8oeCwgdG9wWSArIHdhdmUpO1xuICAgIH1cblxuICAgIGcubGluZVRvKHRoaXMuY2VudGVyWCArIGJhc2VIYWxmVywgYm90dG9tWSAtIDEyICogcyk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAvLyBSaWNoZXIgYm90dG9tIGxpcXVpZCBnbG93IGVsbGlwc2UgZm9yIDNEIGN5bGluZHJpY2FsIHZvbHVtZVxuICAgIGcuZmlsbFN0eWxlKHRoaXMudmlzdWFsU3RhdGUubGlxdWlkQ29sb3JIZXgsIDAuMzQpO1xuICAgIGcuZmlsbEVsbGlwc2UodGhpcy5jZW50ZXJYLCBib3R0b21ZIC0gMTIgKiBzLCBiYXNlSGFsZlcgKiAyLCAyNiAqIHMpO1xuXG4gICAgLy8gQnJpZ2h0IHN1cmZhY2UgbWVuaXNjdXMgZWxsaXBzZSArIGhpZ2hsaWdodCB3YXZlXG4gICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuMzIpO1xuICAgIGcuZmlsbEVsbGlwc2UodGhpcy5jZW50ZXJYLCB0b3BZLCB0b3BIYWxmVyAqIDIsIDE2ICogcyk7XG4gICAgZy5saW5lU3R5bGUoMyAqIE1hdGgubWF4KDAuNywgcyAvIDAuNDgpLCAweGZmZmZmZiwgMC43OCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBmcmFjID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmNlbnRlclggLSB0b3BIYWxmVywgdGhpcy5jZW50ZXJYICsgdG9wSGFsZlcsIGZyYWMpO1xuICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDQuNSArIGZyYWMgKiBNYXRoLlBJICogMykgKiAoNSAqIHMpO1xuICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHgsIHRvcFkgKyB3YXZlKTtcbiAgICAgIGVsc2UgZy5saW5lVG8oeCwgdG9wWSArIHdhdmUpO1xuICAgIH1cbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFBsYXNtYSBTdGlycmVyIGN5YW4gZW5lcmd5IHZvcnRleCBpbnNpZGUgbGlxdWlkIGlmIGVxdWlwcGVkIVxuICAgIGlmICh0aGlzLnZpc3VhbFN0YXRlLmVxdWlwcGVkR2Vhci5pbmNsdWRlcygnc3RpcnJlcicpKSB7XG4gICAgICBnLmxpbmVTdHlsZSgzICogTWF0aC5tYXgoMC43LCBzIC8gMC40OCksIDB4MjJkM2VlLCAwLjg1KTtcbiAgICAgIGZvciAobGV0IHJpbmcgPSAwOyByaW5nIDwgMzsgcmluZysrKSB7XG4gICAgICAgIGNvbnN0IHJ5ID0gYm90dG9tWSAtICgzMiArIHJpbmcgKiA0NCkgKiBzO1xuICAgICAgICBpZiAocnkgPiB0b3BZICsgMTIgKiBzKSB7XG4gICAgICAgICAgY29uc3QgcnggPSAoMjggKyByaW5nICogMTgpICogcztcbiAgICAgICAgICBjb25zdCBwaGFzZSA9IHRoaXMuc2ltVGltZSAqIDUgKyByaW5nICogMS40O1xuICAgICAgICAgIGcuc3Ryb2tlRWxsaXBzZSh0aGlzLmNlbnRlclggKyBNYXRoLnNpbihwaGFzZSkgKiA2ICogcywgcnksIHJ4ICogMiwgMTIgKiBzKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJpc2luZyBlZmZlcnZlc2NlbnQgYnViYmxlcyBpbnNpZGUgbGlxdWlkXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnViYmxlcykge1xuICAgICAgY29uc3QgYnggPSB0aGlzLmNlbnRlclggKyBiLnggKiAwLjg1O1xuICAgICAgY29uc3QgYnkgPSBib3R0b21ZIC0gMTggKiBzIC0gKChiLnkgKyA0MCAqIHMpICUgTWF0aC5tYXgoMjQsIGxpcXVpZEgpKTtcbiAgICAgIGlmIChieSA+IHRvcFkgKyA4ICogcyAmJiBieSA8IGJvdHRvbVkgLSAxNCAqIHMpIHtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIE1hdGgubWluKDAuODUsIGIuYWxwaGEgKyAwLjIpKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGJ4LCBieSwgYi5yKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdBcm9tYUNsb3Vkc0FuZEJsb2NrYWRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmNsb3Vkc0dmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBEcmF3IGZsb2F0aW5nIGdlb21ldHJpYyBhcm9tYSBjbG91ZHNcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jbG91ZHMpIHtcbiAgICAgIGcuZmlsbFN0eWxlKGMuY29sb3IsIGMuYWxwaGEgKiAwLjg4KTtcbiAgICAgIGcubGluZVN0eWxlKDIuNCwgMHgxYTIzM2EsIGMuYWxwaGEpO1xuICAgICAgdGhpcy5kcmF3R2VvbWV0cmljU2hhcGUoZywgYy5zaGFwZSwgYy54LCBjLnksIGMuc2l6ZSwgYy5yb3QpO1xuICAgIH1cblxuICAgIC8vIERyYXcgYW5pbWF0ZWQgU3R1ZmZ5IE5vc2UgQmxvY2thZGUgQ2xhbXAgYWNyb3NzIHRoZSByZXRyb25hc2FsIGFpcndheSFcbiAgICBpZiAodGhpcy5ibG9ja0FuaW0gPiAwLjAzKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5mbGFza1NjYWxlIC8gMC40ODtcbiAgICAgIGNvbnN0IHNwcmVhZCA9ICgxIC0gdGhpcy5ibG9ja0FuaW0pICogNTIgKiBzO1xuICAgICAgY29uc3QgeSA9IHRoaXMuYWlyd2F5QmxvY2tZO1xuXG4gICAgICAvLyBQdWZmeSBjb3JhbC1yZWQgY29uZ2VzdGlvbiBjbG91ZCBiYXJyaWVyXG4gICAgICBnLmZpbGxTdHlsZSgweGZmNWQ3MywgMC45MiAqIHRoaXMuYmxvY2tBbmltKTtcbiAgICAgIGcubGluZVN0eWxlKDMgKiBNYXRoLm1heCgwLjcsIHMpLCAweDFhMjMzYSwgdGhpcy5ibG9ja0FuaW0pO1xuXG4gICAgICBjb25zdCBsZWZ0WCA9IHRoaXMuY2VudGVyWCAtIDE4ICogcyAtIHNwcmVhZDtcbiAgICAgIGNvbnN0IHJpZ2h0WCA9IHRoaXMuY2VudGVyWCArIDE4ICogcyArIHNwcmVhZDtcbiAgICAgIGcuZmlsbENpcmNsZShsZWZ0WCwgeSwgMTggKiBzKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGxlZnRYLCB5LCAxOCAqIHMpO1xuICAgICAgZy5maWxsQ2lyY2xlKHJpZ2h0WCwgeSwgMTggKiBzKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHJpZ2h0WCwgeSwgMTggKiBzKTtcblxuICAgICAgaWYgKHRoaXMuYmxvY2tBbmltID4gMC41KSB7XG4gICAgICAgIGcuZmlsbENpcmNsZSh0aGlzLmNlbnRlclgsIHkgLSA0ICogcywgMjEgKiBzICogdGhpcy5ibG9ja0FuaW0pO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmNlbnRlclgsIHkgLSA0ICogcywgMjEgKiBzICogdGhpcy5ibG9ja0FuaW0pO1xuICAgICAgICAvLyBCb2xkIFggYmxvY2sgbWFya1xuICAgICAgICBnLmxpbmVTdHlsZSg0ICogTWF0aC5tYXgoMC43LCBzKSwgMHhmZmZmZmYsIHRoaXMuYmxvY2tBbmltKTtcbiAgICAgICAgY29uc3QgeHMgPSA5ICogcztcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8odGhpcy5jZW50ZXJYIC0geHMsIHkgLSA0ICogcyAtIHhzKTtcbiAgICAgICAgZy5saW5lVG8odGhpcy5jZW50ZXJYICsgeHMsIHkgLSA0ICogcyArIHhzKTtcbiAgICAgICAgZy5tb3ZlVG8odGhpcy5jZW50ZXJYICsgeHMsIHkgLSA0ICogcyAtIHhzKTtcbiAgICAgICAgZy5saW5lVG8odGhpcy5jZW50ZXJYIC0geHMsIHkgLSA0ICogcyArIHhzKTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R2VvbWV0cmljU2hhcGUoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHNoYXBlOiBBcm9tYVNoYXBlLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICAgIHJvdDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRyYXdQb2x5ID0gKHNpZGVzOiBudW1iZXIpID0+IHtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNpZGVzOyBpKyspIHtcbiAgICAgICAgY29uc3QgYW5nID0gcm90ICsgKGkgLyBzaWRlcykgKiBNYXRoLlBJICogMjtcbiAgICAgICAgY29uc3QgcHggPSB4ICsgTWF0aC5jb3MoYW5nKSAqIHI7XG4gICAgICAgIGNvbnN0IHB5ID0geSArIE1hdGguc2luKGFuZykgKiByO1xuICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH07XG5cbiAgICBzd2l0Y2ggKHNoYXBlKSB7XG4gICAgICBjYXNlICd0cmlhbmdsZSc6XG4gICAgICAgIGRyYXdQb2x5KDMpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2RpYW1vbmQnOlxuICAgICAgICBkcmF3UG9seSg0KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdwZW50YWdvbic6XG4gICAgICAgIGRyYXdQb2x5KDUpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2hleGFnb24nOlxuICAgICAgICBkcmF3UG9seSg2KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdvY3RhZ29uJzpcbiAgICAgICAgZHJhd1BvbHkoOCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3Rhcic6IHtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgY29uc3QgcHRzID0gODtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHM7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHJhZCA9IGkgJSAyID09PSAwID8gciAqIDEuMTUgOiByICogMC41O1xuICAgICAgICAgIGNvbnN0IGFuZyA9IHJvdCArIChpIC8gcHRzKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICAgIGNvbnN0IHB4ID0geCArIE1hdGguY29zKGFuZykgKiByYWQ7XG4gICAgICAgICAgY29uc3QgcHkgPSB5ICsgTWF0aC5zaW4oYW5nKSAqIHJhZDtcbiAgICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgICBlbHNlIGcubGluZVRvKHB4LCBweSk7XG4gICAgICAgIH1cbiAgICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgICAgZy5maWxsUGF0aCgpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdzaGllbGQnOiB7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKHggLSByICogMC44LCB5IC0gciAqIDAuNyk7XG4gICAgICAgIGcubGluZVRvKHggKyByICogMC44LCB5IC0gciAqIDAuNyk7XG4gICAgICAgIGcubGluZVRvKHggKyByICogMC45LCB5ICsgciAqIDAuMik7XG4gICAgICAgIGcubGluZVRvKHgsIHkgKyByKTtcbiAgICAgICAgZy5saW5lVG8oeCAtIHIgKiAwLjksIHkgKyByICogMC4yKTtcbiAgICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgICAgZy5maWxsUGF0aCgpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdyaW5nJzoge1xuICAgICAgICBnLmZpbGxDaXJjbGUoeCwgeSwgcik7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHgsIHksIHIpO1xuICAgICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMC43NSk7XG4gICAgICAgIGcuZmlsbENpcmNsZSh4LCB5LCByICogMC40Mik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NwYXJrcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBzcCBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYSA9IDEgLSBzcC5saWZlIC8gc3AubWF4TGlmZTtcbiAgICAgIGcuZmlsbFN0eWxlKHNwLmNvbG9yLCBhKTtcbiAgICAgIGcuZmlsbENpcmNsZShzcC54LCBzcC55LCBzcC5zaXplICogKDAuNCArIGEgKiAwLjYpKTtcbiAgICB9XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9sYWIubXAzJyxcbiAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxuICBwbG9wOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbG9wLndhdicsXG4gIGJ1YmJsZTogJ2Fzc2V0cy9hdWRpby9zZnhfYnViYmxlLndhdicsXG4gIGFpcndheV9vcGVuOiAnYXNzZXRzL2F1ZGlvL3NmeF9haXJ3YXlfb3Blbi53YXYnLFxuICBhaXJ3YXlfYmxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2FpcndheV9ibG9jay53YXYnLFxuICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcGxldGUud2F2JyxcbiAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF91bmxvY2sud2F2JyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIHJlbW92ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcmVtb3ZlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0YmlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChUUkFDS1MpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVRpY2sodmFsdWUwMTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmF0ZSA9IDAuOCArIHZhbHVlMDEgKiAwLjU1O1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuMzIsIHJhdGUsIG1pbkdhcE1zOiA1NSB9KTtcbiAgfVxuXG4gIHBsYXlQbG9wKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdwbG9wJywgeyB2b2x1bWU6IDAuNzIsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDQwIH0pO1xuICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2J1YmJsZScsIHsgdm9sdW1lOiAwLjQ1LCBqaXR0ZXI6IDAuMTIsIG1pbkdhcE1zOiA2MCB9KTtcbiAgICB9LCA5MCk7XG4gIH1cblxuICBwbGF5UmVtb3ZlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdyZW1vdmUnLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcGxheUFpcndheShibG9ja2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoYmxvY2tlZCA/ICdhaXJ3YXlfYmxvY2snIDogJ2FpcndheV9vcGVuJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgfVxuXG4gIHBsYXlDb21wbGV0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY29tcGxldGUnLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgcGxheVVubG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndW5sb2NrJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEZMQVNLUywgRkxBVk9SX09SREVSUywgR0VBUl9JVEVNUyB9IGZyb20gJy4uL2RhdGEvY2hlbWlzdHJ5JztcbmltcG9ydCB7IEZsYXNrSWQsIEdlYXJJZCwgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3RiaV9zYXZlX3YxJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIG9yZGVySW5kZXg6IDAsXG4gIGNvbXBsZXRlZE9yZGVyczogW10sXG4gIHJlc2VhcmNoUG9pbnRzOiAwLFxuICB0b3RhbFN0YXJzOiAwLFxuICB1bmxvY2tlZEZsYXNrczogWydiZWFrZXInXSxcbiAgZXF1aXBwZWRGbGFzazogJ2JlYWtlcicsXG4gIHVubG9ja2VkR2VhcjogW10sXG4gIGVxdWlwcGVkR2VhcjogW10sXG59O1xuXG5jb25zdCBWQUxJRF9GTEFTS1MgPSBuZXcgU2V0PEZsYXNrSWQ+KEZMQVNLUy5tYXAoKGYpID0+IGYuaWQpKTtcbmNvbnN0IFZBTElEX0dFQVIgPSBuZXcgU2V0PEdlYXJJZD4oR0VBUl9JVEVNUy5tYXAoKGcpID0+IGcuaWQpKTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRMYWJTYXZlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cblxuICBjb25zdCB1bmxvY2tlZEZsYXNrczogRmxhc2tJZFtdID0gQXJyYXkuaXNBcnJheShyYXcudW5sb2NrZWRGbGFza3MpXG4gICAgPyByYXcudW5sb2NrZWRGbGFza3MuZmlsdGVyKChpZCk6IGlkIGlzIEZsYXNrSWQgPT4gVkFMSURfRkxBU0tTLmhhcyhpZCBhcyBGbGFza0lkKSlcbiAgICA6IFsnYmVha2VyJ107XG4gIGlmICghdW5sb2NrZWRGbGFza3MuaW5jbHVkZXMoJ2JlYWtlcicpKSB1bmxvY2tlZEZsYXNrcy51bnNoaWZ0KCdiZWFrZXInKTtcblxuICBjb25zdCBlcXVpcHBlZEZsYXNrOiBGbGFza0lkID1cbiAgICByYXcuZXF1aXBwZWRGbGFzayAmJiB1bmxvY2tlZEZsYXNrcy5pbmNsdWRlcyhyYXcuZXF1aXBwZWRGbGFzaylcbiAgICAgID8gcmF3LmVxdWlwcGVkRmxhc2tcbiAgICAgIDogJ2JlYWtlcic7XG5cbiAgY29uc3QgdW5sb2NrZWRHZWFyID0gQXJyYXkuaXNBcnJheShyYXcudW5sb2NrZWRHZWFyKVxuICAgID8gcmF3LnVubG9ja2VkR2Vhci5maWx0ZXIoKGlkKTogaWQgaXMgR2VhcklkID0+IFZBTElEX0dFQVIuaGFzKGlkIGFzIEdlYXJJZCkpXG4gICAgOiBbXTtcblxuICBjb25zdCBlcXVpcHBlZEdlYXIgPSBBcnJheS5pc0FycmF5KHJhdy5lcXVpcHBlZEdlYXIpXG4gICAgPyByYXcuZXF1aXBwZWRHZWFyLmZpbHRlcihcbiAgICAgICAgKGlkKTogaWQgaXMgR2VhcklkID0+IFZBTElEX0dFQVIuaGFzKGlkIGFzIEdlYXJJZCkgJiYgdW5sb2NrZWRHZWFyLmluY2x1ZGVzKGlkIGFzIEdlYXJJZClcbiAgICAgIClcbiAgICA6IFtdO1xuXG4gIGNvbnN0IG9yZGVySW5kZXggPVxuICAgIHR5cGVvZiByYXcub3JkZXJJbmRleCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHJhdy5vcmRlckluZGV4KVxuICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihGTEFWT1JfT1JERVJTLmxlbmd0aCAtIDEsIE1hdGguZmxvb3IocmF3Lm9yZGVySW5kZXgpKSlcbiAgICAgIDogMDtcblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgb3JkZXJJbmRleCxcbiAgICBjb21wbGV0ZWRPcmRlcnM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZE9yZGVycylcbiAgICAgID8gcmF3LmNvbXBsZXRlZE9yZGVycy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICAgIHJlc2VhcmNoUG9pbnRzOlxuICAgICAgdHlwZW9mIHJhdy5yZXNlYXJjaFBvaW50cyA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHJhdy5yZXNlYXJjaFBvaW50cylcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHJhdy5yZXNlYXJjaFBvaW50cykpXG4gICAgICAgIDogMCxcbiAgICB0b3RhbFN0YXJzOlxuICAgICAgdHlwZW9mIHJhdy50b3RhbFN0YXJzID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUocmF3LnRvdGFsU3RhcnMpXG4gICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihyYXcudG90YWxTdGFycykpXG4gICAgICAgIDogMCxcbiAgICB1bmxvY2tlZEZsYXNrcyxcbiAgICBlcXVpcHBlZEZsYXNrLFxuICAgIHVubG9ja2VkR2VhcixcbiAgICBlcXVpcHBlZEdlYXIsXG4gIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBwZXJzaXN0TGFiU2F2ZShkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYXR0YWNoQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IGdldFNuYXBzaG90KCkgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG59XG4iLCAiaW1wb3J0IHtcbiAgQVJPTUFTLFxuICBBUk9NQV9CWV9JRCxcbiAgRkxBU0tTLFxuICBGTEFWT1JfT1JERVJTLFxuICBHRUFSX0lURU1TLFxuICBUQVNURVMsXG59IGZyb20gJy4uL2RhdGEvY2hlbWlzdHJ5JztcbmltcG9ydCB7XG4gIEFyb21hSWQsXG4gIEZsYXNrSWQsXG4gIEZsYXZvck9yZGVyLFxuICBHZWFySWQsXG4gIFBlcmNlcHRpb25SZXN1bHQsXG4gIFNhdmVEYXRhLFxuICBUYXN0ZUtleSxcbiAgVGFzdGVQcm9maWxlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQWN0aW9ucyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uVGFzdGVDaGFuZ2U6IChrZXk6IFRhc3RlS2V5LCB2YWx1ZTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblRvZ2dsZUFyb21hOiAoaWQ6IEFyb21hSWQpID0+IHZvaWQ7XG4gIG9uRHJvcEFyb21hT25DYW52YXM6IChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlciwgaWQ6IEFyb21hSWQpID0+IGJvb2xlYW47XG4gIG9uVG9nZ2xlU3R1ZmZ5OiAoKSA9PiB2b2lkO1xuICBvbkNsZWFyQWlyd2F5OiAoKSA9PiB2b2lkO1xuICBvblJlc2V0TWl4OiAoKSA9PiB2b2lkO1xuICBvblNlcnZlOiAoKSA9PiB2b2lkO1xuICBvbk5leHRPcmRlcjogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVTYW5kYm94OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uQnV5T3JFcXVpcEZsYXNrOiAoaWQ6IEZsYXNrSWQpID0+IHZvaWQ7XG4gIG9uQnV5T3JFcXVpcEdlYXI6IChpZDogR2VhcklkKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZFJlbmRlclN0YXRlIHtcbiAgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJztcbiAgbW9kZTogJ29yZGVycycgfCAnc2FuZGJveCc7XG4gIG9yZGVyOiBGbGF2b3JPcmRlciB8IG51bGw7XG4gIG9yZGVySW5kZXg6IG51bWJlcjtcbiAgdGFzdGVzOiBUYXN0ZVByb2ZpbGU7XG4gIGFyb21hczogQXJvbWFJZFtdO1xuICBzdHVmZnlOb3NlOiBib29sZWFuO1xuICBwZXJjZXB0aW9uOiBQZXJjZXB0aW9uUmVzdWx0O1xuICBzYXZlOiBTYXZlRGF0YTtcbiAgbXV0ZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhY3Rpb25zOiBIdWRBY3Rpb25zO1xuICBwcml2YXRlIHNsaWRlcklucHV0cyA9IG5ldyBNYXA8VGFzdGVLZXksIEhUTUxJbnB1dEVsZW1lbnQ+KCk7XG4gIHByaXZhdGUgc2xpZGVyVmFsdWVFbHMgPSBuZXcgTWFwPFRhc3RlS2V5LCBIVE1MRWxlbWVudD4oKTtcbiAgcHJpdmF0ZSB0YXJnZXRUaWNrRWxzID0gbmV3IE1hcDxUYXN0ZUtleSwgSFRNTEVsZW1lbnQ+KCk7XG4gIHByaXZhdGUgYXJvbWFCdXR0b25zID0gbmV3IE1hcDxBcm9tYUlkLCBIVE1MQnV0dG9uRWxlbWVudD4oKTtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGh1ZFJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJvb3QnKSE7XG4gIHByaXZhdGUgaHVkT3JkZXJQcm9ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtb3JkZXItcHJvZ3Jlc3MnKSE7XG4gIHByaXZhdGUgaHVkU3RhcnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YXJzJykhO1xuICBwcml2YXRlIGh1ZFJwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ycCcpITtcbiAgcHJpdmF0ZSBidG5Nb2RlVG9nZ2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tb2RlLXRvZ2dsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNob3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNob3AnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzaG9wTm90aWZ5RG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3Atbm90aWZ5LWRvdCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhaXJ3YXlCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWlyd2F5LWJhbm5lcicpITtcbiAgcHJpdmF0ZSBhaXJ3YXlJY29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FpcndheS1pY29uJykhO1xuICBwcml2YXRlIGFpcndheVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWlyd2F5LXRleHQnKSE7XG4gIHByaXZhdGUgYnRuU3R1ZmZ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdHVmZnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhckZsYXNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhci1mbGFzaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb3JkZXJQYW5lbEhlYWRpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXItcGFuZWwtaGVhZGluZycpITtcbiAgcHJpdmF0ZSBvcmRlclRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci10YWcnKSE7XG4gIHByaXZhdGUgb3JkZXJDYXJkQm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29yZGVyLWNhcmQtYm94JykhO1xuICBwcml2YXRlIG9yZGVyTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1uYW1lJykhO1xuICBwcml2YXRlIG9yZGVyQ2x1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1jbHVlJykhO1xuICBwcml2YXRlIG9yZGVySGludHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXItaGludHMnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb3V0VG9uZ3VlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRvdXQtdG9uZ3VlJykhO1xuICBwcml2YXRlIHJlYWRvdXRCcmFpbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LWJyYWluJykhO1xuICBwcml2YXRlIG1hdGNoV3JhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXRjaC13cmFwJykhO1xuICBwcml2YXRlIG1hdGNoUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hdGNoLXBjdCcpITtcbiAgcHJpdmF0ZSBtYXRjaEJhckZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWF0Y2gtYmFyLWZpbGwnKSE7XG4gIHByaXZhdGUgYnRuQ2xlYXJBaXJ3YXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsZWFyLWFpcndheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blNlcnZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zZXJ2ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYXJvbWFDb3VudExhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Fyb21hLWNvdW50LWxhYmVsJykhO1xuICBwcml2YXRlIGNvbXBsZXRlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29tcGxldGVUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS10aXRsZScpITtcbiAgcHJpdmF0ZSBjb21wbGV0ZVN0YXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXN0YXJzJykhO1xuICBwcml2YXRlIGNvbXBsZXRlUmV3YXJkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1yZXdhcmRzJykhO1xuICBwcml2YXRlIGNvbXBsZXRlRmFjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21wbGV0ZS1mYWN0JykhO1xuICBwcml2YXRlIGJ0bk5leHRPcmRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1vcmRlcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk9wZW5TaG9wRnJvbUNvbXBsZXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vcGVuLXNob3AtZnJvbS1jb21wbGV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc2hvcE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nob3AtbW9kYWwnKSE7XG4gIHByaXZhdGUgc2hvcFJwQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hvcC1ycC1iYWRnZScpITtcbiAgcHJpdmF0ZSBidG5DbG9zZVNob3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLXNob3AnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzaG9wRmxhc2tzR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9wLWZsYXNrcy1ncmlkJykhO1xuICBwcml2YXRlIHNob3BHZWFyR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaG9wLWdlYXItZ3JpZCcpITtcbiAgcHJpdmF0ZSBkcmFnR2hvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhZy1naG9zdCcpITtcblxuICBwcml2YXRlIGxhc3RTdGF0ZTogSHVkUmVuZGVyU3RhdGUgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihhY3Rpb25zOiBIdWRBY3Rpb25zKSB7XG4gICAgdGhpcy5hY3Rpb25zID0gYWN0aW9ucztcbiAgICB0aGlzLmJ1aWxkU2xpZGVycygpO1xuICAgIHRoaXMuYnVpbGRBcm9tYUNoaXBzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBtYXJrUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU1RBUlQgTUlYSU5HJztcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTbGlkZXJzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXJzLWNvbnRhaW5lcicpITtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IHRhc3RlIG9mIFRBU1RFUykge1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ3Rhc3RlLXJvdyc7XG5cbiAgICAgIGNvbnN0IGhlYWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGhlYWQuY2xhc3NOYW1lID0gJ3Rhc3RlLXJvdy1oZWFkJztcbiAgICAgIGhlYWQuaW5uZXJIVE1MID0gYDxzcGFuPjxzcGFuIGNsYXNzPVwidGFzdGUtZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7dGFzdGUuY29sb3J9XCI+PC9zcGFuPiR7dGFzdGUubGFiZWx9PC9zcGFuPmA7XG5cbiAgICAgIGNvbnN0IHZhbEVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgdmFsRWwudGV4dENvbnRlbnQgPSAnMCUnO1xuICAgICAgaGVhZC5hcHBlbmRDaGlsZCh2YWxFbCk7XG5cbiAgICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHdyYXAuY2xhc3NOYW1lID0gJ3NsaWRlci13cmFwJztcblxuICAgICAgY29uc3QgdGljayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGljay5jbGFzc05hbWUgPSAndGFyZ2V0LXRpY2sgaHVkLWhpZGRlbic7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKHRpY2spO1xuXG4gICAgICBjb25zdCBpbnB1dCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2lucHV0Jyk7XG4gICAgICBpbnB1dC50eXBlID0gJ3JhbmdlJztcbiAgICAgIGlucHV0Lm1pbiA9ICcwJztcbiAgICAgIGlucHV0Lm1heCA9ICcxMDAnO1xuICAgICAgaW5wdXQuc3RlcCA9ICcxJztcbiAgICAgIGlucHV0LnZhbHVlID0gJzAnO1xuICAgICAgaW5wdXQuY2xhc3NOYW1lID0gJ3Rhc3RlLXNsaWRlcic7XG4gICAgICBpbnB1dC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS10aHVtYi1jb2xvcicsIHRhc3RlLmNvbG9yKTtcbiAgICAgIGlucHV0LnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIGAke3Rhc3RlLmxhYmVsfSB0YXN0ZSBsZXZlbGApO1xuICAgICAgaW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblRhc3RlQ2hhbmdlKHRhc3RlLmtleSwgTnVtYmVyKGlucHV0LnZhbHVlKSk7XG4gICAgICB9KTtcblxuICAgICAgd3JhcC5hcHBlbmRDaGlsZChpbnB1dCk7XG4gICAgICByb3cuYXBwZW5kQ2hpbGQoaGVhZCk7XG4gICAgICByb3cuYXBwZW5kQ2hpbGQod3JhcCk7XG4gICAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQocm93KTtcblxuICAgICAgdGhpcy5zbGlkZXJJbnB1dHMuc2V0KHRhc3RlLmtleSwgaW5wdXQpO1xuICAgICAgdGhpcy5zbGlkZXJWYWx1ZUVscy5zZXQodGFzdGUua2V5LCB2YWxFbCk7XG4gICAgICB0aGlzLnRhcmdldFRpY2tFbHMuc2V0KHRhc3RlLmtleSwgdGljayk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEFyb21hQ2hpcHMoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcm9tYS1saXN0JykhO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IGFyb21hIG9mIEFST01BUykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdhcm9tYS1jaGlwJztcbiAgICAgIGJ0bi50aXRsZSA9IGAke2Fyb21hLm5hbWV9OiAke2Fyb21hLm5vdGV9YDtcblxuICAgICAgY29uc3Qgc3dhdGNoID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgc3dhdGNoLmNsYXNzTmFtZSA9ICdhcm9tYS1zd2F0Y2gnO1xuICAgICAgc3dhdGNoLnN0eWxlLmJhY2tncm91bmQgPSBhcm9tYS5jb2xvcjtcbiAgICAgIHN3YXRjaC5zdHlsZS5ib3JkZXJSYWRpdXMgPVxuICAgICAgICBhcm9tYS5zaGFwZSA9PT0gJ3JpbmcnID8gJzUwJScgOiBhcm9tYS5zaGFwZSA9PT0gJ2RpYW1vbmQnID8gJzJweCcgOiAnNHB4JztcbiAgICAgIGlmIChhcm9tYS5zaGFwZSA9PT0gJ2RpYW1vbmQnKSBzd2F0Y2guc3R5bGUudHJhbnNmb3JtID0gJ3JvdGF0ZSg0NWRlZyknO1xuXG4gICAgICBjb25zdCBsYWJlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGxhYmVsLnRleHRDb250ZW50ID0gYXJvbWEuc2hvcnROYW1lO1xuXG4gICAgICBidG4uYXBwZW5kQ2hpbGQoc3dhdGNoKTtcbiAgICAgIGJ0bi5hcHBlbmRDaGlsZChsYWJlbCk7XG5cbiAgICAgIC8vIFN1cHBvcnQgYm90aCBpbnN0YW50IGNsaWNrL3RhcCBBTkQgZHJhZy1hbmQtZHJvcCBpbnRvIHRoZSBmbGFzayFcbiAgICAgIGxldCBzdGFydFggPSAwO1xuICAgICAgbGV0IHN0YXJ0WSA9IDA7XG4gICAgICBsZXQgZHJhZ2dpbmcgPSBmYWxzZTtcblxuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2KSA9PiB7XG4gICAgICAgIHN0YXJ0WCA9IGV2LmNsaWVudFg7XG4gICAgICAgIHN0YXJ0WSA9IGV2LmNsaWVudFk7XG4gICAgICAgIGRyYWdnaW5nID0gZmFsc2U7XG4gICAgICAgIGJ0bi5zZXRQb2ludGVyQ2FwdHVyZShldi5wb2ludGVySWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChldikgPT4ge1xuICAgICAgICBpZiAoIWJ0bi5oYXNQb2ludGVyQ2FwdHVyZShldi5wb2ludGVySWQpKSByZXR1cm47XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGV2LmNsaWVudFggLSBzdGFydFgsIGV2LmNsaWVudFkgLSBzdGFydFkpO1xuICAgICAgICBpZiAoIWRyYWdnaW5nICYmIGRpc3QgPiAxMikge1xuICAgICAgICAgIGRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmRyYWdHaG9zdC50ZXh0Q29udGVudCA9IGBcdUQ4M0VcdURERUEgJHthcm9tYS5uYW1lfWA7XG4gICAgICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUuYmFja2dyb3VuZCA9IGFyb21hLmNvbG9yO1xuICAgICAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmNvbG9yID0gJyMxYTIzM2EnO1xuICAgICAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgICAgICB9XG4gICAgICAgIGlmIChkcmFnZ2luZykge1xuICAgICAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmxlZnQgPSBgJHtldi5jbGllbnRYfXB4YDtcbiAgICAgICAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHtldi5jbGllbnRZfXB4YDtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGZpbmlzaFBvaW50ZXIgPSAoZXY6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgICBpZiAoYnRuLmhhc1BvaW50ZXJDYXB0dXJlKGV2LnBvaW50ZXJJZCkpIHtcbiAgICAgICAgICBidG4ucmVsZWFzZVBvaW50ZXJDYXB0dXJlKGV2LnBvaW50ZXJJZCk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGRyYWdnaW5nKSB7XG4gICAgICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgICAgICBkcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vbkRyb3BBcm9tYU9uQ2FudmFzKGV2LmNsaWVudFgsIGV2LmNsaWVudFksIGFyb21hLmlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25Ub2dnbGVBcm9tYShhcm9tYS5pZCk7XG4gICAgICAgIH1cbiAgICAgIH07XG5cbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBmaW5pc2hQb2ludGVyKTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgICAgICBkcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgfSk7XG5cbiAgICAgIGxpc3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMuYXJvbWFCdXR0b25zLnNldChhcm9tYS5pZCwgYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuU3R1ZmZ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uVG9nZ2xlU3R1ZmZ5KCkpO1xuICAgIHRoaXMuYnRuQ2xlYXJBaXJ3YXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25DbGVhckFpcndheSgpKTtcbiAgICB0aGlzLmJ0bkNsZWFyRmxhc2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25SZXNldE1peCgpKTtcbiAgICB0aGlzLmJ0blNlcnZlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU2VydmUoKSk7XG4gICAgdGhpcy5idG5OZXh0T3JkZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVDb21wbGV0ZU1vZGFsKCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25OZXh0T3JkZXIoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bk1vZGVUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25Ub2dnbGVTYW5kYm94KCkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLmJ0blNob3AuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm9wZW5TaG9wKCkpO1xuICAgIHRoaXMuYnRuT3BlblNob3BGcm9tQ29tcGxldGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVDb21wbGV0ZU1vZGFsKCk7XG4gICAgICB0aGlzLm9wZW5TaG9wKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5DbG9zZVNob3AuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlU2hvcCgpKTtcbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogSHVkUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RTdGF0ZSA9IHN0YXRlO1xuXG4gICAgY29uc3QgaXNUaXRsZSA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QudG9nZ2xlKCdodWQtaGlkZGVuJywgaXNUaXRsZSk7XG5cbiAgICB0aGlzLmh1ZE9yZGVyUHJvZ3Jlc3MudGV4dENvbnRlbnQgPVxuICAgICAgc3RhdGUubW9kZSA9PT0gJ3NhbmRib3gnXG4gICAgICAgID8gJ1NhbmRib3ggTGFiJ1xuICAgICAgICA6IGBPcmRlciAke3N0YXRlLm9yZGVySW5kZXggKyAxfSAvICR7RkxBVk9SX09SREVSUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZFN0YXJzLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNhdmUudG90YWxTdGFycyk7XG4gICAgdGhpcy5odWRScC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnNhdmUucmVzZWFyY2hQb2ludHN9IFJQYDtcbiAgICB0aGlzLmJ0bk1vZGVUb2dnbGUudGV4dENvbnRlbnQgPSBzdGF0ZS5tb2RlID09PSAnc2FuZGJveCcgPyAnT3JkZXJzJyA6ICdTYW5kYm94JztcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBzdGF0ZS5tdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG5cbiAgICAvLyBDaGVjayBpZiBhbnkgdXBncmFkZSBpcyBhZmZvcmRhYmxlIGZvciBub3RpZmljYXRpb24gZG90XG4gICAgY29uc3QgY2FuQnV5QW55ID1cbiAgICAgIEZMQVNLUy5zb21lKFxuICAgICAgICAoZikgPT4gIXN0YXRlLnNhdmUudW5sb2NrZWRGbGFza3MuaW5jbHVkZXMoZi5pZCkgJiYgc3RhdGUuc2F2ZS5yZXNlYXJjaFBvaW50cyA+PSBmLmNvc3RcbiAgICAgICkgfHxcbiAgICAgIEdFQVJfSVRFTVMuc29tZShcbiAgICAgICAgKGcpID0+ICFzdGF0ZS5zYXZlLnVubG9ja2VkR2Vhci5pbmNsdWRlcyhnLmlkKSAmJiBzdGF0ZS5zYXZlLnJlc2VhcmNoUG9pbnRzID49IGcuY29zdFxuICAgICAgKTtcbiAgICB0aGlzLnNob3BOb3RpZnlEb3QuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsICFjYW5CdXlBbnkpO1xuXG4gICAgLy8gVXBkYXRlIHNsaWRlcnMgKyBvcHRpb25hbCBBcm9tYSBQcmlzbSB0YXJnZXQgdGlja3NcbiAgICBjb25zdCBzaG93VGFyZ2V0VGlja3MgPVxuICAgICAgc3RhdGUubW9kZSA9PT0gJ29yZGVycycgJiZcbiAgICAgIHN0YXRlLm9yZGVyICE9PSBudWxsICYmXG4gICAgICBzdGF0ZS5zYXZlLmVxdWlwcGVkR2Vhci5pbmNsdWRlcygncHJpc20nKTtcblxuICAgIGZvciAoY29uc3QgdGFzdGUgb2YgVEFTVEVTKSB7XG4gICAgICBjb25zdCB2YWwgPSBzdGF0ZS50YXN0ZXNbdGFzdGUua2V5XTtcbiAgICAgIGNvbnN0IGlucHV0ID0gdGhpcy5zbGlkZXJJbnB1dHMuZ2V0KHRhc3RlLmtleSk7XG4gICAgICBjb25zdCB2YWxFbCA9IHRoaXMuc2xpZGVyVmFsdWVFbHMuZ2V0KHRhc3RlLmtleSk7XG4gICAgICBjb25zdCB0aWNrRWwgPSB0aGlzLnRhcmdldFRpY2tFbHMuZ2V0KHRhc3RlLmtleSk7XG4gICAgICBpZiAoaW5wdXQgJiYgTnVtYmVyKGlucHV0LnZhbHVlKSAhPT0gdmFsKSBpbnB1dC52YWx1ZSA9IFN0cmluZyh2YWwpO1xuICAgICAgaWYgKHZhbEVsKSB2YWxFbC50ZXh0Q29udGVudCA9IGAke3ZhbH0lYDtcbiAgICAgIGlmICh0aWNrRWwpIHtcbiAgICAgICAgaWYgKHNob3dUYXJnZXRUaWNrcyAmJiBzdGF0ZS5vcmRlcikge1xuICAgICAgICAgIHRpY2tFbC5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gICAgICAgICAgdGlja0VsLnN0eWxlLmxlZnQgPSBgJHtzdGF0ZS5vcmRlci50YXJnZXRUYXN0ZXNbdGFzdGUua2V5XX0lYDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aWNrRWwuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIEFpcndheSBiYW5uZXIgJiBTdHVmZnkgTm9zZSBidXR0b25cbiAgICB0aGlzLmFpcndheUJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdibG9ja2VkJywgc3RhdGUuc3R1ZmZ5Tm9zZSk7XG4gICAgdGhpcy5haXJ3YXlJY29uLnRleHRDb250ZW50ID0gc3RhdGUuc3R1ZmZ5Tm9zZSA/ICdcdUQ4M0RcdURFQUInIDogJ1x1RDgzQ1x1REYyQ1x1RkUwRic7XG4gICAgdGhpcy5haXJ3YXlUZXh0LnRleHRDb250ZW50ID0gc3RhdGUuc3R1ZmZ5Tm9zZVxuICAgICAgPyAnUmV0cm9uYXNhbCBBaXJ3YXk6IEJMT0NLRUQhJ1xuICAgICAgOiAnUmV0cm9uYXNhbCBBaXJ3YXk6IE9QRU4nO1xuXG4gICAgdGhpcy5idG5TdHVmZnkuY2xhc3NMaXN0LnRvZ2dsZSgnc3R1ZmZ5LWFjdGl2ZScsIHN0YXRlLnN0dWZmeU5vc2UpO1xuICAgIHRoaXMuYnRuU3R1ZmZ5LnRleHRDb250ZW50ID0gc3RhdGUuc3R1ZmZ5Tm9zZSA/ICdcdUQ4M0VcdUREMjcgU3R1ZmZ5IE5vc2U6IE9OJyA6ICdcdUQ4M0VcdUREMjcgU3R1ZmZ5IE5vc2U6IE9GRic7XG5cbiAgICAvLyBVcGRhdGUgT3JkZXIgLyBTYW5kYm94IHBhbmVsXG4gICAgaWYgKHN0YXRlLm1vZGUgPT09ICdzYW5kYm94JyB8fCAhc3RhdGUub3JkZXIpIHtcbiAgICAgIHRoaXMub3JkZXJQYW5lbEhlYWRpbmcudGV4dENvbnRlbnQgPSAnXHVEODNEXHVERDJDIEZyZWVwbGF5IExhYic7XG4gICAgICB0aGlzLm9yZGVyVGFnLnRleHRDb250ZW50ID0gJ0V4cGVyaW1lbnQnO1xuICAgICAgdGhpcy5vcmRlck5hbWUudGV4dENvbnRlbnQgPSAnRmxhdm9yIFNhbmRib3gnO1xuICAgICAgdGhpcy5vcmRlckNsdWUudGV4dENvbnRlbnQgPVxuICAgICAgICAnTWl4IGFueSA1IHRhc3RlcyAmIHVwIHRvIDMgYXJvbWEgbW9sZWN1bGVzLCB0aGVuIHRvZ2dsZSBTdHVmZnkgTm9zZSB0byB3YXRjaCBmbGF2b3IgdmFuaXNoISc7XG4gICAgICB0aGlzLm9yZGVySGludHMuaW5uZXJIVE1MID0gJyc7XG4gICAgICB0aGlzLm1hdGNoV3JhcC5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0blNlcnZlLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuQ2xlYXJBaXJ3YXkuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm9yZGVyUGFuZWxIZWFkaW5nLnRleHRDb250ZW50ID0gJ1x1RDgzRFx1RENDQiBGbGF2b3IgT3JkZXInO1xuICAgICAgdGhpcy5vcmRlclRhZy50ZXh0Q29udGVudCA9IHN0YXRlLm9yZGVyLnN0dWZmeUNoYWxsZW5nZSA/ICdTdHVmZnkgRXZlbnQnIDogJ0lsbHVzaW9uJztcbiAgICAgIHRoaXMub3JkZXJDYXJkQm94LnN0eWxlLmJhY2tncm91bmQgPSBzdGF0ZS5vcmRlci5zdHVmZnlDaGFsbGVuZ2UgPyAnI2ZmZTRlNicgOiAnI2ZlZjNjNyc7XG4gICAgICB0aGlzLm9yZGVyTmFtZS50ZXh0Q29udGVudCA9IHN0YXRlLm9yZGVyLm5hbWU7XG4gICAgICB0aGlzLm9yZGVyQ2x1ZS50ZXh0Q29udGVudCA9IHN0YXRlLm9yZGVyLmNsdWU7XG5cbiAgICAgIC8vIFJlbmRlciBjcmlzcCBoaW50IGNoaXBzICh0YXJnZXQgYXJvbWEgY291bnQgJiBkb21pbmFudCB0YXN0ZXMpXG4gICAgICBjb25zdCBjaGlwczogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNoaXBzLnB1c2goYEFyb21hczogJHtzdGF0ZS5vcmRlci50YXJnZXRBcm9tYXMubGVuZ3RofWApO1xuICAgICAgY29uc3QgZG9taW5hbnQgPSBUQVNURVMuZmlsdGVyKCh0KSA9PiBzdGF0ZS5vcmRlciEudGFyZ2V0VGFzdGVzW3Qua2V5XSA+PSAzNSkubWFwKFxuICAgICAgICAodCkgPT4gdC5sYWJlbFxuICAgICAgKTtcbiAgICAgIGlmIChkb21pbmFudC5sZW5ndGggPiAwKSBjaGlwcy5wdXNoKGBLZXk6ICR7ZG9taW5hbnQuam9pbignICsgJyl9YCk7XG4gICAgICBpZiAoc3RhdGUuc2F2ZS5lcXVpcHBlZEdlYXIuaW5jbHVkZXMoJ3ByaXNtJykpIHtcbiAgICAgICAgY2hpcHMucHVzaChcbiAgICAgICAgICBgUHJpc206ICR7c3RhdGUub3JkZXIudGFyZ2V0QXJvbWFzLm1hcCgoYSkgPT4gQVJPTUFfQllfSURbYV0uc2hvcnROYW1lKS5qb2luKCcsICcpfWBcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMub3JkZXJIaW50cy5pbm5lckhUTUwgPSBjaGlwcy5tYXAoKGMpID0+IGA8c3BhbiBjbGFzcz1cImhpbnQtY2hpcFwiPiR7Y308L3NwYW4+YCkuam9pbignJyk7XG5cbiAgICAgIHRoaXMubWF0Y2hXcmFwLmNsYXNzTGlzdC5yZW1vdmUoJ2h1ZC1oaWRkZW4nKTtcbiAgICAgIHRoaXMubWF0Y2hQY3QudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5wZXJjZXB0aW9uLm1hdGNoUGVyY2VudH0lYDtcbiAgICAgIHRoaXMubWF0Y2hCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7c3RhdGUucGVyY2VwdGlvbi5tYXRjaFBlcmNlbnR9JWA7XG5cbiAgICAgIHRoaXMuYnRuQ2xlYXJBaXJ3YXkuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsICFzdGF0ZS5zdHVmZnlOb3NlKTtcbiAgICAgIHRoaXMuYnRuU2VydmUuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICAgICAgY29uc3QgcmVhZHkgPSBzdGF0ZS5wZXJjZXB0aW9uLm1hdGNoUGVyY2VudCA+PSA3NSAmJiAhc3RhdGUuc3R1ZmZ5Tm9zZTtcbiAgICAgIHRoaXMuYnRuU2VydmUuZGlzYWJsZWQgPSAhcmVhZHk7XG4gICAgICB0aGlzLmJ0blNlcnZlLmNsYXNzTGlzdC50b2dnbGUoJ3NlcnZlLXJlYWR5JywgcmVhZHkpO1xuICAgICAgdGhpcy5idG5TZXJ2ZS50ZXh0Q29udGVudCA9IHN0YXRlLnN0dWZmeU5vc2VcbiAgICAgICAgPyAnQ2xlYXIgTm9zZSB0byBTZXJ2ZSEnXG4gICAgICAgIDogcmVhZHlcbiAgICAgICAgICA/ICdTZXJ2ZSBJbGx1c2lvbiEgXHUyNzI4J1xuICAgICAgICAgIDogJ1NlcnZlIElsbHVzaW9uICg3NSUrKSc7XG4gICAgfVxuXG4gICAgLy8gTGl2ZSBEdWFsIFBlcmNlcHRpb24gUmVhZG91dFxuICAgIHRoaXMucmVhZG91dFRvbmd1ZS50ZXh0Q29udGVudCA9IHN0YXRlLnBlcmNlcHRpb24udG9uZ3VlVGV4dDtcbiAgICB0aGlzLnJlYWRvdXRCcmFpbi50ZXh0Q29udGVudCA9IHN0YXRlLnBlcmNlcHRpb24uYnJhaW5UZXh0O1xuICAgIHRoaXMucmVhZG91dEJyYWluLmNsYXNzTGlzdC50b2dnbGUoJ2NvbGxhcHNlZCcsIHN0YXRlLnBlcmNlcHRpb24uaXNDb2xsYXBzZWQpO1xuXG4gICAgLy8gQXJvbWEgTW9sZWN1bGUgQ2hpcHNcbiAgICB0aGlzLmFyb21hQ291bnRMYWJlbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLmFyb21hcy5sZW5ndGh9IC8gMyBpbiBmbGFza2A7XG4gICAgZm9yIChjb25zdCBhcm9tYSBvZiBBUk9NQVMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IHRoaXMuYXJvbWFCdXR0b25zLmdldChhcm9tYS5pZCk7XG4gICAgICBpZiAoYnRuKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5hcm9tYXMuaW5jbHVkZXMoYXJvbWEuaWQpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZWZyZXNoIHNob3AgaWYgY3VycmVudGx5IG9wZW5cbiAgICBpZiAoIXRoaXMuc2hvcE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaHVkLWhpZGRlbicpKSB7XG4gICAgICB0aGlzLnJlbmRlclNob3BDb250ZW50cyhzdGF0ZS5zYXZlKTtcbiAgICB9XG4gIH1cblxuICBzaG93Q29tcGxldGVNb2RhbChvcmRlcjogRmxhdm9yT3JkZXIsIHN0YXJzOiBudW1iZXIsIHJwQXdhcmRlZDogbnVtYmVyLCBpc0ZpbmFsT3JkZXI6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNvbXBsZXRlVGl0bGUudGV4dENvbnRlbnQgPSBgJHtvcmRlci5uYW1lfSBQZXJmZWN0ZWQhYDtcbiAgICB0aGlzLmNvbXBsZXRlU3RhcnMudGV4dENvbnRlbnQgPSAnXHUyQjUwJy5yZXBlYXQoc3RhcnMpICsgJ1x1MjYwNicucmVwZWF0KDMgLSBzdGFycyk7XG4gICAgdGhpcy5jb21wbGV0ZVJld2FyZHMudGV4dENvbnRlbnQgPSBgKyR7cnBBd2FyZGVkfSBSZXNlYXJjaCBQb2ludHMgIFx1MjAyMiAgJHtzdGFyc30gU3RhciR7c3RhcnMgPiAxID8gJ3MnIDogJyd9YDtcbiAgICB0aGlzLmNvbXBsZXRlRmFjdC5pbm5lckhUTUwgPSBgPHN0cm9uZz5TZW5zb3J5IFNjaWVuY2U6PC9zdHJvbmc+ICR7b3JkZXIuc2NpZW5jZUZhY3R9YDtcbiAgICB0aGlzLmJ0bk5leHRPcmRlci50ZXh0Q29udGVudCA9IGlzRmluYWxPcmRlciA/ICdSZXBsYXkgT3JkZXJzIFx1MjE5MicgOiAnTmV4dCBPcmRlciBcdTIxOTInO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlQ29tcGxldGVNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaHVkLWhpZGRlbicpO1xuICB9XG5cbiAgb3BlblNob3AoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGFzdFN0YXRlKSB7XG4gICAgICB0aGlzLnJlbmRlclNob3BDb250ZW50cyh0aGlzLmxhc3RTdGF0ZS5zYXZlKTtcbiAgICB9XG4gICAgdGhpcy5zaG9wTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaHVkLWhpZGRlbicpO1xuICB9XG5cbiAgY2xvc2VTaG9wKCk6IHZvaWQge1xuICAgIHRoaXMuc2hvcE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2h1ZC1oaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2hvcENvbnRlbnRzKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5zaG9wUnBCYWRnZS50ZXh0Q29udGVudCA9IGAke3NhdmUucmVzZWFyY2hQb2ludHN9IFJQYDtcblxuICAgIHRoaXMuc2hvcEZsYXNrc0dyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBmbGFzayBvZiBGTEFTS1MpIHtcbiAgICAgIGNvbnN0IG93bmVkID0gc2F2ZS51bmxvY2tlZEZsYXNrcy5pbmNsdWRlcyhmbGFzay5pZCk7XG4gICAgICBjb25zdCBlcXVpcHBlZCA9IHNhdmUuZXF1aXBwZWRGbGFzayA9PT0gZmxhc2suaWQ7XG4gICAgICBjb25zdCBjYW5BZmZvcmQgPSBzYXZlLnJlc2VhcmNoUG9pbnRzID49IGZsYXNrLmNvc3Q7XG5cbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYHNob3AtaXRlbSAke2VxdWlwcGVkID8gJ2VxdWlwcGVkJyA6ICcnfWA7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2hvcC1pdGVtLW5hbWVcIj4ke2ZsYXNrLm5hbWV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNob3AtaXRlbS1kZXNjXCI+JHtmbGFzay5wZXJrfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBidG4tbGFiICR7ZXF1aXBwZWQgPyAnJyA6IG93bmVkID8gJ3ByaW1hcnknIDogJ2FtYmVyJ31gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gZXF1aXBwZWQgPyAnRXF1aXBwZWQgXHUyNzEzJyA6IG93bmVkID8gJ0VxdWlwJyA6IGBVbmxvY2sgKCR7Zmxhc2suY29zdH0gUlApYDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IGVxdWlwcGVkIHx8ICghb3duZWQgJiYgIWNhbkFmZm9yZCk7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25CdXlPckVxdWlwRmxhc2soZmxhc2suaWQpKTtcblxuICAgICAgY2FyZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy5zaG9wRmxhc2tzR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG5cbiAgICB0aGlzLnNob3BHZWFyR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGdlYXIgb2YgR0VBUl9JVEVNUykge1xuICAgICAgY29uc3Qgb3duZWQgPSBzYXZlLnVubG9ja2VkR2Vhci5pbmNsdWRlcyhnZWFyLmlkKTtcbiAgICAgIGNvbnN0IGVxdWlwcGVkID0gc2F2ZS5lcXVpcHBlZEdlYXIuaW5jbHVkZXMoZ2Vhci5pZCk7XG4gICAgICBjb25zdCBjYW5BZmZvcmQgPSBzYXZlLnJlc2VhcmNoUG9pbnRzID49IGdlYXIuY29zdDtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgc2hvcC1pdGVtICR7ZXF1aXBwZWQgPyAnZXF1aXBwZWQnIDogJyd9YDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaG9wLWl0ZW0tbmFtZVwiPiR7Z2Vhci5uYW1lfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzaG9wLWl0ZW0tZGVzY1wiPiR7Z2Vhci5wZXJrfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBidG4tbGFiICR7ZXF1aXBwZWQgPyAnJyA6IG93bmVkID8gJ3ByaW1hcnknIDogJ2FtYmVyJ31gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gZXF1aXBwZWQgPyAnQWN0aXZlIFx1MjcxMycgOiBvd25lZCA/ICdFcXVpcCcgOiBgVW5sb2NrICgke2dlYXIuY29zdH0gUlApYDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICFvd25lZCAmJiAhY2FuQWZmb3JkO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQnV5T3JFcXVpcEdlYXIoZ2Vhci5pZCkpO1xuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB0aGlzLnNob3BHZWFyR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDY1osTUFBTSxTQUFzQjtBQUFBLElBQ2pDLEVBQUUsS0FBSyxTQUFTLE9BQU8sU0FBUyxPQUFPLFdBQVcsS0FBSyxVQUFVLFVBQVUsU0FBUztBQUFBLElBQ3BGLEVBQUUsS0FBSyxTQUFTLE9BQU8sU0FBUyxPQUFPLFdBQVcsS0FBSyxTQUFVLFVBQVUsU0FBUztBQUFBLElBQ3BGLEVBQUUsS0FBSyxRQUFRLE9BQU8sUUFBUSxPQUFPLFdBQVcsS0FBSyxVQUFVLFVBQVUsUUFBUTtBQUFBLElBQ2pGLEVBQUUsS0FBSyxVQUFVLE9BQU8sVUFBVSxPQUFPLFdBQVcsS0FBSyxVQUFVLFVBQVUsWUFBWTtBQUFBLElBQ3pGLEVBQUUsS0FBSyxTQUFTLE9BQU8sU0FBUyxPQUFPLFdBQVcsS0FBSyxVQUFVLFVBQVUsWUFBWTtBQUFBLEVBQ3pGO0FBRU8sTUFBTSxTQUFzQjtBQUFBLElBQ2pDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxPQUFPO0FBQUEsTUFDUCxLQUFLO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLE9BQU87QUFBQSxNQUNQLEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFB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QixRQUFRLEVBQUUsR0FBRyxLQUFLLE9BQU87QUFBQSxRQUN6QixRQUFRLENBQUMsR0FBRyxLQUFLLE1BQU07QUFBQSxRQUN2QixjQUFjLFdBQVc7QUFBQSxRQUN6QixlQUFlLEtBQUssS0FBSztBQUFBLFFBQ3pCLGNBQWMsQ0FBQyxHQUFHLEtBQUssS0FBSyxZQUFZO0FBQUEsUUFDeEMsUUFBUSxFQUFFLEdBQUcsS0FBSyxNQUFNLE9BQU8sQ0FBQyxHQUFHLEdBQUcsS0FBSyxNQUFNLE9BQU8sQ0FBQyxFQUFFO0FBQUEsTUFDN0Q7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxPQUFPO0FBQ2IsWUFBTSxTQUFxQjtBQUFBLFFBQ3pCLElBQUksUUFBMkI7QUFDN0IsaUJBQU8sS0FBSyxZQUFZO0FBQUEsUUFDMUI7QUFBQSxRQUNBLElBQUksU0FBdUI7QUFDekIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxFQUFFLENBQUM7QUFDakQsZ0JBQU0sS0FBSyxVQUFVO0FBQ3JCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBSSxLQUFLLFdBQVksTUFBSyxTQUFTLGVBQWUsRUFBRTtBQUFBLFVBQ3REO0FBQUEsUUFDRjtBQUFBLFFBQ0EsUUFBYztBQUNaLGVBQUssV0FBVyxNQUFNLE1BQU0sVUFBVTtBQUFBLFFBQ3hDO0FBQUEsUUFDQSxTQUFlO0FBQ2IsZUFBSyxXQUFXLE1BQU0sT0FBTyxVQUFVO0FBQUEsUUFDekM7QUFBQSxRQUNBLFdBQVcsTUFBTSxLQUFLLFVBQVU7QUFBQSxRQUNoQyxVQUFVLENBQUMsR0FBRyxNQUFNLEtBQUssU0FBUyxHQUFHLENBQUM7QUFBQSxRQUN0QyxhQUFhLENBQUMsT0FBTyxLQUFLLFlBQVksRUFBRTtBQUFBLFFBQ3hDLGVBQWUsQ0FBQyxNQUFNLEtBQUssY0FBYyxDQUFDO0FBQUEsUUFDMUMsWUFBWSxNQUFNLEtBQUssV0FBVztBQUFBLFFBQ2xDLFdBQVcsTUFBTSxLQUFLLFVBQVU7QUFBQSxRQUNoQyxpQkFBaUIsQ0FBQyxPQUFPLEtBQUssZ0JBQWdCLEVBQUU7QUFBQSxRQUNoRCxnQkFBZ0IsQ0FBQyxPQUFPLEtBQUssZUFBZSxFQUFFO0FBQUEsTUFDaEQ7QUFDQSxhQUFPLE9BQU87QUFBQSxJQUNoQjtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxPQUFzQjtBQUNuQyxRQUFJO0FBQ0YsWUFBTSxTQUFTLE1BQU07QUFBQSxJQUN2QixRQUFRO0FBQUEsSUFFUjtBQUNBLFVBQU0sTUFBTSxJQUFJLHVCQUF1QjtBQUN2QyxVQUFNLElBQUksS0FBSztBQUFBLEVBQ2pCO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
