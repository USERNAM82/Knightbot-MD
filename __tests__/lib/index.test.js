const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../../data/userGroupData.json');

// Helper to write test data
function writeTestData(data) {
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

// Helper to read test data
function readTestData() {
    return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

let originalData;

beforeAll(() => {
    if (fs.existsSync(DATA_PATH)) {
        originalData = fs.readFileSync(DATA_PATH, 'utf8');
    }
});

afterAll(() => {
    if (originalData) {
        fs.writeFileSync(DATA_PATH, originalData);
    }
});

beforeEach(() => {
    writeTestData({
        antibadword: {},
        antilink: {},
        welcome: {},
        goodbye: {},
        chatbot: {},
        warnings: {},
        sudo: []
    });
    // Clear module cache so each test gets fresh requires
    jest.resetModules();
});

function getLib() {
    return require('../../lib/index');
}

describe('lib/index - Antilink', () => {
    it('setAntilink should enable antilink for a group', async () => {
        const lib = getLib();
        const result = await lib.setAntilink('group1@g.us', 'on', 'delete');
        expect(result).toBe(true);

        const data = readTestData();
        expect(data.antilink['group1@g.us']).toEqual({ enabled: true, action: 'delete' });
    });

    it('setAntilink should default action to delete', async () => {
        const lib = getLib();
        await lib.setAntilink('group1@g.us', 'on');
        const data = readTestData();
        expect(data.antilink['group1@g.us'].action).toBe('delete');
    });

    it('setAntilink with off should set enabled to false', async () => {
        const lib = getLib();
        await lib.setAntilink('group1@g.us', 'off', 'kick');
        const data = readTestData();
        expect(data.antilink['group1@g.us'].enabled).toBe(false);
    });

    it('getAntilink should return config when type is on', async () => {
        const lib = getLib();
        await lib.setAntilink('group1@g.us', 'on', 'warn');
        const config = await lib.getAntilink('group1@g.us', 'on');
        expect(config).toEqual({ enabled: true, action: 'warn' });
    });

    it('getAntilink should return null for non-existent group', async () => {
        const lib = getLib();
        const config = await lib.getAntilink('nonexistent@g.us', 'on');
        expect(config).toBeNull();
    });

    it('getAntilink should return null when type is not on', async () => {
        const lib = getLib();
        await lib.setAntilink('group1@g.us', 'on', 'delete');
        const config = await lib.getAntilink('group1@g.us', 'off');
        expect(config).toBeNull();
    });

    it('removeAntilink should remove config for a group', async () => {
        const lib = getLib();
        await lib.setAntilink('group1@g.us', 'on', 'delete');
        const result = await lib.removeAntilink('group1@g.us');
        expect(result).toBe(true);

        const data = readTestData();
        expect(data.antilink['group1@g.us']).toBeUndefined();
    });

    it('removeAntilink should succeed even if group does not exist', async () => {
        const lib = getLib();
        const result = await lib.removeAntilink('nonexistent@g.us');
        expect(result).toBe(true);
    });
});

describe('lib/index - Antitag', () => {
    it('setAntitag should enable antitag for a group', async () => {
        const lib = getLib();
        const result = await lib.setAntitag('group1@g.us', 'on', 'kick');
        expect(result).toBe(true);

        const data = readTestData();
        expect(data.antitag['group1@g.us']).toEqual({ enabled: true, action: 'kick' });
    });

    it('getAntitag should return null for nonexistent group', async () => {
        const lib = getLib();
        const config = await lib.getAntitag('nope@g.us', 'on');
        expect(config).toBeNull();
    });

    it('removeAntitag should remove config', async () => {
        const lib = getLib();
        await lib.setAntitag('group1@g.us', 'on', 'delete');
        await lib.removeAntitag('group1@g.us');
        const data = readTestData();
        expect(data.antitag?.['group1@g.us']).toBeUndefined();
    });
});

describe('lib/index - Warnings', () => {
    it('incrementWarningCount should start at 1', async () => {
        const lib = getLib();
        const count = await lib.incrementWarningCount('group1@g.us', 'user1@s.whatsapp.net');
        expect(count).toBe(1);
    });

    it('incrementWarningCount should increment on each call', async () => {
        const lib = getLib();
        await lib.incrementWarningCount('group1@g.us', 'user1@s.whatsapp.net');
        await lib.incrementWarningCount('group1@g.us', 'user1@s.whatsapp.net');
        const count = await lib.incrementWarningCount('group1@g.us', 'user1@s.whatsapp.net');
        expect(count).toBe(3);
    });

    it('resetWarningCount should reset to 0', async () => {
        const lib = getLib();
        await lib.incrementWarningCount('group1@g.us', 'user1@s.whatsapp.net');
        await lib.incrementWarningCount('group1@g.us', 'user1@s.whatsapp.net');
        await lib.resetWarningCount('group1@g.us', 'user1@s.whatsapp.net');

        const data = readTestData();
        expect(data.warnings['group1@g.us']['user1@s.whatsapp.net']).toBe(0);
    });

    it('resetWarningCount should succeed even if no warnings exist', async () => {
        const lib = getLib();
        const result = await lib.resetWarningCount('group1@g.us', 'user1@s.whatsapp.net');
        expect(result).toBe(true);
    });
});

describe('lib/index - Sudo', () => {
    it('addSudo should add a user', async () => {
        const lib = getLib();
        const result = await lib.addSudo('user1@s.whatsapp.net');
        expect(result).toBe(true);

        const isSudo = await lib.isSudo('user1@s.whatsapp.net');
        expect(isSudo).toBe(true);
    });

    it('addSudo should not duplicate users', async () => {
        const lib = getLib();
        await lib.addSudo('user1@s.whatsapp.net');
        await lib.addSudo('user1@s.whatsapp.net');

        const list = await lib.getSudoList();
        expect(list.filter(u => u === 'user1@s.whatsapp.net')).toHaveLength(1);
    });

    it('removeSudo should remove a user', async () => {
        const lib = getLib();
        await lib.addSudo('user1@s.whatsapp.net');
        await lib.removeSudo('user1@s.whatsapp.net');

        const isSudo = await lib.isSudo('user1@s.whatsapp.net');
        expect(isSudo).toBe(false);
    });

    it('removeSudo should succeed if user not in list', async () => {
        const lib = getLib();
        const result = await lib.removeSudo('nonexistent@s.whatsapp.net');
        expect(result).toBe(true);
    });

    it('getSudoList should return empty array when no sudos', async () => {
        const lib = getLib();
        const list = await lib.getSudoList();
        expect(list).toEqual([]);
    });

    it('isSudo should return false for non-sudo user', async () => {
        const lib = getLib();
        const result = await lib.isSudo('random@s.whatsapp.net');
        expect(result).toBe(false);
    });
});

describe('lib/index - Welcome', () => {
    it('addWelcome should enable welcome for a group', async () => {
        const lib = getLib();
        const result = await lib.addWelcome('group1@g.us', true, 'Hello {user}!');
        expect(result).toBe(true);

        const isOn = await lib.isWelcomeOn('group1@g.us');
        expect(isOn).toBe(true);
    });

    it('addWelcome should use default message when none provided', async () => {
        const lib = getLib();
        await lib.addWelcome('group1@g.us', true);

        const data = readTestData();
        expect(data.welcome['group1@g.us'].message).toContain('WELCOME');
    });

    it('delWelcome should remove welcome config', async () => {
        const lib = getLib();
        await lib.addWelcome('group1@g.us', true, 'Hello!');
        await lib.delWelcome('group1@g.us');

        const isOn = await lib.isWelcomeOn('group1@g.us');
        expect(isOn).toBeFalsy();
    });

    it('isWelcomeOn should return false for non-configured group', async () => {
        const lib = getLib();
        const isOn = await lib.isWelcomeOn('random@g.us');
        expect(isOn).toBeFalsy();
    });
});

describe('lib/index - Goodbye', () => {
    it('addGoodbye should enable goodbye for a group', async () => {
        const lib = getLib();
        const result = await lib.addGoodbye('group1@g.us', true, 'Bye {user}!');
        expect(result).toBe(true);

        const isOn = await lib.isGoodByeOn('group1@g.us');
        expect(isOn).toBe(true);
    });

    it('delGoodBye should remove goodbye config', async () => {
        const lib = getLib();
        await lib.addGoodbye('group1@g.us', true, 'Bye!');
        await lib.delGoodBye('group1@g.us');

        const isOn = await lib.isGoodByeOn('group1@g.us');
        expect(isOn).toBeFalsy();
    });

    it('isGoodByeOn should return false for non-configured group', async () => {
        const lib = getLib();
        const isOn = await lib.isGoodByeOn('random@g.us');
        expect(isOn).toBeFalsy();
    });
});

describe('lib/index - AntiBadword', () => {
    it('setAntiBadword should enable antibadword for a group', async () => {
        const lib = getLib();
        const result = await lib.setAntiBadword('group1@g.us', 'on', 'delete');
        expect(result).toBe(true);

        const config = await lib.getAntiBadword('group1@g.us', 'on');
        expect(config).toEqual({ enabled: true, action: 'delete' });
    });

    it('getAntiBadword should return null for non-existent group', async () => {
        const lib = getLib();
        const config = await lib.getAntiBadword('nope@g.us', 'on');
        expect(config).toBeNull();
    });

    it('removeAntiBadword should remove config', async () => {
        const lib = getLib();
        await lib.setAntiBadword('group1@g.us', 'on', 'warn');
        await lib.removeAntiBadword('group1@g.us');

        const config = await lib.getAntiBadword('group1@g.us', 'on');
        expect(config).toBeNull();
    });
});

describe('lib/index - Chatbot', () => {
    it('setChatbot should enable chatbot for a group', async () => {
        const lib = getLib();
        const result = await lib.setChatbot('group1@g.us', true);
        expect(result).toBe(true);

        const config = await lib.getChatbot('group1@g.us');
        expect(config).toEqual({ enabled: true });
    });

    it('getChatbot should return null for non-configured group', async () => {
        const lib = getLib();
        const config = await lib.getChatbot('random@g.us');
        expect(config).toBeNull();
    });

    it('removeChatbot should remove chatbot config', async () => {
        const lib = getLib();
        await lib.setChatbot('group1@g.us', true);
        await lib.removeChatbot('group1@g.us');

        const config = await lib.getChatbot('group1@g.us');
        expect(config).toBeNull();
    });
});
