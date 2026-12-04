import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DataExportButton } from './DataExportButton';
import { saveDataExport } from '../dataExport';

jest.mock('../dataExport', () => ({ saveDataExport: jest.fn() }));

const save = jest.mocked(saveDataExport);

async function pressDownload() {
  await act(() => {
    fireEvent.press(screen.getByLabelText('Download my data'));
    return Promise.resolve();
  });
}

describe('DataExportButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exports when pressed and shows no error on success', async () => {
    save.mockResolvedValue(undefined);
    render(<DataExportButton />);

    await pressDownload();

    expect(save.mock.calls).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows why the export failed', async () => {
    save.mockRejectedValue(new Error('Failed to export your data: offline'));
    render(<DataExportButton />);

    await pressDownload();

    expect(screen.getByRole('alert').props.children).toBe('Failed to export your data: offline');
  });
});
