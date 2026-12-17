export type DispatchStatus = 'On time' | 'Delayed' | 'Scheduled'

export type MapLocationReference = {
  googleMapsUrl?: string
  latitude?: number
  longitude?: number
}

export type RouteStop = {
  id: string
  name: string
  address: string
  location?: MapLocationReference
}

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
  notes: string
  destinationLocation?: MapLocationReference
  stops?: RouteStop[]
}
