import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsDirectionsLink,
  buildKhmerVoiceMessage,
  buildKhmerVoiceSpeechText,
  calculateCompassCardinal,
  calculateDistanceMeters,
  calculateEffectiveSpeedLimit,
  evaluateSpeedStatus,
  findActiveNearbySpeedSign,
  findUpcomingSpeedSigns,
  formatDistance,
  formatDuration,
  formatShareLocationText,
  generateRouteSpeedCheckpoints,
  getPointAlongPath,
  mpsToKmh,
  resolveActiveRouteCheckpoint,
  shouldRefreshPlaceLookup,
  type PinnedSpeedSign,
} from './trafficLogic';

test('calculateEffectiveSpeedLimit returns zone limits by vehicle type', () => {
  const carNational = calculateEffectiveSpeedLimit('national', 'car');
  assert.equal(carNational.limitKmh, 80);
  assert.equal(carNational.source, 'zone');
  assert.equal(carNational.restrictedWarning, false);

  const motoNational = calculateEffectiveSpeedLimit('national', 'motorbike');
  assert.equal(motoNational.limitKmh, 60);
  assert.equal(motoNational.restrictedWarning, false);

  const motoExpress = calculateEffectiveSpeedLimit('expressway', 'motorbike');
  assert.equal(motoExpress.restrictedWarning, true);
});

test('calculateEffectiveSpeedLimit applies nearby matching pinned sign override', () => {
  const sign: PinnedSpeedSign = {
    id: 's1',
    label: 'School zone',
    limitKmh: 30,
    lat: 11.5564,
    lng: 104.9282,
    vehicleScope: 'car_taxi',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  assert.equal(
    calculateEffectiveSpeedLimit('national', 'taxi', sign).limitKmh,
    30
  );
  assert.equal(
    calculateEffectiveSpeedLimit('national', 'taxi', sign).source,
    'sign'
  );
  assert.equal(
    calculateEffectiveSpeedLimit('national', 'motorbike', sign).source,
    'zone'
  );
});

test('evaluateSpeedStatus distinguishes safe, approaching, and overspeed', () => {
  assert.equal(evaluateSpeedStatus(0, 60).status, 'safe');
  assert.equal(evaluateSpeedStatus(45, 60).status, 'safe');
  assert.equal(evaluateSpeedStatus(55, 60).status, 'approaching');
  assert.equal(evaluateSpeedStatus(60, 60).status, 'approaching');

  const over = evaluateSpeedStatus(72, 60);
  assert.equal(over.status, 'over');
  assert.equal(over.deltaKmh, 12);
});

test('mpsToKmh converts GPS speed safely', () => {
  assert.equal(mpsToKmh(null), 0);
  assert.equal(mpsToKmh(-2), 0);
  assert.equal(mpsToKmh(10), 36);
  assert.equal(mpsToKmh(16.67), 60);
});

test('calculateDistanceMeters computes accurate distance and finds nearest signs', () => {
  const center = {lat: 11.5564, lng: 104.9282};
  const near = {lat: 11.5574, lng: 104.9282}; // ~111 meters north
  const dist = calculateDistanceMeters(center, near);
  assert.ok(dist > 100 && dist < 125);

  const signs: PinnedSpeedSign[] = [
    {
      id: 'far',
      label: 'Highway 80',
      limitKmh: 80,
      lat: 11.57,
      lng: 104.9282,
      vehicleScope: 'all',
      createdAt: '2026-01-01',
    },
    {
      id: 'close',
      label: 'Town 40',
      limitKmh: 40,
      lat: 11.5574,
      lng: 104.9282,
      vehicleScope: 'all',
      createdAt: '2026-01-01',
    },
  ];

  const upcoming = findUpcomingSpeedSigns(center, signs, 'car', 5000);
  assert.equal(upcoming[0].sign.id, 'close');
  assert.equal(findActiveNearbySpeedSign(center, signs, 'car', 300)?.id, 'close');
  assert.equal(findActiveNearbySpeedSign(center, signs, 'car', 50), null);
});

test('format helpers and share message produce clean outputs', () => {
  assert.equal(formatDistance(420), '420 ម.');
  assert.equal(formatDistance(2500), '2.5 គ.ម.');
  assert.equal(formatDuration(900000), '15 នាទី');
  assert.equal(formatDuration(5400000), '1 ម៉ោង 30 នាទី');
  assert.equal(calculateCompassCardinal(90).en, 'E');
  assert.equal(calculateCompassCardinal(null).en, '—');

  const msg = formatShareLocationText({
    coords: {lat: 11.556412, lng: 104.928211},
    placeName: 'រាជធានីភ្នំពេញ',
    speedKmh: 42,
    limitKmh: 40,
    vehicleType: 'taxi',
  });
  assert.ok(msg.includes('តាក់ស៊ី'));
  assert.ok(msg.includes('11.556412, 104.928211'));
  assert.ok(msg.includes('https://www.google.com/maps/search/?api=1&query=11.556412,104.928211'));

  assert.equal(
    shouldRefreshPlaceLookup(null, {lat: 11.5564, lng: 104.9282}),
    true
  );
  assert.equal(
    shouldRefreshPlaceLookup(
      {lat: 11.5564, lng: 104.9282},
      {lat: 11.5565, lng: 104.9282},
      60
    ),
    false
  );
  assert.equal(
    shouldRefreshPlaceLookup(
      {lat: 11.5564, lng: 104.9282},
      {lat: 11.5574, lng: 104.9282},
      60
    ),
    true
  );

  const dirUrl = buildGoogleMapsDirectionsLink(
    {lat: 13.3633, lng: 103.8564},
    {lat: 11.5564, lng: 104.9282}
  );
  assert.ok(dirUrl.includes('destination=13.363300,103.856400'));
  assert.ok(dirUrl.includes('origin=11.556400,104.928200'));
  assert.ok(dirUrl.includes('travelmode=driving'));
});

test('buildKhmerVoiceMessage produces clear Khmer warnings for every alert kind', () => {
  const over = buildKhmerVoiceMessage({
    kind: 'overspeed',
    limitKmh: 60,
    currentKmh: 78,
  });
  assert.ok(over.includes('78'));
  assert.ok(over.includes('60'));
  assert.ok(over.includes('បន្ថយល្បឿន'));

  const ahead = buildKhmerVoiceMessage({
    kind: 'sign_ahead',
    limitKmh: 40,
    distanceMeters: 215,
  });
  assert.ok(ahead.includes('200'));
  assert.ok(ahead.includes('40'));

  const longAhead = buildKhmerVoiceMessage({
    kind: 'sign_ahead',
    limitKmh: 90,
    distanceMeters: 229050,
  });
  assert.ok(longAhead.includes('229'));
  assert.ok(longAhead.includes('គីឡូម៉ែត្រ'));
  assert.ok(!longAhead.includes('229050'));

  const restricted = buildKhmerVoiceMessage({
    kind: 'restricted',
    limitKmh: 60,
  });
  assert.ok(restricted.includes('ហាមម៉ូតូ'));

  const routeReady = buildKhmerVoiceMessage({
    kind: 'route_ready',
    limitKmh: 40,
    distanceMeters: 150000,
    destinationName: 'កំពត',
  });
  assert.ok(routeReady.includes('កំពត'));
  assert.ok(routeReady.includes('150'));

  const testMsg = buildKhmerVoiceMessage({
    kind: 'test',
    limitKmh: 40,
  });
  assert.ok(testMsg.includes('ភាសាខ្មែរ'));

  const reusable = new Set([
    buildKhmerVoiceSpeechText('overspeed'),
    buildKhmerVoiceSpeechText('approaching'),
    buildKhmerVoiceSpeechText('sign_ahead'),
    buildKhmerVoiceSpeechText('restricted'),
    buildKhmerVoiceSpeechText('route_ready'),
    buildKhmerVoiceSpeechText('test'),
  ]);
  assert.equal(reusable.size, 6);
  for (const phrase of reusable) {
    assert.ok(phrase.length > 10 && phrase.length <= 120);
  }

  const changedMsg = buildKhmerVoiceMessage({
    kind: 'limit_changed',
    limitKmh: 80,
  });
  assert.ok(changedMsg.includes('80'));
  assert.ok(changedMsg.includes('ប្ដូរផ្លាក'));
  assert.equal(
    buildKhmerVoiceSpeechText('limit_changed'),
    buildKhmerVoiceSpeechText('sign_ahead')
  );
});

test('getPointAlongPath and generateRouteSpeedCheckpoints place signs directly along routes', () => {
  const path = [
    {lat: 11.5564, lng: 104.9282},
    {lat: 12.0, lng: 104.4},
    {lat: 13.3633, lng: 103.8564},
  ];
  const mid = getPointAlongPath(path, 0.5);
  assert.ok(mid && mid.lat > 11.55 && mid.lat < 13.36);

  const cityCheckpoints = generateRouteSpeedCheckpoints({
    path,
    totalDistanceMeters: 5000,
    vehicleType: 'car',
  });
  assert.equal(cityCheckpoints.length, 3);
  assert.equal(cityCheckpoints[0].limitKmh, 40);

  const nationalCar = generateRouteSpeedCheckpoints({
    path,
    totalDistanceMeters: 310000,
    vehicleType: 'car',
  });
  assert.ok(nationalCar.length >= 6);
  assert.ok(nationalCar.some(cp => cp.limitKmh === 80 || cp.limitKmh === 90));

  const expressMoto = generateRouteSpeedCheckpoints({
    path,
    totalDistanceMeters: 190000,
    vehicleType: 'motorbike',
    isExpressway: true,
  });
  assert.ok(expressMoto.some(cp => cp.restrictedForMotorbike));

  const startRes = resolveActiveRouteCheckpoint({
    position: path[0],
    path,
    totalDistanceMeters: 310000,
    checkpoints: nationalCar,
  });
  assert.equal(startRes.activeCheckpoint?.limitKmh, 40);
  assert.equal(startRes.nextCheckpoint?.limitKmh, 60);
  assert.ok(startRes.distanceToNextMeters != null && startRes.distanceToNextMeters > 0);

  const midCp = nationalCar[2]; // national highway 80 km/h
  const midRes = resolveActiveRouteCheckpoint({
    position: {lat: midCp.lat, lng: midCp.lng},
    path,
    totalDistanceMeters: 310000,
    checkpoints: nationalCar,
  });
  assert.equal(midRes.activeCheckpoint?.id, midCp.id);
  assert.equal(midRes.activeCheckpoint?.limitKmh, 80);

  const offRouteRes = resolveActiveRouteCheckpoint({
    position: {lat: 15.0, lng: 108.0},
    path,
    totalDistanceMeters: 310000,
    checkpoints: nationalCar,
  });
  assert.equal(offRouteRes.activeCheckpoint, null);
});
