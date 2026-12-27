import { expect, it } from 'vitest';
import { parseNotification } from '../src/utils/notification.js';

// Invented wording. Replace with real notifications from your phone (change the amounts and places first).
it.each([
  ['Purchase approved\nYou spent $12.45 at Tim Hortons with your Neo Mastercard.', 'Tim Hortons', 1245],
  ['Transaction of $1,204.10 at Best Buy on Dec 26', 'Best Buy', 120410],
  ['Neo\nYour purchase at A&W for $9.99 was approved', 'A&W', 999],
  ['You received a refund of $20.00 from Amazon.ca.', 'Amazon.ca', -2000],
])('reads %s', (text, merchant, amountCents) => {
  expect(parseNotification(text)).toEqual({ status: 'ADDED', merchant, amountCents });
});

it.each([
  ['Your purchase of $12.45 at Shell was declined', 'IGNORED'],
  ['Get the most from your Neo card this holiday', 'IGNORED'],
  ['Your payment of $300.00 is due soon', 'REVIEW'],
  ['Purchase of $5.00', 'REVIEW'],
])('does not add %s', (text, status) => {
  expect(parseNotification(text)).toEqual({ status });
});
