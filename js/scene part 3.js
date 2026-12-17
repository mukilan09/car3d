(function () {
  var E = window.Auto3D.Engine;
  var Scenes = window.Auto3D.Scenes;

  // 16. Page 16: Braking Systems, ABS, Thermal Fade & Stopping Distance
  Scenes.brakingSystem = function (mgr) {
    mgr.setCamera([2.1, 1.3, 2.3], [0, 0.7, 0]);
    mgr.setHudInfo('Disc Brake Thermal Glow, Drum Brake & 15 Hz ABS', 'Apply brakes to see kinetic energy turn into rotor heat (200–700°C), toggle ABS pulsing, and compare dry vs wet stopping distance.');

    var brakeForce = 65;
    var speedKmh = 100;
    var roadSurface = 'dry';
    var absEnabled = true;
    var brakeType = 'disc';

    var root = new THREE.Group();
    root.position.y = 0.72;
    mgr.scene.add(root);

    var rotorMat = E.mat(0x94a3b8, { metalness: 0.85, roughness: 0.3, emissive: 0x000000 });
    var rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 36).rotateZ(Math.PI / 2), rotorMat);
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 24).rotateZ(Math.PI / 2), E.mat(0x334155, { metalness: 0.8 }));
    var caliper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.22), E.mat(0xef4444, { metalness: 0.45 }));
    caliper.position.set(0, 0, 0.42);
    var drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 28).rotateZ(Math.PI / 2), E.mat(0x475569, { metalness: 0.7 }));
    drum.visible = false;

    root.add(
      E.tagPart(rotor, 'Ventilated Brake Rotor (Disc)', 'Converts kinetic energy (½mv²) into heat; internal vents cool it in air.'),
      E.tagPart(caliper, 'Hydraulic Caliper & Pads', 'Pistons squeeze pads onto both sides of the rotor (~60–70% braking at front).'),
      E.tagPart(drum, 'Drum Brake', 'Curved shoes press outward inside an enclosed drum; strong parking brake, cools poorly.'),
      hub
    );

    var tele = mgr.addTelemetryGrid([
      { key: 'temp', label: 'Rotor Temp', value: '320 °C' },
      { key: 'stop', label: 'Braking Dist', value: '49 m' },
      { key: 'total', label: 'Total (+1.5s)', value: '91 m' },
      { key: 'abs', label: 'ABS Modulator', value: 'Idle' }
    ]);

    function updateNumbers() {
      var mu = roadSurface === 'dry' ? 0.8 : 0.4;
      var v = speedKmh / 3.6;
      var reactDist = v * 1.5;
      var brakeDist = (v * v) / (2 * mu * 9.81);
      tele.stop.textContent = Math.round(brakeDist) + ' m';
      tele.total.textContent = Math.round(reactDist + brakeDist) + ' m';
    }

    mgr.addButtonGroup('Brake Assembly', [
      { label: 'Disc Brake', value: 'disc' },
      { label: 'Drum Brake', value: 'drum' }
    ], 'disc', function (v) {
      brakeType = v;
      rotor.visible = v === 'disc';
      caliper.visible = v === 'disc';
      drum.visible = v === 'drum';
    });

    mgr.addButtonGroup('Road Condition', [
      { label: 'Dry Asphalt (μ=0.8)', value: 'dry' },
      { label: 'Wet Road (μ=0.4)', value: 'wet' }
    ], 'dry', function (v) { roadSurface = v; updateNumbers(); });

    mgr.addButtonGroup('ABS System', [
      { label: 'ABS Active (15 Hz)', value: 'on' },
      { label: 'ABS Off (Lockup)', value: 'off' }
    ], 'on', function (v) { absEnabled = v === 'on'; });

    mgr.addSlider('Brake Pedal Pressure', 0, 100, 5, 65, '%', function (v) { brakeForce = v; });
    mgr.addSlider('Initial Speed', 30, 140, 10, 100, ' km/h', function (v) { speedKmh = v; updateNumbers(); });

    updateNumbers();
    var rotorTemp = 180;
    mgr.onUpdate(function (dt, t) {
      var targetTemp = 120 + (brakeForce / 100) * (speedKmh / 140) * 620;
      rotorTemp += (targetTemp - rotorTemp) * dt * 1.2;
      tele.temp.textContent = Math.round(rotorTemp) + ' °C' + (rotorTemp > 600 ? ' FADE!' : '');

      var heatRatio = Math.max(0, Math.min(1, (rotorTemp - 250) / 450));
      rotorMat.emissive.setRGB(heatRatio * 0.95, heatRatio * 0.22, 0);

      var lockingThreshold = roadSurface === 'wet' ? 50 : 80;
      var absPulsing = absEnabled && brakeForce > lockingThreshold;
      var locked = !absEnabled && brakeForce > lockingThreshold;

      if (absPulsing) {
        tele.abs.textContent = 'PULSING 15Hz';
        caliper.position.x = Math.sin(t * 40) * 0.015;
      } else {
        tele.abs.textContent = locked ? 'WHEEL LOCKED!' : 'Idle (Normal)';
        caliper.position.x = 0;
      }

      if (!locked) {
        var spinSpeed = (speedKmh / 100) * (1 - brakeForce * 0.005) * 8;
        root.rotation.x += Math.max(0.4, spinSpeed) * dt;
      }
    });
  };

  // 17. Page 17: Electrical System, ECU, Sensors & CAN Bus
  Scenes.electricalCan = function (mgr) {
    mgr.setCamera([3.4, 2.7, 3.8], [0, 0.55, 0]);
    mgr.setHudInfo('12V Starting Loop, ECU Brain & CAN Bus', 'Click Battery, Starter, Alternator, Relay, ECU, Sensors, or OBD-II. Trigger electrical faults to see symptoms!');

    var carShell = E.makeCarBody({ style: 'sedan', xray: true, color: 0x1e3a8a });
    mgr.scene.add(carShell);

    var nodes = [
      { id: 'bat', pos: [-0.45, 0.55, 1.55], size: [0.3, 0.24, 0.24], color: 0x10b981, title: '12V Battery (Ah & CCA)', detail: 'Six 2V lead-acid cells (12.6V resting). Supplies 150–300A+ to starter.' },
      { id: 'alt', pos: [0.45, 0.55, 1.45], size: [0.22, 0.22, 0.22], color: 0x38bdf8, title: 'Alternator (13.8–14.5V)', detail: 'Belt-driven generator that powers electrics and recharges the battery.' },
      { id: 'start', pos: [0.0, 0.42, 1.15], size: [0.24, 0.2, 0.3], color: 0xf59e0b, title: 'Starter Motor + Solenoid', detail: 'High-current DC motor engaged by a small relay coil.' },
      { id: 'ecu', pos: [0.35, 0.72, 0.65], size: [0.28, 0.08, 0.28], color: 0xf97316, title: 'ECU (Engine Control Unit)', detail: 'Reads Crankshaft, MAF/MAP, O2 & coolant sensors to fire injectors and coils.' },
      { id: 'abs', pos: [-0.35, 0.45, 0.7], size: [0.22, 0.16, 0.22], color: 0xa855f7, title: 'ABS / ESC Module', detail: 'Broadcasts wheel speed over the two-wire CAN bus to ECU & cluster.' },
      { id: 'obd', pos: [-0.42, 0.68, 0.3], size: [0.16, 0.1, 0.14], color: 0xeab308, title: 'OBD-II 16-Pin Port', detail: 'Reads stored fault codes (e.g., P0301 = cylinder 1 misfire).' }
    ];

    var meshes = {};
    nodes.forEach(function (n) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(n.size[0], n.size[1], n.size[2]), E.mat(n.color, { metalness: 0.4 }));
      m.position.set(n.pos[0], n.pos[1], n.pos[2]);
      mgr.scene.add(E.tagPart(m, n.title, n.detail));
      meshes[n.id] = m;
    });

    // Two-wire twisted CAN bus backbone
    var canPipe = E.makePipe([[0.35, 0.72, 0.65], [-0.35, 0.45, 0.7], [-0.42, 0.68, 0.3], [0, 0.45, -1.1]], 0.02, 0x38bdf8, 0.6);
    var pwrPipe = E.makePipe([[-0.45, 0.55, 1.55], [0.0, 0.42, 1.15], [0.45, 0.55, 1.45]], 0.025, 0xef4444, 0.6);
    mgr.scene.add(canPipe.mesh, pwrPipe.mesh);

    var canDots = E.makeFlowDots(canPipe.curve, 10, 0x22d3ee, 0.045);
    var pwrDots = E.makeFlowDots(pwrPipe.curve, 6, 0xfbbf24, 0.05);
    canDots.concat(pwrDots).forEach(function (d) { mgr.scene.add(d.mesh); });

    var fault = 'healthy';
    var tele = mgr.addTelemetryGrid([
      { key: 'volt', label: 'System Voltage', value: '14.2 V' },
      { key: 'can', label: 'CAN Bus', value: 'Active (500 kbps)' },
      { key: 'diag', label: 'First Check', value: 'All Normal' }
    ]);

    mgr.addButtonGroup('Diagnose Symptom', [
      { label: 'Healthy (14.2V)', value: 'healthy' },
      { label: 'Weak Battery', value: 'battery' },
      { label: 'Alternator Fail', value: 'alt' },
      { label: 'Crank Sensor Dead', value: 'crank' }
    ], 'healthy', function (v) {
      fault = v;
      if (v === 'healthy') { tele.volt.textContent = '14.2 V'; tele.can.textContent = 'Active'; tele.diag.textContent = 'All Systems OK'; }
      if (v === 'battery') { tele.volt.textContent = '11.4 V (Low)'; tele.can.textContent = 'Slow Crank'; tele.diag.textContent = 'Clean terminals / charge'; }
      if (v === 'alt') { tele.volt.textContent = '12.1 V (No Charge)'; tele.can.textContent = 'Batt Lamp ON'; tele.diag.textContent = 'Check belt & alternator'; }
      if (v === 'crank') { tele.volt.textContent = '12.6 V'; tele.can.textContent = 'NO RPM SIGNAL'; tele.diag.textContent = 'No Start! Replace sensor'; }
    });

    mgr.onUpdate(function (dt, t) {
      canDots.forEach(function (d) {
        d.mesh.visible = fault !== 'crank';
        d.mesh.position.copy(d.curve.getPointAt((d.offset + t * 0.65) % 1));
      });
      pwrDots.forEach(function (d) {
        d.mesh.visible = fault !== 'alt';
        d.mesh.position.copy(d.curve.getPointAt((d.offset + t * (fault === 'battery' ? 0.15 : 0.5)) % 1));
      });
      meshes.bat.material.color.setHex(fault === 'battery' ? 0xef4444 : 0x10b981);
      meshes.alt.material.color.setHex(fault === 'alt' ? 0xef4444 : 0x38bdf8);
      meshes.ecu.material.color.setHex(fault === 'crank' ? 0xef4444 : 0xf97316);
    });
  };

  // 18. Page 18: Fuel, Intake, Exhaust & Valved Muffler (BS6)
  Scenes.intakeExhaust = function (mgr) {
    mgr.setCamera([0.2, 2.2, 5.2], [0, 0.7, 0]);
    mgr.setHudInfo('Air, Fuel & Exhaust Flow + Valved Muffler (BS6)', 'Follow Air (blue), Fuel (green), and Exhaust (orange) through Throttle, 14.7:1 Catalyst, DPF, Resonator & Valved Exhaust.');

    var sportValveOpen = true;
    var throttle = 70;

    // Air path components
    var airFilter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), E.mat(0x38bdf8));
    airFilter.position.set(-2.2, 0.9, 0.7);
    var throttleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 16).rotateZ(Math.PI / 2), E.mat(0x94a3b8, { metalness: 0.8 }));
    throttleBody.position.set(-1.3, 0.9, 0.7);
    var manifold = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 0.5), E.mat(0x0284c7));
    manifold.position.set(-0.5, 0.9, 0.35);

    // Fuel tank + rail
    var tank = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.4, 0.7), E.mat(0x10b981));
    tank.position.set(-2.0, 0.4, -0.7);
    var rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 12).rotateZ(Math.PI / 2), E.mat(0x22c55e, { metalness: 0.7 }));
    rail.position.set(-0.3, 1.15, 0);

    // Engine
    var eng = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), E.mat(0x475569, { metalness: 0.6 }));
    eng.position.set(0.25, 0.7, 0);

    // Exhaust: Catalyst + Resonator + Valved Muffler
    var cat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.65, 20).rotateZ(Math.PI / 2), E.mat(0xf59e0b, { metalness: 0.7 }));
    cat.position.set(1.25, 0.5, -0.2);
    var muffler = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.48), E.mat(0x94a3b8, { metalness: 0.8 }));
    muffler.position.set(2.3, 0.5, -0.2);
    var flap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.24), E.mat(0xf43f5e));
    flap.position.set(2.72, 0.5, -0.2);

    mgr.scene.add(
      E.tagPart(airFilter, 'Air Filter', 'Stops dust/grit entering cylinders like sandpaper.'),
      E.tagPart(throttleBody, 'Drive-by-Wire Throttle (+ MAF)', 'ECU adjusts airflow based on pedal position; MAF measures air mass.'),
      E.tagPart(manifold, 'Intake Manifold', 'Long runners boost low-RPM torque; short runners help high-RPM power.'),
      E.tagPart(tank, 'Fuel Tank + Pump (3–6 bar)', 'Baffled tank with EVAP vapour trap and electric lift pump.'),
      E.tagPart(rail, 'Fuel Rail & Electronic Injectors', 'Open for milliseconds to maintain ideal 14.7:1 air-fuel ratio.'),
      E.tagPart(eng, 'Combustion Chamber', 'Burns air + fuel; O2 sensors before and after catalyst steer mixture.'),
      E.tagPart(cat, 'Three-Way Catalyst / BS6 DPF', 'Pt/Pd/Rh honeycomb converts CO, HC & NOx into CO2, H2O & N2.'),
      E.tagPart(muffler, 'Resonator & Valved Muffler', 'Resonator kills cruise drone; flap opens in Sport mode for freer flow.'),
      flap
    );

    var airPipe = E.makePipe([[-2.2, 0.9, 0.7], [-1.3, 0.9, 0.7], [-0.5, 0.9, 0.35], [0.25, 0.85, 0]], 0.045, 0x38bdf8, 0.35);
    var fuelPipe = E.makePipe([[-2.0, 0.4, -0.7], [-0.8, 1.15, 0], [0.25, 1.0, 0]], 0.03, 0x10b981, 0.4);
    var exhPipe = E.makePipe([[0.25, 0.55, 0], [1.25, 0.5, -0.2], [2.3, 0.5, -0.2], [2.95, 0.5, -0.2]], 0.055, 0xf97316, 0.35);
    mgr.scene.add(airPipe.mesh, fuelPipe.mesh, exhPipe.mesh);

    var dots = [].concat(
      E.makeFlowDots(airPipe.curve, 8, 0x38bdf8, 0.05),
      E.makeFlowDots(fuelPipe.curve, 6, 0x10b981, 0.04),
      E.makeFlowDots(exhPipe.curve, 9, 0xf97316, 0.055)
    );
    dots.forEach(function (d) { mgr.scene.add(d.mesh); });

    var tele = mgr.addTelemetryGrid([
      { key: 'afr', label: 'Target AFR', value: '14.7 : 1' },
      { key: 'valve', label: 'Exhaust Valve', value: 'OPEN (Sport)' },
      { key: 'bs6', label: 'BS6 Status', value: 'Catalyst Active' }
    ]);

    mgr.addButtonGroup('Valved Exhaust Flap', [
      { label: 'Sport (Open / Loud)', value: 'open' },
      { label: 'Comfort (Closed / Quiet)', value: 'closed' }
    ], 'open', function (v) {
      sportValveOpen = v === 'open';
      tele.valve.textContent = sportValveOpen ? 'OPEN (Free Flow)' : 'CLOSED (Quiet)';
    });
    mgr.addSlider('Throttle Opening', 15, 100, 5, 70, '%', function (v) { throttle = v; });

    mgr.onUpdate(function (dt, t) {
      flap.rotation.y = sportValveOpen ? Math.PI / 2 : 0;
      var rate = 0.25 + (throttle / 100) * 0.65;
      dots.forEach(function (d) {
        d.mesh.position.copy(d.curve.getPointAt((d.offset + t * rate) % 1));
      });
    });
  };

  // 19. Page 19: Physics of Driving (KE, Centripetal, Hydroplaning)
  Scenes.drivingPhysics = function (mgr) {
    mgr.setCamera([0, 3.8, 5.2], [0, 0.5, 0]);
    mgr.setHudInfo('Driving Physics: KE = ½mv² & Centripetal F = mv²/r', 'Increase speed to watch Kinetic Energy grow 4x/9x, or exceed the circular turn friction limit (μ) and slide off!');

    var speedKmh = 60;
    var mu = 0.8;
    var radius = 2.0;

    // Circular cornering track
    var track = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.35, 48).rotateX(-Math.PI / 2),
      E.mat(0x334155, { side: THREE.DoubleSide })
    );
    track.position.y = 0.01;
    mgr.scene.add(track);

    // Scaled mini car orbiting track
    var miniCar = E.makeCarBody({ style: 'coupe', length: 0.9, width: 0.42, wheelbase: 0.55, clearance: 0.04, color: 0x38bdf8 });
    mgr.scene.add(miniCar);

    var centArrow = E.makeArrow(0x10b981, 0.7);
    mgr.scene.add(centArrow);

    // 3D KE bar beside track (shows relative energy 1x, 4x, 9x)
    var keBar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.0, 0.35), E.mat(0xf97316));
    keBar.position.set(-2.9, 0.5, 0);
    mgr.scene.add(E.tagPart(keBar, 'Kinetic Energy Bar (½mv²)', 'Doubling speed quadruples (4×) the kinetic energy brakes must dissipate.'));

    var tele = mgr.addTelemetryGrid([
      { key: 'ke', label: 'KE (1,300 kg)', value: '181 kJ' },
      { key: 'vmax', label: 'Max Turn (r=50m)', value: '71 km/h' },
      { key: 'status', label: 'Cornering', value: 'Gripping' }
    ]);

    function updateStats() {
      var v = speedKmh / 3.6;
      var ke = 0.5 * 1300 * v * v / 1000;
      var vmaxMs = Math.sqrt(mu * 9.81 * 50);
      var vmaxKmh = vmaxMs * 3.6;
      tele.ke.textContent = Math.round(ke) + ' kJ';
      tele.vmax.textContent = Math.round(vmaxKmh) + ' km/h';

      var barH = Math.max(0.15, (ke / 850) * 2.5);
      keBar.scale.y = barH;
      keBar.position.y = barH * 0.5;

      var sliding = speedKmh > vmaxKmh;
      tele.status.textContent = sliding ? 'SLIDING! (> μmg)' : 'Gripping';
      tele.status.style.color = sliding ? '#f43f5e' : '#10b981';
      track.material.color.setHex(mu < 0.3 ? 0xbae6fd : mu < 0.6 ? 0x1e3a8a : 0x334155);
    }

    mgr.addSlider('Car Speed', 20, 120, 5, 60, ' km/h', function (v) { speedKmh = v; updateStats(); });
    mgr.addButtonGroup('Road Friction (μ)', [
      { label: 'Dry (0.8)', value: '0.8' },
      { label: 'Wet (0.4)', value: '0.4' },
      { label: 'Snow (0.2)', value: '0.2' },
      { label: 'Ice (0.1)', value: '0.1' }
    ], '0.8', function (v) { mu = parseFloat(v); updateStats(); });

    updateStats();
    var theta = 0;
    var slideOffset = 0;
    mgr.onUpdate(function (dt) {
      var vmaxKmh = Math.sqrt(mu * 9.81 * 50) * 3.6;
      var sliding = speedKmh > vmaxKmh;
      theta += dt * (speedKmh / 45);
      slideOffset += ((sliding ? 0.85 : 0) - slideOffset) * dt * 2.5;

      var r = radius + slideOffset;
      var x = Math.cos(theta) * r;
      var z = Math.sin(theta) * r;
      miniCar.position.set(x, 0.02, z);
      miniCar.rotation.y = -theta;

      var inward = new THREE.Vector3(-x, 0, -z).normalize();
      centArrow.position.set(x, 0.25, z);
      centArrow.setDirection(inward);
      centArrow.setColor(sliding ? 0xef4444 : 0x10b981);
    });
  };

  // 20. Page 20: Passive Safety & 360° ADAS Sensors
  Scenes.safetyAdas = function (mgr) {
    mgr.setCamera([4.6, 3.3, 5.0], [0, 0.65, 0]);
    mgr.setHudInfo('Crumple Zones, Rigid Safety Cell & ADAS Sensors', 'Trigger a Crash Test to see Front Crumple Zone energy absorption, or toggle 360° Radar/Camera/Ultrasonic ADAS cones.');

    var showAdas = true;
    var crashMode = false;
    var crashT = 0;

    var root = new THREE.Group();
    mgr.scene.add(root);

    // Rigid safety cell
    var cell = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.92, 1.85), E.mat(0xec4899, { transparent: true, opacity: 0.45 }));
    cell.position.set(0, 0.72, -0.05);
    root.add(E.tagPart(cell, 'Rigid Safety Cell', 'Pillars, floor & side beams stay intact while seatbelts & airbags protect occupants.'));

    // Front & rear crumple zones
    var frontCrumple = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.5, 1.05), E.mat(0x10b981, { transparent: true, opacity: 0.65 }));
    frontCrumple.position.set(0, 0.52, 1.42);
    var rearCrumple = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.5, 0.85), E.mat(0x10b981, { transparent: true, opacity: 0.65 }));
    rearCrumple.position.set(0, 0.52, -1.42);
    root.add(
      E.tagPart(frontCrumple, 'Front Crumple Zone', 'Deliberately folds to stretch crash time (F = Δp / Δt) and cut peak force.'),
      E.tagPart(rearCrumple, 'Rear Crumple Zone', 'Absorbs rear-impact energy away from passengers.')
    );

    // Airbags inside cell (hidden until crash)
    var airbag = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), E.mat(0xf8fafc));
    airbag.position.set(-0.32, 0.82, 0.55);
    airbag.visible = false;
    root.add(airbag);

    // ADAS sensor cones
    var adasGroup = new THREE.Group();
    root.add(adasGroup);

    function makeCone(r, h, color, pos, rotX, rotZ, title, detail) {
      var c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24, 1, true), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
      c.position.set(pos[0], pos[1], pos[2]);
      c.rotation.x = rotX || 0;
      c.rotation.z = rotZ || 0;
      adasGroup.add(E.tagPart(c, title, detail));
    }
    makeCone(0.45, 2.8, 0x10b981, [0, 0.55, 3.35], -Math.PI / 2, 0, 'Long-Range Radar (150–200m)', 'Powers Adaptive Cruise Control & Automatic Emergency Braking (AEB).');
    makeCone(0.85, 2.2, 0xf59e0b, [0, 1.05, 1.9], -Math.PI / 2, 0, 'Front Camera', 'Detects lane markings, pedestrians and traffic signs.');
    makeCone(0.55, 1.4, 0xf43f5e, [-1.1, 0.55, -2.0], Math.PI / 2, -0.45, 'Rear Corner Radar (Left)', 'Blind-spot monitoring & rear cross-traffic alert.');
    makeCone(0.55, 1.4, 0xf43f5e, [1.1, 0.55, -2.0], Math.PI / 2, 0.45, 'Rear Corner Radar (Right)', 'Blind-spot monitoring & rear cross-traffic alert.');

    var tele = mgr.addTelemetryGrid([
      { key: 'mode', label: 'Active View', value: 'Safety + ADAS' },
      { key: 'bag', label: 'Airbag Deploy', value: '20–40 ms' }
    ]);

    mgr.addButtonGroup('Simulation Mode', [
      { label: 'ADAS 360° Sensors', value: 'adas' },
      { label: 'Run Crash Crumple Test', value: 'crash' },
      { label: 'Reset Body', value: 'reset' }
    ], 'adas', function (v) {
      if (v === 'adas') { showAdas = true; crashMode = false; crashT = 0; tele.mode.textContent = 'ADAS Sensor Field'; }
      if (v === 'crash') { showAdas = false; crashMode = true; crashT = 0; tele.mode.textContent = 'IMPACT ABSORPTION!'; }
      if (v === 'reset') { showAdas = true; crashMode = false; crashT = 0; tele.mode.textContent = 'Reset'; }
    });

    mgr.onUpdate(function (dt) {
      adasGroup.visible = showAdas;
      if (crashMode) {
        crashT = Math.min(1, crashT + dt * 1.4);
        frontCrumple.scale.z = 1 - crashT * 0.55;
        frontCrumple.position.z = 1.42 - crashT * 0.28;
        frontCrumple.material.color.setHex(crashT > 0.3 ? 0xf97316 : 0x10b981);
        airbag.visible = crashT > 0.25;
      } else {
        frontCrumple.scale.z = 1;
        frontCrumple.position.z = 1.42;
        frontCrumple.material.color.setHex(0x10b981);
        airbag.visible = false;
      }
    });
  };

  // 21. Page 21: Performance, Tuning & All Powertrain Types
  Scenes.powertrainTuning = function (mgr) {
    mgr.setCamera([4.2, 2.8, 4.4], [0, 0.65, 0]);
    mgr.setHudInfo('Powertrain Architectures & Stage 1/2 Tuning', 'Compare ICE, CNG, Mild/Strong/Plug-in Hybrid, BEV, and Hydrogen FCEV hardware layouts in 3D!');

    var pType = 'strong_hybrid';
    var stage = 0;
    var root = new THREE.Group();
    mgr.scene.add(root);

    var tele = mgr.addTelemetryGrid([
      { key: 'pwr', label: 'Output', value: '150 PS' },
      { key: 'ptw', label: 'Power/Weight', value: '88 W/kg' },
      { key: 'arch', label: 'Architecture', value: 'Strong Hybrid' }
    ]);

    function build() {
      while (root.children.length) root.remove(root.children[0]);
      root.add(E.makeCarBody({ style: 'sedan', xray: true, color: 0x334155 }));

      var hasIce = pType !== 'ev' && pType !== 'fcev';
      var hasMotor = pType !== 'ice' && pType !== 'cng';
      var hasBigBatt = pType === 'phev' || pType === 'ev';

      if (hasIce) {
        var ice = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.6), E.mat(stage > 0 ? 0xf43f5e : 0xf97316));
        ice.position.set(0, 0.55, 1.3);
        root.add(E.tagPart(ice, 'Combustion Engine' + (stage > 0 ? ' (Stage ' + stage + ' Tuned)' : ''), 'Stage 1 adds +15–30% via ECU map; Stage 2 adds hardware downpipe & intercooler.'));
      }
      if (hasMotor) {
        var em = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 20).rotateZ(Math.PI / 2), E.mat(0x38bdf8));
        em.position.set(0, 0.45, pType === 'ev' ? 1.2 : 0.75);
        root.add(E.tagPart(em, 'Electric Motor-Generator', 'Delivers instant torque from 0 rpm and recovers braking energy.'));
      }
      if (pType === 'cng') {
        var cngTank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.0, 20).rotateZ(Math.PI / 2), E.mat(0x10b981));
        cngTank.position.set(0, 0.58, -1.55);
        root.add(E.tagPart(cngTank, 'CNG 200-bar Cylinder', 'Stores compressed natural gas in boot; low running cost, cleaner burn.'));
      }
      if (pType === 'fcev') {
        var stack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.65), E.mat(0x22d3ee));
        stack.position.set(0, 0.55, 1.25);
        var h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.1, 18).rotateZ(Math.PI / 2), E.mat(0xa855f7));
        h2.position.set(0, 0.45, -1.2);
        root.add(E.tagPart(stack, 'Hydrogen Fuel-Cell Stack', 'Reacts 700-bar H2 + O2 → electricity + water only.'), h2);
      }
      if (hasBigBatt || pType === 'strong_hybrid' || pType === 'mild_hybrid') {
        var battLen = hasBigBatt ? 1.9 : 0.65;
        var batt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, battLen), E.mat(0x10b981));
        batt.position.set(0, 0.26, hasBigBatt ? 0 : -0.8);
        root.add(E.tagPart(batt, hasBigBatt ? 'High-Voltage Li-Ion Pack' : 'Hybrid Battery (48V / NiMH)', 'Stores electrical energy for motor assist or pure EV driving.'));
      }

      var basePs = pType === 'ev' ? 204 : pType === 'cng' ? 105 : 150;
      var tunedPs = Math.round(basePs * (1 + stage * 0.2));
      var mass = pType === 'ev' ? 1650 : pType === 'phev' ? 1580 : 1250;
      tele.pwr.textContent = tunedPs + ' PS';
      tele.ptw.textContent = Math.round((tunedPs * 735.5) / mass) + ' W/kg';
      tele.arch.textContent = pType.replace('_', ' ').toUpperCase();
    }

    mgr.addButtonGroup('Powertrain Type', [
      { label: 'Petrol/Diesel', value: 'ice' },
      { label: 'CNG', value: 'cng' },
      { label: 'Mild Hybrid', value: 'mild_hybrid' },
      { label: 'Strong Hybrid', value: 'strong_hybrid' },
      { label: 'PHEV', value: 'phev' },
      { label: 'EV', value: 'ev' },
      { label: 'Hydrogen FCEV', value: 'fcev' }
    ], 'strong_hybrid', function (v) { pType = v; build(); });

    mgr.addButtonGroup('ECU Tuning Stage', [
      { label: 'Stock', value: '0' },
      { label: 'Stage 1 (+20%)', value: '1' },
      { label: 'Stage 2 (+40%)', value: '2' }
    ], '0', function (v) { stage = parseInt(v, 10); build(); });

    build();
  };

  // 22. Page 22: EV Skateboard Platform, Battery, Motor & Regen
  Scenes.evPlatform = function (mgr) {
    mgr.setCamera([3.8, 2.8, 4.2], [0, 0.5, 0]);
    mgr.setHudInfo('EV Skateboard: Battery, BMS, Inverter, Motor & Regen', 'Switch between Driving (Orange), Regenerative Braking (Green), and DC Fast Charging (Cyan) energy flows.');

    var evMode = 'drive';

    // Skateboard chassis
    var pack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 2.2), E.mat(0x10b981, { metalness: 0.4 }));
    pack.position.set(0, 0.3, 0);
    var bms = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.35), E.mat(0xf59e0b));
    bms.position.set(0, 0.44, 0.9);
    var inverter = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.35), E.mat(0xf97316));
    inverter.position.set(0, 0.55, -0.95);
    var motor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 24).rotateZ(Math.PI / 2), E.mat(0x38bdf8, { metalness: 0.8 }));
    motor.position.set(0, 0.34, -1.35);
    var chargePort = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), E.mat(0x22d3ee));
    chargePort.position.set(-0.78, 0.65, 1.35);

    mgr.scene.add(
      E.tagPart(pack, 'Li-Ion Battery Pack (300–800V)', 'NMC/LFP cells with liquid cooling plates keeping 20–40°C.'),
      E.tagPart(bms, 'Battery Management System (BMS)', 'Monitors every cell voltage/temp, balances cells & estimates SoC/SoH.'),
      E.tagPart(inverter, 'Inverter (DC → 3-Phase AC)', 'Controls motor speed (frequency) and torque (current).'),
      E.tagPart(motor, '3-Phase Electric Motor + Reduction Gear', 'Full torque from 0 rpm up to 15,000+ rpm with single-speed gear.'),
      E.tagPart(chargePort, 'AC / DC Charge Port', 'AC goes via on-board charger (3.3–11 kW); DC fast bypasses straight to pack (30–250+ kW).')
    );

    [[-0.9, 0.34, 1.35], [0.9, 0.34, 1.35], [-0.9, 0.34, -1.35], [0.9, 0.34, -1.35]].forEach(function (p) {
      var w = E.makeWheel({ radius: 0.34, width: 0.22 });
      w.position.set(p[0], p[1], p[2]);
      mgr.scene.add(w);
    });

    var driveCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.38, 0.5), new THREE.Vector3(0, 0.55, -0.95), new THREE.Vector3(0, 0.34, -1.35)]);
    var regenCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.34, -1.35), new THREE.Vector3(0, 0.55, -0.95), new THREE.Vector3(0, 0.38, 0.5)]);
    var chargeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.78, 0.65, 1.35), new THREE.Vector3(-0.2, 0.42, 0.9), new THREE.Vector3(0, 0.35, 0)]);

    var driveDots = E.makeFlowDots(driveCurve, 8, 0xf97316, 0.065);
    var regenDots = E.makeFlowDots(regenCurve, 8, 0x10b981, 0.065);
    var chargeDots = E.makeFlowDots(chargeCurve, 8, 0x38bdf8, 0.065);
    driveDots.concat(regenDots, chargeDots).forEach(function (d) { mgr.scene.add(d.mesh); });

    var tele = mgr.addTelemetryGrid([
      { key: 'flow', label: 'Energy Flow', value: 'Battery → Motor' },
      { key: 'temp', label: 'Cell Temp', value: '28 °C (Optimal)' }
    ]);

    mgr.addButtonGroup('EV Operating Mode', [
      { label: 'Driving (Power)', value: 'drive' },
      { label: 'Regen Braking (65%)', value: 'regen' },
      { label: 'DC Fast Charging', value: 'charge' }
    ], 'drive', function (v) {
      evMode = v;
      tele.flow.textContent = v === 'drive' ? 'Battery → Motor' : v === 'regen' ? 'Motor → Battery!' : 'Charger → Pack (DC)';
    });

    mgr.onUpdate(function (dt, t) {
      driveDots.forEach(function (d) { d.mesh.visible = evMode === 'drive'; d.mesh.position.copy(d.curve.getPointAt((d.offset + t * 0.6) % 1)); });
      regenDots.forEach(function (d) { d.mesh.visible = evMode === 'regen'; d.mesh.position.copy(d.curve.getPointAt((d.offset + t * 0.6) % 1)); });
      chargeDots.forEach(function (d) { d.mesh.visible = evMode === 'charge'; d.mesh.position.copy(d.curve.getPointAt((d.offset + t * 0.7) % 1)); });
    });
  };

  // 23. Page 23: Advanced Automotive Engineering (FEA, CFD, Ackermann, Autonomy)
  Scenes.advancedEngineering = function (mgr) {
    mgr.setCamera([4.4, 2.8, 4.6], [0, 0.65, 0]);
    mgr.setHudInfo('CFD, FEA Mesh, Ackermann Steering & Autonomous Loop', 'Switch between Finite Element Analysis (FEA) mesh, CFD airflow, Ackermann wheel angles, and SAE Level 4/5 Lidar/Perception!');

    var mode = 'fea';
    var steer = 24;
    var root = new THREE.Group();
    mgr.scene.add(root);

    var tele = mgr.addTelemetryGrid([
      { key: 'lab', label: 'Discipline', value: 'FEA Stress Mesh' },
      { key: 'metric', label: 'Key Insight', value: 'Stiff Safety Cell' }
    ]);

    var lidarRing = null;
    function build() {
      while (root.children.length) root.remove(root.children[0]);
      lidarRing = null;

      if (mode === 'fea') {
        tele.lab.textContent = 'FEA (Finite Element)';
        tele.metric.textContent = 'Optimised Stiffness';
        var wireCar = new THREE.Mesh(
          new THREE.BoxGeometry(1.72, 0.72, 4.1, 10, 4, 18),
          new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true })
        );
        wireCar.position.y = 0.65;
        root.add(E.tagPart(wireCar, 'FEA Structural Mesh', 'Splits body into thousands of elements to predict crash deformation & stiffness.'));
      } else if (mode === 'ackermann') {
        tele.lab.textContent = 'Ackermann Geometry';
        tele.metric.textContent = 'Inner > Outer Angle';
        var frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 3.0), E.mat(0x334155));
        frame.position.y = 0.34;
        root.add(frame);
        var rad = (steer * Math.PI) / 180;
        var fl = E.makeWheel({ radius: 0.34, width: 0.22 });
        fl.position.set(-0.85, 0.34, 1.3);
        fl.rotation.y = rad * 1.22; // inner wheel turns sharper!
        var fr = E.makeWheel({ radius: 0.34, width: 0.22 });
        fr.position.set(0.85, 0.34, 1.3);
        fr.rotation.y = rad * 0.85;
        var rl = E.makeWheel({ radius: 0.34, width: 0.22 }); rl.position.set(-0.85, 0.34, -1.3);
        var rr = E.makeWheel({ radius: 0.34, width: 0.22 }); rr.position.set(0.85, 0.34, -1.3);
        root.add(E.tagPart(fl, 'Inner Front Wheel (Sharper Turn)', 'Ackermann geometry turns the inner wheel further so both follow concentric circles.'),
          E.tagPart(fr, 'Outer Front Wheel', 'Follows larger turning radius without tyre scrub.'), rl, rr);
      } else if (mode === 'auto') {
        tele.lab.textContent = 'Autonomous (SAE L4/L5)';
        tele.metric.textContent = 'Sense→Perceive→Plan→Act';
        root.add(E.makeCarBody({ style: 'suv', color: 0x0f172a }));
        var roofSensor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 20), E.mat(0x38bdf8));
        roofSensor.position.set(0, 1.48, -0.1);
        lidarRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.03, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65 }));
        lidarRing.position.y = 0.3;
        root.add(E.tagPart(roofSensor, 'Roof LiDAR + Camera Array', 'Feeds Sense → Perceive → Predict/Plan → Control loop many times per second.'), lidarRing);
      } else {
        tele.lab.textContent = 'CFD (Fluid Dynamics)';
        tele.metric.textContent = 'Cd = 0.26 Simulation';
        root.add(E.makeCarBody({ style: 'coupe', color: 0x2563eb }));
      }
    }

    mgr.addButtonGroup('Engineering Module', [
      { label: 'FEA Mesh', value: 'fea' },
      { label: 'Ackermann Steer', value: 'ackermann' },
      { label: 'Autonomous LiDAR', value: 'auto' },
      { label: 'CFD Aero', value: 'cfd' }
    ], 'fea', function (v) { mode = v; build(); });

    mgr.addSlider('Steering Angle (Ackermann)', 5, 35, 2, 24, '°', function (v) {
      steer = v;
      if (mode === 'ackermann') build();
    });

    build();
    mgr.onUpdate(function (dt, t) {
      if (lidarRing) {
        var s = 0.35 + ((t * 0.7) % 1) * 1.1;
        lidarRing.scale.set(s, s, 1);
        lidarRing.material.opacity = 1 - ((t * 0.7) % 1);
      }
    });
    };
})();