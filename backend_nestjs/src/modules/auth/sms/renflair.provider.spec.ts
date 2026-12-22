import type { ConfigService } from '@nestjs/config';
import { RenflairProvider } from './renflair.provider';

jest.mock('@nestjs/config', () => ({ ConfigService: jest.fn() }));
jest.mock('@nestjs/common', () => ({
  Injectable: () => () => undefined,
  Logger: class {
    log() {}
    warn() {}
    error() {}
  },
  BadRequestException: class extends Error {},
  ServiceUnavailableException: class extends Error {},
}));

describe('RenflairProvider', () => {
  const provider = new RenflairProvider({
    get: (name: string) => (name === 'otp.renflairApiKey' ? 'fixture-only' : undefined),
  } as ConfigService);

  afterEach(() => jest.restoreAllMocks());

  it('uses the branded template with the separate Indian country code and local number', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ Status: 'SUCCESS' }));
    await provider.sendOtp('+919876543210', '0402');

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBeInstanceOf(URL);
    expect((url as URL).origin).toBe('https://whatsapp.renflair.in');
    expect((url as URL).pathname).toBe('/V2.php');
    expect(Object.fromEntries((url as URL).searchParams)).toEqual({
      API: 'fixture-only',
      COUNTRY: '91',
      PHONE: '9876543210',
      OTP: '0402',
    });
    expect(options).toMatchObject({ redirect: 'error', cache: 'no-store' });
  });

  it('rejects unsupported destinations before contacting Renflair', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch');
    await expect(provider.sendOtp('+12025550101', '4821')).rejects.toThrow('Indian');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([{ status: 'ERROR' }, { success: false, status: 'SUCCESS' }, {}])(
    'rejects provider failure or ambiguous responses without exposing provider details',
    async (payload) => {
      jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(payload));
      await expect(provider.sendOtp('+919876543210', '4821')).rejects.toThrow(
        'Could not send the WhatsApp code',
      );
    },
  );

  it('replaces network errors that may contain the request URL', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('fixture-only OTP=4821'));
    await expect(provider.sendOtp('+919876543210', '4821')).rejects.toThrow(
      /^Could not send the WhatsApp code\. Please try again later$/,
    );
  });
});
