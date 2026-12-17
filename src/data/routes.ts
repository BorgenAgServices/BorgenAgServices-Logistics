import type { MapLocationReference, RouteStop } from '../types'

export type ManagedRoute = {
  id: string
  name: string
  origin: string
  destination: string
  destinationLocation?: MapLocationReference
  stops?: RouteStop[]
  isDispatchSnapshot?: boolean
}

export const initialRoutes: ManagedRoute[] = [
  { id: 'route-north-valley', name: 'North Valley Grain Run', origin: 'BAS Main Yard', destination: 'North Valley Co-op' },
  { id: 'route-westfield', name: 'Westfield Supply', origin: 'Westfield Depot', destination: 'Red Barn Farms' },
  { id: 'route-south-ridge', name: 'South Ridge Delivery', origin: 'BAS Main Yard', destination: 'South Ridge Co-op' },
  { id: 'route-county-line', name: 'County Line Haul', origin: 'Eastfield Storage', destination: 'County Line Elevator' },
  { id: 'route-grace', name: 'Grace', origin: 'BAS Main Yard', destination: 'Grace Ag Depot' },
  { id: 'route-north-pembina', name: 'North Pembina Transfer', origin: 'North Pembina', destination: 'BAS Main Yard' },
]

export function getGoogleMapsDirectionsUrl(
  origin: string,
  destination: string,
  location?: MapLocationReference,
) {
  if (location?.googleMapsUrl) {
    return location.googleMapsUrl
  }

  const query = new URLSearchParams({
    api: '1',
    origin,
    destination,
  })
  return `https://www.google.com/maps/dir/?${query.toString()}`
}

export function isGoogleMapsUrl(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return false

    const host = url.hostname.toLowerCase()
    if (host === 'maps.app.goo.gl' || host === 'maps.google.com') return true
    if (host === 'goo.gl') return url.pathname.startsWith('/maps')
    if (host === 'google.com' || host.endsWith('.google.com')) {
      return url.pathname.startsWith('/maps')
    }

    return false
  } catch {
    return false
  }
}
