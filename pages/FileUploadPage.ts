import { Page, Locator, expect } from '@playwright/test';

export class FileUploadPage {
  readonly page: Page;
  readonly uploadInput: Locator;
  readonly dropZone: Locator;
  readonly fileList: Locator;
  readonly progressBar: Locator;
  readonly submitButton: Locator;
  readonly successToast: Locator;
  readonly downloadLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.uploadInput = page.getByTestId('file-upload-input');
    this.dropZone = page.getByTestId('file-drop-zone');
    this.fileList = page.getByTestId('uploaded-files-list');
    this.progressBar = page.getByTestId('upload-progress');
    this.submitButton = page.getByTestId('submit-upload');
    this.successToast = page.getByRole('status');
    this.downloadLink = page.getByTestId('download-export');
  }

  async goto() {
    await this.page.goto('/files');
    await expect(this.uploadInput).toBeVisible();
  }

  async uploadFiles(filePaths: string[]) {
    await this.uploadInput.setInputFiles(filePaths);
  }

  async assertFilesListed(expectedNames: string[]) {
    for (const name of expectedNames) {
      await expect(this.fileList.getByText(name)).toBeVisible();
    }
  }

  async submit() {
    await this.submitButton.click();
  }

  async waitForSuccess() {
    await expect(this.successToast).toContainText(/uploaded successfully/i);
  }
}
