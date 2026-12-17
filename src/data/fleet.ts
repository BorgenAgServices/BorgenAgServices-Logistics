export type FleetTruck = {
  id: string
  name: string
  defaultDriver: string | null
  isRotationTruck: boolean
  state: string
  color: 'muted'
  fuel: number | null
}

export type DefaultDriverAssignments = Record<string, string | null>

export const driverRoster = [
  'Dylan',
  'Ryan',
  'Wynand',
  'Ivan',
  'Eddie',
  'Garret',
  'Cameron',
  'Brady',
  'Simone',
] as const

export const rotationDriverPool = [
  'Ryan',
  'Garret',
  'Cameron',
  'Brady',
  'Simone',
] as const

export const fleetVehicles: FleetTruck[] = [
  { id: 'truck-16', name: 'Truck 16', defaultDriver: 'Dylan', isRotationTruck: false, state: 'Not reported', color: 'muted', fuel: null },
  { id: 'truck-17', name: 'Truck 17', defaultDriver: 'Ryan', isRotationTruck: false, state: 'Not reported', color: 'muted', fuel: null },
  { id: 'truck-18', name: 'Truck 18', defaultDriver: null, isRotationTruck: true, state: 'Not reported', color: 'muted', fuel: null },
  { id: 'truck-19', name: 'Truck 19', defaultDriver: 'Wynand', isRotationTruck: false, state: 'Not reported', color: 'muted', fuel: null },
  { id: 'truck-20', name: 'Truck 20', defaultDriver: 'Ivan', isRotationTruck: false, state: 'Not reported', color: 'muted', fuel: null },
  { id: 'truck-21', name: 'Truck 21', defaultDriver: 'Eddie', isRotationTruck: false, state: 'Not reported', color: 'muted', fuel: null },
]

const defaultTruck = fleetVehicles.find((vehicle) => vehicle.id === 'truck-16')
if (!defaultTruck) {
  throw new Error('Truck 16 is missing from the fleet roster')
}

export const defaultTruckName = defaultTruck.name

export function createDefaultDriverAssignments(): DefaultDriverAssignments {
  return Object.fromEntries(fleetVehicles.map((vehicle) => [vehicle.id, vehicle.defaultDriver]))
}

export function getSuggestedDriver(
  truckName: string,
  assignments: DefaultDriverAssignments,
  rotatingDrivers: string[],
  existingDispatches: { date: string; truck: string }[],
  date: string,
) {
  const truck = fleetVehicles.find((vehicle) => vehicle.name === truckName)
  if (!truck) {
    throw new Error(`Unknown fleet truck: ${truckName}`)
  }

  if (truck.isRotationTruck) {
    if (rotatingDrivers.length === 0) {
      return '—'
    }

    const sameDayDispatchCount = existingDispatches.filter(
      (dispatch) => dispatch.date === date && dispatch.truck === truckName,
    ).length
    return rotatingDrivers[sameDayDispatchCount % rotatingDrivers.length] ?? '—'
  }

  return assignments[truck.id] ?? '—'
}
