export function mobileMemorialPhase(distance, viewportHeight, openingTravel) {
  const liftStart = openingTravel + viewportHeight * .35
  const liftTravel = viewportHeight * .6
  const progress = Math.max(0, Math.min(1, (distance - liftStart) / liftTravel))
  return {
    liftProgress: progress * progress * (3 - 2 * progress),
    portraitStart: liftStart + liftTravel + viewportHeight * .35,
  }
}
