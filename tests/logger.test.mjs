import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';

test('server logger preserves arguments and sends errors with stacks to stderr', () => {
    const dir = mkdtempSync(join(process.cwd(), 'logger-test-'));
    const logFile = join(dir, 'app.log');
    try {
        const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
            import logger from './src/utils/logger.ts';
            logger.info('user connected', 'client-123');
            logger.error('connection failed', new Error('redis unavailable'));
            logger.error(new Error('standalone failure'));
        `], {encoding: 'utf8', env: {...process.env, LOG_FILE: logFile}});

        assert.equal(result.status, 0, result.stderr);
        assert.match(result.stdout, /info: user connected client-123/);
        assert.match(result.stderr, /error: connection failed Error: redis unavailable/);
        assert.match(result.stderr, /error: Error: standalone failure/);
        assert.match(result.stderr, /\s+at /);
        assert.doesNotMatch(result.stdout, /connection failed|standalone failure/);
        const file = readFileSync(logFile, 'utf8');
        assert.match(file, /info: user connected client-123/);
        assert.match(file, /error: connection failed Error: redis unavailable/);
        assert.match(file, /error: Error: standalone failure/);
        assert.match(file, /\s+at /);
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
});