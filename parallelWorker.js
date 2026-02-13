const { parentPort } = require('worker_threads');

function nextPosition(row, col, direction) {
  if (direction === 'N') return { row: row - 1, col };
  if (direction === 'S') return { row: row + 1, col };
  if (direction === 'E') return { row, col: col + 1 };
  if (direction === 'W') return { row, col: col - 1 };
  throw new Error(`Dirección inválida: ${direction}`);
}

function maybeChangeDirection(direction) {
  const r = Math.random();
  if (r < 0.6) return direction;
  const leftRight = r < 0.8 ? 'LEFT' : 'RIGHT';

  if (direction === 'N') {
    return leftRight === 'LEFT' ? 'W' : 'E';
  } else if (direction === 'S') {
    return leftRight === 'LEFT' ? 'E' : 'W';
  } else if (direction === 'E') {
    return leftRight === 'LEFT' ? 'N' : 'S';
  } else if (direction === 'W') {
    return leftRight === 'LEFT' ? 'S' : 'N';
  }
  return direction;
}

function isTransitable(gridInfo, row, col) {
  if (row < 0 || row >= gridInfo.rows || col < 0 || col >= gridInfo.cols) return false;
  const t = gridInfo.cellTypes[row][col];
  return t === 'ROAD' || t === 'INT';
}

function isIntersection(gridInfo, row, col) {
  if (row < 0 || row >= gridInfo.rows || col < 0 || col >= gridInfo.cols) return false;
  return gridInfo.cellTypes[row][col] === 'INT';
}

function buildLightMap(trafficLights) {
  const m = new Map();
  for (const tl of trafficLights) {
    m.set(`${tl.row},${tl.col}`, tl);
  }
  return m;
}

function getTrafficLight(lightMap, row, col) {
  return lightMap.get(`${row},${col}`) || null;
}

function computeProposals(data) {
  const { vehicles, gridInfo, trafficLights } = data;
  const lightMap = buildLightMap(trafficLights);
  const proposals = [];

  for (const v of vehicles) {
    // Caso intersección
    if (isIntersection(gridInfo, v.row, v.col)) {
      const options = [];
      options.push(v.direction);
      const left = maybeChangeDirection(v.direction);
      const right = maybeChangeDirection(v.direction);
      for (const d of [left, right]) {
        if (!options.includes(d)) options.push(d);
      }

      let chosen = null;
      for (const dir of options) {
        const { row: nr, col: nc } = nextPosition(v.row, v.col, dir);
        if (!isTransitable(gridInfo, nr, nc)) continue;

        const tl = getTrafficLight(lightMap, nr, nc);
        if (tl && !tl.allowsDirection) {
        }

        chosen = { id: v.id, move: true, newRow: nr, newCol: nc, newDirection: dir };
        break;
      }

      if (!chosen) {
        proposals.push({ id: v.id, move: false });
      } else {
        proposals.push(chosen);
      }

      continue;
    }

    // Caso normal
    const { row: nr, col: nc } = nextPosition(v.row, v.col, v.direction);
    if (!isTransitable(gridInfo, nr, nc)) {
      const newDir = maybeChangeDirection(v.direction);
      const alt = nextPosition(v.row, v.col, newDir);
      if (isTransitable(gridInfo, alt.row, alt.col)) {
        proposals.push({
          id: v.id,
          move: true,
          newRow: alt.row,
          newCol: alt.col,
          newDirection: newDir,
        });
      } else {
        proposals.push({ id: v.id, move: false });
      }
      continue;
    }

    // Puede intentar avanzar recto
    proposals.push({
      id: v.id,
      move: true,
      newRow: nr,
      newCol: nc,
      newDirection: v.direction,
    });
  }

  return proposals;
}

parentPort.on('message', (msg) => {
  if (msg.type === 'TICK') {
    const proposals = computeProposals(msg);
    parentPort.postMessage({ type: 'PROPOSALS', proposals });
  }
});
