import type { Dispatch } from '../types'
import { driverRoster, fleetVehicles } from './fleet'

function formatDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getMonday(date: Date) {
  const monday = new Date(date)
  monday.setHours(0, 0, 0, 0)
  const day = monday.getDay()
  monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1))
  return monday
}

export function getDateOffset(date: Date, offset: number) {
  const result = new Date(date)
  result.setDate(result.getDate() + offset)
  return formatDate(result)
}

export function createInitialDispatches(weekStart: Date): Dispatch[] {
  const truck = fleetVehicles.find((vehicle) => vehicle.id === 'truck-19')
  if (!truck) {
    throw new Error('Truck 19 is missing from the fleet roster')
  }
  const defaultDriver = truck.defaultDriver
  if (!defaultDriver) {
    throw new Error('Truck 19 must have a default driver')
  }
  const alternateDriver = driverRoster.find((driver) => driver !== defaultDriver)
  if (!alternateDriver) {
    throw new Error('The driver roster must include an alternate driver')
  }

  const dailyRoutes = [
    ['Grace', 'North Pembina Transfer'],
    ['Grace', 'North Pembina Transfer'],
    ['Grace', 'North Pembina Transfer'],
    ['North Pembina Transfer', 'North Pembina Transfer'],
    ['North Pembina Transfer', 'North Pembina Transfer'],
    ['North Pembina Transfer', 'North Pembina Transfer'],
  ]
  return dailyRoutes.flatMap((routes, dayOffset) => routes.map((route, index) => {
    const driver = index === 0 ? defaultDriver : alternateDriver
    return {
      id: `dispatch-${dayOffset}-${index}`,
      date: getDateOffset(weekStart, dayOffset),
      sequence: index + 1,
      route,
      origin: route === 'Grace' ? 'BAS Main Yard' : 'North Pembina',
      destination: route === 'Grace' ? 'Grace Ag Depot' : 'BAS Main Yard',
      driver,
      initials: driver.slice(0, 1),
      truck: truck.name,
      time: index === 0 ? '6:30 AM' : '10:30 AM',
      status: 'Scheduled',
      notes: '',
    } satisfies Dispatch
  }))
}

export const maintenanceItems = [
  { vehicle: 'Truck 109', task: 'Oil change & inspection', due: 'Due in 2 days', urgent: true },
  { vehicle: 'Truck 106', task: 'Tire rotation', due: 'Dec 22, 2026', urgent: false },
]

export const locationInventory = [
  { location: 'BAS Main Yard', detail: 'North storage', stock: '142 units', fill: 72 },
  { location: 'Eastfield Storage', detail: 'East depot', stock: '86 units', fill: 48 },
  { location: 'Westfield Depot', detail: 'West storage', stock: '209 units', fill: 91 },
]
