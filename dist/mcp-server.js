"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const server_js_1 = require("@modelcontextprotocol/sdk/server.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const zod_1 = require("zod");
const BASE_URL = process.env.VERCEL_URL || 'https://oc-test-1.vercel.app';
const API_BASE = `${BASE_URL}/api`;
const server = new server_js_1.Server({ name: 'e2e-tester', version: '1.0.0' }, { capabilities: { tools: {} } });
async function fetchJson(url, options) {
    const res = await fetch(url, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options?.headers },
    });
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    return res.json();
}
server.tool('check_homepage', 'Check the public homepage loads correctly', zod_1.z.object({}), async () => {
    try {
        const html = await fetch(BASE_URL).then(r => r.text());
        const titleMatch = html.match(/<h1[^>]*>([^<]+)/);
        const hasContent = html.includes('AI Video') || html.includes('Latest');
        return {
            content: [{ type: 'text', text: JSON.stringify({ ok: true, hasTitle: !!titleMatch, title: titleMatch?.[1], hasContent }, null, 2) }],
        };
    }
    catch (err) {
        return { content: [{ type: 'text', text: `Homepage check failed: ${err.message}` }], isError: true };
    }
});
server.tool('check_dashboard', 'Check dashboard redirects to sign-in (protected route)', zod_1.z.object({}), async () => {
    try {
        const res = await fetch(`${BASE_URL}/dashboard`, { redirect: 'manual' });
        const isRedirect = res.status === 301 || res.status === 302;
        const location = res.headers.get('location') || '';
        return {
            content: [{ type: 'text', text: JSON.stringify({ ok: isRedirect, status: res.status, redirectsTo: location }, null, 2) }],
        };
    }
    catch (err) {
        return { content: [{ type: 'text', text: `Dashboard check failed: ${err.message}` }], isError: true };
    }
});
server.tool('check_api_generate', 'Check the generate API returns proper error (no auth)', zod_1.z.object({}), async () => {
    try {
        const res = await fetch(`${API_BASE}/generate`, { method: 'POST', body: JSON.stringify({ topic: 'test' }) });
        const data = await res.json();
        const isAuthError = data.error?.toLowerCase().includes('unauthorized') || data.error?.includes('401');
        return {
            content: [{ type: 'text', text: JSON.stringify({ ok: isAuthError, status: res.status, error: data.error }, null, 2) }],
        };
    }
    catch (err) {
        return { content: [{ type: 'text', text: `API check failed: ${err.message}` }], isError: true };
    }
});
server.tool('check_env_config', 'Check if environment variables are configured', zod_1.z.object({}), async () => {
    try {
        const res = await fetch(`${API_BASE}/generate`, { method: 'GET' });
        const hasEnv = res.status !== 500;
        return {
            content: [{ type: 'text', text: JSON.stringify({ envConfigured: hasEnv, status: res.status }, null, 2) }],
        };
    }
    catch (err) {
        return { content: [{ type: 'text', text: `Env check failed: ${err.message}` }], isError: true };
    }
});
server.tool('check_signin_page', 'Check the sign-in page loads', zod_1.z.object({}), async () => {
    try {
        const html = await fetch(`${BASE_URL}/sign-in`).then(r => r.text());
        const hasClerk = html.includes('clerk') || html.includes('sign-in') || html.includes('__ clapped');
        return {
            content: [{ type: 'text', text: JSON.stringify({ ok: hasClerk, url: BASE_URL + '/sign-in' }, null, 2) }],
        };
    }
    catch (err) {
        return { content: [{ type: 'text', text: `Sign-in check failed: ${err.message}` }], isError: true };
    }
});
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error('E2E Tester MCP Server running');
}
main().catch(console.error);
