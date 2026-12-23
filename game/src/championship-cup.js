// Championship cup: four races, one per circuit, points for every place.
// The cup is the depth loop above a single race — a spin on Lantern Bay
// can be recovered on the Iceway, and the results table always shows the
// running total so the next race has a target.

export const CUP_POINTS_TABLE = [15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0];

export function createChampionshipCup(racers) {
  return {
    raceNumber: 1, // 1..4, one race per circuit
    pointsByName: Object.fromEntries(racers.map((racer) => [racer.name, 0])),
    winsByName: Object.fromEntries(racers.map((racer) => [racer.name, 0])),
  };
}

export function cupPointsForPlace(place) {
  return CUP_POINTS_TABLE[place - 1] ?? 0;
}

// Award one finished race's points from its standings order. Returns the
// per-kart points just earned so the results table can show "+15".
export function awardCupPoints(cup, standings) {
  const earned = {};
  standings.forEach((kart, index) => {
    const points = cupPointsForPlace(index + 1);
    earned[kart.name] = points;
    cup.pointsByName[kart.name] = (cup.pointsByName[kart.name] || 0) + points;
    if (index === 0) cup.winsByName[kart.name] = (cup.winsByName[kart.name] || 0) + 1;
  });
  return earned;
}

export function cupStandings(cup, karts) {
  return [...karts].sort((a, b) =>
    (cup.pointsByName[b.name] || 0) - (cup.pointsByName[a.name] || 0)
    || (cup.winsByName[b.name] || 0) - (cup.winsByName[a.name] || 0));
}

export function cupLeaderName(cup, karts) {
  const leader = cupStandings(cup, karts)[0];
  return leader ? leader.name : '';
}
