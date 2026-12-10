import { execFileSync } from 'node:child_process';
import { parseEnv } from 'node:util';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

const directory = import.meta.dirname;
const env = parseEnv(readFileSync(`${directory}/.env`, 'utf8'));
const keys = ['PROJECT_NAME', 'JIRA_URL', 'DEPLOYMENT_URL'];
const missing = keys.filter(key => !env[key]?.trim());
if (missing.length) {
	throw new Error(`Missing required .env values: ${missing.join(', ')}`);
}

const config = Object.fromEntries(keys.map(key => [key, env[key].trim()]));
if (!/^[\w.-]+$/.test(config.PROJECT_NAME)) {
	throw new Error('PROJECT_NAME must be a repository name, without an owner or slashes.');
}

if (!config.DEPLOYMENT_URL.includes('{prId}')) {
	throw new Error('DEPLOYMENT_URL must contain {prId}.');
}
const jiraUrl = URL.parse(config.JIRA_URL.replaceAll('{ticketNumber}', '123'));
const deploymentUrl = URL.parse(config.DEPLOYMENT_URL.replaceAll('{prId}', '123'));
for (const [key, url] of [['JIRA_URL', jiraUrl], ['DEPLOYMENT_URL', deploymentUrl]]) {
	if (!url || !['https:', 'http:'].includes(url.protocol)) {
		throw new Error(`${key} must be an HTTP(S) URL.`);
	}
}

const jiraTicket = /\/([a-zA-Z][a-zA-Z0-9_]*)-\{ticketNumber\}$/.exec(config.JIRA_URL);
if (!jiraTicket || !jiraUrl.pathname.endsWith(`/${jiraTicket[1]}-123`) || /[?#]/.test(jiraUrl.href)) {
	throw new Error('JIRA_URL must end with /<project-key>-{ticketNumber}, for example /ABC-{ticketNumber}.');
}

execFileSync('tsc', ['--project', `${directory}/tsconfig.json`, '--noEmitOnError'], { stdio: 'inherit' });
const output = `${directory}/content.js`;
writeFileSync(output, `const LINKER_CONFIG = ${JSON.stringify(config)};\n${readFileSync(output, 'utf8')}`);
console.log('Built GitHub PR Linker.');

const archive = `${directory}/build.xpi`;
rmSync(archive, { force: true });
execFileSync('zip', ['-j', archive, 'manifest.json', 'content.js'], {
	cwd: directory,
	stdio: 'inherit',
});
