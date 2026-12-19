const mongoose = require('mongoose');
const ActivityEvent = require('../../src/modules/analytics/activity-event.model');
const { countUniqueActivity, EVENT_TYPES } = require('../../src/modules/analytics/activity-event.service');

const firstId = new mongoose.Types.ObjectId('675abc123456789012345101');
const secondId = new mongoose.Types.ObjectId('675abc123456789012345102');
const since = new Date('2026-12-08T12:00:00.000Z');
const until = new Date('2026-12-15T12:00:00.000Z');
afterEach(() => jest.restoreAllMocks());

test('counts distinct hashed sessions by coupon and event type in the requested window', async () => {
  const revealAt = new Date('2026-12-14T10:00:00Z');
  const clickAt = new Date('2026-12-15T11:00:00Z');
  jest.spyOn(ActivityEvent, 'aggregate').mockResolvedValue([
    { _id: { couponId: firstId, eventType: 'coupon_reveal' }, uniqueSessions: 2, lastActivityAt: revealAt },
    { _id: { couponId: firstId, eventType: 'merchant_click' }, uniqueSessions: 1, lastActivityAt: clickAt },
    { _id: { couponId: secondId, eventType: 'coupon_reveal' }, uniqueSessions: 3, lastActivityAt: revealAt },
  ]);
  const result = await countUniqueActivity({ since, until, couponIds: [firstId, secondId] });
  const pipeline = ActivityEvent.aggregate.mock.calls[0][0];
  expect(pipeline[0].$match).toEqual({ eventType: { $in: EVENT_TYPES }, createdAt: { $gte: since, $lte: until }, couponId: { $in: [firstId, secondId] } });
  expect(pipeline[1].$group._id).toEqual({ couponId: '$couponId', eventType: '$eventType', sessionId: '$sessionId' });
  expect(pipeline[2].$group).toEqual({
    _id: { couponId: '$_id.couponId', eventType: '$_id.eventType' },
    uniqueSessions: { $sum: 1 }, lastActivityAt: { $max: '$lastActivityAt' },
  });
  expect(result.get(String(firstId))).toEqual({ uniqueReveals: 2, uniqueMerchantClicks: 1, trendingScore: 3, lastActivityAt: clickAt });
  expect(result.get(String(secondId))).toEqual({ uniqueReveals: 3, uniqueMerchantClicks: 0, trendingScore: 3, lastActivityAt: revealAt });
  expect(JSON.stringify([...result])).not.toContain('sessionId');
});

test('short-circuits empty coupon lists and rejects invalid windows', async () => {
  jest.spyOn(ActivityEvent, 'aggregate');
  await expect(countUniqueActivity({ since, until, couponIds: [] })).resolves.toEqual(new Map());
  expect(ActivityEvent.aggregate).not.toHaveBeenCalled();
  for (const window of [{ since: '2026-12-08' }, { since: until, until: since }, { since: new Date('invalid') }]) {
    await expect(countUniqueActivity(window)).rejects.toThrow('A valid activity time window is required.');
  }
  expect(ActivityEvent.aggregate).not.toHaveBeenCalled();
});
