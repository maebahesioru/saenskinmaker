import { Settings } from '../config/settings.js';
export declare abstract class Plugin {
    protected settings: Settings;
    constructor();
    setSettings(settings: Settings): void;
    getSettings(): Settings;
}
