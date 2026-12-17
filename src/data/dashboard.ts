import type { Dispatch } from '../types'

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
  const dailyRoutes = [
    ['Grace', 'North Pembina Transfer'],
    ['Grace', 'North Pembina Transfer'],
    ['Grace', 'North Pembina Transfer'],
    ['North Pembina Transfer', 'North Pembina Transfer'],
    ['North Pembina Transfer', 'North Pembina Transfer'],
    ['North Pembina Transfer', 'North Pembina Transfer'],
  ]
  const drivers = [
    { name: 'Caleb Thompson', initials: 'CT' },
    { name: 'Maria Santos', initials: 'MS' },
    { name: 'Jordan Lee', initials: 'JL' },
    { name: 'Derek Wilson', initials: 'DW' },
  ]

  return dailyRoutes.flatMap((routes, dayOffset) => routes.map((route, index) => {
    const driver = drivers[(dayOffset + index) % drivers.length]!
    return {
      id: `dispatch-${dayOffset}-${index}`,
      date: getDateOffset(weekStart, dayOffset),
      sequence: index + 1,
      route,
      origin: route === 'Grace' ? 'BAS Main Yard' : 'North Pembina',
      destination: route === 'Grace' ? 'Grace Ag Depot' : 'BAS Main Yard',
      driver: driver.name,
      initials: driver.initials,
      truck: 'Truck 104 · 8JX-291',
      time: index === 0 ? '6:30 AM' : '10:30 AM',
      status: 'Scheduled',
    } satisfies Dispatch
  }))
}

export const fleetVehicles = [
  { name: 'Truck 104', plate: '8JX-291', state: 'On route', color: 'blue', fuel: 78 },
  { name: 'Truck 108', plate: '4BF-073', state: 'Available', color: 'green', fuel: 92 },
  { name: 'Truck 112', plate: '2LM-845', state: 'On route', color: 'blue', fuel: 56 },
  { name: 'Truck 109', plate: '1CW-668', state: 'Service due', color: 'amber', fuel: 34 },
]

export const maintenanceItems = [
  { vehicle: 'Truck 109', task: 'Oil change & inspection', due: 'Due in 2 days', urgent: true },
  { vehicle: 'Truck 106', task: 'Tire rotation', due: 'Dec 22, 2026', urgent: false },
]

export const locationInventory = [
  { location: 'BAS Main Yard', detail: 'North storage', stock: '142 units', fill: 72 },
  { location: 'Eastfield Storage', detail: 'East depot', stock: '86 units', fill: 48 },
  { location: 'Westfield Depot', detail: 'West storage', stock: '209 units', fill: 91 },
]
