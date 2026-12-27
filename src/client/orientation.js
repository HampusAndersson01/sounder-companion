export function isFaceDown(beta, gamma) {
  if (
    typeof beta !== 'number' ||
    typeof gamma !== 'number' ||
    !Number.isFinite(beta) ||
    !Number.isFinite(gamma)
  )
    return false;
  return (
    Math.cos((beta * Math.PI) / 180) * Math.cos((gamma * Math.PI) / 180) < -0.85
  );
}
export function makeDetector(duration = 300, matches = isFaceDown) {
  let since = null;
  return {
    sample(beta, gamma, now) {
      if (!matches(beta, gamma)) {
        since = null;
        return false;
      }
      if (since === null || now < since) since = now;
      return now - since >= duration;
    },
    reset() {
      since = null;
    },
  };
}
export function secondsRemaining(deadline, now) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
