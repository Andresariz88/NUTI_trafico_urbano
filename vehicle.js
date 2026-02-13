const DIRECTIONS = ['N', 'S', 'E', 'W'];

class Vehicle {
  constructor(id, row, col, direction) {
    this.id = id;
    this.row = row;
    this.col = col;
    this.direction = direction;      // 'N' | 'S' | 'E' | 'W'
    this.state = 'moving';          // 'moving' | 'stopped'
  }
}

module.exports = {
  Vehicle,
  DIRECTIONS,
};
