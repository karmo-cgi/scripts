declare const LINKER_CONFIG: Readonly<{
	PROJECT_NAME: string;
	JIRA_URL: string;
	DEPLOYMENT_URL: string;
}>;

const ACTIONS_SELECTOR = '[data-testid="diff-comparison-viewer-sticky-header-bar"] :has(> button[data-telemetry-action="pull_requests.merge.view_status"])';
const TICKET_NUMBER_PLACEHOLDER = '{ticketNumber}';
const JIRA_PROJECT_PREFIX = LINKER_CONFIG.JIRA_URL.slice(LINKER_CONFIG.JIRA_URL.lastIndexOf('/') + 1)
	.replace(TICKET_NUMBER_PLACEHOLDER, '');
const TICKET_PATTERN = new RegExp(`${JIRA_PROJECT_PREFIX}(\\d+)`, 'i');

function getPrId(): string | null {
	const match = /^\/[^/]+\/([^/]+)\/pull\/(\d+)(?:\/|$)/.exec(globalThis.location.pathname);
	return match?.[1] === LINKER_CONFIG.PROJECT_NAME ? match[2] : null;
}

function findBranchElement(): HTMLElement | null {
	const headGroup = document.querySelector<HTMLElement>('[class*="headBranchGroup"]');
	if (headGroup) {
		return headGroup.querySelector<HTMLElement>(
			'a[data-component="BranchName"], a[class^="PullRequestBranchName"], a[href*="/tree/"]'
		) ?? headGroup;
	}

	// Older headers list the target branch first and the source branch second.
	return document.querySelectorAll<HTMLElement>(
		'[class*="summaryContainer"] a[data-component="BranchName"]'
	)[1] ?? document.querySelectorAll<HTMLElement>(
		'[class*="PullRequestHeaderSummary"] a[class^="PullRequestBranchName"]'
	)[1] ?? document.querySelector<HTMLElement>('.head-ref');
}

function matchTicketNumber(text: string): string | null {
	return TICKET_PATTERN.exec(text)?.[1] ?? null;
}

function addLink(className: string, text: string, href: string | null, iconPath?: string): HTMLAnchorElement | null {
	const actions = document.querySelector(ACTIONS_SELECTOR);
	if (!actions) return null;
	let link = actions.querySelector<HTMLAnchorElement>(`.${className}`);
	if (!link) {
		// Reuse the current sticky header button classes instead of hardcoding GitHub's hashes.
		const template = actions.querySelector<HTMLElement>('button[data-component="Button"][data-variant="default"]');
		if (!template) return null;

		link = document.createElement('a');
		link.className = `${template.className} ${className}`;
		link.dataset.component = 'Button';
		link.dataset.size = template.dataset.size ?? 'medium';
		link.dataset.variant = 'default';
		link.dataset.loading = 'false';
		link.style.color = 'var(--fgColor-muted, #9198a1)';
		link.target = '_blank';
		link.rel = 'noopener noreferrer';

		const content = document.createElement('span');
		content.dataset.component = 'buttonContent';
		content.dataset.align = 'center';
		content.className = template.querySelector('[data-component="buttonContent"]')?.className ?? '';
		const label = document.createElement('span');
		label.dataset.component = 'text';
		label.className = template.querySelector('[data-component="text"]')?.className ?? '';
		if (iconPath) {
			link.setAttribute('aria-label', text);
			link.title = text;
			const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
			icon.setAttribute('viewBox', '0 0 24 24');
			icon.setAttribute('width', '16');
			icon.setAttribute('height', '16');
			icon.setAttribute('fill', 'currentColor');
			icon.setAttribute('aria-hidden', 'true');
			icon.setAttribute('focusable', 'false');
			icon.style.verticalAlign = 'text-bottom';
			icon.style.transform = 'translateY(1px)';
			const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
			path.setAttribute('d', iconPath);
			icon.appendChild(path);
			label.appendChild(icon);
		} else {
			label.textContent = text;
		}
		content.appendChild(label);
		link.appendChild(content);

		const deployment = actions.querySelector('.deployment-link');
		if (className === 'jira-link' && deployment) deployment.before(link);
		else actions.appendChild(link);
	}

	// A disabled Jira link has no navigation target and is skipped by keyboard focus.
	if (href) {
		link.href = href;
		link.removeAttribute('aria-disabled');
		link.removeAttribute('disabled');
	} else {
		link.removeAttribute('href');
		link.setAttribute('aria-disabled', 'true');
		link.setAttribute('disabled', 'true');
		link.tabIndex = -1;
	}
	return link;
}

function addJiraLink(): Element | null {
	if (!getPrId()) return null;
	const ticketNumber = matchTicketNumber(findBranchElement()?.textContent ?? '');
	return addLink('jira-link', 'Jira',
		ticketNumber ? LINKER_CONFIG.JIRA_URL.replaceAll(TICKET_NUMBER_PLACEHOLDER, ticketNumber) : null,
		// Jira logomark: https://www.iconpik.com/icon/jira
		'M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.001 1.001 0 0 0 23.013 0Z');
}

function addDeploymentLink(prId: string): Element | null {
	if (getPrId() !== prId) return null;
	return addLink('deployment-link', 'Deployment',
		LINKER_CONFIG.DEPLOYMENT_URL.replaceAll('{prId}', prId),
		// GitHub Octicons rocket-24: https://primer.style/octicons/icon/rocket-24/
		'M20.322.75h1.176a1.75 1.75 0 0 1 1.75 1.749v1.177a10.75 10.75 0 0 1-2.925 7.374l-1.228 1.304a24 24 0 0 1-1.596 1.542v5.038c0 .615-.323 1.184-.85 1.5l-4.514 2.709a.75.75 0 0 1-1.12-.488l-.963-4.572a1.3 1.3 0 0 1-.14-.129L8.04 15.96l-1.994-1.873a1.3 1.3 0 0 1-.129-.14l-4.571-.963a.75.75 0 0 1-.49-1.12l2.71-4.514c.316-.527.885-.85 1.5-.85h5.037a24 24 0 0 1 1.542-1.594l1.304-1.23A10.75 10.75 0 0 1 20.321.75Zm-6.344 4.018v-.001l-1.304 1.23a22.3 22.3 0 0 0-3.255 3.851l-2.193 3.29l1.859 1.744l.034.034l1.743 1.858l3.288-2.192a22.3 22.3 0 0 0 3.854-3.257l1.228-1.303a9.25 9.25 0 0 0 2.517-6.346V2.5a.25.25 0 0 0-.25-.25h-1.177a9.25 9.25 0 0 0-6.344 2.518M6.5 21c-1.209 1.209-3.901 1.445-4.743 1.49a.24.24 0 0 1-.18-.067a.24.24 0 0 1-.067-.18c.045-.842.281-3.534 1.49-4.743c.9-.9 2.6-.9 3.5 0s.9 2.6 0 3.5m-.592-8.588L8.17 9.017q.346-.519.717-1.017H5.066a.25.25 0 0 0-.214.121l-2.167 3.612ZM16 15.112q-.5.372-1.018.718l-3.393 2.262l.678 3.223l3.612-2.167a.25.25 0 0 0 .121-.214ZM17.5 8a1.5 1.5 0 1 1-3.001-.001A1.5 1.5 0 0 1 17.5 8');
}

function init(): void {
	const prId = getPrId();
	if (!prId) return;
	const startedAt = Date.now();
	let linksPresentSince: number | null = null;
	let initialized = false;

	const refresh = (): void => {
		if (getPrId() !== prId) {
			clearInterval(intervalId);
			observer.disconnect();
			return;
		}

		const now = Date.now();
		const missingLinks = ['jira-link', 'deployment-link'].filter(name =>
			!document.querySelector(`${ACTIONS_SELECTOR} .${name}`));
		if (missingLinks.length) {
			if (linksPresentSince !== null) {
				console.warn('[GitHub PR Linker] Links disappeared; rebuilding.', {
					url: globalThis.location.href, missingLinks
				});
			}
			linksPresentSince = null;
		}

		const jiraLink = addJiraLink();
		const deploymentLink = addDeploymentLink(prId);
		const branchReady = !!findBranchElement()?.textContent?.trim();
		if (jiraLink && deploymentLink && (initialized || branchReady)) {
			initialized = true;
			linksPresentSince ??= now;
			observer.disconnect();
		}

		if (!initialized && now - startedAt >= 10_000) {
			console.error('[GitHub PR Linker] Initial lookup timed out after 10 seconds.', {
				url: globalThis.location.href,
				missingLinks: [!jiraLink && 'jira-link', !deploymentLink && 'deployment-link'].filter(Boolean),
				reason: !document.querySelector(ACTIONS_SELECTOR) ? 'Sticky header actions not found'
					: !jiraLink || !deploymentLink ? 'Native header button template not found'
						: 'Head branch text not found'
			});
			clearInterval(intervalId);
			observer.disconnect();
		} else if (linksPresentSince !== null && now - linksPresentSince >= 10_000) {
			clearInterval(intervalId);
			observer.disconnect();
		}
	};

	// Catch the header and branch as soon as they arrive, including during HTML parsing.
	const observer = new MutationObserver(refresh);
	observer.observe(document, { childList: true, subtree: true, characterData: true });
	const intervalId = setInterval(refresh, 500);
	refresh();
}

init();
