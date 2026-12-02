import { test, expect } from '@playwright/test';

test.describe('VeriGate E2E Smoke Flows', () => {
  test('landing page deny demo, navigation, vendor request submission, and citizen consent approval', async ({
    page,
  }) => {
    // 1. Landing page & interactive Deny button
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Your identity\./i })).toBeVisible();

    await page.getByRole('button', { name: 'Deny' }).click();
    await expect(page.getByText('Request Denied — Transit Blocked')).toBeVisible();

    // 2. Navigate to /wallet -> requires citizen sign-in
    await page.getByRole('link', { name: 'Launch Wallet' }).click();
    await expect(page).toHaveURL(/\/wallet$/);
    await expect(page.getByRole('heading', { name: 'Sign in to Citizen Vault' })).toBeVisible();

    // 3. Navigate to /vendor, authenticate as PrimeHire Recruiters, and dispatch request
    await page.getByRole('link', { name: /Relying-Party Vendor Portal/i }).click();
    await expect(page).toHaveURL(/\/vendor$/);
    await page.getByLabel('Organization API Key').fill('vg_key_primehire_92a4');
    await page.getByRole('button', { name: 'Authenticate Organization' }).click();

    await expect(
      page.getByRole('heading', { name: /Authenticated Vendor Request/i })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Onboarding Audit' }).click();
    await page.getByRole('button', { name: 'Send Authentication Request' }).click();
    await expect(
      page.getByText(/Consent request dispatched to citizen vault CIT-890712-4084/i)
    ).toBeVisible();

    // 4. Switch to /wallet, sign in as citizen, verify consent modal & approve via PIN fallback
    await page.getByRole('link', { name: 'Citizen Wallet' }).click();
    await expect(page).toHaveURL(/\/wallet$/);
    await page.getByLabel('Vault Security PIN').fill('408489');
    await page.getByRole('button', { name: 'Unlock Citizen Vault' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('PrimeHire Recruiters')).toBeVisible();

    // Approve via PIN fallback (headless browser has no hardware WebAuthn authenticator)
    await dialog.getByRole('button', { name: /Approve via Passkey/i }).click();
    await dialog.getByPlaceholder(/Enter Vault PIN/i).fill('408489');
    await dialog.getByRole('button', { name: 'Sign & Approve' }).click();

    await expect(dialog).toBeHidden({ timeout: 10_000 });
    await expect(page.getByText(/Active Streams \(1\)/i)).toBeVisible();
  });
});
