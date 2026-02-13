const LIGHT_STATES = {
  NS_GREEN: 'NS_GREEN',  // Norte-Sur verde, Este-Oeste rojo
  EW_GREEN: 'EW_GREEN',  // Este-Oeste verde, Norte-Sur rojo
};

class TrafficLight {
  constructor(row, col, cycleLength = 10) {
    this.row = row;
    this.col = col;
    this.state = LIGHT_STATES.NS_GREEN;
    this.cycleLength = cycleLength;  // pasos por estado
    this.timer = 0;
  }

  update() {
    this.timer += 1;
    if (this.timer >= this.cycleLength) {
      this.timer = 0;
      this.state =
        this.state === LIGHT_STATES.NS_GREEN
          ? LIGHT_STATES.EW_GREEN
          : LIGHT_STATES.NS_GREEN;
    }
  }

  // Preguntar si un vehículo en cierta dirección tiene paso
  allowsDirection(direction) {
    if ((direction === 'N' || direction === 'S') && this.state === LIGHT_STATES.NS_GREEN) {
      return true;
    }
    if ((direction === 'E' || direction === 'W') && this.state === LIGHT_STATES.EW_GREEN) {
      return true;
    }
    return false;
  }
}

module.exports = {
  TrafficLight,
  LIGHT_STATES,
};
