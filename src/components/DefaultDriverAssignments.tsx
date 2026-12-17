import {
  driverRoster,
  fleetVehicles,
  rotationDriverPool,
  type DefaultDriverAssignments as DefaultDriverAssignmentsMap,
} from '../data/fleet'

type DefaultDriverAssignmentsProps = {
  assignments: DefaultDriverAssignmentsMap
  rotatingDrivers: string[]
  onChangeDefaultDriver: (truckId: string, driver: string | null) => void
  onChangeRotatingDriver: (driver: string, included: boolean) => void
  onClearRotationPool: () => void
}

export function DefaultDriverAssignments({
  assignments,
  rotatingDrivers,
  onChangeDefaultDriver,
  onChangeRotatingDriver,
  onClearRotationPool,
}: DefaultDriverAssignmentsProps) {
  return (
    <section aria-labelledby="default-assignments-title" className="default-assignment-section">
      <div className="assignment-section-heading">
        <div>
          <p className="eyebrow">FLEET MANAGEMENT</p>
          <h3 id="default-assignments-title">Default driver assignments</h3>
        </div>
      </div>
      <p className="assignment-section-description">
        These are starting suggestions only. Each dispatch keeps its own driver assignment.
      </p>
      <div className="default-assignment-list">
        {fleetVehicles.filter((truck) => !truck.isRotationTruck).map((truck) => (
          <label className="default-assignment-row" key={truck.id}>
            <span className="default-assignment-truck">
              <strong>{truck.name}</strong>
              <small>Usual driver</small>
            </span>
            <select
              aria-label={`Default driver for ${truck.name}`}
              onChange={(event) => onChangeDefaultDriver(truck.id, event.target.value || null)}
              value={assignments[truck.id] ?? ''}
            >
              <option value="">Unassigned</option>
              {driverRoster.map((driver) => (
                <option key={driver} value={driver}>{driver}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <fieldset className="rotation-assignment">
        <legend>Truck 18 rotation pool</legend>
        <div className="rotation-driver-options">
          {rotationDriverPool.map((driver) => (
            <label className="rotation-driver-option" key={driver}>
              <input
                checked={rotatingDrivers.includes(driver)}
                onChange={(event) => onChangeRotatingDriver(driver, event.target.checked)}
                type="checkbox"
              />
              <span>{driver}</span>
            </label>
          ))}
        </div>
        <div className="rotation-assignment-footer">
          <span>
            {rotatingDrivers.length > 0
              ? `New dispatches rotate through ${rotatingDrivers.length} selected drivers.`
              : 'No default driver; assign one on each dispatch.'}
          </span>
          <button className="text-button" onClick={onClearRotationPool} type="button">Clear pool</button>
        </div>
      </fieldset>
    </section>
  )
}
