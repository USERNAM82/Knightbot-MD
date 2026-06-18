// Mock @whiskeysockets/baileys to avoid ESM import issues
jest.mock('@whiskeysockets/baileys', () => ({
    proto: {},
    delay: jest.fn(),
    getContentType: jest.fn(),
}));

const myfunc = require('../../lib/myfunc');

describe('myfunc', () => {
    describe('unixTimestampSeconds', () => {
        it('should return a number', () => {
            const result = myfunc.unixTimestampSeconds();
            expect(typeof result).toBe('number');
        });

        it('should return seconds (not milliseconds)', () => {
            const result = myfunc.unixTimestampSeconds();
            // Unix seconds are ~10 digits, millis are ~13 digits
            expect(result.toString().length).toBeLessThanOrEqual(11);
        });

        it('should accept a custom date', () => {
            const date = new Date('2024-01-01T00:00:00Z');
            const result = myfunc.unixTimestampSeconds(date);
            expect(result).toBe(Math.floor(date.getTime() / 1000));
        });
    });

    describe('generateMessageTag', () => {
        it('should return a string', () => {
            const tag = myfunc.generateMessageTag();
            expect(typeof tag).toBe('string');
        });

        it('should append epoch when provided', () => {
            const tag = myfunc.generateMessageTag(5);
            expect(tag).toContain('.--5');
        });

        it('should not include epoch suffix when not provided', () => {
            const tag = myfunc.generateMessageTag();
            expect(tag).not.toContain('.--');
        });
    });

    describe('getRandom', () => {
        it('should return a string ending with the given extension', () => {
            const result = myfunc.getRandom('.jpg');
            expect(result).toMatch(/^\d+\.jpg$/);
        });

        it('should return different results on multiple calls (statistically)', () => {
            const results = new Set();
            for (let i = 0; i < 20; i++) {
                results.add(myfunc.getRandom('.png'));
            }
            // Very unlikely all 20 are the same
            expect(results.size).toBeGreaterThan(1);
        });
    });

    describe('runtime', () => {
        it('should format 0 seconds as empty string', () => {
            const result = myfunc.runtime(0);
            expect(result).toBe('');
        });

        it('should format seconds only', () => {
            const result = myfunc.runtime(45);
            expect(result).toBe('45 seconds');
        });

        it('should format 1 second correctly (singular)', () => {
            const result = myfunc.runtime(1);
            expect(result).toBe('1 second');
        });

        it('should format minutes and seconds', () => {
            const result = myfunc.runtime(125);
            expect(result).toBe('2 minutes, 5 seconds');
        });

        it('should format hours, minutes, seconds', () => {
            const result = myfunc.runtime(3661);
            expect(result).toBe('1 hour, 1 minute, 1 second');
        });

        it('should format days, hours, minutes, seconds', () => {
            const result = myfunc.runtime(90061);
            expect(result).toBe('1 day, 1 hour, 1 minute, 1 second');
        });

        it('should handle plural forms correctly', () => {
            const result = myfunc.runtime(180122);
            expect(result).toContain('days');
            expect(result).toContain('hours');
            expect(result).toContain('minutes');
            expect(result).toContain('seconds');
        });
    });

    describe('clockString', () => {
        it('should format milliseconds to HH:MM:SS', () => {
            // 1 hour, 2 minutes, 3 seconds = 3723000 ms
            const result = myfunc.clockString(3723000);
            expect(result).toBe('01:02:03');
        });

        it('should return dashes for NaN', () => {
            const result = myfunc.clockString(NaN);
            expect(result).toBe('--:--:--');
        });

        it('should handle 0 milliseconds', () => {
            const result = myfunc.clockString(0);
            expect(result).toBe('00:00:00');
        });

        it('should pad single digits with zeros', () => {
            // 5 seconds = 5000 ms
            const result = myfunc.clockString(5000);
            expect(result).toBe('00:00:05');
        });
    });

    describe('sleep', () => {
        it('should return a promise that resolves after specified ms', async () => {
            const start = Date.now();
            await myfunc.sleep(50);
            const elapsed = Date.now() - start;
            expect(elapsed).toBeGreaterThanOrEqual(40);
        });
    });

    describe('isUrl', () => {
        it('should match valid http URLs', () => {
            const result = myfunc.isUrl('http://example.com');
            expect(result).toBeTruthy();
        });

        it('should match valid https URLs', () => {
            const result = myfunc.isUrl('https://example.com/path?q=1');
            expect(result).toBeTruthy();
        });

        it('should return null for non-URL strings', () => {
            const result = myfunc.isUrl('not a url');
            expect(result).toBeNull();
        });
    });

    describe('formatDate', () => {
        it('should format a date', () => {
            const result = myfunc.formatDate(new Date('2024-06-15T10:30:00Z').getTime());
            expect(typeof result).toBe('string');
            expect(result.length).toBeGreaterThan(0);
        });

        it('should accept a locale parameter', () => {
            const result = myfunc.formatDate(new Date('2024-06-15').getTime(), 'en');
            expect(typeof result).toBe('string');
        });
    });

    describe('processTime', () => {
        it('should return elapsed seconds between timestamp and now', () => {
            const now = Date.now();
            const timestamp = Math.floor(now / 1000) - 10; // 10 seconds ago
            const result = myfunc.processTime(timestamp, now);
            // Allow 1 second tolerance for timing
            expect(result).toBeGreaterThanOrEqual(9);
            expect(result).toBeLessThanOrEqual(12);
        });
    });
});
