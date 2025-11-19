import { retryWithBackoff } from '../../utils/retry';

describe('retryWithBackoff', () => {
  it('should succeed on first attempt', async () => {
    const fn = jest.fn().mockResolvedValue('success');
    const result = await retryWithBackoff(fn);
    
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry on failure and eventually succeed', async () => {
    const fn = jest.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue('success');
    
    const result = await retryWithBackoff(fn, { maxRetries: 3 });
    
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should throw after max retries', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('fail'));
    
    await expect(retryWithBackoff(fn, { maxRetries: 2 })).rejects.toThrow('fail');
    expect(fn).toHaveBeenCalledTimes(3); // initial + 2 retries
  });

  it('should not retry on 4xx errors', async () => {
    const axiosError = {
      isAxiosError: true,
      response: { status: 404 },
    };
    
    const fn = jest.fn().mockRejectedValue(axiosError);
    
    await expect(retryWithBackoff(fn)).rejects.toEqual(axiosError);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

