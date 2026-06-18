const config = require('../config');

describe('config', () => {
    it('should export WARN_COUNT as a number', () => {
        expect(typeof config.WARN_COUNT).toBe('number');
        expect(config.WARN_COUNT).toBeGreaterThan(0);
    });

    it('should have WARN_COUNT default of 3', () => {
        expect(config.WARN_COUNT).toBe(3);
    });

    it('should export APIs object', () => {
        expect(typeof config.APIs).toBe('object');
    });

    it('should have API endpoints as valid URLs', () => {
        Object.entries(config.APIs).forEach(([key, url]) => {
            expect(typeof url).toBe('string');
            expect(url).toMatch(/^https?:\/\//);
        });
    });

    it('should export APIKeys object', () => {
        expect(typeof config.APIKeys).toBe('object');
    });

    it('should have API keys for known APIs', () => {
        expect(Object.keys(config.APIKeys).length).toBeGreaterThan(0);
    });
});
