import { useState, type FormEvent } from 'react'
import { ExternalLink, MapPin, X } from 'lucide-react'
import {
  defaultTruckName,
  type DefaultDriverAssignments,
  driverRoster,
  fleetVehicles,
  getSuggestedDriver,
} from '../data/fleet'
import {
  getGoogleMapsDirectionsUrl,
  isGoogleMapsUrl,
  type ManagedRoute,
} from '../data/routes'
import type { Dispatch } from '../types'

type DispatchDialogProps = {
  date: string
  routes: ManagedRoute[]
  defaultDrivers: DefaultDriverAssignments
  rotatingDrivers: string[]
  dispatches: Dispatch[]
  dispatch?: Dispatch
  onClose: () => void
  onSave: (dispatch: Dispatch) => void
  onDelete?: (id: string) => void
}

function getRouteOptions(routes: ManagedRoute[], dispatch?: Dispatch) {
  if (!dispatch || routes.some((route) => (
    route.name === dispatch.route &&
    route.origin === dispatch.origin &&
    route.destination === dispatch.destination &&
    route.destinationLocation?.googleMapsUrl === dispatch.destinationLocation?.googleMapsUrl
  ))) {
    return routes
  }

  return [{
    id: `dispatch-route-${dispatch.id}`,
    name: dispatch.route,
    origin: dispatch.origin,
    destination: dispatch.destination,
    destinationLocation: dispatch.destinationLocation,
    stops: dispatch.stops,
    isDispatchSnapshot: true,
  }, ...routes]
}

export function DispatchDialog({
  date,
  routes,
  defaultDrivers,
  rotatingDrivers,
  dispatches,
  dispatch,
  onClose,
  onSave,
  onDelete,
}: DispatchDialogProps) {
  const routeOptions = getRouteOptions(routes, dispatch)
  const [routeId, setRouteId] = useState(() => {
    if (dispatch) {
      return routeOptions.find((route) => (
        route.name === dispatch.route &&
        route.origin === dispatch.origin &&
        route.destination === dispatch.destination
      ))?.id ?? `dispatch-route-${dispatch.id}`
    }

    return routeOptions[0]?.id ?? ''
  })
  const selectedRoute = routeOptions.find((route) => route.id === routeId)
  const [dispatchDate, setDispatchDate] = useState(dispatch?.date ?? date)
  const [truck, setTruck] = useState(dispatch?.truck ?? defaultTruckName)
  const [driver, setDriver] = useState(
    dispatch?.driver ?? getSuggestedDriver(defaultTruckName, defaultDrivers, rotatingDrivers, dispatches, date),
  )
  const [driverChanged, setDriverChanged] = useState(Boolean(dispatch))
  const [departure, setDeparture] = useState(dispatch?.time ?? '07:00')
  const [notes, setNotes] = useState(dispatch?.notes ?? '')
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    dispatch
      ? dispatch.destinationLocation?.googleMapsUrl ?? ''
      : selectedRoute?.destinationLocation?.googleMapsUrl ?? '',
  )
  const [mapUrlChanged, setMapUrlChanged] = useState(false)
  const [mapUrlError, setMapUrlError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const route = routeOptions.find((entry) => entry.id === routeId)
    if (!route) {
      throw new Error('A route must be selected before saving a dispatch')
    }
    if (googleMapsUrl && !isGoogleMapsUrl(googleMapsUrl)) {
      setMapUrlError('Enter a secure Google Maps share link, or clear this field to use the destination address.')
      return
    }

    onSave({
      ...dispatch,
      id: dispatch?.id ?? crypto.randomUUID(),
      date: dispatchDate,
      sequence: dispatch?.sequence ?? 1,
      route: route.name,
      origin: route.origin,
      destination: route.destination,
      destinationLocation: {
        ...route.destinationLocation,
        googleMapsUrl: googleMapsUrl || undefined,
      },
      stops: route.stops,
      driver,
      initials: driver.slice(0, 1),
      truck,
      time: departure,
      status: dispatch?.status ?? 'Scheduled',
      notes,
    })
  }

  const mapPreviewUrl = selectedRoute
    ? googleMapsUrl
      ? isGoogleMapsUrl(googleMapsUrl)
        ? googleMapsUrl
        : undefined
      : getGoogleMapsDirectionsUrl(selectedRoute.origin, selectedRoute.destination)
    : undefined

  return (
    <div className="dialog-backdrop" onMouseDown={onClose}>
      <section
        aria-labelledby="dispatch-dialog-title"
        aria-modal="true"
        className="dispatch-dialog"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">DISPATCH PLANNING</p>
            <h2 id="dispatch-dialog-title">{dispatch ? 'Edit dispatch' : 'New dispatch'}</h2>
          </div>
          <button aria-label="Close dialog" className="icon-button light" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>
        <p className="dialog-description">Each dispatch is an independent assignment for its date and truck.</p>
        <form className="dispatch-form" onSubmit={handleSubmit}>
          <label>
            Route
            <select
              onChange={(event) => {
                const nextRouteId = event.target.value
                setRouteId(nextRouteId)
                const nextRoute = routeOptions.find((route) => route.id === nextRouteId)
                if (!mapUrlChanged) {
                  setGoogleMapsUrl(nextRoute?.destinationLocation?.googleMapsUrl ?? '')
                  setMapUrlError('')
                }
              }}
              required
              value={routeId}
            >
              {routeOptions.length === 0 && <option value="">No routes available</option>}
              {routeOptions.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.name} — {route.origin} → {route.destination}
                  {route.isDispatchSnapshot ? ' (saved dispatch destination)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label>
            Paste Google Maps Link
            <input
              autoComplete="url"
              className="map-url-input"
              inputMode="url"
              onChange={(event) => {
                setGoogleMapsUrl(event.target.value)
                setMapUrlChanged(true)
                setMapUrlError('')
              }}
              placeholder="https://maps.app.goo.gl/..."
              value={googleMapsUrl}
            />
            <span className="map-url-help">Paste a shared Google Maps pin. Leave blank to use the route destination address.</span>
          </label>
          {mapUrlError && <p className="form-error" role="alert">{mapUrlError}</p>}
          {mapPreviewUrl && (
            <a
              className="map-preview-link"
              href={mapPreviewUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              Open in Google Maps
              <MapPin size={15} />
              <ExternalLink size={13} />
            </a>
          )}
          <div className="form-grid">
            <label>
              Dispatch date
              <input
                onChange={(event) => {
                  const nextDate = event.target.value
                  setDispatchDate(nextDate)
                  if (!driverChanged && !dispatch) {
                    setDriver(getSuggestedDriver(truck, defaultDrivers, rotatingDrivers, dispatches, nextDate))
                  }
                }}
                value={dispatchDate}
                required
                type="date"
              />
            </label>
            <label>
              Departure
              <input onChange={(event) => setDeparture(event.target.value)} required type="time" value={departure} />
            </label>
          </div>
          <label>
            Truck
            <select
              onChange={(event) => {
                const nextTruck = event.target.value
                setTruck(nextTruck)
                if (!driverChanged && !dispatch) {
                  setDriver(getSuggestedDriver(nextTruck, defaultDrivers, rotatingDrivers, dispatches, dispatchDate))
                }
              }}
              value={truck}
            >
              {fleetVehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.name}>
                  {vehicle.name} · {vehicle.isRotationTruck
                    ? `rotation pool (${rotatingDrivers.length})`
                    : `default ${defaultDrivers[vehicle.id] ?? 'Unassigned'}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            Driver
            <select
              onChange={(event) => {
                setDriver(event.target.value)
                setDriverChanged(true)
              }}
              value={driver}
            >
              <option value="—">Unassigned</option>
              {driverRoster.map((driverName) => (
                <option key={driverName} value={driverName}>{driverName}</option>
              ))}
            </select>
          </label>
          <p className="assignment-hint">
            {fleetVehicles.find((vehicle) => vehicle.name === truck)?.isRotationTruck
              ? rotatingDrivers.length > 0
                ? `Truck 18 rotation suggestions: ${rotatingDrivers.join(', ')}.`
                : 'Truck 18 has no selected rotation drivers.'
              : 'Truck defaults are suggestions only.'}
            {' '}Any rostered driver can be assigned.
          </p>
          <label>
            Dispatch notes
            <textarea
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add delivery instructions or other details for the driver"
              rows={3}
              value={notes}
            />
          </label>
          <div className="dialog-actions">
            {dispatch && onDelete && (
              confirmDelete ? (
                <span className="delete-confirmation">
                  <span>Delete this dispatch?</span>
                  <button className="button button-danger" onClick={() => onDelete(dispatch.id)} type="button">Delete</button>
                  <button className="text-button" onClick={() => setConfirmDelete(false)} type="button">Cancel</button>
                </span>
              ) : (
                <button className="button button-danger" onClick={() => setConfirmDelete(true)} type="button">Delete</button>
              )
            )}
            <button className="button button-secondary" onClick={onClose} type="button">Cancel</button>
            <button className="button button-primary" disabled={routeOptions.length === 0} type="submit">
              {dispatch ? 'Save changes' : 'Add dispatch'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
