(function () {
  var E = window.Auto3D.Engine;
  var Scenes = window.Auto3D.Scenes;

  // 8. Page 8: Tyre Friction, Types, Wear & Maintenance
  Scenes.tyreWear = function (mgr) {
    mgr.setCamera([2.2, 1.5, 2.3], [0, 0.55, 0]);
    mgr.setHudInfo('Tyre Wear & Friction Circle', 'Inspect 5 wear patterns on the 3D tread and test the Friction Circle: using 100% grip for braking leaves 0% for steering!');

    var wearType = 'even';
    var brakeUse = 40;
    var steerUse = 40;

    var tyreGroup = new THREE.Group();
    tyreGroup.position.set(-0.6, 0.55, 0);
    mgr.scene.add(tyreGroup);

    // Friction circle disc beside tyre
    var circleBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 0.03, 36),
      E.mat(0x1e293b, { metalness: 0.3 })
    );
    circleBase.position.set(0.9, 0.02, 0);
    mgr.scene.add(E.tagPart(circleBase, 'Friction Circle (100% Grip Budget)', 'Total tyre grip is shared between braking, accelerating, and steering.'));

    var ringLimit = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.015, 8, 36).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    ringLimit.position.set(0.9, 0.04, 0);
    mgr.scene.add(ringLimit);

    var gripVec = E.makeArrow(0x38bdf8, 0.4);
    gripVec.position.set(0.9, 0.06, 0);
    mgr.scene.add(gripVec);

    var tele = mgr.addTelemetryGrid([
      { key: 'cause', label: 'Diagnosis', value: 'Even Wear' },
      { key: 'fix', label: 'Fix / Action', value: 'Rotate 8–10k km' },
      { key: 'budget', label: 'Grip Used', value: '57%' },
      { key: 'state', label: 'Tyre State', value: 'Gripping' }
    ]);

    function buildTyre() {
      while (tyreGroup.children.length) tyreGroup.remove(tyreGroup.children[0]);
      // 5 tread bands across width so each band can glow red/amber for specific wear!
      var bandW = 0.095;
      for (var i = 0; i < 5; i++) {
        var xPos = (i - 2) * bandW;
        var worn = false;
        if (wearType === 'under' && (i === 0 || i === 4)) worn = true;
        if (wearType === 'over' && i === 2) worn = true;
        if (wearType === 'camber' && i === 0) worn = true;
        if (wearType === 'toe' && (i === 0 || i === 1)) worn = true;
        if (wearType === 'cupping' && i % 2 === 1) worn = true;

        var band = new THREE.Mesh(
          new THREE.CylinderGeometry(worn ? 0.42 : 0.46, worn ? 0.42 : 0.46, bandW * 0.9, 28).rotateZ(Math.PI / 2),
          E.mat(worn ? 0xef4444 : 0x1e293b, { roughness: 0.85 })
        );
        band.position.x = xPos;
        tyreGroup.add(band);
      }
      var rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.48, 24).rotateZ(Math.PI / 2),
        E.mat(0xcbd5e1, { metalness: 0.85 })
      );
      tyreGroup.add(rim);

      var map = {
        even: ['Even Wear', 'Rotate front/rear every 8–10k km'],
        under: ['Underinflation', 'Raise to cold placard; check leak'],
        over: ['Overinflation', 'Reduce pressure to cold placard'],
        camber: ['Camber Misalignment', 'Wheel alignment & inspect arms'],
        toe: ['Toe Misalignment', 'Align toe angle (feathered tread)'],
        cupping: ['Worn Dampers / Balance', 'Replace shock absorbers & balance']
      };
      tele.cause.textContent = map[wearType][0];
      tele.fix.textContent = map[wearType][1];
    }

    function updateFriction() {
      var total = Math.sqrt(brakeUse * brakeUse + steerUse * steerUse);
      var pct = Math.round(total);
      tele.budget.textContent = pct + '%';
      var skidding = total > 100;
      tele.state.textContent = skidding ? 'SKIDDING (>100%)' : 'Gripping';
      tele.state.style.color = skidding ? '#f43f5e' : '#10b981';
      ringLimit.material.color.setHex(skidding ? 0xef4444 : 0x10b981);

      var dir = new THREE.Vector3(steerUse / 100, 0, brakeUse / 100);
      if (dir.length() > 0.01) dir.normalize();
      else dir.set(0, 0, 1);
      gripVec.setDirection(dir);
      gripVec.setLength(Math.min(0.95, (total / 100) * 0.65), 0.14, 0.08);
      gripVec.setColor(skidding ? 0xef4444 : 0x38bdf8);
    }

    mgr.addButtonGroup('Inspect Wear Pattern', [
      { label: 'Even', value: 'even' },
      { label: 'Both Shoulders', value: 'under' },
      { label: 'Centre Worn', value: 'over' },
      { label: 'One Shoulder', value: 'camber' },
      { label: 'Feathered Toe', value: 'toe' },
      { label: 'Cupping', value: 'cupping' }
    ], 'even', function (v) { wearType = v; buildTyre(); });

    mgr.addSlider('Braking Demand', 0, 100, 5, 40, '%', function (v) { brakeUse = v; updateFriction(); });
    mgr.addSlider('Steering Demand', 0, 100, 5, 40, '%', function (v) { steerUse = v; updateFriction(); });

    buildTyre();
    updateFriction();
  };

  // 9. Page 9: Four-Stroke Engine Cutaway
  Scenes.fourStrokeEngine = function (mgr) {
    mgr.setCamera([2.4, 1.5, 3.0], [0, 0.85, 0]);
    mgr.setHudInfo('Four-Stroke Cycle (720° = 2 Crank Turns)', 'Watch Intake, Compression, Power & Exhaust strokes, valves, crank & spark/diesel compression ignition.');

    var rpmVis = 1.0;
    var fuelType = 'petrol';
    var cylCount = 4;
    var engineRoot = new THREE.Group();
    mgr.scene.add(engineRoot);

    var tele = mgr.addTelemetryGrid([
      { key: 'stroke', label: 'Cyl 1 Stroke', value: '1. INTAKE' },
      { key: 'ignition', label: 'Ignition', value: 'Spark (10:1)' },
      { key: 'layout', label: 'Configuration', value: '4-Cylinder Inline' }
    ]);

    var cylinders = [];
    function buildEngine() {
      while (engineRoot.children.length) engineRoot.remove(engineRoot.children[0]);
      cylinders = [];
      var spacing = 0.56;
      var startX = -((cylCount - 1) * spacing) / 2;

      // Crankshaft bar
      var crankBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, cylCount * spacing + 0.4, 16).rotateZ(Math.PI / 2),
        E.mat(0x94a3b8, { metalness: 0.85 })
      );
      crankBar.position.y = 0.35;
      engineRoot.add(E.tagPart(crankBar, 'Crankshaft', 'Converts reciprocating piston motion into smooth rotary torque.'));

      var phaseOffsets = cylCount === 4 ? [0, Math.PI, Math.PI, 0] : [0, (Math.PI * 4) / 3, (Math.PI * 2) / 3];

      for (var i = 0; i < cylCount; i++) {
        var cx = startX + i * spacing;
        // Translucent cylinder sleeve
        var sleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.95, 24, 1, true),
          E.mat(0x38bdf8, { transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        sleeve.position.set(cx, 1.05, 0);
        engineRoot.add(E.tagPart(sleeve, 'Cylinder #' + (i + 1), 'Swept volume = (π/4) × bore² × stroke × cylinders.'));

        var piston = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.22, 24),
          E.mat(0xe2e8f0, { metalness: 0.8, roughness: 0.25 })
        );
        engineRoot.add(E.tagPart(piston, 'Piston & Rings', 'Receives combustion pressure and seals gases against the cylinder wall.'));

        var conRod = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.5, 0.06),
          E.mat(0xf59e0b, { metalness: 0.7 })
        );
        engineRoot.add(E.tagPart(conRod, 'Connecting Rod', 'Links piston pin to crankshaft journal.'));

        var inValve = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.065, 0.22, 12), E.mat(0x38bdf8));
        var exValve = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.065, 0.22, 12), E.mat(0xf97316));
        inValve.position.set(cx - 0.09, 1.56, 0);
        exValve.position.set(cx + 0.09, 1.56, 0);
        engineRoot.add(E.tagPart(inValve, 'Intake Valve', 'Opens during Intake stroke to admit air / air-fuel mix.'));
        engineRoot.add(E.tagPart(exValve, 'Exhaust Valve', 'Opens during Exhaust stroke to push burnt gases out.'));

        var chamberGlow = new THREE.Mesh(
          new THREE.CylinderGeometry(0.195, 0.195, 0.18, 20),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
        );
        chamberGlow.position.set(cx, 1.42, 0);
        engineRoot.add(chamberGlow);

        var plug = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.22, 10),
          E.mat(fuelType === 'petrol' ? 0xfef08a : 0x10b981)
        );
        plug.position.set(cx, 1.66, 0);
        engineRoot.add(E.tagPart(plug, fuelType === 'petrol' ? 'Spark Plug (Spark Ignition)' : 'High-Pressure Diesel Injector', fuelType === 'petrol' ? 'Ignites petrol-air mix at 9–12:1 compression.' : 'Injects fuel into 500–700°C compressed air (15–22:1).'));

        cylinders.push({ piston: piston, conRod: conRod, inValve: inValve, exValve: exValve, glow: chamberGlow, cx: cx, phase: phaseOffsets[i] });
      }
      tele.ignition.textContent = fuelType === 'petrol' ? 'Spark (10:1)' : 'Compression (18:1)';
      tele.layout.textContent = cylCount + '-Cylinder Inline';
    }

    mgr.addSlider('Engine Speed (Visual)', 0.2, 3.0, 0.1, 1.0, 'x', function (v) { rpmVis = v; });
    mgr.addButtonGroup('Ignition Type', [
      { label: 'Petrol (Spark)', value: 'petrol' },
      { label: 'Diesel (Compression)', value: 'diesel' }
    ], 'petrol', function (v) { fuelType = v; buildEngine(); });
    mgr.addButtonGroup('Cylinders', [
      { label: '3-Cylinder', value: '3' },
      { label: '4-Cylinder', value: '4' }
    ], '4', function (v) { cylCount = parseInt(v, 10); buildEngine(); });

    buildEngine();
    var angle = 0;
    mgr.onUpdate(function (dt) {
      angle += dt * 3.2 * rpmVis;
      cylinders.forEach(function (c, idx) {
        var theta = (angle + c.phase) % (Math.PI * 4); // 0..720 deg
        var yOffset = Math.cos(theta) * 0.24; // +0.24 TDC, -0.24 BDC
        var pistonY = 0.98 + yOffset;
        c.piston.position.set(c.cx, pistonY, 0);
        c.conRod.position.set(c.cx, (pistonY + 0.35) * 0.5, Math.sin(theta) * 0.08);
        c.conRod.rotation.x = Math.sin(theta) * 0.25;

        var strokeIdx = Math.floor(theta / Math.PI); // 0=Intake, 1=Comp, 2=Power, 3=Exhaust
        c.inValve.position.y = strokeIdx === 0 ? 1.46 : 1.57;
        c.exValve.position.y = strokeIdx === 3 ? 1.46 : 1.57;

        if (strokeIdx === 0) { c.glow.material.color.setHex(0x38bdf8); c.glow.material.opacity = 0.35; }
        else if (strokeIdx === 1) { c.glow.material.color.setHex(0xf59e0b); c.glow.material.opacity = 0.45; }
        else if (strokeIdx === 2) { c.glow.material.color.setHex(0xef4444); c.glow.material.opacity = 0.85; }
        else { c.glow.material.color.setHex(0x64748b); c.glow.material.opacity = 0.3; }

        if (idx === 0) {
          var names = ['1. INTAKE', '2. COMPRESSION', '3. POWER 🔥', '4. EXHAUST'];
          tele.stroke.textContent = names[strokeIdx];
        }
      });
    });
  };

  // 10. Page 10: Turbocharger & Intercooler
  Scenes.turbocharger = function (mgr) {
    mgr.setCamera([0.2, 2.2, 4.4], [0, 0.7, 0]);
    mgr.setHudInfo('Turbocharger, Intercooler & Turbo Lag', 'Exhaust gas spins the hot turbine, driving the compressor via one shared shaft. The intercooler cools boosted air before it enters the engine.');

    var throttle = 65;
    var turboRpm = 0.35;

    // Compressor housing (blue/cold)
    var comp = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.16, 16, 28), E.mat(0x38bdf8, { metalness: 0.7 }));
    comp.position.set(-0.7, 0.9, 0);
    mgr.scene.add(E.tagPart(comp, 'Compressor Wheel (Cold Side)', 'Draws filtered air and compresses it above atmospheric pressure.'));

    // Turbine housing (red/hot)
    var turb = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.16, 16, 28), E.mat(0xef4444, { metalness: 0.7 }));
    turb.position.set(0.7, 0.9, 0);
    mgr.scene.add(E.tagPart(turb, 'Turbine Wheel (Hot Side)', 'Exhaust gas spins this wheel up to 200,000 rpm.'));

    // Shared shaft
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.45, 16).rotateZ(Math.PI / 2), E.mat(0xfbbf24, { metalness: 0.9 }));
    shaft.position.set(0, 0.9, 0);
    mgr.scene.add(E.tagPart(shaft, 'Shared Turbo Shaft', 'Links turbine and compressor; gases never mix.'));

    // Impeller blades inside compressor & turbine
    var compBlades = E.makeGear(8, 0.25, 0.12, 0xe2e8f0);
    compBlades.rotation.z = Math.PI / 2;
    compBlades.position.set(-0.7, 0.9, 0);
    var turbBlades = E.makeGear(8, 0.25, 0.12, 0xf97316);
    turbBlades.rotation.z = Math.PI / 2;
    turbBlades.position.set(0.7, 0.9, 0);
    mgr.scene.add(compBlades, turbBlades);

    // Intercooler radiator block
    var intercooler = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.22), E.mat(0x64748b, { metalness: 0.8 }));
    intercooler.position.set(-1.7, 0.55, 0.75);
    mgr.scene.add(E.tagPart(intercooler, 'Intercooler', 'Cools hot compressed air so more dense oxygen packs into the cylinders.'));

    // Engine block
    var eng = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.8), E.mat(0x475569, { metalness: 0.6 }));
    eng.position.set(0, 0.55, 1.3);
    mgr.scene.add(E.tagPart(eng, 'Engine Block', 'Burns dense cooled air + fuel for high torque even at 1.5L capacity.'));

    // Flow pipes: Compressor -> Intercooler -> Engine -> Turbine -> Exhaust
    var intakePipe = E.makePipe([[-0.7, 0.9, 0], [-1.7, 0.8, 0.75], [-0.4, 0.75, 1.3]], 0.06, 0x38bdf8, 0.35);
    var exhaustPipe = E.makePipe([[0.4, 0.75, 1.3], [0.7, 0.9, 0], [1.8, 0.9, -0.7]], 0.06, 0xef4444, 0.35);
    mgr.scene.add(intakePipe.mesh, exhaustPipe.mesh);

    var airDots = E.makeFlowDots(intakePipe.curve, 10, 0x38bdf8, 0.055);
    var exhDots = E.makeFlowDots(exhaustPipe.curve, 10, 0xf97316, 0.055);
    airDots.concat(exhDots).forEach(function (d) { mgr.scene.add(d.mesh); });

    var tele = mgr.addTelemetryGrid([
      { key: 'spool', label: 'Turbo Speed', value: '120k RPM' },
      { key: 'boost', label: 'Boost Pressure', value: '1.1 bar' },
      { key: 'lag', label: 'Response', value: 'On Boost' }
    ]);

    mgr.addSlider('Throttle / Exhaust Flow', 10, 100, 5, 65, '%', function (v) { throttle = v; });

    mgr.onUpdate(function (dt, t) {
      var target = throttle / 100;
      // Simulate turbo spool lag smoothly!
      turboRpm += (target - turboRpm) * dt * 1.4;
      var spin = turboRpm * 16 * dt;
      compBlades.rotation.x += spin;
      turbBlades.rotation.x += spin;

      var boost = Math.max(0, (turboRpm - 0.25) * 1.9);
      tele.spool.textContent = Math.round(25 + turboRpm * 175) + 'k RPM';
      tele.boost.textContent = boost.toFixed(2) + ' bar';
      tele.lag.textContent = target - turboRpm > 0.15 ? 'TURBO LAG...' : boost > 0.4 ? 'Full Boost!' : 'Off-Boost';

      airDots.forEach(function (d) {
        d.mesh.position.copy(d.curve.getPointAt((d.offset + t * (0.2 + turboRpm * 0.7)) % 1));
      });
      exhDots.forEach(function (d) {
        d.mesh.position.copy(d.curve.getPointAt((d.offset + t * (0.2 + target * 0.7)) % 1));
      });
    });
  };

  // 11. Page 11: Fuel Systems, Cooling, Lubrication & Engine Faults
  Scenes.coolingLubrication = function (mgr) {
    mgr.setCamera([0, 2.5, 5.2], [0, 0.75, 0]);
    mgr.setHudInfo('Cooling Circuit, Oil Lubrication & Engine Faults', 'Toggle Thermostat temperature (cold bypass vs 90°C radiator flow) or trigger Overheating / Knocking / Oil Leak faults.');

    var coolantTemp = 90;
    var fault = 'none';

    var engine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.0), E.mat(0x475569, { metalness: 0.6 }));
    engine.position.set(1.0, 0.75, 0);
    mgr.scene.add(E.tagPart(engine, 'Engine Block', 'Combustion generates intense heat; oil sump at bottom holds 5W-30 oil.'));

    var sump = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 0.9), E.mat(0xf59e0b));
    sump.position.set(1.0, 0.18, 0);
    mgr.scene.add(E.tagPart(sump, 'Oil Sump & Pump (5W-30)', 'Pushes filtered oil to bearings, piston walls and cams to cut friction and cool.'));

    var radiator = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 1.2), E.mat(0x38bdf8, { metalness: 0.7 }));
    radiator.position.set(-1.5, 0.75, 0);
    mgr.scene.add(E.tagPart(radiator, 'Radiator + Cooling Fan', 'Transfers coolant heat to outside air.'));

    var thermostat = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), E.mat(0xf97316));
    thermostat.position.set(-0.25, 1.25, 0);
    mgr.scene.add(E.tagPart(thermostat, 'Thermostat (Opens ~85–95°C)', 'Stays shut when cold for fast warm-up; opens to route hot coolant to radiator.'));

    var hotPipe = E.makePipe([[0.5, 1.15, 0], [-0.25, 1.25, 0], [-1.4, 1.15, 0]], 0.055, 0xef4444, 0.35);
    var coldPipe = E.makePipe([[-1.4, 0.35, 0], [0.5, 0.35, 0]], 0.055, 0x38bdf8, 0.35);
    var bypassPipe = E.makePipe([[-0.25, 1.25, 0], [-0.25, 0.35, 0]], 0.04, 0xf59e0b, 0.35);
    mgr.scene.add(hotPipe.mesh, coldPipe.mesh, bypassPipe.mesh);

    var radDots = E.makeFlowDots(hotPipe.curve, 8, 0xef4444, 0.055).concat(E.makeFlowDots(coldPipe.curve, 8, 0x38bdf8, 0.055));
    var bypassDots = E.makeFlowDots(bypassPipe.curve, 6, 0xf59e0b, 0.05);
    radDots.concat(bypassDots).forEach(function (d) { mgr.scene.add(d.mesh); });

    var tele = mgr.addTelemetryGrid([
      { key: 'stat', label: 'Thermostat', value: 'OPEN (Radiator)' },
      { key: 'status', label: 'Health', value: 'Normal (90°C)' }
    ]);

    mgr.addSlider('Coolant Temp', 40, 120, 5, 90, ' °C', function (v) { coolantTemp = v; });
    mgr.addButtonGroup('Simulate Fault', [
      { label: 'Healthy', value: 'none' },
      { label: 'Overheating', value: 'overheat' },
      { label: 'Knocking', value: 'knock' },
      { label: 'Oil Leak', value: 'leak' }
    ], 'none', function (v) { fault = v; });

    mgr.onUpdate(function (dt, t) {
      var statOpen = coolantTemp >= 85 && fault !== 'overheat';
      thermostat.material.color.setHex(statOpen ? 0x10b981 : 0xf59e0b);
      tele.stat.textContent = fault === 'overheat' ? 'STUCK SHUT!' : statOpen ? 'OPEN (Radiator)' : 'CLOSED (Bypass)';

      radDots.forEach(function (d) {
        d.mesh.visible = statOpen;
        d.mesh.position.copy(d.curve.getPointAt((d.offset + t * 0.45) % 1));
      });
      bypassDots.forEach(function (d) {
        d.mesh.visible = !statOpen;
        d.mesh.position.copy(d.curve.getPointAt((d.offset + t * 0.6) % 1));
      });

      if (fault === 'overheat' || coolantTemp >= 110) {
        engine.material.color.setHex(0xef4444);
        tele.status.textContent = 'OVERHEATING! Stop';
      } else if (fault === 'knock') {
        engine.position.x = 1.0 + Math.sin(t * 45) * 0.03;
        engine.material.color.setHex(0xf97316);
        tele.status.textContent = 'DETONATION KNOCK!';
      } else if (fault === 'leak') {
        sump.material.color.setHex(0xef4444);
        tele.status.textContent = 'LOW OIL / LEAK!';
      } else {
        engine.position.x = 1.0;
        engine.material.color.setHex(0x475569);
        sump.material.color.setHex(0xf59e0b);
        tele.status.textContent = 'Normal (' + coolantTemp + '°C)';
      }
    });
  };

  // 12. Page 12: Transmissions, Clutch & Gear Ratios
  Scenes.transmission = function (mgr) {
    mgr.setCamera([2.7, 2.0, 3.6], [0, 0.7, 0]);
    mgr.setHudInfo('Gearboxes: Manual vs AT vs CVT vs DSG', 'Switch transmission architectures and shift 1st–6th gear to see torque multiplication vs highway cruising RPM!');

    var boxType = 'dsg';
    var gear = 2;
    var engineRpm = 3000;
    var root = new THREE.Group();
    mgr.scene.add(root);

    var ratios = [3.6, 2.1, 1.45, 1.1, 0.88, 0.74];
    var tele = mgr.addTelemetryGrid([
      { key: 'ratio', label: 'Gear Ratio', value: '2.10 : 1' },
      { key: 'speed', label: 'Road Speed', value: '44 km/h' },
      { key: 'arch', label: 'Mechanism', value: 'Dual-Clutch DSG' }
    ]);

    var animParts = [];
    function build() {
      while (root.children.length) root.remove(root.children[0]);
      animParts = [];

      if (boxType === 'cvt') {
        tele.arch.textContent = 'CVT Pulleys + Belt';
        var p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 24).rotateX(Math.PI / 2), E.mat(0x38bdf8, { metalness: 0.7 }));
        p1.position.set(-0.9, 0.8, 0);
        var p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 24).rotateX(Math.PI / 2), E.mat(0xf97316, { metalness: 0.7 }));
        p2.position.set(0.9, 0.8, 0);
        var belt = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.14), E.mat(0x94a3b8, { metalness: 0.8 }));
        belt.position.set(0, 1.15, 0);
        var belt2 = belt.clone(); belt2.position.y = 0.45;
        root.add(E.tagPart(p1, 'CVT Primary Pulley', 'Variable-width pulley changes diameter smoothly for infinite ratios.'),
          E.tagPart(p2, 'CVT Secondary Pulley', 'Driven by steel push-belt for seamless acceleration.'), belt, belt2);
        animParts.push({ mesh: p1, mult: 1 }, { mesh: p2, mult: 1 / ratios[gear - 1] });
      } else if (boxType === 'dsg') {
        tele.arch.textContent = 'DCT / DSG Dual Clutch';
        var cOdd = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 24).rotateZ(Math.PI / 2), E.mat(gear % 2 === 1 ? 0x10b981 : 0x475569));
        cOdd.position.set(-1.2, 0.8, 0.25);
        var cEven = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 24).rotateZ(Math.PI / 2), E.mat(gear % 2 === 0 ? 0x10b981 : 0x475569));
        cEven.position.set(-1.2, 0.8, -0.25);
        root.add(E.tagPart(cOdd, 'Clutch K1 (Odd Gears 1-3-5)', 'Active in odd gears; pre-selects next gear on K2 for <0.2s shifts.'),
          E.tagPart(cEven, 'Clutch K2 (Even Gears 2-4-6)', 'Active in even gears; swaps cleanly with K1 without torque interruption.'));
        for (var i = 0; i < 6; i++) {
          var g = E.makeGear(10 + i, 0.22 + i * 0.035, 0.12, i + 1 === gear ? 0xf97316 : 0x64748b);
          g.rotation.z = Math.PI / 2;
          g.position.set(-0.5 + i * 0.35, 0.8, (i % 2 === 0 ? 0.25 : -0.25));
          root.add(g);
          animParts.push({ mesh: g, mult: 1 / ratios[i] });
        }
      } else {
        tele.arch.textContent = boxType === 'at' ? 'AT Torque Converter + Planetary' : 'Manual Clutch + Parallel Shafts';
        var inputClutch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.5, 0.5, 0.22, 28).rotateZ(Math.PI / 2),
          E.mat(boxType === 'at' ? 0x38bdf8 : 0xf97316, { metalness: 0.65 })
        );
        inputClutch.position.set(-1.1, 0.8, 0);
        root.add(E.tagPart(inputClutch, boxType === 'at' ? 'Fluid Torque Converter' : 'Friction Clutch Plate', boxType === 'at' ? 'Fluid coupling allows smooth creep and multiplies torque at launch.' : 'Squeezed between flywheel and pressure plate; pedal releases drive.'));
        animParts.push({ mesh: inputClutch, mult: 1 });

        for (var j = 0; j < 6; j++) {
          var gr = E.makeGear(10 + j, 0.38 - j * 0.03, 0.14, j + 1 === gear ? 0x10b981 : 0x94a3b8);
          gr.rotation.z = Math.PI / 2;
          gr.position.set(-0.4 + j * 0.34, 0.8, 0);
          root.add(gr);
          animParts.push({ mesh: gr, mult: 1 / ratios[j] });
        }
      }
      updateTelemetry();
    }

    function updateTelemetry() {
      var r = ratios[gear - 1];
      var kmh = (engineRpm / (r * 3.9)) * 1.985 * 0.06;
      tele.ratio.textContent = r.toFixed(2) + ' : 1';
      tele.speed.textContent = Math.round(kmh) + ' km/h';
    }

    mgr.addButtonGroup('Transmission Type', [
      { label: 'Manual (MT)', value: 'mt' },
      { label: 'Automatic (AT)', value: 'at' },
      { label: 'CVT', value: 'cvt' },
      { label: 'DCT / DSG', value: 'dsg' }
    ], 'dsg', function (v) { boxType = v; build(); });

    mgr.addSlider('Gear (1st → 6th)', 1, 6, 1, 2, ' Gear', function (v) { gear = v; build(); });
    mgr.addSlider('Engine RPM', 1000, 6500, 250, 3000, ' rpm', function (v) { engineRpm = v; updateTelemetry(); });

    build();
    mgr.onUpdate(function (dt) {
      var base = (engineRpm / 3000) * 3.5 * dt;
      animParts.forEach(function (p) { p.mesh.rotation.x += base * p.mult; });
    });
  };

  // 13. Page 13: Drivetrain Layouts & Differential
  Scenes.drivetrainDiff = function (mgr) {
    mgr.setCamera([3.5, 3.2, 4.0], [0, 0.5, 0]);
    mgr.setHudInfo('FWD / RWD / AWD / 4WD & Cornering Differential', 'Switch drive layouts and steer into a corner to watch the Differential let the outer wheel spin faster than the inner wheel!');

    var layout = 'fwd';
    var turnAngle = 0.6;
    var root = new THREE.Group();
    mgr.scene.add(root);

    var tele = mgr.addTelemetryGrid([
      { key: 'drive', label: 'Driven Wheels', value: 'Front Axle' },
      { key: 'outer', label: 'Outer Wheel', value: '124% speed' },
      { key: 'inner', label: 'Inner Wheel', value: '76% speed' }
    ]);

    var wheels = [];
    function build() {
      while (root.children.length) root.remove(root.children[0]);
      wheels = [];
      var chassis = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 3.2), E.mat(0x1e293b, { transparent: true, opacity: 0.7 }));
      chassis.position.y = 0.34;
      root.add(chassis);

      var eng = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.55), E.mat(0x64748b));
      eng.position.set(0, 0.55, 1.25);
      root.add(E.tagPart(eng, 'Engine + Gearbox', 'Front-mounted power unit.'));

      var isFront = layout === 'fwd' || layout === 'awd' || layout === '4wd';
      var isRear = layout === 'rwd' || layout === 'awd' || layout === '4wd';

      // Front & rear axles
      var fAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.75, 12).rotateZ(Math.PI / 2), E.mat(isFront ? 0xf97316 : 0x475569));
      fAxle.position.set(0, 0.34, 1.25);
      var rAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.75, 12).rotateZ(Math.PI / 2), E.mat(isRear ? 0xf97316 : 0x475569));
      rAxle.position.set(0, 0.34, -1.25);
      root.add(fAxle, rAxle);

      if (isRear) {
        var prop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 12).rotateX(Math.PI / 2), E.mat(0xf59e0b));
        prop.position.set(0, 0.34, 0);
        root.add(E.tagPart(prop, 'Propeller Shaft', 'Transfers torque from front gearbox to rear differential.'));
        var cpl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.32), E.mat(layout === '4wd' ? 0x10b981 : 0x38bdf8));
        cpl.position.set(0, 0.38, 0.2);
        if (layout !== 'rwd') root.add(E.tagPart(cpl, layout === '4wd' ? '4WD Transfer Case + Low Range' : 'AWD Centre Coupling', 'Distributes torque between front and rear axles.'));
      }

      var rDiff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), E.mat(0x38bdf8));
      rDiff.position.set(0, 0.34, isRear ? -1.25 : 1.25);
      root.add(E.tagPart(rDiff, 'Differential', 'Splits torque while allowing outer wheel to turn faster around corners.'));

      var wPos = [[-0.92, 0.34, 1.25], [0.92, 0.34, 1.25], [-0.92, 0.34, -1.25], [0.92, 0.34, -1.25]];
      wPos.forEach(function (p, i) {
        var wh = E.makeWheel({ radius: 0.34, width: 0.22 });
        wh.position.set(p[0], p[1], p[2]);
        root.add(wh);
        wheels.push({ mesh: wh, isOuter: i % 2 === 0 });
      });

      var labels = { fwd: 'Front Axle (FWD)', rwd: 'Rear Axle (RWD)', awd: 'All Wheels Auto (AWD)', '4wd': '4x4 + Low Range (4WD)' };
      tele.drive.textContent = labels[layout];
    }

    mgr.addButtonGroup('Drivetrain Layout', [
      { label: 'FWD', value: 'fwd' },
      { label: 'RWD', value: 'rwd' },
      { label: 'AWD', value: 'awd' },
      { label: '4WD', value: '4wd' }
    ], 'fwd', function (v) { layout = v; build(); });

    mgr.addSlider('Cornering Sharpness', 0, 1, 0.05, 0.6, '', function (v) {
      turnAngle = v;
      tele.outer.textContent = Math.round(100 + v * 40) + '% speed';
      tele.inner.textContent = Math.round(100 - v * 40) + '% speed';
    });

    build();
    mgr.onUpdate(function (dt) {
      wheels.forEach(function (w) {
        var factor = w.isOuter ? (1 + turnAngle * 0.4) : (1 - turnAngle * 0.4);
        w.mesh.rotation.x += dt * 4.0 * factor;
      });
    });
  };

  // 14. Page 14: Suspension, Springs, Dampers & Anti-Roll Bar
  Scenes.suspension = function (mgr) {
    mgr.setCamera([2.4, 1.5, 2.7], [0, 0.75, 0]);
    mgr.setHudInfo('Suspension Rig: Springs, Dampers & Anti-Roll Bar', 'Test road bumps with healthy vs worn dampers, compare MacPherson vs Double Wishbone, and watch the Anti-Roll Bar resist body roll.');

    var suspType = 'macpherson';
    var damping = 0.85;
    var bumpAmp = 0.14;
    var root = new THREE.Group();
    mgr.scene.add(root);

    var tele = mgr.addTelemetryGrid([
      { key: 'type', label: 'Geometry', value: 'MacPherson Strut' },
      { key: 'control', label: 'Tyre Contact', value: 'Damped & Steady' }
    ]);

    var bodyMass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 1.2), E.mat(0x2563eb, { metalness: 0.5 }));
    bodyMass.position.set(0, 1.4, 0);
    mgr.scene.add(E.tagPart(bodyMass, 'Sprung Mass (Car Body)', 'Isolated from road bumps by the coil springs and shock absorbers.'));

    var wheelL = E.makeWheel({ radius: 0.34, width: 0.22, withBrake: true });
    wheelL.position.set(-0.85, 0.34, 0);
    var wheelR = E.makeWheel({ radius: 0.34, width: 0.22, withBrake: true });
    wheelR.position.set(0.85, 0.34, 0);
    mgr.scene.add(wheelL, wheelR);

    var springL = E.makeSpring(0.11, 0.72, 6, 0.022, 0xf97316);
    springL.position.set(-0.68, 0.45, 0);
    var damperL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.75, 14), E.mat(0x10b981, { metalness: 0.7 }));
    damperL.position.set(-0.5, 0.82, 0);
    var rollBar = E.makePipe([[-0.65, 0.45, 0.38], [-0.45, 0.45, 0.55], [0.45, 0.45, 0.55], [0.65, 0.45, 0.38]], 0.03, 0x38bdf8).mesh;
    mgr.scene.add(E.tagPart(springL, 'Coil Spring', 'Stores bump energy so the body rides smoothly above the road.'),
      E.tagPart(damperL, 'Shock Absorber (Damper)', 'Converts spring oscillation into heat in oil to stop bouncing.'),
      E.tagPart(rollBar, 'Anti-Roll Bar', 'U-shaped torsion bar linking left & right wheels to reduce cornering body roll.'));

    var wishboneTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.22), E.mat(0xf59e0b));
    wishboneTop.position.set(-0.45, 0.65, 0);
    var wishboneBot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.26), E.mat(0xf59e0b));
    wishboneBot.position.set(-0.48, 0.36, 0);
    mgr.scene.add(wishboneTop, wishboneBot);

    mgr.addButtonGroup('Suspension Type', [
      { label: 'MacPherson', value: 'macpherson' },
      { label: 'Double Wishbone', value: 'wishbone' },
      { label: 'Multi-Link', value: 'multilink' }
    ], 'macpherson', function (v) {
      suspType = v;
      wishboneTop.visible = v !== 'macpherson';
      tele.type.textContent = v === 'macpherson' ? 'MacPherson Strut' : v === 'wishbone' ? 'Double Wishbone' : 'Multi-Link';
    });

    mgr.addSlider('Damper Health (0.1=Worn)', 0.1, 1.0, 0.1, 0.85, '', function (v) {
      damping = v;
      damperL.material.color.setHex(v < 0.4 ? 0xef4444 : 0x10b981);
      tele.control.textContent = v < 0.4 ? 'BOUNCING (Worn!)' : 'Damped & Steady';
    });
    mgr.addSlider('Road Bump Size', 0, 0.25, 0.02, 0.14, ' m', function (v) { bumpAmp = v; });

    wishboneTop.visible = false;
    mgr.onUpdate(function (dt, t) {
      var bump = Math.max(0, Math.sin(t * 3.5)) * bumpAmp;
      wheelL.position.y = 0.34 + bump;
      var bodyOsc = damping < 0.4 ? Math.sin(t * 9) * bumpAmp * 1.15 : bump * 0.25;
      bodyMass.position.y = 1.4 + bodyOsc;
      bodyMass.rotation.z = -(bump - bodyOsc) * 0.28;
      var spLen = Math.max(0.4, (bodyMass.position.y - wheelL.position.y) * 0.7);
      springL.position.y = wheelL.position.y + 0.1;
      springL.scale.y = spLen / 0.72;
      damperL.position.y = (bodyMass.position.y + wheelL.position.y) * 0.5;
      rollBar.rotation.z = -(bump) * 0.45;
    });
  };

  // 15. Page 15: Understeer, Oversteer & Weight Transfer
  Scenes.handlingDynamics = function (mgr) {
    mgr.setCamera([4.6, 2.5, 4.8], [0, 0.65, 0]);
    mgr.setHudInfo('Weight Transfer, Understeer & Oversteer', 'Switch driving scenarios and adjust CG height to see how braking, accelerating & cornering shift load onto tyres!');

    var scenario = 'corner';
    var cgHeight = 0.55;
    var car = E.makeCarBody({ style: 'sedan', color: 0x2563eb, xray: true });
    mgr.scene.add(car);

    // CG sphere inside car
    var cgDot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    car.add(cgDot);

    // Load indicator pads under the 4 wheels
    var loadPads = [];
    [[-0.85, 1.34], [0.85, 1.34], [-0.85, -1.34], [0.85, -1.34]].forEach(function (p) {
      var pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 20), new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.8 }));
      pad.position.set(p[0], 0.02, p[1]);
      mgr.scene.add(pad);
      loadPads.push(pad);
    });

    var tele = mgr.addTelemetryGrid([
      { key: 'state', label: 'Manoeuvre', value: 'Cornering Right' },
      { key: 'load', label: 'Heavy Load On', value: 'Left Outer Tyres' },
      { key: 'fix', label: 'Driver Fix', value: 'Smooth Inputs' }
    ]);

    function updateLabels() {
      var map = {
        brake: ['Hard Braking', 'Front Tyres (Nose Dive)', 'Brake straight before turn'],
        accel: ['Hard Acceleration', 'Rear Tyres (Squat)', 'Front gets light (FWD spin)'],
        corner: ['Cornering Right', 'Left Outer Tyres (Roll)', 'Lower CG reduces roll'],
        understeer: ['UNDERSTEER', 'Front Tyres Lose Grip!', 'Ease throttle, reduce steer'],
        oversteer: ['OVERSTEER', 'Rear Tyres Lose Grip!', 'Steer into slide, ease off']
      };
      var m = map[scenario];
      tele.state.textContent = m[0];
      tele.load.textContent = m[1];
      tele.fix.textContent = m[2];
    }

    mgr.addButtonGroup('Driving Scenario', [
      { label: 'Braking', value: 'brake' },
      { label: 'Accelerating', value: 'accel' },
      { label: 'Cornering', value: 'corner' },
      { label: 'Understeer', value: 'understeer' },
      { label: 'Oversteer', value: 'oversteer' }
    ], 'corner', function (v) { scenario = v; updateLabels(); });

    mgr.addSlider('CG Height (Low=Sport, High=SUV)', 0.35, 0.95, 0.05, 0.55, ' m', function (v) { cgHeight = v; });

    updateLabels();
    mgr.onUpdate(function (dt, t) {
      cgDot.position.y = cgHeight;
      var rollMul = cgHeight / 0.55;
      var targetPitch = 0, targetRoll = 0, targetYaw = 0;

      if (scenario === 'brake') targetPitch = 0.08 * rollMul;
      if (scenario === 'accel') targetPitch = -0.07 * rollMul;
      if (scenario === 'corner') targetRoll = 0.11 * rollMul;
      if (scenario === 'understeer') { targetRoll = 0.09 * rollMul; targetYaw = -0.18; }
      if (scenario === 'oversteer') { targetRoll = 0.11 * rollMul; targetYaw = 0.42 + Math.sin(t * 2) * 0.08; }

      car.rotation.x += (targetPitch - car.rotation.x) * dt * 6;
      car.rotation.z += (targetRoll - car.rotation.z) * dt * 6;
      car.rotation.y += (targetYaw - car.rotation.y) * dt * 5;

      // Color load pads: FL=0, FR=1, RL=2, RR=3
      loadPads.forEach(function (p, i) {
        var heavy = (scenario === 'brake' && i < 2) || (scenario === 'accel' && i >= 2) || (scenario === 'corner' && (i === 0 || i === 2));
        var lost = (scenario === 'understeer' && i < 2) || (scenario === 'oversteer' && i >= 2);
        p.material.color.setHex(lost ? 0xef4444 : heavy ? 0xf97316 : 0x10b981);
        p.scale.setScalar(heavy ? 1.35 : lost ? 1.15 : 0.85);
      });
    });
  };
})();
