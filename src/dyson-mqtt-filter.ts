// Homebridge plugin for the Dyson 360 Vis Nav robot vacuum
// Copyright © 2026 Oliver Rummeyer
// Derived from matterbridge-dyson-robot, copyright © 2025-2026 Alexander Thoukydides

import { isDeepStrictEqual } from 'node:util';
import { DysonMsg } from './dyson-types.js';
import { AnsiLogger } from './logger.js';

// Filter result
export type DysonMqttFiltered = 'duplicate' | 'reordered';

// Filter received Dyson MQTT messages for reordering and duplication
export class DysonMqttFilter {

    // The most recent message of each type (indexed by msg)
    readonly lastMsg = new Map<string, DysonMsg>;

    // Create a new message filter
    constructor(readonly log: AnsiLogger) {}

    // Filter a received message
    filter(msg: DysonMsg): DysonMqttFiltered | undefined {
        const lastMsg = this.lastMsg.get(msg.msg);
        if (msg.time && lastMsg?.time) { // (only filter messages with timestamps)
            if (msg.time < lastMsg.time)            return 'reordered';
            if (isDeepStrictEqual(msg, lastMsg))    return 'duplicate';
        }
        this.lastMsg.set(msg.msg, structuredClone(msg));
    }
}