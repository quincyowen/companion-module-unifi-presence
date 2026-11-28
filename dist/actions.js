export function getActions(self) {
    return {
        refresh: {
            name: 'Check now',
            options: [],
            callback: () => self.refreshNow(),
        },
        log_devices: {
            name: 'Log connected devices (to find MAC addresses)',
            description: 'Writes every device currently connected to the network to the connection log.',
            options: [],
            callback: () => self.logDevices(),
        },
    };
}
//# sourceMappingURL=actions.js.map