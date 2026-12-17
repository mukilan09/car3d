(function () {
  window.Auto3D = window.Auto3D || {};
  window.Auto3D.Scenes = window.Auto3D.Scenes || {};

  function mat(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: color,
      roughness: 0.42,
      metalness: 0.25
    }, opts || {}));
  }

  function tagPart(obj, title, detail) {
    obj.traverse(function (child) {
      if (child.isMesh) {
        child.userData.partTitle = title;
        child.userData.partDetail = detail;
      }
    });
    return obj;
  }

  function makeWheel(opts) {
    opts = opts || {};
    var r = opts.radius || 0.34;
    var w = opts.width || 0.22;
    var rimR = opts.rimRadius || r * 0.62;
    var grp = new THREE.Group();

    // Tyre carcass
    var tyreGeo = new THREE.CylinderGeometry(r, r, w, 32);
    tyreGeo.rotateZ(Math.PI / 2);
    var tyreMesh = new THREE.Mesh(tyreGeo, mat(opts.tyreColor || 0x1e222b, { roughness: 0.85, metalness: 0.08 }));
    tyreMesh.castShadow = true;
    grp.add(tyreMesh);

    // Sidewall bevel rings
    var ringGeo = new THREE.TorusGeometry(r * 0.84, (r - rimR) * 0.28, 12, 32);
    ringGeo.rotateY(Math.PI / 2);
    var leftRing = new THREE.Mesh(ringGeo, mat(0x252a34, { roughness: 0.8 }));
    leftRing.position.x = w * 0.42;
    var rightRing = leftRing.clone();
    rightRing.position.x = -w * 0.42;
    grp.add(leftRing, rightRing);

    // Alloy rim
    var rimGeo = new THREE.CylinderGeometry(rimR, rimR, w * 0.92, 24);
    rimGeo.rotateZ(Math.PI / 2);
    var rimMesh = new THREE.Mesh(rimGeo, mat(opts.rimColor || 0xcbd5e1, { roughness: 0.25, metalness: 0.8 }));
    grp.add(rimMesh);

    // 5 Spokes
    for (var i = 0; i < 5; i++) {
      var spoke = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.96, rimR * 1.75, 0.035),
        mat(0x94a3b8, { roughness: 0.25, metalness: 0.85 })
      );
      spoke.rotation.x = (i * Math.PI) / 5;
      grp.add(spoke);
    }

    // Center hub cap
    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.24, w * 1.02, 16).rotateZ(Math.PI / 2),
      mat(0xf97316, { roughness: 0.3, metalness: 0.6 })
    );
    grp.add(hub);

    if (opts.withBrake) {
      var disc = new THREE.Mesh(
        new THREE.CylinderGeometry(rimR * 0.82, rimR * 0.82, 0.03, 24).rotateZ(Math.PI / 2),
        mat(0x64748b, { roughness: 0.35, metalness: 0.85 })
      );
      disc.position.x = opts.side === 'left' ? -w * 0.22 : w * 0.22;
      grp.add(disc);
    }

    return tagPart(grp, opts.label || 'Wheel & Tyre', opts.detail || 'Transfers acceleration, braking and cornering forces via the contact patch.');
  }

  function makeCarBody(opts) {
    opts = opts || {};
    var style = opts.style || 'sedan';
    var length = opts.length || 4.4;
    var width = opts.width || 1.82;
    var clearance = opts.clearance != null ? opts.clearance : 0.17;
    var wheelbase = opts.wheelbase || 2.68;
    var color = opts.color || 0x2563eb;
    var transparentBody = !!opts.xray;

    var grp = new THREE.Group();
    var bodyMat = mat(color, {
      roughness: 0.32,
      metalness: 0.45,
      transparent: transparentBody,
      opacity: transparentBody ? 0.28 : 1.0
    });
    var glassMat = mat(0x38bdf8, {
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: transparentBody ? 0.25 : 0.58
    });

    var lowerH = style === 'suv' ? 0.58 : style === 'mpv' ? 0.56 : 0.46;
    var cabinH = style === 'suv' ? 0.54 : style === 'mpv' ? 0.62 : style === 'coupe' ? 0.38 : 0.44;
    var cabinLen = style === 'hatchback' ? length * 0.58 : style === 'suv' ? length * 0.62 : style === 'mpv' ? length * 0.70 : style === 'coupe' ? length * 0.42 : length * 0.48;
    var cabinOffsetZ = style === 'hatchback' ? -0.35 : style === 'mpv' ? -0.15 : style === 'suv' ? -0.28 : -0.1;

    // Lower hull
    var lower = new THREE.Mesh(new THREE.BoxGeometry(width, lowerH, length), bodyMat);
    lower.position.y = clearance + lowerH * 0.5 + 0.12;
    lower.castShadow = !transparentBody;
    grp.add(tagPart(lower, 'Lower Body Shell', 'Protects occupants, integrates bumpers, grille, and crumple zones.'));

    // Cabin / Greenhouse
    if (style !== 'convertible' || opts.roofUp) {
      var cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, cabinH, cabinLen), glassMat);
      cabin.position.set(0, clearance + lowerH + cabinH * 0.5 + 0.1, cabinOffsetZ);
      grp.add(tagPart(cabin, 'Cabin Greenhouse & Pillars', 'A, B, and C pillars support the roof around the passenger safety cell.'));

      // Roof cap
      var roof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.06, cabinLen * 0.88), bodyMat);
      roof.position.set(0, clearance + lowerH + cabinH + 0.11, cabinOffsetZ);
      grp.add(roof);
    } else {
      // Convertible windshield frame
      var wind = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.34, 0.08), glassMat);
      wind.position.set(0, clearance + lowerH + 0.24, 0.58);
      wind.rotation.x = -0.55;
      grp.add(wind);
    }

    // Front grille
    var grille = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.54, lowerH * 0.45, 0.06),
      mat(0x0f172a, { roughness: 0.5, metalness: 0.6 })
    );
    grille.position.set(0, clearance + lowerH * 0.45 + 0.1, length * 0.5 + 0.01);
    grp.add(tagPart(grille, 'Front Grille', 'Channels cooling airflow into the radiator and intercooler.'));

    // Headlights & Taillights
    [-1, 1].forEach(function (side) {
      var hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, 0.05),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      hl.position.set(side * width * 0.34, clearance + lowerH * 0.72 + 0.1, length * 0.5 + 0.01);
      grp.add(hl);

      var tl = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.11, 0.05),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      tl.position.set(side * width * 0.33, clearance + lowerH * 0.72 + 0.1, -length * 0.5 - 0.01);
      grp.add(tl);
    });

    // Optional spoiler
    if (opts.spoiler) {
      var wing = new THREE.Group();
      var blade = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, 0.04, 0.24), mat(0xf97316, { roughness: 0.3, metalness: 0.5 }));
      blade.position.set(0, clearance + lowerH + 0.28, -length * 0.46);
      blade.rotation.x = 0.18;
      var sL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.12), mat(0x1e293b));
      sL.position.set(-width * 0.26, clearance + lowerH + 0.18, -length * 0.46);
      var sR = sL.clone();
      sR.position.x = width * 0.26;
      wing.add(blade, sL, sR);
      grp.add(tagPart(wing, 'Rear Spoiler / Wing', 'Controls rear airflow separation, reducing lift and adding high-speed rear stability.'));
    }

    // Optional wheels
    if (opts.withWheels !== false) {
      var wheelR = style === 'suv' ? 0.39 : 0.33;
      var wheelW = 0.22;
      var track = opts.track || width * 0.92;
      var positions = [
        [-track * 0.5, wheelR, wheelbase * 0.5, 'left', 'Front Left Wheel'],
        [track * 0.5, wheelR, wheelbase * 0.5, 'right', 'Front Right Wheel'],
        [-track * 0.5, wheelR, -wheelbase * 0.5, 'left', 'Rear Left Wheel'],
        [track * 0.5, wheelR, -wheelbase * 0.5, 'right', 'Rear Right Wheel']
      ];
      positions.forEach(function (p) {
        var wh = makeWheel({ radius: wheelR, width: wheelW, side: p[3], label: p[4], withBrake: true });
        wh.position.set(p[0], p[1], p[2]);
        grp.add(wh);
      });
    }

    return grp;
  }

  function makeArrow(color, length) {
    var dir = new THREE.Vector3(0, 1, 0);
    return new THREE.ArrowHelper(dir, new THREE.Vector3(0, 0, 0), length || 1, color || 0x38bdf8, 0.22, 0.12);
  }

  function makeSpring(radius, height, turns, tubeRadius, color) {
    var pts = [];
    var steps = turns * 20;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var ang = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(ang) * radius, t * height, Math.sin(ang) * radius));
    }
    var curve = new THREE.CatmullRomCurve3(pts);
    var geo = new THREE.TubeGeometry(curve, steps, tubeRadius || 0.032, 8, false);
    return new THREE.Mesh(geo, mat(color || 0xf97316, { roughness: 0.3, metalness: 0.7 }));
  }

  function makeGear(teeth, radius, thickness, color) {
    var grp = new THREE.Group();
    var core = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, thickness, 28),
      mat(color || 0x94a3b8, { roughness: 0.3, metalness: 0.8 })
    );
    grp.add(core);
    var toothW = (Math.PI * 2 * radius) / (teeth * 2.2);
    for (var i = 0; i < teeth; i++) {
      var a = (i / teeth) * Math.PI * 2;
      var tooth = new THREE.Mesh(
        new THREE.BoxGeometry(toothW, thickness * 0.95, radius * 0.28),
        mat(color || 0x94a3b8, { roughness: 0.3, metalness: 0.8 })
      );
      tooth.position.set(Math.sin(a) * radius * 0.9, 0, Math.cos(a) * radius * 0.9);
      tooth.rotation.y = a;
      grp.add(tooth);
    }
    return grp;
  }

  function makePipe(points, radius, color, opacity) {
    var vectors = points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    var curve = new THREE.CatmullRomCurve3(vectors);
    var geo = new THREE.TubeGeometry(curve, Math.max(20, points.length * 10), radius || 0.05, 10, false);
    var material = mat(color || 0x38bdf8, {
      roughness: 0.35,
      metalness: 0.4,
      transparent: opacity != null && opacity < 1,
      opacity: opacity != null ? opacity : 1
    });
    return { mesh: new THREE.Mesh(geo, material), curve: curve };
  }

  function makeFlowDots(curve, count, color, size) {
    var dots = [];
    var geo = new THREE.SphereGeometry(size || 0.045, 8, 8);
    var m = new THREE.MeshBasicMaterial({ color: color || 0x38bdf8 });
    for (var i = 0; i < count; i++) {
      var mesh = new THREE.Mesh(geo, m);
      dots.push({ mesh: mesh, offset: i / count, curve: curve });
    }
    return dots;
  }

  function SceneManager(container, controlsEl, hudEl) {
    this.container = container;
    this.controlsEl = controlsEl;
    this.hudEl = hudEl;
    this.updaters = [];
    this.autoRotate = false;
    this.clock = new THREE.Clock();

    var w = container.clientWidth || 640;
    var h = container.clientHeight || 440;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090f1d);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 120);
    this.defaultCamPos = new THREE.Vector3(4.6, 2.7, 5.2);
    this.defaultTarget = new THREE.Vector3(0, 0.65, 0);
    this.camera.position.copy(this.defaultCamPos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.orbit = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.07;
    this.orbit.target.copy(this.defaultTarget);
    this.orbit.maxPolarAngle = Math.PI * 0.495;
    this.orbit.minDistance = 1.4;
    this.orbit.maxDistance = 24;

    // Studio lighting
    this.scene.add(new THREE.AmbientLight(0xdbeafe, 0.65));
    var keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(6, 9, 7);
    keyLight.castShadow = true;
    this.scene.add(keyLight);
    var rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rimLight.position.set(-7, 4, -6);
    this.scene.add(rimLight);
    var warmFill = new THREE.DirectionalLight(0xf97316, 0.25);
    warmFill.position.set(0, 2, -8);
    this.scene.add(warmFill);

    // Studio floor grid
    this.grid = new THREE.GridHelper(18, 36, 0x334155, 0x1e293b);
    this.scene.add(this.grid);

    // Raycaster for part click inspection
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    var self = this;
    this.renderer.domElement.addEventListener('click', function (ev) {
      var rect = self.renderer.domElement.getBoundingClientRect();
      self.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      self.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      self.raycaster.setFromCamera(self.pointer, self.camera);
      var hits = self.raycaster.intersectObjects(self.scene.children, true);
      for (var i = 0; i < hits.length; i++) {
        var ud = hits[i].object.userData;
        if (ud && ud.partTitle) {
          self.setHudInfo(ud.partTitle, ud.partDetail);
          break;
        }
      }
    });

    window.addEventListener('resize', function () { self.resize(); });
    this._animate();
  }

  SceneManager.prototype.setCamera = function (pos, target) {
    this.defaultCamPos.set(pos[0], pos[1], pos[2]);
    this.defaultTarget.set(target[0], target[1], target[2]);
    this.resetCamera();
  };

  SceneManager.prototype.resetCamera = function () {
    this.camera.position.copy(this.defaultCamPos);
    this.orbit.target.copy(this.defaultTarget);
    this.orbit.update();
  };

  SceneManager.prototype.toggleAutoRotate = function () {
    this.autoRotate = !this.autoRotate;
    this.orbit.autoRotate = this.autoRotate;
    this.orbit.autoRotateSpeed = 1.4;
    return this.autoRotate;
  };

  SceneManager.prototype.onUpdate = function (fn) {
    this.updaters.push(fn);
  };

  SceneManager.prototype.resize = function () {
    var w = this.container.clientWidth;
    var h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  SceneManager.prototype._animate = function () {
    var self = this;
    requestAnimationFrame(function () { self._animate(); });
    var dt = Math.min(this.clock.getDelta(), 0.05);
    var elapsed = this.clock.elapsedTime;
    for (var i = 0; i < this.updaters.length; i++) {
      this.updaters[i](dt, elapsed);
    }
    this.orbit.update();
    this.renderer.render(this.scene, this.camera);
  };

  SceneManager.prototype.setHudInfo = function (title, detail) {
    if (!this.hudEl) return;
    this.hudEl.innerHTML = '<strong>' + title + '</strong><br><span>' + detail + '</span>';
  };

  SceneManager.prototype.addTelemetryGrid = function (items) {
    var box = document.createElement('div');
    box.className = 'telemetry-grid';
    var refs = {};
    items.forEach(function (it) {
      var cell = document.createElement('div');
      cell.className = 'tele-box';
      cell.innerHTML = '<div class="lbl">' + it.label + '</div><div class="val">' + (it.value || '—') + '</div>';
      box.appendChild(cell);
      refs[it.key] = cell.querySelector('.val');
    });
    this.controlsEl.appendChild(box);
    return refs;
  };

  SceneManager.prototype.addSlider = function (label, min, max, step, initial, unit, onChange) {
    var grp = document.createElement('div');
    grp.className = 'control-group';
    var top = document.createElement('div');
    top.className = 'control-label';
    var valSpan = document.createElement('span');
    valSpan.className = 'control-val';
    valSpan.textContent = initial + (unit || '');
    top.innerHTML = '<span>' + label + '</span>';
    top.appendChild(valSpan);
    var input = document.createElement('input');
    input.type = 'range';
    input.min = min;
    input.max = max;
    input.step = step;
    input.value = initial;
    input.addEventListener('input', function () {
      var v = parseFloat(input.value);
      valSpan.textContent = v + (unit || '');
      onChange(v);
    });
    grp.appendChild(top);
    grp.appendChild(input);
    this.controlsEl.appendChild(grp);
    return input;
  };

  SceneManager.prototype.addButtonGroup = function (label, options, initialVal, onSelect) {
    var grp = document.createElement('div');
    grp.className = 'control-group';
    var lbl = document.createElement('div');
    lbl.className = 'control-label';
    lbl.textContent = label;
    var row = document.createElement('div');
    row.className = 'btn-row';
    var buttons = [];
    options.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (opt.value === initialVal ? ' active' : '');
      btn.textContent = opt.label;
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        onSelect(opt.value);
      });
      buttons.push(btn);
      row.appendChild(btn);
    });
    grp.appendChild(lbl);
    grp.appendChild(row);
    this.controlsEl.appendChild(grp);
    return grp;
  };

  window.Auto3D.Engine = {
    SceneManager: SceneManager,
    mat: mat,
    tagPart: tagPart,
    makeWheel: makeWheel,
    makeCarBody: makeCarBody,
    makeArrow: makeArrow,
    makeSpring: makeSpring,
    makeGear: makeGear,
    makePipe: makePipe,
    makeFlowDots: makeFlowDots
  };
})();
