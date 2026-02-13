// movement.js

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

module.exports = {
  nextPosition,
  maybeChangeDirection,
};
