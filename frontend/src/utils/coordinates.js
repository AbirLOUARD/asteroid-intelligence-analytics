
import { Vector3 } from 'three'

export const EARTH_RADIUS_KM = 6371.0

export const MEAN_LUNAR_DISTANCE_KM = 384400.0


// Convert kilometers to Three.js scene units
export function kmToSceneUnits(km) {
  return km / EARTH_RADIUS_KM
}


// Convert Three.js scene units to kilometers
export function sceneUnitsToKm(units) {
  return units * EARTH_RADIUS_KM
}


// Convert ICRF coordinates to a Y-up inertial scene
export function icrfToScene(x, y, z) {
  return new Vector3(
    kmToSceneUnits(x),
    kmToSceneUnits(z),
    kmToSceneUnits(-y)
  )
}


// Convert inertial scene coordinates back to ICRF
export function sceneToIcrf(vector) {
  return {
    x_km: sceneUnitsToKm(vector.x),
    y_km: sceneUnitsToKm(-vector.z),
    z_km: sceneUnitsToKm(vector.y)
  }
}


// Calculate the geocentric distance
export function getGeocentricDistance(x, y, z) {
  return Math.hypot(x, y, z)
}


// Calculate approximate altitude
export function getAltitude(distanceKm) {
  return distanceKm - EARTH_RADIUS_KM
}


// Convert kilometers to lunar distances
export function kmToLunarDistance(km) {
  return km / MEAN_LUNAR_DISTANCE_KM
}
