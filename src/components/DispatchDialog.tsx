import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { Dispatch } from '../types'

type DispatchDialogProps = {
  date: string
  dispatch?: Dispatch
  onClose: () => void
  onSave: (dispatch: Dispatch) => void
  onDelete?: (id: string) => void
}

const routeOptions = [
  { route: 'North Valley Grain Run', origin: 'BAS Main Yard', destination: 'North Valley Co-op' },
  { route: 'Westfield Supply', origin: 'Westfield Depot', destination: 'Red Barn Farms' },
  { route: 'South Ridge Delivery', origin: 'BAS Main Yard', destination: 'South Ridge Co-op' },
  { route: 'County Line Haul', origin: 'Eastfield Storage', destination: 'County Line Elevator' },
  { route: 'Grace', origin: 'BAS Main Yard', destination: 'Grace Ag Depot' },
  { route: 'North Pembina Transfer', origin: 'North Pembina', destination: 'BAS Main Yard' },
]

const drivers = [
  { name: 'Caleb Thompson', initials: 'CT' },
  { name: 'Maria Santos', initials: 'MS' },
  { name: 'Jordan Lee', initials: 'JL' },
  { name: 'Derek Wilson', initials: 'DW' },
]

export function DispatchDialog({ date, dispatch, onClose, onSave, onDelete }: DispatchDialogProps) {
  const [routeIndex, setRouteIndex] = useState(Math.max(0, routeOptions.findIndex((route) => route.route === dispatch?.route)))
  const [driverIndex, setDriverIndex] = useState(Math.max(0, drivers.findIndex((driver) => driver.name === dispatch?.driver)))
  const [dispatchDate, setDispatchDate] = useState(dispatch?.date ?? date)
  const [truck, setTruck] = useState(dispatch?.truck ?? 'Truck 104 · 8JX-291')
  const [departure, setDeparture] = useState(dispatch?.time ?? '07:00')
  const [confirmDelete, setConfirmDelete] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const route = routeOptions[routeIndex]
    const driver = drivers[driverIndex]
    if (!route || !driver) return

    onSave({
      ...dispatch,
      id: dispatch?.id ?? crypto.randomUUID(),
      date: dispatchDate,
      sequence: dispatch?.sequence ?? 1,
      route: route.route,
      origin: route.origin,
      destination: route.destination,
      driver: driver.name,
      initials: driver.initials,
      truck,
      time: departure,
      status: dispatch?.status ?? 'Scheduled',
    })
  }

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
            <select onChange={(event) => setRouteIndex(Number(event.target.value))} value={routeIndex}>
              {routeOptions.map((route, index) => (
                <option key={route.route} value={index}>{route.route}</option>
              ))}
            </select>
          </label>
          <div className="form-grid">
            <label>
              Dispatch date
              <input onChange={(event) => setDispatchDate(event.target.value)} value={dispatchDate} required type="date" />
            </label>
            <label>
              Departure
              <input onChange={(event) => setDeparture(event.target.value)} required type="time" value={departure} />
            </label>
          </div>
          <label>
            Driver
            <select onChange={(event) => setDriverIndex(Number(event.target.value))} value={driverIndex}>
              {drivers.map((driver, index) => (
                <option key={driver.name} value={index}>{driver.name}</option>
              ))}
            </select>
          </label>
          <label>
            Truck
            <select onChange={(event) => setTruck(event.target.value)} value={truck}>
              <option>Truck 104 · 8JX-291</option>
              <option>Truck 108 · 4BF-073</option>
              <option>Truck 112 · 2LM-845</option>
              <option>Truck 109 · 1CW-668</option>
            </select>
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
            <button className="button button-primary" type="submit">{dispatch ? 'Save changes' : 'Add dispatch'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
