export type DispatchStatus = 'On time' | 'Delayed' | 'Scheduled'

export type Dispatch = {
  id: string
  date: string
  sequence: number
  route: string
  origin: string
  destination: string
  driver: string
  initials: string
  truck: string
  time: string
  status: DispatchStatus
}
