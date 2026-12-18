window.GTA6 = window.GTA6 || {};

GTA6.Missions = (function () {
  const STORY = [
    {
      id: 0,
      title: 'Добро пожаловать в Леониду',
      desc: 'Доберись до фонтана Vice Plaza, забери стартовый кейс и вернись в убежище Ocean View.',
      reward: 1500,
      steps: [
        { type: 'goto', x: -70, z: -5, radius: 10, text: 'Подойди к фонтану в Vice Plaza' },
        { type: 'goto', x: 162, z: -165, radius: 10, text: 'Вернись в убежище Ocean View' }
      ]
    },
    {
      id: 1,
      title: 'Неоновый налёт',
      desc: 'Ограбь ювелирный Vice Gems, ликвидируй охрану и уйди от 3 звёзд полиции.',
      reward: 4000,
      steps: [
        { type: 'goto', x: 70, z: -165, radius: 10, text: 'Доберись до ювелирного Vice Gems' },
        { type: 'kill_group', x: 70, z: -165, count: 4, wanted: 3, text: 'Устрани 4 охранников у ювелирного' },
        { type: 'lose_wanted_goto', x: 162, z: -165, radius: 11, text: 'Сбрось полицию (уйди из поля зрения или Pay\'n\'Spray) и вернись в убежище' }
      ]
    },
    {
      id: 2,
      title: 'Портовые разборки',
      desc: 'Прорвись в Порт Вайс-Сити, разберись с картелем среди контейнеров и забери груз.',
      reward: 6500,
      steps: [
        { type: 'goto', x: 60, z: 245, radius: 12, text: 'Прибудь в доки Порта Вайс-Сити' },
        { type: 'kill_group', x: 60, z: 245, count: 6, wanted: 2, text: 'Зачисти порт от 6 бойцов картеля' },
        { type: 'goto', x: 162, z: -165, radius: 11, text: 'Доставь груз в убежище Ocean View' }
      ]
    },
    {
      id: 3,
      title: 'Шоссе ярости',
      desc: 'Перехвати конвой синдиката на Западном шоссе.',
      reward: 9000,
      steps: [
        { type: 'goto', x: -280, z: 40, radius: 14, text: 'Выезжай на Западную магистраль' },
        { type: 'kill_group', x: -280, z: -40, count: 6, wanted: 4, spawnSwat: true, text: 'Уничтожь охрану конвоя (6 бойцов)' },
        { type: 'lose_wanted_goto', x: 162, z: -165, radius: 11, text: 'Оторвись от 4 звёзд и вернись в убежище' }
      ]
    },
    {
      id: 4,
      title: 'Большой куш: Центральный Банк',
      desc: 'Финальное ограбление! Захвати хранилище Центрального Банка и уйди от 5 звёзд.',
      reward: 25000,
      steps: [
        { type: 'goto', x: -70, z: -275, radius: 12, text: 'Подъезжай ко входу Центрального Банка' },
        { type: 'kill_group', x: -70, z: -275, count: 8, wanted: 5, spawnSwat: true, text: 'Прорви оборону банка (8 бойцов спецназа)' },
        { type: 'lose_wanted_goto', x: 162, z: -165, radius: 12, text: 'Уйди от максимальной погони и вернись в убежище!' }
      ]
    }
  ];

  const RACE_CHECKPOINTS = [
    { x: -140, z: 180 },
    { x: 0, z: 180 },
    { x: 140, z: 180 },
    { x: 140, z: 40 },
    { x: 140, z: -100 },
    { x: 140, z: -240 },
    { x: 0, z: -240 },
    { x: -140, z: -240 },
    { x: -140, z: 220 }
  ];

  let activeMission = null; // { kind: 'story'|'race'|'vigilante', data, stepIdx, spawned, cpIdx }
  let completedStoryIds = [];
  let beaconGroup = null;
  let beaconCrystal = null;

  function initBeacon(scene) {
    if (beaconGroup) return;
    beaconGroup = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 55, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff2a85, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    beam.position.y = 27.5;
    beaconGroup.add(beam);

    beaconCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xff2a85, wireframe: false })
    );
    beaconCrystal.position.y = 5.5;
    beaconGroup.add(beaconCrystal);

    beaconGroup.visible = false;
    scene.add(beaconGroup);
  }

  function startStoryMission(id, game) {
    if (activeMission) {
      game.showBanner('Сначала заверши текущее задание!', '');
      return;
    }
    const m = STORY.find(s => s.id === id);
    if (!m) return;
    activeMission = { kind: 'story', data: m, stepIdx: 0, spawned: false };
    game.showBanner(m.title.toUpperCase(), 'Миссия началась');
    GTA6.Audio.playPickup();
  }

  function startStreetRace(game) {
    if (activeMission) {
      game.showBanner('Уже есть активное задание!', '');
      return;
    }
    activeMission = {
      kind: 'race',
      data: { title: 'Уличная гонка Vice Circuit', reward: 3500 },
      cpIdx: 0
    };
    game.showBanner('УЛИЧНАЯ ГОНКА', 'Проедь все 8 чекпоинтов как можно быстрее!');
    GTA6.Audio.playPickup();
  }

  function startVigilante(game) {
    if (activeMission) {
      game.showBanner('Уже есть активное задание!', '');
      return;
    }
    const spots = [
      { x: -120, z: 80 },
      { x: 80, z: 80 },
      { x: -310, z: -260 }
    ];
    const sp = spots[Math.floor(Math.random() * spots.length)];
    activeMission = {
      kind: 'vigilante',
      data: { title: 'Охота за бандой', reward: 2200, x: sp.x, z: sp.z },
      spawned: false
    };
    game.spawnEnemies(sp.x, sp.z, 5, false);
    activeMission.spawned = true;
    game.showBanner('ОХОТА ЗА БАНДОЙ', 'Ликвидируй 5 целей на маркере!');
  }

  function getTargetCoords() {
    if (!activeMission) {
      // Point to next uncompleted story mission start or Safe House
      const next = STORY.find(m => !completedStoryIds.includes(m.id));
      if (next && next.steps[0]) {
        return { x: next.steps[0].x, z: next.steps[0].z, color: 0xff2a85 };
      }
      return null;
    }
    if (activeMission.kind === 'story') {
      const step = activeMission.data.steps[activeMission.stepIdx];
      return step ? { x: step.x, z: step.z, color: 0xff2a85 } : null;
    }
    if (activeMission.kind === 'race') {
      const cp = RACE_CHECKPOINTS[activeMission.cpIdx];
      return cp ? { x: cp.x, z: cp.z, color: 0xff7b00 } : null;
    }
    if (activeMission.kind === 'vigilante') {
      return { x: activeMission.data.x, z: activeMission.data.z, color: 0xff2a85 };
    }
    return null;
  }

  function update(dt, timeSec, game) {
    // Update 3D beacon
    const tgt = getTargetCoords();
    if (beaconGroup) {
      if (tgt && activeMission) {
        beaconGroup.visible = true;
        beaconGroup.position.set(tgt.x, 0, tgt.z);
        beaconCrystal.rotation.y = timeSec * 2.4;
        beaconCrystal.position.y = 5.2 + Math.sin(timeSec * 3) * 0.7;
        beaconCrystal.material.color.setHex(tgt.color);
      } else {
        beaconGroup.visible = false;
      }
    }

    if (!activeMission) return;

    const px = game.player.x;
    const pz = game.player.z;

    if (activeMission.kind === 'story') {
      const step = activeMission.data.steps[activeMission.stepIdx];
      if (!step) return;
      const dist = Math.hypot(px - step.x, pz - step.z);

      if (step.type === 'goto') {
        if (dist <= step.radius) advanceStoryStep(game);
      } else if (step.type === 'kill_group') {
        if (!activeMission.spawned && dist < 85) {
          activeMission.spawned = true;
          game.spawnEnemies(step.x, step.z, step.count, !!step.spawnSwat);
          if (step.wanted) game.setWantedLevel(Math.max(game.wantedLevel, step.wanted));
        }
        if (activeMission.spawned && game.missionEnemiesAlive() === 0) {
          advanceStoryStep(game);
        }
      } else if (step.type === 'lose_wanted_goto') {
        if (game.wantedLevel === 0 && dist <= step.radius) {
          advanceStoryStep(game);
        }
      }
    } else if (activeMission.kind === 'race') {
      const cp = RACE_CHECKPOINTS[activeMission.cpIdx];
      if (Math.hypot(px - cp.x, pz - cp.z) < 16) {
        GTA6.Audio.playPickup();
        activeMission.cpIdx++;
        if (activeMission.cpIdx >= RACE_CHECKPOINTS.length) {
          const rew = activeMission.data.reward;
          game.addCash(rew);
          game.showBanner('ПОБЕДА В ГОНКЕ!', `+$${rew.toLocaleString()}`);
          activeMission = null;
        }
      }
    } else if (activeMission.kind === 'vigilante') {
      if (activeMission.spawned && game.missionEnemiesAlive() === 0) {
        const rew = activeMission.data.reward;
        game.addCash(rew);
        game.showBanner('БАНДА УСТРАНЕНА!', `+$${rew.toLocaleString()}`);
        activeMission = null;
      }
    }
  }

  function advanceStoryStep(game) {
    activeMission.stepIdx++;
    activeMission.spawned = false;
    GTA6.Audio.playPickup();
    if (activeMission.stepIdx >= activeMission.data.steps.length) {
      const m = activeMission.data;
      if (!completedStoryIds.includes(m.id)) completedStoryIds.push(m.id);
      game.addCash(m.reward);
      game.showBanner('МИССИЯ ВЫПОЛНЕНА!', `${m.title} • +$${m.reward.toLocaleString()}`);
      activeMission = null;
      game.saveGame(false);
    }
  }

  function getHUDInfo(game) {
    if (!activeMission) {
      const next = STORY.find(m => !completedStoryIds.includes(m.id));
      return {
        title: 'Свободная игра',
        desc: next
          ? `Открой телефон (Tab) чтобы начать миссию «${next.title}» или исследуй Вайс-Сити.`
          : 'Все сюжетные миссии пройдены! Устраивай хаос, гонки и охоту за бандами.'
      };
    }
    if (activeMission.kind === 'story') {
      const step = activeMission.data.steps[activeMission.stepIdx];
      let extra = '';
      if (step.type === 'kill_group' && activeMission.spawned) {
        extra = ` (Осталось врагов: ${game.missionEnemiesAlive()})`;
      } else if (step.type === 'lose_wanted_goto' && game.wantedLevel > 0) {
        extra = ' — Сначала сбрось звёзды розыска!';
      }
      return {
        title: activeMission.data.title,
        desc: step.text + extra
      };
    }
    if (activeMission.kind === 'race') {
      return {
        title: activeMission.data.title,
        desc: `Чекпоинт ${activeMission.cpIdx + 1} из ${RACE_CHECKPOINTS.length}`
      };
    }
    return {
      title: activeMission.data.title,
      desc: `Осталось целей: ${game.missionEnemiesAlive()}`
    };
  }

  function getCompletedIds() { return completedStoryIds; }
  function setCompletedIds(arr) { completedStoryIds = Array.isArray(arr) ? arr : []; }
  function cancelActive() { activeMission = null; }
  function getActive() { return activeMission; }

  return {
    STORY,
    initBeacon,
    startStoryMission,
    startStreetRace,
    startVigilante,
    getTargetCoords,
    update,
    getHUDInfo,
    getCompletedIds,
    setCompletedIds,
    cancelActive,
    getActive
  };
})();
