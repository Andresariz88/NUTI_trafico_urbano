const { Vehicle, DIRECTIONS } = require('./vehicle');

function randomDirection() {
  const idx = Math.floor(Math.random() * DIRECTIONS.length);
  return DIRECTIONS[idx];
}

function createRandomVehicles(grid, numVehicles) {
  const vehicles = [];
  let created = 0;
  const maxAttempts = numVehicles * 20; // para evitar loops infinitos

  let attempts = 0;
  while (created < numVehicles && attempts < maxAttempts) {
    attempts++;

    const row = Math.floor(Math.random() * grid.rows);
    const col = Math.floor(Math.random() * grid.cols);
    if (!grid.isTransitable(row, col)) continue;

    const direction = randomDirection();
    if (!grid.canEnter(row, col, direction)) continue;

    const v = new Vehicle(created, row, col, direction);
    grid.enterCell(v, row, col);
    vehicles.push(v);
    created++;
  }

  if (created < numVehicles) {
    console.warn(
      `Solo se pudieron crear ${created} vehículos de ${numVehicles} (rejilla muy llena o pocos espacios transitables).`,
    );
  }

  return vehicles;
}

module.exports = {
  createRandomVehicles,
};
