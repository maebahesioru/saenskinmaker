import { Settings } from '../config/settings.js';
export class Plugin {
    settings;
    constructor() {
        this.settings = Settings.empty();
    }
    setSettings(settings) {
        this.settings = settings;
    }
    getSettings() {
        return this.settings;
    }
}
