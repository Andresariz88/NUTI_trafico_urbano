const fs = require('fs');
const path = require('path');

const CELL_TYPES = {
  ROAD: 'ROAD',
  INTERSECTION: 'INT',
  BLOCK: 'BLOCK',
};

function parseCharToCellType(ch) {
  if (ch === '.') return CELL_TYPES.ROAD;
  if (ch === '+') return CELL_TYPES.INTERSECTION;
  if (ch === '#') return CELL_TYPES.BLOCK;
  throw new Error(`Caracter inválido en la rejilla: '${ch}'`);
}

function createEmptyCell(ch) {
  return {
    type: parseCharToCellType(ch),
    occupants: {
      NS: null,
      EW: null,
    },
  };
}

class Grid {
  constructor(cells) {
    this.cells = cells;
    this.rows = cells.length;
    this.cols = cells[0].length;
  }

  getCell(row, col) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return null;
    }
    return this.cells[row][col];
  }

  isTransitable(row, col) {
    const cell = this.getCell(row, col);
    if (!cell) return false;
    return cell.type === CELL_TYPES.ROAD || cell.type === CELL_TYPES.INTERSECTION;
  }

  isIntersection(row, col) {
    const cell = this.getCell(row, col);
    if (!cell) return false;
    return cell.type === CELL_TYPES.INTERSECTION;
  }

  // Saber si una celda tiene espacio para un vehículo que va en cierta dirección
  canEnter(row, col, direction) {
    const cell = this.getCell(row, col);
    if (!cell) return false;
    if (!this.isTransitable(row, col)) return false;

    const axis = direction === 'N' || direction === 'S' ? 'NS' : 'EW';
    return cell.occupants[axis] === null;
  }

  // Marcar que un vehículo entra a una celda
  enterCell(vehicle, row, col) {
    const cell = this.getCell(row, col);
    if (!cell) {
      throw new Error('enterCell: celda inválida');
    }
    const axis = vehicle.direction === 'N' || vehicle.direction === 'S' ? 'NS' : 'EW';

    if (cell.occupants[axis] && cell.occupants[axis].id !== vehicle.id) {
      throw new Error('enterCell: celda ya ocupada en ese eje');
    }
    cell.occupants[axis] = vehicle;
    vehicle.row = row;
    vehicle.col = col;
  }

  // Marcar que un vehículo sale de la celda actual
  leaveCell(vehicle) {
    const cell = this.getCell(vehicle.row, vehicle.col);
    if (!cell) return;
    const axis = vehicle.direction === 'N' || vehicle.direction === 'S' ? 'NS' : 'EW';
    if (cell.occupants[axis] && cell.occupants[axis].id === vehicle.id) {
      cell.occupants[axis] = null;
    }
  }
}

function loadGridFromFile(filename = 'grid.txt') {
  const fullPath = path.join(__dirname, filename);
  const content = fs.readFileSync(fullPath, 'utf-8');

  const lines = content
    .split('\n')
    .map(l => l.replace(/\r/g, ''))
    .filter(l => l.length > 0);

  if (lines.length === 0) {
    throw new Error('El archivo de rejilla está vacío');
  }

  const width = lines[0].length;
  for (const line of lines) {
    if (line.length !== width) {
      throw new Error('Todas las filas de la rejilla deben tener la misma longitud');
    }
  }

  const cells = lines.map(line =>
    Array.from(line).map(ch => createEmptyCell(ch)),
  );

  return new Grid(cells);
}

module.exports = {
  Grid,
  loadGridFromFile,
  CELL_TYPES,
};
