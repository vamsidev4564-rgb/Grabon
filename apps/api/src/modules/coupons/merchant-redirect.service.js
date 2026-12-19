const mongoose = require('mongoose');
const { BlockList, isIP } = require('node:net');
const Coupon = require('./coupon.model');
const ActivityEvent = require('../analytics/activity-event.model');
const { publicCouponMatch, activeStoreStages } = require('./public-coupon.service');
const { isHttpUrl } = require('../../utils/http-url');

const nonPublicIpv4 = new BlockList();
const nonPublicIpv6 = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
]) nonPublicIpv4.addSubnet(address, prefix, 'ipv4');
for (const [address, prefix] of [
  ['::', 128], ['::1', 128], ['::ffff:0:0', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8],
]) nonPublicIpv6.addSubnet(address, prefix, 'ipv6');

function safeMerchantDestination(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || /[\s\\\u0000-\u001f\u007f]/.test(value) || !isHttpUrl(value)) {
    return null;
  }
  const url = new URL(value);
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  const version = isIP(host);
  if (version === 4 && nonPublicIpv4.check(host, 'ipv4')) return null;
  if (version === 6 && nonPublicIpv6.check(host, 'ipv6')) return null;
  if (!version && (!host.includes('.') || /(?:^|\.)(localhost|local|internal)$/.test(host))) return null;
  return url.href;
}

async function findRedirectableCoupon(id, now = new Date()) {
  const [coupon] = await Coupon.aggregate([
    { $match: { ...publicCouponMatch(now), _id: new mongoose.Types.ObjectId(id) } },
    ...activeStoreStages(),
    { $project: { _id: 1, storeId: 1, destinationUrl: 1 } },
  ]);
  return coupon || null;
}

async function recordMerchantClick(coupon, sessionId) {
  // Count distinct session hashes in the trending window, including repeated requests only once.
  return ActivityEvent.create({ couponId: coupon._id, storeId: coupon.storeId, sessionId, eventType: 'merchant_click' });
}

module.exports = { safeMerchantDestination, findRedirectableCoupon, recordMerchantClick };
