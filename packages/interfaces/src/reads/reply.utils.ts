export const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

export const toNumber = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

export const hasDeviceError = (reply: unknown): boolean => {
  if (!isRecord(reply) || !Array.isArray(reply['status'])) {
    return false;
  }

  return reply['status'].some((entry) => isRecord(entry) && entry['status'] === 'error');
};
