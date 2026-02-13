const { loadGridFromFile } = require('./grid');
const { TrafficLight } = require('./trafficlight');
const { createRandomVehicles } = require('./initVehicles');
const { nextPosition, maybeChangeDirection } = require('./movement');
const fs = require('fs');

function buildTrafficLightMap(grid) {
  const lights = [];
  const lightByKey = new Map();

  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      if (grid.isIntersection(r, c)) {
        const tl = new TrafficLight(r, c);
        lights.push(tl);
        lightByKey.set(`${r},${c}`, tl);
      }
    }
  }

  return { lights, lightByKey };
}

function getTrafficLightAt(lightByKey, row, col) {
  return lightByKey.get(`${row},${col}`) || null;
}

function step(grid, vehicles, trafficLights, lightByKey) {
  for (const tl of trafficLights) {
    tl.update();
  }

  let movements = 0;

  for (const v of vehicles) {
    // Caso intersección
    if (grid.isIntersection(v.row, v.col)) {
      const options = [];

      options.push(v.direction);

      const left = maybeChangeDirection(v.direction);
      const right = maybeChangeDirection(v.direction);
      for (const d of [left, right]) {
        if (!options.includes(d)) options.push(d);
      }

      let moved = false;
      for (const dir of options) {
        const { row: nr, col: nc } = nextPosition(v.row, v.col, dir);
        if (!grid.isTransitable(nr, nc)) continue;

        const tl = getTrafficLightAt(lightByKey, nr, nc);
        if (tl && !tl.allowsDirection(dir)) continue;

        if (!grid.canEnter(nr, nc, dir)) continue;

        grid.leaveCell(v);
        v.direction = dir;
        grid.enterCell(v, nr, nc);
        v.state = 'moving';
        movements++;
        moved = true;
        break;
      }

      if (!moved) {
        v.state = 'stopped';
      }

      continue;
    }

    // Caso normal
    const { row: nr, col: nc } = nextPosition(v.row, v.col, v.direction);

    if (!grid.isTransitable(nr, nc)) {
      const newDir = maybeChangeDirection(v.direction);
      const alt = nextPosition(v.row, v.col, newDir);

      if (
        grid.isTransitable(alt.row, alt.col) &&
        grid.canEnter(alt.row, alt.col, newDir)
      ) {
        grid.leaveCell(v);
        v.direction = newDir;
        grid.enterCell(v, alt.row, alt.col);
        v.state = 'moving';
        movements++;
      } else {
        v.state = 'stopped';
      }

      continue;
    }

    const tl = getTrafficLightAt(lightByKey, nr, nc);
    if (tl && !tl.allowsDirection(v.direction)) {
      v.state = 'stopped';
      continue;
    }

    if (!grid.canEnter(nr, nc, v.direction)) {
      v.state = 'stopped';
      continue;
    }

    grid.leaveCell(v);
    grid.enterCell(v, nr, nc);
    v.state = 'moving';
    movements++;
  }

  const stopped = vehicles.filter(v => v.state === 'stopped').length;
  return { movements, stopped };
}


function runSimulation({
  gridFile = 'grid.txt',
  numVehicles = 10,
  numSteps = 100,
  metricsFile = 'traffic_metrics.csv',
}) {
  const grid = loadGridFromFile(gridFile);
  const { lights, lightByKey } = buildTrafficLightMap(grid);
  const vehicles = createRandomVehicles(grid, numVehicles);

  console.log(`Grid: ${grid.rows}x${grid.cols}`);
  console.log(`Semáforos: ${lights.length}`);
  console.log(`Vehículos iniciales: ${vehicles.length}`);

  const lines = [];
  lines.push('timestep,flow,stopped');

  const t0 = process.hrtime.bigint(); // inicio

  for (let t = 0; t < numSteps; t++) {
    const { movements, stopped } = step(grid, vehicles, lights, lightByKey);

    const flow = movements;
    lines.push(`${t},${flow},${stopped}`);

    if (t % 10 === 0) {
      console.log(`t=${t}: flow=${flow}, stopped=${stopped}`);
    }
  }

  const t1 = process.hrtime.bigint(); // fin
  const elapsedNs = t1 - t0;
  const elapsedMs = Number(elapsedNs) / 1e6;

  fs.writeFileSync(metricsFile, lines.join('\n'), 'utf-8');
  console.log(`Simulación terminada. Métricas guardadas en ${metricsFile}`);
  console.log(`Tiempo de ejecución secuencial: ${elapsedMs.toFixed(3)} ms`);

  return elapsedMs;
}

if (require.main === module) {
  runSimulation({
    gridFile: 'grid.txt',
    numVehicles: 200,
    numSteps: 500,
    metricsFile: 'traffic_metrics_big.csv',
  });
}


module.exports = {
  runSimulation,
};
