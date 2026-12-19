const mongoose = require('mongoose');
const ActivityEvent = require('../../src/modules/analytics/activity-event.model');

const validEvent = () => ({
  couponId: new mongoose.Types.ObjectId(),
  storeId: new mongoose.Types.ObjectId(),
  sessionId: ActivityEvent.hashSessionId('anonymous-session'),
  eventType: 'coupon_reveal',
});

test('validates events with a hashed anonymous session ID', async () => {
  const event = new ActivityEvent(validEvent());
  await expect(event.validate()).resolves.toBeUndefined();
  expect(event.sessionId).toHaveLength(64);
  expect(ActivityEvent.hashSessionId('anonymous-session')).toBe(event.sessionId);
  expect(event.toJSON()).not.toHaveProperty('sessionId');
  expect(event.toObject()).not.toHaveProperty('sessionId');
});

test('supports merchant clicks and rejects raw session IDs or unknown events', async () => {
  await expect(new ActivityEvent({ ...validEvent(), eventType: 'merchant_click' }).validate())
    .resolves.toBeUndefined();
  const error = await new ActivityEvent({
    ...validEvent(), sessionId: 'raw-session', eventType: 'unknown', couponId: 'invalid',
  }).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining(['sessionId', 'eventType', 'couponId']));
  expect(() => ActivityEvent.hashSessionId('')).toThrow('session ID');
});

test('requires all event fields', async () => {
  const error = await new ActivityEvent({}).validate().catch((e) => e);
  expect(Object.keys(error.errors)).toEqual(expect.arrayContaining(['couponId', 'storeId', 'sessionId', 'eventType']));
});

test('declares indexes for seven-day unique-session counting', () => {
  expect(ActivityEvent.collection.name).toBe('activityEvents');
  expect(ActivityEvent.schema.path('sessionId').options.select).toBe(false);
  expect(ActivityEvent.schema.indexes()).toEqual(expect.arrayContaining([
    [{ couponId: 1, eventType: 1, sessionId: 1, createdAt: 1 }, expect.any(Object)],
    [{ createdAt: 1 }, expect.any(Object)],
    [{ storeId: 1 }, expect.any(Object)],
  ]));
});
