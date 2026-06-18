const fs = require('fs');
const path = require('path');

const ANTILINK_PATH = path.join(__dirname, '../../data/antilinkSettings.json');

describe('antilinkHelper', () => {
    let originalData;
    let antilinkHelper;

    beforeAll(() => {
        if (fs.existsSync(ANTILINK_PATH)) {
            originalData = fs.readFileSync(ANTILINK_PATH, 'utf8');
        }
    });

    afterAll(() => {
        if (originalData !== undefined) {
            fs.writeFileSync(ANTILINK_PATH, originalData);
        } else if (fs.existsSync(ANTILINK_PATH)) {
            fs.unlinkSync(ANTILINK_PATH);
        }
    });

    beforeEach(() => {
        jest.resetModules();
        // Start with clean state
        if (fs.existsSync(ANTILINK_PATH)) {
            fs.unlinkSync(ANTILINK_PATH);
        }
        antilinkHelper = require('../../lib/antilinkHelper');
    });

    describe('getAntilinkSetting', () => {
        it('should return off when no settings file exists', () => {
            const setting = antilinkHelper.getAntilinkSetting('group1@g.us');
            expect(setting).toBe('off');
        });

        it('should return off for unconfigured group', () => {
            fs.writeFileSync(ANTILINK_PATH, JSON.stringify({}));
            jest.resetModules();
            antilinkHelper = require('../../lib/antilinkHelper');
            const setting = antilinkHelper.getAntilinkSetting('group1@g.us');
            expect(setting).toBe('off');
        });

        it('should return the configured setting', () => {
            fs.writeFileSync(ANTILINK_PATH, JSON.stringify({ 'group1@g.us': 'kick' }));
            jest.resetModules();
            antilinkHelper = require('../../lib/antilinkHelper');
            const setting = antilinkHelper.getAntilinkSetting('group1@g.us');
            expect(setting).toBe('kick');
        });
    });

    describe('setAntilinkSetting', () => {
        it('should save a new setting', () => {
            antilinkHelper.setAntilinkSetting('group1@g.us', 'delete');
            const data = JSON.parse(fs.readFileSync(ANTILINK_PATH, 'utf8'));
            expect(data['group1@g.us']).toBe('delete');
        });

        it('should overwrite existing setting', () => {
            antilinkHelper.setAntilinkSetting('group1@g.us', 'delete');
            antilinkHelper.setAntilinkSetting('group1@g.us', 'warn');
            const data = JSON.parse(fs.readFileSync(ANTILINK_PATH, 'utf8'));
            expect(data['group1@g.us']).toBe('warn');
        });

        it('should handle multiple groups', () => {
            antilinkHelper.setAntilinkSetting('group1@g.us', 'delete');
            antilinkHelper.setAntilinkSetting('group2@g.us', 'kick');
            const data = JSON.parse(fs.readFileSync(ANTILINK_PATH, 'utf8'));
            expect(data['group1@g.us']).toBe('delete');
            expect(data['group2@g.us']).toBe('kick');
        });
    });
});
