(function () {
  var E = window.Auto3D.Engine;
  var Scenes = window.Auto3D.Scenes;

  // 0. Home Hub: Full 5-System Cutaway Car
  Scenes.hubCutaway = function (mgr) {
    mgr.setCamera([4.8, 2.7, 5.1], [0, 0.7, 0]);
    mgr.setHudInfo('Full 5-System 3D Car Cutaway', 'Click any glowing subsystem or use Explode View to inspect Power, Drivetrain, Chassis, Body, and Electronics.');

    var root = new THREE.Group();
    mgr.scene.add(root);

    var bodyShell = E.makeCarBody({ style: 'sedan', xray: true, spoiler: true, withWheels: false, color: 0x38bdf8 });
    root.add(E.tagPart(bodyShell, 'System 4: Body Shell', 'Houses passengers, provides crumple zones, and shapes aerodynamic airflow.'));

    var chassisGroup = new THREE.Group();
    var frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 3.4), E.mat(0x475569, { metalness: 0.7 }));
    frame.position.y = 0.28;
    chassisGroup.add(frame);
    var wheelPositions = [[-0.86, 0.34, 1.34], [0.86, 0.34, 1.34], [-0.86, 0.34, -1.34], [0.86, 0.34, -1.34]];
    wheelPositions.forEach(function (p, idx) {
      var w = E.makeWheel({ radius: 0.34, width: 0.22, withBrake: true, side: idx % 2 === 0 ? 'left' : 'right', label: 'System 3: Chassis (Wheel/Brake/Suspension)' });
      w.position.set(p[0], p[1], p[2]);
      chassisGroup.add(w);
    });
    root.add(E.tagPart(chassisGroup, 'System 3: Chassis', 'Suspension, steering, brakes, wheels & tyres support, steer, cushion and stop the car.'));

    var powerGroup = new THREE.Group();
    var engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.65), E.mat(0xf97316, { metalness: 0.6, roughness: 0.35 }));
    engBlock.position.set(0, 0.56, 1.32);
    powerGroup.add(engBlock);
    root.add(E.tagPart(powerGroup, 'System 1: Power Source', 'Engine or electric motor converts stored fuel/battery energy into mechanical force.'));

    var driveGroup = new THREE.Group();
    var gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.55), E.mat(0xf59e0b, { metalness: 0.7 }));
    gearbox.position.set(0, 0.42, 0.72);
    var prop = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 12).rotateX(Math.PI / 2), E.mat(0xfbbf24, { metalness: 0.8 }));
    prop.position.set(0, 0.35, -0.35);
    var rearDiff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), E.mat(0xf59e0b, { metalness: 0.8 }));
    rearDiff.position.set(0, 0.34, -1.34);
    var rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.68, 12).rotateZ(Math.PI / 2), E.mat(0xfbbf24, { metalness: 0.8 }));
    rearAxle.position.set(0, 0.34, -1.34);
    driveGroup.add(gearbox, prop, rearDiff, rearAxle);
    root.add(E.tagPart(driveGroup, 'System 2: Transmission & Drivetrain', 'Multiplies torque and delivers power through gearbox, driveshafts & differential.'));

    var elecGroup = new THREE.Group();
    var battery = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.2), E.mat(0x10b981));
    battery.position.set(-0.48, 0.54, 1.48);
    var ecu = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), E.mat(0x22d3ee));
    ecu.position.set(0.36, 0.72, 0.9);
    var canLine = E.makePipe([[0.36, 0.72, 0.9], [0.36, 0.36, 0.4], [0, 0.36, -1.2]], 0.018, 0x10b981).mesh;
    elecGroup.add(battery, ecu, canLine);
    root.add(E.tagPart(elecGroup, 'System 5: Electrical & Electronics', 'Battery, alternator, ECU, sensors, wiring & CAN bus monitor and control everything.'));

    var explodeAmt = 0;
    var activeFilter = 'all';
    var tele = mgr.addTelemetryGrid([
      { key: 'sys', label: 'Active Focus', value: 'All 5 Systems' },
      { key: 'eff', label: 'Fuel → Motion', value: '~25–30%' }
    ]);

    mgr.addSlider('Explode Subsystems', 0, 1, 0.02, 0, '', function (v) { explodeAmt = v; });
    mgr.addButtonGroup('Highlight System', [
      { label: 'All', value: 'all' },
      { label: 'Power', value: 'power' },
      { label: 'Drivetrain', value: 'drive' },
      { label: 'Chassis', value: 'chassis' },
      { label: 'Body', value: 'body' },
      { label: 'Electrics', value: 'elec' }
    ], 'all', function (v) {
      activeFilter = v;
      tele.sys.textContent = v.toUpperCase();
    });

    mgr.onUpdate(function (dt, t) {
      bodyShell.position.y = explodeAmt * 1.15;
      powerGroup.position.set(0, explodeAmt * 0.65, explodeAmt * 0.5);
      driveGroup.position.set(0, explodeAmt * 0.2, -explodeAmt * 0.25);
      elecGroup.position.set(explodeAmt * 0.45, explodeAmt * 0.55, 0);
      chassisGroup.position.y = -explodeAmt * 0.15;

      bodyShell.visible = activeFilter === 'all' || activeFilter === 'body';
      powerGroup.visible = activeFilter === 'all' || activeFilter === 'power';
      driveGroup.visible = activeFilter === 'all' || activeFilter === 'drive';
      chassisGroup.visible = activeFilter === 'all' || activeFilter === 'chassis';
      elecGroup.visible = activeFilter === 'all' || activeFilter === 'elec';
      engBlock.scale.y = 1 + Math.sin(t * 14) * 0.02;
    });
  };

  // 1. Page 1: Car Fundamentals & Energy Path
  Scenes.fundamentals = function (mgr) {
    mgr.setCamera([0, 2.5, 6.2], [0, 0.7, 0]);
    mgr.setHudInfo('Topic 1: Energy Path (Fuel → Heat → Motion)', 'Watch stored energy flow from tank/battery to wheels—and notice 70–75% is lost as heat in a petrol engine.');

    var stages = [
      { name: '1. Fuel / Energy Tank', x: -2.4, color: 0x10b981, desc: '100% chemical energy stored in petrol/diesel or battery.' },
      { name: '2. Engine (Combustion)', x: -1.2, color: 0xf97316, desc: 'Fuel burns → heat & pressure; ~70–75% lost as exhaust & cooling heat.' },
      { name: '3. Gearbox', x: 0.0, color: 0xf59e0b, desc: 'Multiplies torque and selects gear ratio for road speed.' },
      { name: '4. Differential & Shafts', x: 1.2, color: 0x38bdf8, desc: 'Splits torque left/right and drives the road wheels.' },
      { name: '5. Wheels → Motion', x: 2.4, color: 0xa855f7, desc: 'Only ~25–30% reaches the road as forward kinetic motion!' }
    ];

    stages.forEach(function (st) {
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), E.mat(st.color, { metalness: 0.4, roughness: 0.3 }));
      mesh.position.set(st.x, 0.65, 0);
      mgr.scene.add(E.tagPart(mesh, st.name, st.desc));
    });

    var pipe = E.makePipe([[-2.4, 0.65, 0], [2.4, 0.65, 0]], 0.07, 0x38bdf8, 0.35);
    mgr.scene.add(pipe.mesh);
    var flowDots = E.makeFlowDots(pipe.curve, 14, 0x38bdf8, 0.075);
    flowDots.forEach(function (d) { mgr.scene.add(d.mesh); });

    // Heat waste chimney upward from Engine
    var heatPipe = E.makePipe([[-1.2, 1.0, 0], [-1.2, 2.4, 0]], 0.06, 0xef4444, 0.3);
    mgr.scene.add(heatPipe.mesh);
    var heatDots = E.makeFlowDots(heatPipe.curve, 10, 0xef4444, 0.07);
    heatDots.forEach(function (d) { mgr.scene.add(d.mesh); });

    var speedMul = 1.0;
    var mode = 'petrol';
    var tele = mgr.addTelemetryGrid([
      { key: 'useful', label: 'Motion Output', value: '27%' },
      { key: 'waste', label: 'Heat / Losses', value: '73%' }
    ]);

    mgr.addButtonGroup('Power Source Type', [
      { label: 'Petrol ICE (~27%)', value: 'petrol' },
      { label: 'Diesel ICE (~35%)', value: 'diesel' },
      { label: 'Electric EV (~85%)', value: 'ev' }
    ], 'petrol', function (v) {
      mode = v;
      if (v === 'petrol') { tele.useful.textContent = '27%'; tele.waste.textContent = '73% Heat'; }
      if (v === 'diesel') { tele.useful.textContent = '35%'; tele.waste.textContent = '65% Heat'; }
      if (v === 'ev') { tele.useful.textContent = '85%'; tele.waste.textContent = '15% Heat'; }
    });
    mgr.addSlider('Throttle / Load', 0.3, 2.5, 0.1, 1.0, 'x', function (v) { speedMul = v; });

    mgr.onUpdate(function (dt, t) {
      flowDots.forEach(function (d) {
        var u = (d.offset + t * 0.28 * speedMul) % 1;
        d.mesh.position.copy(d.curve.getPointAt(u));
      });
      var heatRate = mode === 'ev' ? 0.12 : mode === 'diesel' ? 0.32 : 0.45;
      heatDots.forEach(function (d) {
        d.mesh.visible = mode !== 'ev' || d.offset < 0.3;
        var u = (d.offset + t * heatRate * speedMul) % 1;
        d.mesh.position.copy(d.curve.getPointAt(u));
      });
    });
  };

  // 2. Page 2: Car Design & Body Styles
  Scenes.bodyStyles = function (mgr) {
    mgr.setCamera([4.6, 2.4, 4.8], [0, 0.65, 0]);
    var currentStyle = 'sedan';
    var carGroup = new THREE.Group();
    mgr.scene.add(carGroup);

    var specs = {
      sedan: { title: 'Sedan (3-Box)', desc: 'Separate boot, balanced proportions, low CG, sleek highway aero.', cd: '0.28', cg: 'Low (510 mm)', space: '450 L Boot' },
      hatchback: { title: 'Hatchback (2-Box)', desc: 'Boot merged with cabin, compact footprint, easy urban parking.', cd: '0.31', cg: 'Low-Med', space: '320 L Flex' },
      suv: { title: 'SUV (High Stance)', desc: 'High seating, high ground clearance, roomy cabin, higher CG & drag.', cd: '0.37', cg: 'High (660 mm)', space: '550 L Cargo' },
      mpv: { title: 'MPV (People Mover)', desc: 'Maximised cabin volume, tall roof, sliding/3-row seating.', cd: '0.35', cg: 'Med-High', space: '7 Seats' },
      coupe: { title: 'Coupe (Sporty 2-Door)', desc: 'Sloping roofline, low height, low CG and minimal frontal drag.', cd: '0.26', cg: 'Very Low', space: '2+2 Seats' },
      convertible: { title: 'Convertible (Open Top)', desc: 'Folding or removable roof; needs reinforced sills to keep stiffness.', cd: '0.33', cg: 'Low', space: 'Open Cabin' }
    };

    var tele = mgr.addTelemetryGrid([
      { key: 'cd', label: 'Typical Cd', value: '0.28' },
      { key: 'cg', label: 'Centre of Gravity', value: 'Low (510 mm)' },
      { key: 'space', label: 'Packaging', value: '450 L Boot' },
      { key: 'style', label: 'Body Type', value: 'Sedan' }
    ]);

    function rebuild(style) {
      currentStyle = style;
      while (carGroup.children.length) carGroup.remove(carGroup.children[0]);
      var colorMap = { sedan: 0x2563eb, hatchback: 0x0d9488, suv: 0x16a34a, mpv: 0xea580c, coupe: 0xe11d48, convertible: 0xeab308 };
      var clr = style === 'suv' ? 0.24 : style === 'coupe' ? 0.12 : 0.16;
      var len = style === 'hatchback' ? 4.0 : style === 'mpv' ? 4.65 : 4.45;
      var car = E.makeCarBody({ style: style, clearance: clr, length: len, color: colorMap[style], spoiler: style === 'coupe' });
      carGroup.add(car);
      var s = specs[style];
      mgr.setHudInfo(s.title, s.desc);
      tele.cd.textContent = s.cd;
      tele.cg.textContent = s.cg;
      tele.space.textContent = s.space;
      tele.style.textContent = style.toUpperCase();
    }

    mgr.addButtonGroup('Select Body Style', [
      { label: 'Sedan', value: 'sedan' },
      { label: 'Hatchback', value: 'hatchback' },
      { label: 'SUV', value: 'suv' },
      { label: 'MPV', value: 'mpv' },
      { label: 'Coupe', value: 'coupe' },
      { label: 'Convertible', value: 'convertible' }
    ], 'sedan', rebuild);

    rebuild('sedan');
  };

  // 3. Page 3: Body Structure & Materials
  Scenes.structureMaterials = function (mgr) {
    mgr.setCamera([4.5, 2.7, 4.6], [0, 0.7, 0]);
    var root = new THREE.Group();
    mgr.scene.add(root);

    var tele = mgr.addTelemetryGrid([
      { key: 'type', label: 'Structure', value: 'Monocoque' },
      { key: 'stiff', label: 'Weight / Stiffness', value: 'Light & Stiff' }
    ]);

    function showMode(mode) {
      while (root.children.length) root.remove(root.children[0]);
      if (mode === 'ladder') {
        mgr.setHudInfo('Ladder Frame (Body-on-Frame)', 'Two long steel rails + cross-members carry a separate bolted body. Tough for towing & off-road, but heavier.');
        tele.type.textContent = 'Ladder Frame';
        tele.stiff.textContent = 'Heavy / Rugged';
        // Two longitudinal rails
        [-0.55, 0.55].forEach(function (x) {
          var rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 4.0), E.mat(0x64748b, { metalness: 0.8 }));
          rail.position.set(x, 0.34, 0);
          root.add(E.tagPart(rail, 'Ladder Frame Rail', 'Heavy-gauge steel C-channel rail carrying suspension & towing loads.'));
        });
        [-1.6, -0.7, 0.2, 1.1, 1.7].forEach(function (z) {
          var cross = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), E.mat(0x94a3b8, { metalness: 0.8 }));
          cross.position.set(0, 0.34, z);
          root.add(cross);
        });
        var body = E.makeCarBody({ style: 'suv', xray: true, clearance: 0.42, color: 0xf97316 });
        root.add(body);
      } else {
        mgr.setHudInfo('Monocoque (Unibody) + Materials', 'Floor, A/B/C pillars, roof and side rails form one welded shell. Color-coded by material: Steel, Aluminium, CFRP, Plastics.');
        tele.type.textContent = 'Monocoque';
        tele.stiff.textContent = 'Light & Stiff';
        // Floorpan + High-strength steel safety cell (blue/silver)
        var floor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 3.6), E.mat(0x64748b, { metalness: 0.7 }));
        floor.position.y = 0.34;
        root.add(E.tagPart(floor, 'Steel Floorpan & Safety Cell', 'High-strength & press-hardened steel forms the rigid passenger cage.'));

        // A, B, C pillars (press-hardened steel)
        [0.85, 0.0, -0.95].forEach(function (z, idx) {
          var pName = ['A-Pillar', 'B-Pillar (Press-Hardened Steel)', 'C-Pillar'][idx];
          [-0.74, 0.74].forEach(function (x) {
            var pil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.09), E.mat(0x38bdf8, { metalness: 0.7 }));
            pil.position.set(x, 0.72, z);
            root.add(E.tagPart(pil, pName, 'Roof support pillar welded into the monocoque safety cell.'));
          });
        });

        // Aluminium bonnet & doors (silver)
        var bonnet = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.05), E.mat(0xe2e8f0, { metalness: 0.85, roughness: 0.25 }));
        bonnet.position.set(0, 0.78, 1.38);
        root.add(E.tagPart(bonnet, 'Aluminium Bonnet (Hood)', 'About 1/3 the density of steel; saves nose weight and resists corrosion.'));

        // Carbon fibre roof/spoiler (dark weave)
        var roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.05, 1.85), E.mat(0x1e293b, { metalness: 0.3, roughness: 0.4 }));
        roof.position.set(0, 1.06, -0.05);
        root.add(E.tagPart(roof, 'Carbon Fibre (CFRP) Roof / Tub', 'Very light and extremely stiff, used in supercars and performance roofs.'));

        // Plastic bumpers (orange)
        [2.05, -2.05].forEach(function (z) {
          var bmp = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.28, 0.18), E.mat(0xf97316, { roughness: 0.5 }));
          bmp.position.set(0, 0.46, z);
          root.add(E.tagPart(bmp, 'Plastics & Composites Bumper', 'Light, mouldable, rust-free; absorbs minor parking impacts.'));
        });

        // Wheels
        [[-0.84, 0.33, 1.32], [0.84, 0.33, 1.32], [-0.84, 0.33, -1.32], [0.84, 0.33, -1.32]].forEach(function (p) {
          var w = E.makeWheel({ radius: 0.33, width: 0.21 });
          w.position.set(p[0], p[1], p[2]);
          root.add(w);
        });
      }
    }

    mgr.addButtonGroup('Chassis Architecture', [
      { label: 'Monocoque + Materials', value: 'monocoque' },
      { label: 'Ladder Frame', value: 'ladder' }
    ], 'monocoque', showMode);

    showMode('monocoque');
  };

  // 4. Page 4: Dimensions & Vehicle Weight
  Scenes.dimensionsWeight = function (mgr) {
    mgr.setCamera([4.9, 2.8, 5.2], [0, 0.65, 0]);
    mgr.setHudInfo('Dimensions & Weight Simulator', 'Adjust Wheelbase, Ground Clearance & Payload to see how dimensions and kerb/GVW weight affect stability & turning.');

    var state = { wheelbase: 2.7, clearance: 0.17, track: 1.65, payload: 200 };
    var carWrap = new THREE.Group();
    mgr.scene.add(carWrap);

    var tele = mgr.addTelemetryGrid([
      { key: 'gvw', label: 'Total Weight', value: '1450 kg' },
      { key: 'turn', label: 'Turning Circle', value: '10.6 m' },
      { key: 'cg', label: 'CG Height', value: '520 mm' },
      { key: 'status', label: 'Load Status', value: 'Within GVW' }
    ]);

    function rebuild() {
      while (carWrap.children.length) carWrap.remove(carWrap.children[0]);
      var totalLen = state.wheelbase + 1.55;
      var car = E.makeCarBody({
        style: state.clearance > 0.22 ? 'suv' : 'sedan',
        wheelbase: state.wheelbase,
        length: totalLen,
        width: state.track + 0.16,
        track: state.track,
        clearance: state.clearance,
        color: 0x0ea5e9,
        xray: true
      });
      carWrap.add(car);

      // Wheelbase dimension bar
      var wbLine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, state.wheelbase), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      wbLine.position.set(state.track * 0.5 + 0.35, 0.03, 0);
      carWrap.add(wbLine);

      // Ground clearance pillar
      var gcBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, state.clearance, 0.06), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
      gcBar.position.set(0, state.clearance * 0.5, 0);
      carWrap.add(gcBar);

      // Payload cargo blocks inside cabin
      var boxes = Math.round(state.payload / 100);
      for (var i = 0; i < boxes; i++) {
        var b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.32), E.mat(state.payload > 470 ? 0xef4444 : 0xf59e0b));
        b.position.set((i % 2 === 0 ? -0.25 : 0.25), state.clearance + 0.45, -0.35 - Math.floor(i / 2) * 0.38);
        carWrap.add(b);
      }

      var total = 1250 + state.payload;
      tele.gvw.textContent = total + ' kg';
      tele.turn.textContent = (state.wheelbase * 3.92).toFixed(1) + ' m';
      tele.cg.textContent = Math.round(350 + state.clearance * 1000) + ' mm';
      tele.status.textContent = state.payload > 470 ? 'OVERLOADED!' : 'OK (Max 1720)';
      tele.status.style.color = state.payload > 470 ? '#f43f5e' : '#10b981';
    }

    mgr.addSlider('Wheelbase', 2.2, 3.2, 0.05, 2.7, ' m', function (v) { state.wheelbase = v; rebuild(); });
    mgr.addSlider('Ground Clearance', 0.10, 0.30, 0.01, 0.17, ' m', function (v) { state.clearance = v; rebuild(); });
    mgr.addSlider('Track Width', 1.45, 1.95, 0.05, 1.65, ' m', function (v) { state.track = v; rebuild(); });
    mgr.addSlider('Payload (Max 470 kg)', 0, 650, 50, 200, ' kg', function (v) { state.payload = v; rebuild(); });

    rebuild();
  };

  // 5. Page 5: Exterior Design & Aerodynamics (Wind Tunnel)
  Scenes.aerodynamics = function (mgr) {
    mgr.setCamera([4.6, 2.2, 4.6], [0, 0.7, 0]);
    mgr.setHudInfo('3D Wind Tunnel & Cube Law', 'Drag rises with Speed², while Power needed rises with Speed³. Toggle the Rear Spoiler to reduce rear axle lift!');

    var speedKmh = 120;
    var hasSpoiler = true;
    var cd = 0.30;
    var carWrap = new THREE.Group();
    mgr.scene.add(carWrap);

    var tele = mgr.addTelemetryGrid([
      { key: 'drag', label: 'Drag Force', value: '440 N' },
      { key: 'pwr', label: 'Aero Power', value: '14.7 kW' },
      { key: 'lift', label: 'Rear Axle', value: 'Downforce' }
    ]);

    // Airflow curves over the car
    var streamCurves = [
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.5, 3.2), new THREE.Vector3(0, 0.9, 1.7), new THREE.Vector3(0, 1.55, 0), new THREE.Vector3(0, 1.25, -1.9), new THREE.Vector3(0, 1.0, -3.2)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(-0.6, 0.4, 3.2), new THREE.Vector3(-0.6, 0.85, 1.6), new THREE.Vector3(-0.6, 1.48, 0), new THREE.Vector3(-0.6, 1.18, -2.0), new THREE.Vector3(-0.6, 0.95, -3.2)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, 0.4, 3.2), new THREE.Vector3(0.6, 0.85, 1.6), new THREE.Vector3(0.6, 1.48, 0), new THREE.Vector3(0.6, 1.18, -2.0), new THREE.Vector3(0.6, 0.95, -3.2)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.1, 3.2), new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0, 0.25, -2.3), new THREE.Vector3(0, 0.45, -3.2)])
    ];
    var dots = [];
    streamCurves.forEach(function (c, idx) {
      var tube = new THREE.Mesh(new THREE.TubeGeometry(c, 32, 0.012, 6, false), new THREE.MeshBasicMaterial({ color: idx === 3 ? 0x10b981 : 0x38bdf8, transparent: true, opacity: 0.25 }));
      mgr.scene.add(tube);
      E.makeFlowDots(c, 8, idx === 3 ? 0x10b981 : 0x38bdf8, 0.045).forEach(function (d) {
        dots.push(d);
        mgr.scene.add(d.mesh);
      });
    });

    var dragArrow = E.makeArrow(0xef4444, 0.8);
    dragArrow.rotation.x = -Math.PI / 2;
    dragArrow.position.set(0, 1.75, 0.3);
    var rearArrow = E.makeArrow(0xf97316, 0.6);
    rearArrow.position.set(0, 1.6, -1.9);
    mgr.scene.add(dragArrow, rearArrow);

    function rebuildCar() {
      while (carWrap.children.length) carWrap.remove(carWrap.children[0]);
      carWrap.add(E.makeCarBody({ style: cd > 0.33 ? 'suv' : 'sedan', spoiler: hasSpoiler, color: 0x1d4ed8 }));
      // Underbody diffuser fins
      var diff = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.32), E.mat(0xf97316));
      diff.position.set(0, 0.18, -2.1);
      diff.rotation.x = -0.22;
      carWrap.add(E.tagPart(diff, 'Rear Diffuser', 'Speeds up underbody air to create low pressure and reduce lift.'));
      updateStats();
    }

    function updateStats() {
      var v = speedKmh / 3.6;
      var drag = 0.5 * 1.2 * cd * 2.2 * v * v;
      var pwr = (drag * v) / 1000;
      tele.drag.textContent = Math.round(drag) + ' N';
      tele.pwr.textContent = pwr.toFixed(1) + ' kW';
      tele.lift.textContent = hasSpoiler ? 'Downforce +' : 'Roof Lift ↑';
      dragArrow.setLength(Math.max(0.3, Math.min(2.2, drag / 550)), 0.22, 0.12);
      if (hasSpoiler) {
        rearArrow.rotation.x = Math.PI; // points down
        rearArrow.position.y = 1.65;
        rearArrow.setColor(0x10b981);
      } else {
        rearArrow.rotation.x = 0; // points up (lift)
        rearArrow.position.y = 1.1;
        rearArrow.setColor(0xef4444);
      }
    }

    mgr.addSlider('Air Speed', 40, 240, 10, 120, ' km/h', function (v) { speedKmh = v; updateStats(); });
    mgr.addButtonGroup('Rear Spoiler', [
      { label: 'Spoiler ON', value: 'on' },
      { label: 'Spoiler OFF', value: 'off' }
    ], 'on', function (v) { hasSpoiler = v === 'on'; rebuildCar(); });
    mgr.addButtonGroup('Body Drag (Cd)', [
      { label: 'Coupe (0.26)', value: '0.26' },
      { label: 'Sedan (0.30)', value: '0.30' },
      { label: 'Tall SUV (0.38)', value: '0.38' }
    ], '0.30', function (v) { cd = parseFloat(v); rebuildCar(); });

    rebuildCar();
    mgr.onUpdate(function (dt, t) {
      var rate = 0.15 + (speedKmh / 240) * 0.85;
      dots.forEach(function (d) {
        var u = (d.offset + t * rate) % 1;
        d.mesh.position.copy(d.curve.getPointAt(u));
      });
    });
  };

  // 6. Page 6: Tyre Construction, Sidewall Specs & Wheels
  Scenes.tyreConstruction = function (mgr) {
    mgr.setCamera([2.1, 1.3, 2.3], [0, 0.65, 0]);
    mgr.setHudInfo('Exploded Tyre & Wheel Spec Builder', 'Click Tread, Steel Belts, Sidewall, Inner Liner, Bead, or Alloy Rim. Customize 205/55 R16 and Offset (ET) live!');

    var state = { width: 205, aspect: 55, rimInch: 16, offset: 40, explode: 0.35 };
    var root = new THREE.Group();
    root.position.y = 0.72;
    mgr.scene.add(root);

    var tele = mgr.addTelemetryGrid([
      { key: 'code', label: 'Tyre Spec', value: '205/55 R16' },
      { key: 'sidewall', label: 'Sidewall Ht', value: '112.8 mm' },
      { key: 'diam', label: 'Total Dia', value: '632 mm' },
      { key: 'et', label: 'Offset (ET)', value: '+40 mm' }
    ]);

    var layers = {};
    function build() {
      while (root.children.length) root.remove(root.children[0]);
      var rimR = (state.rimInch * 0.0254) * 0.5 * 1.45;
      var swH = (state.width * (state.aspect / 100) / 1000) * 1.45;
      var outerR = rimR + swH;
      var w = (state.width / 1000) * 1.45;
      var exp = state.explode;

      // 1. Tread (outer ring)
      var tread = new THREE.Mesh(
        new THREE.CylinderGeometry(outerR, outerR, w, 36, 1, true).rotateZ(Math.PI / 2),
        E.mat(0x1e293b, { roughness: 0.9, side: THREE.DoubleSide })
      );
      tread.position.x = exp * 0.0;
      root.add(E.tagPart(tread, 'Tread (Rubber + Grooves)', 'Touches the road; grooves channel water away to prevent hydroplaning.'));
      layers.tread = tread;

      // 2. Steel/Nylon Belts
      var belts = new THREE.Mesh(
        new THREE.CylinderGeometry(outerR * 0.96, outerR * 0.96, w * 0.88, 32, 1, true).rotateZ(Math.PI / 2),
        E.mat(0xf59e0b, { metalness: 0.8, roughness: 0.35, wireframe: true })
      );
      belts.position.x = exp * 0.35;
      root.add(E.tagPart(belts, 'Steel / Nylon Belts', 'Under-tread layers keep the tread flat and resist punctures.'));

      // 3. Inner Liner
      var liner = new THREE.Mesh(
        new THREE.CylinderGeometry(outerR * 0.89, outerR * 0.89, w * 0.84, 32, 1, true).rotateZ(Math.PI / 2),
        E.mat(0x38bdf8, { transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      liner.position.x = -exp * 0.35;
      root.add(E.tagPart(liner, 'Airtight Inner Liner', 'Replaces the inner tube in a modern tubeless radial tyre.'));

      // 4. Sidewalls + Steel Beads
      [-1, 1].forEach(function (s) {
        var sw = new THREE.Mesh(
          new THREE.RingGeometry(rimR, outerR * 0.95, 32),
          E.mat(0x334155, { side: THREE.DoubleSide, roughness: 0.75 })
        );
        sw.rotation.y = Math.PI / 2;
        sw.position.x = s * (w * 0.48 + exp * 0.45);
        root.add(E.tagPart(sw, 'Sidewall', 'Flexes to absorb bumps; carries size, DOT date, load and speed markings.'));

        var bead = new THREE.Mesh(
          new THREE.TorusGeometry(rimR * 1.01, 0.022, 10, 32).rotateY(Math.PI / 2),
          E.mat(0x10b981, { metalness: 0.7 })
        );
        bead.position.x = s * (w * 0.44 + exp * 0.25);
        root.add(E.tagPart(bead, 'Steel Wire Bead', 'Locks the tyre tightly onto the rim flange and seals air.'));
      });

      // 5. Alloy Rim + Hub Face (Offset ET)
      var rim = new THREE.Mesh(
        new THREE.CylinderGeometry(rimR * 0.98, rimR * 0.98, w * 0.9, 28, 1, true).rotateZ(Math.PI / 2),
        E.mat(0xcbd5e1, { metalness: 0.85, roughness: 0.2, side: THREE.DoubleSide })
      );
      rim.position.x = -exp * 0.65;
      var hubDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(rimR * 0.55, rimR * 0.55, 0.04, 24).rotateZ(Math.PI / 2),
        E.mat(0xf97316, { metalness: 0.7 })
      );
      hubDisc.position.x = rim.position.x + (state.offset / 1000) * 1.8;
      root.add(E.tagPart(rim, 'Alloy Rim (PCD 5x100)', 'Offset (ET) shifts the hub mounting face relative to the wheel centreline.'));
      root.add(E.tagPart(hubDisc, 'Hub Mounting Face (Offset ET)', 'Higher positive ET sits the wheel further inside the wheel arch.'));

      var swMm = state.width * (state.aspect / 100);
      var totalDiaMm = state.rimInch * 25.4 + 2 * swMm;
      tele.code.textContent = state.width + '/' + state.aspect + ' R' + state.rimInch;
      tele.sidewall.textContent = swMm.toFixed(1) + ' mm';
      tele.diam.textContent = Math.round(totalDiaMm) + ' mm';
      tele.et.textContent = (state.offset >= 0 ? '+' : '') + state.offset + ' mm';
    }

    mgr.addSlider('Explode Layers', 0, 1, 0.05, 0.35, '', function (v) { state.explode = v; build(); });
    mgr.addSlider('Section Width', 175, 275, 10, 205, ' mm', function (v) { state.width = v; build(); });
    mgr.addSlider('Aspect Ratio', 35, 70, 5, 55, '%', function (v) { state.aspect = v; build(); });
    mgr.addSlider('Rim Diameter', 14, 20, 1, 16, '"', function (v) { state.rimInch = v; build(); });
    mgr.addSlider('Wheel Offset (ET)', -10, 55, 5, 40, ' mm', function (v) { state.offset = v; build(); });

    build();
  };

  // 7. Page 7: Special Lesson — Tyre Pressure & Temperature
  Scenes.tyrePressure = function (mgr) {
    mgr.setCamera([1.8, 0.9, 1.9], [0, 0.45, 0]);
    mgr.setHudInfo('Contact Patch & Pressure/Temp Lesson', 'Lower cold pressure causes sidewall flex & heat buildup; overinflation bulges the centre and shrinks the contact patch.');

    var coldPsi = 32;
    var tempC = 20;
    var tyreGroup = new THREE.Group();
    mgr.scene.add(tyreGroup);

    var tele = mgr.addTelemetryGrid([
      { key: 'hot', label: 'Hot Pressure', value: '32.0 psi' },
      { key: 'bar', label: 'BAR / kPa', value: '2.21 / 221' },
      { key: 'patch', label: 'Contact Patch', value: 'Optimal (100%)' },
      { key: 'heat', label: 'Flex Heat', value: 'Normal' }
    ]);

    // Road pad
    var road = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 2.2), E.mat(0x1e293b, { roughness: 0.9 }));
    road.position.y = -0.02;
    mgr.scene.add(road);

    // Contact patch glowing footprint on road
    var patchMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.45), new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.75 }));
    patchMesh.rotation.x = -Math.PI / 2;
    patchMesh.position.y = 0.005;
    mgr.scene.add(patchMesh);

    var tyreShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.42, 32).rotateZ(Math.PI / 2),
      E.mat(0x1f2937, { roughness: 0.85 })
    );
    tyreShell.position.y = 0.45;
    tyreGroup.add(tyreShell);

    var rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.43, 24).rotateZ(Math.PI / 2),
      E.mat(0xcbd5e1, { metalness: 0.8 })
    );
    rim.position.y = 0.45;
    tyreGroup.add(rim);

    // Heat glow ring on sidewall
    var flexRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.045, 12, 32).rotateY(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.45 })
    );
    flexRing.position.set(0.21, 0.45, 0);
    tyreGroup.add(flexRing);

    function update() {
      // +1 psi per 6 deg C above 20 C
      var effectivePsi = coldPsi + (tempC - 20) / 6;
      var bar = effectivePsi / 14.5038;
      var kpa = bar * 100;
      tele.hot.textContent = effectivePsi.toFixed(1) + ' psi';
      tele.bar.textContent = bar.toFixed(2) + ' / ' + Math.round(kpa);

      if (coldPsi < 26) {
        tele.patch.textContent = 'Edges Only (Centre Lift)';
        tele.heat.textContent = 'HIGH FLEX HEAT!';
        tele.heat.style.color = '#f43f5e';
        tyreShell.scale.set(1.16, 0.88, 1.04);
        patchMesh.scale.set(1.25, 0.65, 1);
        patchMesh.material.color.setHex(0xef4444);
        flexRing.material.color.setHex(0xef4444);
      } else if (coldPsi > 38) {
        tele.patch.textContent = 'Small (Centre Bulge)';
        tele.heat.textContent = 'Harsh Ride / Low Grip';
        tele.heat.style.color = '#f59e0b';
        tyreShell.scale.set(0.92, 1.07, 1.0);
        patchMesh.scale.set(0.55, 0.8, 1);
        patchMesh.material.color.setHex(0xf97316);
        flexRing.material.color.setHex(0xf97316);
      } else {
        tele.patch.textContent = 'Full Tread (Optimal)';
        tele.heat.textContent = tempC > 45 ? 'Warm Grip Window' : 'Lowest Heat';
        tele.heat.style.color = '#10b981';
        tyreShell.scale.set(1.0, 1.0, 1.0);
        patchMesh.scale.set(1.0, 1.0, 1);
        patchMesh.material.color.setHex(0x10b981);
        flexRing.material.color.setHex(tempC > 45 ? 0xf59e0b : 0x10b981);
      }
    }

    mgr.addSlider('Cold Set Pressure', 18, 46, 1, 32, ' psi', function (v) { coldPsi = v; update(); });
    mgr.addSlider('Internal Tyre Temp', 20, 68, 2, 20, ' °C', function (v) { tempC = v; update(); });

    update();
  };
})();
