import { jest } from '@jest/globals';
import { generateMedia, getMediaAvailability } from '../src/controllers/media.controller.js';

const originalMediaGenerationSetting = process.env.ENABLE_BILLABLE_MEDIA_GENERATION;

const createResponse = () => {
  const response = {
    status: jest.fn(),
    json: jest.fn(),
  };
  response.status.mockReturnValue(response);
  return response;
};

describe('Media generation billing gate', () => {
  beforeEach(() => {
    process.env.ENABLE_BILLABLE_MEDIA_GENERATION = 'false';
  });

  afterAll(() => {
    if (originalMediaGenerationSetting === undefined) {
      delete process.env.ENABLE_BILLABLE_MEDIA_GENERATION;
    } else {
      process.env.ENABLE_BILLABLE_MEDIA_GENERATION = originalMediaGenerationSetting;
    }
  });

  it('reports media generation as disabled by default', () => {
    const response = createResponse();

    getMediaAvailability({}, response);

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ success: true, enabled: false });
  });

  it('rejects generation before contacting the provider while the feature is disabled', async () => {
    const response = createResponse();
    const request = {
      body: { type: 'video', prompt: 'A short landscape clip', confirmBilling: true },
      user: { _id: 'user-id' },
    };

    await generateMedia(request, response);

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: expect.stringContaining('disabled'),
    }));
  });

  it('requires explicit billing confirmation when enabled', async () => {
    process.env.ENABLE_BILLABLE_MEDIA_GENERATION = 'true';
    const response = createResponse();
    const request = {
      body: { type: 'image', prompt: 'A cozy coffee shop', confirmBilling: false },
      user: { _id: 'user-id' },
    };

    await generateMedia(request, response);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      success: false,
      message: expect.stringContaining('Confirm'),
    }));
  });
});
