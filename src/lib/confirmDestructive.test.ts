import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { Alert, Platform } from 'react-native';

import { confirmDestructive } from './confirmDestructive';

const request = {
  title: 'Delete post?',
  message: 'This removes the post for everyone.',
  confirmLabel: 'Delete',
};

describe('confirmDestructive', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows a native alert with Cancel and the destructive action on phones', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const onConfirm = jest.fn();

    confirmDestructive({ ...request, onConfirm });

    expect(alertSpy).toHaveBeenCalledWith(request.title, request.message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onConfirm },
    ]);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  describe('on the web', () => {
    function onWeb(answer: boolean) {
      jest.replaceProperty(Platform, 'OS', 'web');
      const confirmFn = jest.fn((_message?: string) => answer);
      Object.defineProperty(window, 'confirm', { configurable: true, value: confirmFn });
      return confirmFn;
    }

    it('uses the browser dialog and runs the action when confirmed', () => {
      const confirmFn = onWeb(true);
      const alertSpy = jest.spyOn(Alert, 'alert');
      const onConfirm = jest.fn();

      confirmDestructive({ ...request, onConfirm });

      expect(confirmFn).toHaveBeenCalledWith(`${request.title}\n\n${request.message}`);
      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(alertSpy).not.toHaveBeenCalled();
    });

    it('does nothing when the browser dialog is cancelled', () => {
      onWeb(false);
      const onConfirm = jest.fn();

      confirmDestructive({ ...request, onConfirm });

      expect(onConfirm).not.toHaveBeenCalled();
    });
  });
});
