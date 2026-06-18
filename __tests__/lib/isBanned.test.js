const fs = require('fs');
const path = require('path');

const BANNED_PATH = path.join(__dirname, '../../data/banned.json');

describe('isBanned', () => {
    let originalData;

    beforeAll(() => {
        if (fs.existsSync(BANNED_PATH)) {
            originalData = fs.readFileSync(BANNED_PATH, 'utf8');
        }
    });

    afterAll(() => {
        if (originalData) {
            fs.writeFileSync(BANNED_PATH, originalData);
        }
    });

    beforeEach(() => {
        jest.resetModules();
    });

    it('should return true for banned user', () => {
        fs.writeFileSync(BANNED_PATH, JSON.stringify(['user1@s.whatsapp.net']));
        const { isBanned } = require('../../lib/isBanned');
        expect(isBanned('user1@s.whatsapp.net')).toBe(true);
    });

    it('should return false for non-banned user', () => {
        fs.writeFileSync(BANNED_PATH, JSON.stringify(['user1@s.whatsapp.net']));
        const { isBanned } = require('../../lib/isBanned');
        expect(isBanned('user2@s.whatsapp.net')).toBe(false);
    });

    it('should return false when banned.json is empty array', () => {
        fs.writeFileSync(BANNED_PATH, JSON.stringify([]));
        const { isBanned } = require('../../lib/isBanned');
        expect(isBanned('user1@s.whatsapp.net')).toBe(false);
    });

    it('should return false when banned.json has invalid JSON', () => {
        fs.writeFileSync(BANNED_PATH, 'invalid json');
        const { isBanned } = require('../../lib/isBanned');
        expect(isBanned('user1@s.whatsapp.net')).toBe(false);
    });
});
