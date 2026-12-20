import { test, expect } from '@playwright/test';
import { FileUploadPage } from '../pages/FileUploadPage';
import path from 'path';

/**
 * @site Navigation Context
 * -----------------------------------------------
 * Application: Multi-tenant SaaS Document Platform (demo)
 * Entry:       /login
 * Happy path:  /login → /dashboard → /files (Documents) → upload → confirm → /files/:id (detail + download)
 *
 * Key HTML elements & preferred selectors (prefer data-testid):
 *   - [data-testid="email-input"]              Login email field
 *   - [data-testid="password-input"]           Login password
 *   - [data-testid="submit-login"]             Login button
 *   - nav[aria-label="Main"] a[href="/files"]  Documents navigation link
 *   - [data-testid="file-upload-input"]        Hidden file input (multiple)
 *   - [data-testid="file-drop-zone"]           Drag-and-drop target
 *   - [data-testid="uploaded-files-list"]      List of selected/uploaded files
 *   - [data-testid="upload-progress"]          Progress indicator (aria-valuenow)
 *   - [data-testid="submit-upload"]            Confirm upload button
 *   - [data-testid="download-export"]          Download / export link or button
 *   - [data-testid="file-row"]                 Individual file row in table
 *
 * Known dynamic / flaky regions:
 *   - Toast notifications (role="status" or role="alert")
 *   - Upload progress bars and percentage text
 *   - Loading skeletons while file list hydrates
 *   - Modal confirmations on large uploads or first-time users
 *   - Thumbnail previews that load asynchronously
 *
 * Agent / MCP notes:
 *   Prefer getByTestId over CSS/XPath.
 *   After login wait for dashboard marker or networkidle.
 *   File input is often visually hidden; use setInputFiles on the input element.
 *   Downloads are handled via page.waitForEvent('download').
 *   Binary content can be asserted with download.path() + fs.readFile.
 * -----------------------------------------------
 */

test.describe('File Upload, Download & Binary Handling', () => {
  test.beforeEach(async ({ page }) => {
    // Documented entry point
    await page.goto('/login');
    await page.getByTestId('email-input').fill('demo@humanevolution.online');
    await page.getByTestId('password-input').fill('demo');
    await page.getByTestId('submit-login').click();

    // Wait for stable post-login marker
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  });

  test('upload multiple files and assert list + success', async ({ page }) => {
    const filesPage = new FileUploadPage(page);
    await filesPage.goto();

    const fixturesDir = path.join(__dirname, '../fixtures');
    const files = [
      path.join(fixturesDir, 'sample.pdf'),
      path.join(fixturesDir, 'notes.txt'),
    ];

    await filesPage.uploadFiles(files);
    await filesPage.assertFilesListed(['sample.pdf', 'notes.txt']);

    await filesPage.submit();
    await filesPage.waitForSuccess();
  });

  test('download a generated export and validate content', async ({ page }) => {
    await page.goto('/files');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('download-export').click(),
    ]);

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    expect(download.suggestedFilename()).toMatch(/export.*\.csv|export.*\.pdf/i);

    // Optional: read and assert binary/text content
    // const content = await download.createReadStream();
  });

  test('reject oversized or disallowed file types', async ({ page }) => {
    const filesPage = new FileUploadPage(page);
    await filesPage.goto();

    // Simulate client-side validation feedback
    await filesPage.uploadInput.setInputFiles({
      name: 'too-large.bin',
      mimeType: 'application/octet-stream',
      buffer: Buffer.alloc(50 * 1024 * 1024), // 50 MB
    });

    await expect(page.getByRole('alert')).toContainText(/too large|file type not allowed/i);
  });
});
