const settings = require('../settings');

describe('settings', () => {
    it('should export an object', () => {
        expect(typeof settings).toBe('object');
    });

    it('should have packname as a string', () => {
        expect(typeof settings.packname).toBe('string');
        expect(settings.packname.length).toBeGreaterThan(0);
    });

    it('should have botName as a string', () => {
        expect(typeof settings.botName).toBe('string');
        expect(settings.botName.length).toBeGreaterThan(0);
    });

    it('should have ownerNumber as a string', () => {
        expect(typeof settings.ownerNumber).toBe('string');
        expect(settings.ownerNumber.length).toBeGreaterThan(0);
    });

    it('should have commandMode set', () => {
        expect(settings.commandMode).toBeDefined();
        expect(['public', 'private']).toContain(settings.commandMode);
    });

    it('should have maxStoreMessages as a number', () => {
        expect(typeof settings.maxStoreMessages).toBe('number');
        expect(settings.maxStoreMessages).toBeGreaterThan(0);
    });

    it('should have storeWriteInterval as a number', () => {
        expect(typeof settings.storeWriteInterval).toBe('number');
        expect(settings.storeWriteInterval).toBeGreaterThan(0);
    });

    it('should have version string', () => {
        expect(typeof settings.version).toBe('string');
        expect(settings.version).toMatch(/^\d+\.\d+\.\d+$/);
    });

    it('should have description', () => {
        expect(typeof settings.description).toBe('string');
    });

    it('should have updateZipUrl', () => {
        expect(typeof settings.updateZipUrl).toBe('string');
        expect(settings.updateZipUrl).toContain('github.com');
    });
});
