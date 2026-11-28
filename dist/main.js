import { InstanceBase, InstanceStatus, runEntrypoint } from '@companion-module/base';
import { getConfigFields, peopleFromConfig, withDefaults } from './config.js';
import { UnifiClient } from './unifi.js';
import { PresenceTracker } from './presence.js';
import { getActions } from './actions.js';
import { getFeedbacks } from './feedbacks.js';
import { getPresets } from './presets.js';
import { variableDefinitions, variableValues } from './variables.js';
export class PresenceInstance extends InstanceBase {
    config;
    people = [];
    connected = false;
    lastCheck = null;
    secrets = {};
    client;
    tracker;
    clients = [];
    timer;
    destroyed = false;
    polling = false;
    lastStatus = '';
    signature = '';
    async init(config, _isFirstInit, secrets) {
        this.applyConfig(config, secrets);
        this.client = new UnifiClient(this.settings());
        this.tracker = new PresenceTracker(this.people, this.config.awayMin * 60_000);
        this.rebuildDefinitions();
        this.updateStatus(InstanceStatus.Connecting);
        void this.poll();
    }
    async destroy() {
        this.destroyed = true;
        if (this.timer)
            clearTimeout(this.timer);
        this.client?.destroy();
    }
    async configUpdated(config, secrets) {
        this.applyConfig(config, secrets);
        this.client.setSettings(this.settings());
        this.tracker.setPeople(this.people);
        this.tracker.awayMs = this.config.awayMin * 60_000;
        this.rebuildDefinitions();
        this.refreshNow();
    }
    getConfigFields() {
        return getConfigFields();
    }
    statusOf(slot) {
        // Unknown once checks have failed for three intervals (at least a minute).
        const staleMs = Math.max(60_000, this.config.pollSec * 3000);
        return this.tracker.get(slot, staleMs);
    }
    refreshNow() {
        if (this.destroyed)
            return;
        if (this.timer)
            clearTimeout(this.timer);
        void this.poll();
    }
    logDevices() {
        if (!this.connected) {
            this.log('warn', 'Not connected to the UniFi console yet, so there is no device list');
            return;
        }
        const rows = [...this.clients].sort((a, b) => (a.name || a.mac).localeCompare(b.name || b.mac));
        this.log('info', `${rows.length} connected devices:`);
        for (const c of rows)
            this.log('info', `${c.mac}  ${c.name || '(no name)'}  ${c.ip}${c.wired ? '  wired' : ''}`);
    }
    applyConfig(config, secrets) {
        this.config = withDefaults(config);
        this.secrets = secrets ?? {};
        this.people = peopleFromConfig(this.config);
    }
    settings() {
        return {
            host: this.config.host,
            authMode: this.config.authMode,
            apiKey: (this.secrets.apiKey ?? '').trim(),
            username: this.config.username,
            password: this.secrets.password ?? '',
            site: this.config.site,
        };
    }
    async poll() {
        if (this.destroyed || this.polling)
            return;
        this.polling = true;
        try {
            this.clients = await this.client.getClients();
            this.lastCheck = Date.now();
            this.tracker.update(this.clients, this.lastCheck);
            this.connected = true;
            const unmatched = this.people.filter((p) => !p.macs.length && !p.names.length).length;
            if (unmatched)
                this.setStatus(InstanceStatus.UnknownWarning, `${unmatched} ${unmatched === 1 ? 'person has' : 'people have'} no devices listed`);
            else
                this.setStatus(InstanceStatus.Ok);
        }
        catch (e) {
            this.connected = false;
            this.setStatus(InstanceStatus.ConnectionFailure, e.message);
        }
        finally {
            this.polling = false;
        }
        this.pushState();
        if (!this.destroyed)
            this.timer = setTimeout(() => void this.poll(), this.config.pollSec * 1000);
    }
    pushState() {
        this.setVariableValues(variableValues(this));
        this.checkFeedbacks('person_onsite', 'person_offsite', 'person_unknown', 'person_frame', 'console_ok');
    }
    setStatus(status, message) {
        const key = `${status}|${message ?? ''}`;
        if (key === this.lastStatus)
            return;
        this.lastStatus = key;
        if (status === InstanceStatus.ConnectionFailure && message)
            this.log('error', message);
        this.updateStatus(status, message ?? null);
    }
    rebuildDefinitions() {
        const sig = JSON.stringify(this.people.map((p) => [p.slot, p.name]));
        if (sig === this.signature)
            return;
        this.signature = sig;
        this.setActionDefinitions(getActions(this));
        this.setFeedbackDefinitions(getFeedbacks(this));
        this.setPresetDefinitions(getPresets(this));
        this.setVariableDefinitions(variableDefinitions(this));
    }
}
runEntrypoint(PresenceInstance, []);
//# sourceMappingURL=main.js.map