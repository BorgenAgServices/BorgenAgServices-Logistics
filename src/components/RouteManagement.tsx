import { useState, type FormEvent } from 'react'
import { ExternalLink, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  getGoogleMapsDirectionsUrl,
  isGoogleMapsUrl,
  type ManagedRoute,
} from '../data/routes'

type RouteManagementProps = {
  routes: ManagedRoute[]
  onSave: (route: ManagedRoute) => void
  onDelete: (routeId: string) => void
}

type RouteDialogProps = {
  route?: ManagedRoute
  confirmDeleteOnOpen?: boolean
  routes: ManagedRoute[]
  onClose: () => void
  onSave: (route: ManagedRoute) => void
  onDelete: (routeId: string) => void
}

function RouteDialog({ route, confirmDeleteOnOpen = false, routes, onClose, onSave, onDelete }: RouteDialogProps) {
  const [name, setName] = useState(route?.name ?? '')
  const [origin, setOrigin] = useState(route?.origin ?? '')
  const [destination, setDestination] = useState(route?.destination ?? '')
  const [googleMapsUrl, setGoogleMapsUrl] = useState(route?.destinationLocation?.googleMapsUrl ?? '')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(confirmDeleteOnOpen)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedName = name.trim()
    const normalizedOrigin = origin.trim()
    const normalizedDestination = destination.trim()
    const duplicate = routes.some((existing) => (
      existing.id !== route?.id &&
      existing.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase()
    ))

    if (duplicate) {
      setError('A route with this name already exists.')
      return
    }

    if (!normalizedName || !normalizedOrigin || !normalizedDestination) {
      setError('Enter a route name, origin, and destination.')
      return
    }

    if (googleMapsUrl && !isGoogleMapsUrl(googleMapsUrl)) {
      setError('Enter a secure Google Maps share link, or leave this blank to use the destination address.')
      return
    }

    onSave({
      id: route?.id ?? crypto.randomUUID(),
      name: normalizedName,
      origin: normalizedOrigin,
      destination: normalizedDestination,
      destinationLocation: {
        ...route?.destinationLocation,
        googleMapsUrl: googleMapsUrl || undefined,
      },
      stops: route?.stops,
    })
  }

  const previewUrl = googleMapsUrl
    ? isGoogleMapsUrl(googleMapsUrl)
      ? googleMapsUrl
      : undefined
    : destination.trim()
      ? getGoogleMapsDirectionsUrl(origin, destination)
      : undefined

  return (
    <div className="dialog-backdrop" onMouseDown={onClose}>
      <section
        aria-labelledby="route-dialog-title"
        aria-modal="true"
        className="dispatch-dialog"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">ROUTE MANAGEMENT</p>
            <h2 id="route-dialog-title">
              {route ? confirmDelete ? 'Delete route?' : 'Edit route' : 'Add route'}
            </h2>
          </div>
          <button aria-label="Close dialog" className="icon-button light" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>
        <p className="dialog-description">Routes are available to select on individual dispatches.</p>
        <form className="dispatch-form" onSubmit={handleSubmit}>
          <label>
            Route name
            <input disabled={confirmDelete} onChange={(event) => setName(event.target.value)} required value={name} />
          </label>
          <label>
            Origin
            <input disabled={confirmDelete} onChange={(event) => setOrigin(event.target.value)} required value={origin} />
          </label>
          <label>
            Destination
            <input disabled={confirmDelete} onChange={(event) => setDestination(event.target.value)} required value={destination} />
          </label>
          <label>
            Paste Google Maps Link
            <input
              autoComplete="url"
              className="map-url-input"
              disabled={confirmDelete}
              inputMode="url"
              onChange={(event) => {
                setGoogleMapsUrl(event.target.value)
                setError('')
              }}
              placeholder="https://maps.app.goo.gl/..."
              value={googleMapsUrl}
            />
            <span className="map-url-help">In Google Maps, tap Share → Copy link, then paste it here. Leave blank to use the destination address.</span>
          </label>
          {previewUrl && (
            <a
              className="map-preview-link"
              href={previewUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              <MapPin size={16} />
              {googleMapsUrl ? 'Open in Google Maps' : 'Preview address in Google Maps'}
              <ExternalLink size={13} />
            </a>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {confirmDelete && (
            <p className="route-delete-warning">
              Delete this route from the route list? Existing dispatches keep their saved destination and map link.
            </p>
          )}
          <div className="dialog-actions">
            {route && (confirmDelete ? (
              <>
                <button className="button button-danger" onClick={() => onDelete(route.id)} type="button">Confirm delete</button>
                <button className="button button-secondary" onClick={() => setConfirmDelete(false)} type="button">Keep route</button>
              </>
            ) : (
              <button className="button button-danger" onClick={() => setConfirmDelete(true)} type="button">Delete route</button>
            ))}
            <button className="button button-secondary" onClick={onClose} type="button">Cancel</button>
            {!confirmDelete && (
              <button className="button button-primary" type="submit">{route ? 'Save route' : 'Add route'}</button>
            )}
          </div>
        </form>
      </section>
    </div>
  )
}

export function RouteManagement({ routes, onSave, onDelete }: RouteManagementProps) {
  const [dialogState, setDialogState] = useState<{
    route?: ManagedRoute
    confirmDelete: boolean
  } | null>(null)

  function closeDialog() {
    setDialogState(null)
  }

  function saveRoute(route: ManagedRoute) {
    onSave(route)
    closeDialog()
  }

  function deleteRoute(routeId: string) {
    onDelete(routeId)
    closeDialog()
  }

  return (
    <section aria-labelledby="route-management-title" className="panel route-management-panel" id="routes">
      <div className="panel-heading route-management-heading">
        <div>
          <p className="eyebrow">ROUTE PLANNING</p>
          <h2 id="route-management-title">Route management</h2>
        </div>
        <button className="button button-primary" onClick={() => setDialogState({ confirmDelete: false })} type="button">
          <Plus size={15} />
          Add route
        </button>
      </div>
      <p className="route-management-description">
        Manage routes and destinations used when planning dispatches. Drivers can open directions in Google Maps.
      </p>
      <div className="managed-route-list">
        {routes.length > 0 ? routes.map((route) => (
          <article className="managed-route-row" key={route.id}>
            <span className="managed-route-icon"><MapPin size={16} /></span>
            <div className="managed-route-details">
              <strong>{route.name}</strong>
              <span>{route.origin} <b aria-hidden="true">→</b> {route.destination}</span>
            </div>
            <a
              aria-label={`Get directions for ${route.name}`}
              className="managed-route-directions"
              href={getGoogleMapsDirectionsUrl(route.origin, route.destination, route.destinationLocation)}
              rel="noopener noreferrer"
              target="_blank"
            >
              <MapPin size={14} />
              <span>Directions</span>
              <ExternalLink size={12} />
            </a>
            <div className="managed-route-actions">
              <button
                aria-label={`Edit ${route.name}`}
                className="row-action"
                onClick={() => setDialogState({ route, confirmDelete: false })}
                title="Edit route"
                type="button"
              ><Pencil size={14} /></button>
              <button
                aria-label={`Delete ${route.name}`}
                className="row-action"
                onClick={() => setDialogState({ route, confirmDelete: true })}
                title="Delete route"
                type="button"
              ><Trash2 size={14} /></button>
            </div>
          </article>
        )) : (
          <p className="route-management-empty">No routes yet. Add a route to make it available for dispatches.</p>
        )}
      </div>
      {dialogState && (
        <RouteDialog
          confirmDeleteOnOpen={dialogState.confirmDelete}
          onClose={closeDialog}
          onDelete={deleteRoute}
          onSave={saveRoute}
          route={dialogState.route}
          routes={routes}
        />
      )}
    </section>
  )
}
