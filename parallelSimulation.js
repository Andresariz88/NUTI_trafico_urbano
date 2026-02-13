const fs = require('fs');
const os = require('os');
const path = require('path');
const { Worker } = require('worker_threads');

const { loadGridFromFile, CELL_TYPES } = require('./grid');
const { TrafficLight } = require('./trafficlight');
const { createRandomVehicles } = require('./initVehicles');

function buildTrafficLightObjects(grid) {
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

function buildGridInfo(grid) {
  const cellTypes = [];
  for (let r = 0; r < grid.rows; r++) {
    const row = [];
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.getCell(r, c);
      if (cell.type === CELL_TYPES.ROAD) row.push('ROAD');
      else if (cell.type === CELL_TYPES.INTERSECTION) row.push('INT');
      else row.push('BLOCK');
    }
    cellTypes.push(row);
  }
  return { rows: grid.rows, cols: grid.cols, cellTypes };
}

function serializeVehiclesForWorker(vehiclesSlice) {
  return vehiclesSlice.map(v => ({
    id: v.id,
    row: v.row,
    col: v.col,
    direction: v.direction,
    state: v.state,
  }));
}

function partition(array, parts) {
  const out = [];
  const n = array.length;
  const base = Math.floor(n / parts);
  let extra = n % parts;
  let idx = 0;
  for (let p = 0; p < parts; p++) {
    const size = base + (extra > 0 ? 1 : 0);
    extra = Math.max(0, extra - 1);
    out.push(array.slice(idx, idx + size));
    idx += size;
  }
  return out;
}

async function runParallelSimulation({
  gridFile = 'grid.txt',
  numVehicles = 100,
  numSteps = 1000,
  metricsFile = 'traffic_metrics_parallel.csv',
  numWorkers = Math.max(1, os.cpus().length - 1),
}) {
  const grid = loadGridFromFile(gridFile);
  const { lights, lightByKey } = buildTrafficLightObjects(grid);
  const vehicles = createRandomVehicles(grid, numVehicles);

  console.log(`Grid: ${grid.rows}x${grid.cols}`);
  console.log(`Semáforos: ${lights.length}`);
  console.log(`Vehículos iniciales: ${vehicles.length}`);
  console.log(`Workers: ${numWorkers}`);

  const gridInfo = buildGridInfo(grid);

  const metricsLines = ['timestep,flow,stopped'];

  // Crear workers
  const workerPath = path.join(__dirname, 'parallelWorker.js');
  const workers = [];
  for (let i = 0; i < numWorkers; i++) {
    workers.push(new Worker(workerPath));
  }

  const vehiclePartitions = partition(vehicles, numWorkers);

  function sendTickToWorker(worker, vehiclesSlice) {
    const msg = {
      type: 'TICK',
      vehicles: serializeVehiclesForWorker(vehiclesSlice),
      gridInfo,
      trafficLights: [],
    };

    return new Promise((resolve, reject) => {
      const handleMessage = (res) => {
        if (res.type === 'PROPOSALS') {
          worker.off('message', handleMessage);
          resolve(res.proposals);
        }
      };
      worker.on('message', handleMessage);
      worker.postMessage(msg);
    });
  }

  const t0 = process.hrtime.bigint();

  for (let t = 0; t < numSteps; t++) {
    // Actualizar semáforos en el main
    for (const tl of lights) {
      tl.update();
    }

    // Pedir propuestas en paralelo
    const promises = workers.map((w, idx) =>
      sendTickToWorker(w, vehiclePartitions[idx]),
    );
    const allProposals = await Promise.all(promises);
    const flatProposals = allProposals.flat();

    // Índice para acceder rápido a Vehicle real por id
    const vehicleById = new Map();
    for (const v of vehicles) {
      vehicleById.set(v.id, v);
    }

    let movements = 0;

    for (const p of flatProposals) {
      const v = vehicleById.get(p.id);
      if (!v) continue;

      if (!p.move) {
        v.state = 'stopped';
        continue;
      }

      const nr = p.newRow;
      const nc = p.newCol;
      const nd = p.newDirection;

      if (!grid.isTransitable(nr, nc)) {
        v.state = 'stopped';
        continue;
      }

      const tl = lightByKey.get(`${nr},${nc}`);
      if (tl && !tl.allowsDirection(nd)) {
        v.state = 'stopped';
        continue;
      }

      if (!grid.canEnter(nr, nc, nd)) {
        v.state = 'stopped';
        continue;
      }

      grid.leaveCell(v);
      v.direction = nd;
      grid.enterCell(v, nr, nc);
      v.state = 'moving';
      movements++;
    }

    const stopped = vehicles.filter(v => v.state === 'stopped').length;
    const flow = movements;
    metricsLines.push(`${t},${flow},${stopped}`);

    if (t % 10 === 0) {
      console.log(`t=${t}: flow=${flow}, stopped=${stopped}`);
    }
  }

  const t1 = process.hrtime.bigint();
  const elapsedNs = t1 - t0;
  const elapsedMs = Number(elapsedNs) / 1e6;

  fs.writeFileSync(metricsFile, metricsLines.join('\n'), 'utf-8');
  console.log(`Simulación paralela terminada. Métricas en ${metricsFile}`);
  console.log(`Tiempo de ejecución paralelo: ${elapsedMs.toFixed(3)} ms`);

  // Cerrar workers
  for (const w of workers) {
    w.terminate();
  }

  return elapsedMs;
}

if (require.main === module) {
  runParallelSimulation({
    gridFile: 'grid.txt',
    numVehicles: 200,
    numSteps: 500,
    metricsFile: 'traffic_metrics_parallel_big.csv',
    numWorkers: 2,
  }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  runParallelSimulation,
};
