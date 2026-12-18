// Homebridge plugin for the Dyson 360 Vis Nav robot vacuum
// Copyright © 2026 Oliver Rummeyer

// Dyson zones keep their Matter areas across restarts and map edits

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DysonDevice360VisNav } from '../src/dyson-device-360.js';
import { Dyson360ZoneIcon } from '../src/dyson-360-types.js';
import { CommonAreaNamespaceTag } from '../src/matter-clusters.js';
import type { Dyson360PersistentMapMetadataZoneV1 } from '../src/dyson-360-cloud-types.js';

type Zone = Dyson360PersistentMapMetadataZoneV1;
const zone = (id: string, name: string, icon: Dyson360ZoneIcon, area: number): Zone => ({ id, name, icon, area });

// The mapping methods only touch these members, so they run on a stand-in
// rather than a device with a live MQTT connection
function standIn() {
    const proto = DysonDevice360VisNav.prototype;
    const quiet = () => undefined;
    const self = {
        zoneMapping:    { maps: {}, nextAreaId: 1 },
        saves:          0,
        log:            { debug: quiet, info: quiet, warn: quiet, error: quiet },
        saveZoneMapping() { ++self.saves; },
        getZoneFingerprints: (z: Zone) => proto.getZoneFingerprints.call(self as never, z),
        makeMapId:      (key: string) => proto.makeMapId.call(self as never, key),
        makeAreaIds:    (key: string, zones: Zone[]) => proto.makeAreaIds.call(self as never, key, zones)
    };
    return self;
}

const KITCHEN = zone('1', 'Kitchen',     Dyson360ZoneIcon.Kitchen,    12);
const LIVING  = zone('2', 'Living room', Dyson360ZoneIcon.LivingRoom, 30);
const HALL    = zone('3', 'Hall',        Dyson360ZoneIcon.Hallway,     6);

void test('identifiers count from 1, in map and zone order', () => {
    const device = standIn();
    assert.equal(device.makeMapId('map-a'), 1);
    assert.equal(device.makeMapId('map-b'), 2);
    assert.equal(device.makeMapId('map-a'), 1);
    const areas = device.makeAreaIds('map-a', [KITCHEN, LIVING, HALL]);
    assert.deepEqual([...areas], [['1', 1], ['2', 2], ['3', 3]]);
    assert.ok(device.saves > 0);
});

void test('a restored mapping gives the same areas again', () => {
    const first = standIn();
    first.makeMapId('map-a');
    first.makeAreaIds('map-a', [KITCHEN, LIVING, HALL]);
    const saved = structuredClone(first.zoneMapping);

    const second = standIn();
    second.zoneMapping = saved;
    assert.equal(second.makeMapId('map-a'), 1);
    const areas = second.makeAreaIds('map-a', [HALL, KITCHEN, LIVING]);
    assert.deepEqual(Object.fromEntries(areas), { 1: 1, 2: 2, 3: 3 });
    assert.equal(second.saves, 0);
});

void test('a renamed room keeps its area, a new room gets the next one', () => {
    const device = standIn();
    device.makeMapId('map-a');
    device.makeAreaIds('map-a', [KITCHEN, LIVING, HALL]);
    const areas = device.makeAreaIds('map-a', [
        { ...KITCHEN, name: 'Küche' },
        LIVING,
        HALL,
        zone('4', 'Study', Dyson360ZoneIcon.Study, 9)
    ]);
    assert.deepEqual(Object.fromEntries(areas), { 1: 1, 2: 2, 3: 3, 4: 4 });
});

void test('a room the app gave a new id keeps its area', () => {
    const device = standIn();
    device.makeMapId('map-a');
    device.makeAreaIds('map-a', [KITCHEN, LIVING, HALL]);
    // The hall redrawn: new zone id, same name
    const areas = device.makeAreaIds('map-a', [KITCHEN, LIVING, { ...HALL, id: '7', area: 7 }]);
    assert.deepEqual(Object.fromEntries(areas), { 1: 1, 2: 2, 7: 3 });
});

void test('a removed area is not handed out again', () => {
    const device = standIn();
    device.makeMapId('map-a');
    device.makeAreaIds('map-a', [KITCHEN, LIVING, HALL]);
    device.makeAreaIds('map-a', [KITCHEN, LIVING]);
    const areas = device.makeAreaIds('map-a', [KITCHEN, LIVING, zone('5', 'Bedroom', Dyson360ZoneIcon.Bedroom, 14)]);
    assert.equal(areas.get('5'), 4);
});

void test('zone icons give Matter common area tags', () => {
    const tag = (z: Zone) => DysonDevice360VisNav.prototype.getZoneCommonAreaTag.call(undefined as never, z);
    assert.equal(tag(KITCHEN), CommonAreaNamespaceTag.Kitchen.tag);
    assert.equal(tag(zone('8', 'Guest room', Dyson360ZoneIcon.Bedroom, 10)), CommonAreaNamespaceTag.GuestBedroom.tag);
    assert.equal(tag(zone('9', 'Kids', Dyson360ZoneIcon.Bedroom, 10)), CommonAreaNamespaceTag.Bedroom.tag);
    assert.equal(tag(zone('10', 'Corner', Dyson360ZoneIcon.Custom, 2)), null);
});
